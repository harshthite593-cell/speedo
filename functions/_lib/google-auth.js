// Google service-account and Firebase Auth helpers for the Workers runtime.
// Replaces firebase-admin for the Pages Functions API using only fetch and WebCrypto.

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const JWKS_URL =
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
const CUSTOM_TOKEN_AUD =
  "https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit";

export class ConfigError extends Error {}
export class AuthError extends Error {}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function base64UrlEncode(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlEncodeString(value) {
  return base64UrlEncode(encoder.encode(value));
}

function base64ToBytes(value) {
  const normalized = String(value).replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function pemToDer(pem) {
  const body = String(pem)
    .replace(/\\n/g, "\n")
    .replace(/-----[^-]+-----/g, "")
    .replace(/\s+/g, "");
  return base64ToBytes(body);
}

export function readServiceAccount(env) {
  const raw = env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new ConfigError("Firebase service account is not configured.");
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new ConfigError("Firebase service account is not valid JSON.");
  }
  if (!parsed.project_id || !parsed.client_email || !parsed.private_key) {
    throw new ConfigError("Firebase service account is incomplete.");
  }
  return {
    projectId: parsed.project_id,
    clientEmail: parsed.client_email,
    privateKey: parsed.private_key,
  };
}

export function resolveProjectId(env) {
  try {
    return readServiceAccount(env).projectId;
  } catch (error) {
    if (env.FIREBASE_PROJECT_ID) return String(env.FIREBASE_PROJECT_ID);
    throw error;
  }
}

const signingKeys = new Map();

async function signingKey(privateKeyPem) {
  let key = signingKeys.get(privateKeyPem);
  if (!key) {
    key = await crypto.subtle.importKey(
      "pkcs8",
      pemToDer(privateKeyPem),
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["sign"]
    );
    signingKeys.set(privateKeyPem, key);
  }
  return key;
}

async function signJwt(account, payload) {
  const headerPart = base64UrlEncodeString(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payloadPart = base64UrlEncodeString(JSON.stringify(payload));
  const input = `${headerPart}.${payloadPart}`;
  const key = await signingKey(account.privateKey);
  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key,
    encoder.encode(input)
  );
  return `${input}.${base64UrlEncode(new Uint8Array(signature))}`;
}

let tokenCache = { clientEmail: "", token: "", expiresAt: 0 };

export async function getAccessToken(env) {
  const account = readServiceAccount(env);
  const now = Math.floor(Date.now() / 1000);
  if (
    tokenCache.token &&
    tokenCache.clientEmail === account.clientEmail &&
    tokenCache.expiresAt > now + 60
  ) {
    return tokenCache.token;
  }
  const assertion = await signJwt(account, {
    iss: account.clientEmail,
    scope: "https://www.googleapis.com/auth/datastore",
    aud: TOKEN_URL,
    iat: now,
    exp: now + 3600,
  });
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  if (!response.ok) {
    throw new ConfigError(`Google token exchange failed (${response.status}).`);
  }
  const data = await response.json();
  tokenCache = {
    clientEmail: account.clientEmail,
    token: data.access_token,
    expiresAt: now + Number(data.expires_in || 3600),
  };
  return tokenCache.token;
}

export async function createCustomToken(env, uid, claims = {}) {
  const account = readServiceAccount(env);
  const now = Math.floor(Date.now() / 1000);
  return signJwt(account, {
    iss: account.clientEmail,
    sub: uid,
    aud: CUSTOM_TOKEN_AUD,
    iat: now,
    exp: now + 3600,
    ...claims,
  });
}

let jwksCache = { keys: null, expiresAt: 0 };
const verifiedKeys = new Map();

async function fetchJwks() {
  const now = Date.now();
  if (jwksCache.keys && jwksCache.expiresAt > now) return jwksCache.keys;
  let response;
  try {
    response = await fetch(JWKS_URL);
  } catch (error) {
    throw new ConfigError(`Could not load Google signing keys: ${error.message}`);
  }
  if (!response.ok) {
    throw new ConfigError(`Could not load Google signing keys (${response.status}).`);
  }
  const data = await response.json();
  const maxAge = /max-age=(\d+)/i.exec(response.headers.get("cache-control") || "");
  jwksCache = {
    keys: data.keys || {},
    expiresAt: now + (maxAge ? Number(maxAge[1]) : 3600) * 1000,
  };
  return jwksCache.keys;
}

export async function verifyIdToken(env, token) {
  const projectId = resolveProjectId(env);
  const parts = String(token || "").split(".");
  if (parts.length !== 3) throw new AuthError("Invalid token.");
  const [headerPart, payloadPart, signaturePart] = parts;
  let header;
  let payload;
  try {
    header = JSON.parse(decoder.decode(base64ToBytes(headerPart)));
    payload = JSON.parse(decoder.decode(base64ToBytes(payloadPart)));
  } catch {
    throw new AuthError("Invalid token.");
  }
  if (header?.alg !== "RS256" || !header.kid) throw new AuthError("Invalid token.");

  const keys = await fetchJwks();
  const jwk = keys[header.kid];
  if (!jwk) throw new AuthError("Unknown signing key.");

  let key = verifiedKeys.get(header.kid);
  if (!key) {
    const publicJwk = { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: "RS256", ext: true };
    key = await crypto.subtle.importKey(
      "jwk",
      publicJwk,
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["verify"]
    );
    verifiedKeys.set(header.kid, key);
  }

  const valid = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    key,
    base64ToBytes(signaturePart),
    encoder.encode(`${headerPart}.${payloadPart}`)
  );
  if (!valid) throw new AuthError("Invalid token signature.");

  const now = Math.floor(Date.now() / 1000);
  if (payload?.aud !== projectId) throw new AuthError("Invalid token audience.");
  if (payload?.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new AuthError("Invalid token issuer.");
  }
  if (typeof payload?.sub !== "string" || !payload.sub) {
    throw new AuthError("Invalid token subject.");
  }
  if (!(Number(payload.exp) > now) || Number(payload.iat) > now + 60) {
    throw new AuthError("Expired token.");
  }
  return { uid: payload.sub, claims: payload };
}
