// backend/server.cjs
const path = require("node:path");
const fs = require("node:fs");
const { createHash, timingSafeEqual } = require("node:crypto");
const express = require("express");
const dotenv = require("dotenv");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const {
  applicationDefault,
  getApps,
  initializeApp,
} = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { FieldValue, getFirestore } = require("firebase-admin/firestore");
const aiCore = require("./ai/core.cjs");
const { historicalEta, errorMetrics } = require("./ai/evaluation.cjs");
const rideSecurity = require("./ride-security.cjs");
const liveShare = require("./live-share.cjs");
const { parseCommandWithLlm } = require("./ai/llm.cjs");
const { loadDispatcherData, loadEtaHistory, persistInsights, logAiCommand } = require("./ai/store.cjs");

dotenv.config({ path: path.join(__dirname, ".env") });

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const DIST_DIR = path.resolve(__dirname, "../dist");
const DEFAULT_CENTER = [17.6599, 75.9064];
const PARKING_CACHE_TTL_MS = 5 * 60 * 1000;
const AI_CACHE_TTL_MS = 60 * 1000;
const parkingCache = new Map();
const aiCache = { data: null, storedAt: 0 };

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function getAdminServices() {
  if (getApps().length === 0) {
    initializeApp({
      credential: applicationDefault(),
      projectId: process.env.FIREBASE_PROJECT_ID || undefined,
    });
  }

  return {
    auth: getAuth(),
    firestore: getFirestore(),
  };
}

function looksLikeCredentialError(error) {
  const code = String(error?.code || "");
  const message = String(error?.message || "");
  return (
    code.startsWith("app/") ||
    code === "ENOENT" ||
    /default credentials|could not load|credential|project id/i.test(message)
  );
}

function demoAiResponse(now = new Date()) {
  const raw = aiCore.buildSimulationData("normal", now);
  return aiCore.buildDemandResponse(raw, { now, source: "demo" });
}

async function loadAiSnapshot(force = false) {
  if (!force && aiCache.data && Date.now() - aiCache.storedAt < AI_CACHE_TTL_MS) {
    return aiCache.data;
  }

  const now = new Date();
  let raw = null;
  try {
    const { firestore } = getAdminServices();
    raw = await loadDispatcherData(firestore);
  } catch (error) {
    if (!looksLikeCredentialError(error)) {
      console.warn(`AI snapshot unavailable: ${error.message}`);
    }
  }

  const hasLiveData =
    raw &&
    (raw.routes.length ||
      raw.rideRequests.length ||
      raw.trafficUpdates.length ||
      raw.parkingRecords.length);

  let response;
  if (hasLiveData) {
    response = aiCore.buildDemandResponse(raw, { now, source: "live" });
    try {
      const { firestore } = getAdminServices();
      await persistInsights(firestore, response.insights, response.generatedAt);
    } catch (error) {
      console.warn(`AI insights could not be cached: ${error.message}`);
    }
  } else {
    response = demoAiResponse(now);
  }

  aiCache.data = response;
  aiCache.storedAt = Date.now();
  return response;
}

async function requireFirebaseAuth(req, res, next) {
  const authorization = req.get("authorization") || "";
  const match = /^Bearer\s+(.+)$/i.exec(authorization);
  if (!match) {
    return res.status(401).json({ error: "Authentication required." });
  }

  try {
    const { auth } = getAdminServices();
    req.user = await auth.verifyIdToken(match[1]);
    return next();
  } catch (error) {
    if (looksLikeCredentialError(error)) {
      return res.status(503).json({ error: "Authentication service unavailable." });
    }
    return res.status(401).json({ error: "Invalid or expired token." });
  }
}

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

const parkingLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 15,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 45,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

app.disable("x-powered-by");
app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
app.use(express.json({ limit: "16kb" }));
app.locals.parkingCache = parkingCache;

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "speedo-api" });
});

app.get("/api/parking", parkingLimiter, async (_req, res) => {
  const cacheKey = "solapur-parking";
  const cached = parkingCache.get(cacheKey);
  if (cached && Date.now() - cached.storedAt < PARKING_CACHE_TTL_MS) {
    return res.json(cached.data);
  }

  const query = `
    [out:json][timeout:25];
    node["amenity"="parking"]
    (around:3000, ${DEFAULT_CENTER[0]}, ${DEFAULT_CENTER[1]});
    out body;
  `;
  const body = `data=${encodeURIComponent(query)}`;
  const endpoints = (process.env.OVERPASS_ENDPOINTS ||
    "https://overpass.kumi.systems/api/interpreter,https://overpass-api.de/api/interpreter")
    .split(",")
    .map((endpoint) => endpoint.trim())
    .filter(Boolean);

  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
        signal: AbortSignal.timeout(20000),
      });

      if (!response.ok) continue;
      const data = JSON.parse(await response.text());
      if (!data || !Array.isArray(data.elements)) continue;

      parkingCache.set(cacheKey, { data, storedAt: Date.now() });
      return res.json(data);
    } catch (error) {
      console.warn(`Overpass endpoint failed: ${endpoint}: ${error.message}`);
    }
  }

  return res.status(502).json({ error: "Parking data is temporarily unavailable." });
});

app.post(
  "/api/speedo-ai-text",
  apiLimiter,
  requireFirebaseAuth,
  async (req, res) => {
    const message = req.body?.message;
    if (typeof message !== "string" || !message.trim() || message.length > 1000) {
      return res.status(400).json({ error: "A message of at most 1000 characters is required." });
    }
    if (!process.env.RETELL_API_KEY || !process.env.RETELL_LLM_ID) {
      return res.status(503).json({ error: "Speedo AI is not configured." });
    }

    try {
      const retellResponse = await fetch("https://api.retell.ai/v1/llm/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.RETELL_API_KEY}`,
        },
        body: JSON.stringify({
          llm_id: process.env.RETELL_LLM_ID,
          messages: [{ role: "user", content: message.trim() }],
        }),
        signal: AbortSignal.timeout(15000),
      });

      if (!retellResponse.ok) {
        return res.status(502).json({ error: "Speedo AI is temporarily unavailable." });
      }

      const data = await retellResponse.json();
      const reply =
        data?.choices?.[0]?.message?.content ||
        data?.reply ||
        "I could not answer that.";

      return res.json({ reply: String(reply).slice(0, 4000) });
    } catch (error) {
      console.error(`Retell request failed: ${error.message}`);
      return res.status(502).json({ error: "Speedo AI is temporarily unavailable." });
    }
  }
);

app.post(
  "/api/ratings",
  apiLimiter,
  requireFirebaseAuth,
  async (req, res) => {
    const { requestId, rating } = req.body || {};
    const passengerId = req.user?.uid;
    const numericRating = Number(rating);

    if (
      typeof requestId !== "string" ||
      !/^[A-Za-z0-9_-]{1,128}$/.test(requestId) ||
      !Number.isFinite(numericRating) ||
      numericRating < 1 ||
      numericRating > 5
    ) {
      return res.status(400).json({ error: "A valid requestId and rating from 1 to 5 are required." });
    }

    try {
      const { firestore } = getAdminServices();
      const result = await firestore.runTransaction(async (transaction) => {
        const ratingRef = firestore
          .collection("ratings")
          .doc(`${requestId}_${passengerId}`);
        const requestRef = firestore.collection("rideRequests").doc(requestId);
        const [ratingSnap, requestSnap] = await Promise.all([
          transaction.get(ratingRef),
          transaction.get(requestRef),
        ]);

        if (ratingSnap.exists) {
          throw new HttpError(409, "This ride has already been rated.");
        }
        if (!requestSnap.exists) {
          throw new HttpError(404, "Ride request not found.");
        }

        const ride = requestSnap.data();
        if (ride.passengerId !== passengerId) {
          throw new HttpError(403, "Only the passenger on this ride can rate it.");
        }
        if (ride.status !== "completed") {
          throw new HttpError(409, "Only completed rides can be rated.");
        }

        const riderId = ride.riderId;
        if (!riderId) throw new HttpError(409, "Rider information is missing.");

        const userRef = firestore.collection("users").doc(riderId);
        const profileRef = firestore.collection("riderProfiles").doc(riderId);
        const [userSnap, profileSnap] = await Promise.all([
          transaction.get(userRef),
          transaction.get(profileRef),
        ]);
        const userData = userSnap.data() || {};
        const previousAverage = Number(userData.ratingAvg || 0);
        const previousCount = Number(userData.ratingCount || 0);
        const nextCount = previousCount + 1;
        const nextAverage =
          (previousAverage * previousCount + numericRating) / nextCount;

        transaction.set(ratingRef, {
          requestId,
          passengerId,
          riderId,
          rating: numericRating,
          createdAt: FieldValue.serverTimestamp(),
        });
        transaction.update(userRef, {
          ratingAvg: nextAverage,
          ratingCount: nextCount,
          lastRatedAt: FieldValue.serverTimestamp(),
        });

        if (profileSnap.exists) {
          transaction.update(profileRef, {
            ratingAvg: nextAverage,
            ratingCount: nextCount,
          });
        } else {
          transaction.set(profileRef, {
            name: userData.name || "Rider",
            vehicleRegNo: userData.vehicleRegNo || "",
            riderVerificationStatus: userData.riderVerificationStatus || "none",
            ratingAvg: nextAverage,
            ratingCount: nextCount,
            createdAt: FieldValue.serverTimestamp(),
          });
        }

        return { riderId, ratingAvg: nextAverage, ratingCount: nextCount };
      });

      return res.json({ ok: true, ...result });
    } catch (error) {
      if (error instanceof HttpError) {
        return res.status(error.status).json({ error: error.message });
      }
      if (looksLikeCredentialError(error)) {
        return res.status(503).json({ error: "Rating service is unavailable." });
      }
      console.error(`Rating transaction failed: ${error.message}`);
      return res.status(500).json({ error: "Unable to save rating." });
    }
  }
);

// ETA uses only aggregate completed-ride durations; no passenger records leave the server.
let etaCache = { data: null, at: 0 };
let etaRefresh = null;
app.get("/api/ai/eta", aiLimiter, async (req, res) => {
  const from = String(req.query.from || ""), to = String(req.query.to || "");
  if (!aiCore.PLACES.includes(from) || !aiCore.PLACES.includes(to) || from === to) return res.status(400).json({ error: "Choose two different fixed locations." });
  try {
    if (!etaCache.data || Date.now() - etaCache.at > 60000) {
      if (!etaRefresh) {
        etaRefresh = loadEtaHistory(getAdminServices().firestore)
          .then(data => { etaCache = { data, at: Date.now() }; })
          .finally(() => { etaRefresh = null; });
      }
      await etaRefresh;
    }
    return res.json({ ...historicalEta(etaCache.data, from, to), source: "historical" });
  } catch { return res.status(503).json({ error: "Historical estimates are unavailable." }); }
});

// Explicitly synthetic fixture, not real-world accuracy or evidence of performance.
app.get("/api/ai/evaluation", aiLimiter, (_req, res) => {
  const rows = [{ actual: 4, predicted: 3 }, { actual: 2, predicted: 4 }, { actual: 7, predicted: 6 }, { actual: 5, predicted: 5 }];
  return res.json({ source: "synthetic_example", metrics: errorMetrics(rows), productionMetricsAvailable: false });
});

app.get("/api/ai/demand", aiLimiter, async (req, res) => {
  try {
    const force = req.query.refresh === "1";
    return res.json(await loadAiSnapshot(force));
  } catch (error) {
    console.error(`AI demand failed: ${error.message}`);
    return res.status(503).json({ error: "AI insights are temporarily unavailable." });
  }
});

app.get("/api/ai/simulate", aiLimiter, (req, res) => {
  const scenario = req.query.scenario === "rush" ? "rush" : "normal";
  const now = new Date();
  const raw = aiCore.buildSimulationData(scenario, now);
  return res.json(
    aiCore.buildDemandResponse(raw, { now, source: "simulation", scenario })
  );
});

app.get("/api/ai/match", aiLimiter, async (req, res) => {
  try {
    const startArea = aiCore.canonicalPlace(String(req.query.startArea || "")) || "";
    const endArea = aiCore.canonicalPlace(String(req.query.endArea || "")) || "";
    const hotspot = aiCore.canonicalPlace(String(req.query.hotspot || "")) || "";
    const timeBucket = String(req.query.timeBucket || "").slice(0, 16);
    const snapshot = await loadAiSnapshot(false);
    const demandInsight =
      snapshot.insights.find(
        (insight) =>
          insight.hotspot === hotspot &&
          (!timeBucket || insight.timeBucket === timeBucket)
      ) || null;

    let ranked = (snapshot.routeCatalog || []).filter(
      (route) =>
        (!startArea || route.startArea === startArea) &&
        (!endArea || route.endArea === endArea)
    );

    if (demandInsight) {
      ranked = ranked
        .map((route) =>
          demandInsight.hotspot === route.startArea
            ? {
                ...route,
                aiScore: route.aiScore + 8,
                aiReasons: [...route.aiReasons, "Matches a high-demand window"],
                aiExplanation: `${route.aiExplanation} · Matches a high-demand window`,
              }
            : route
        )
        .sort((a, b) => b.aiScore - a.aiScore);
    }

    return res.json({
      startArea,
      endArea,
      hotspot,
      timeBucket,
      demandInsight,
      ranked,
      generatedAt: snapshot.generatedAt,
      source: snapshot.source,
      modelVersion: snapshot.modelVersion,
    });
  } catch (error) {
    console.error(`AI match failed: ${error.message}`);
    return res.status(503).json({ error: "AI route ranking is temporarily unavailable." });
  }
});

app.post("/api/ai/command", aiLimiter, requireFirebaseAuth, async (req, res) => {
  const text = req.body?.message;
  if (typeof text !== "string" || !text.trim() || text.length > 1000) {
    return res.status(400).json({ error: "A message of at most 1000 characters is required." });
  }

  let command = aiCore.parseAiCommand(text, { source: "rules" });
  let source = "rules";

  if (process.env.RETELL_API_KEY && process.env.RETELL_LLM_ID) {
    try {
      const llmCommand = await parseCommandWithLlm({
        text,
        apiKey: process.env.RETELL_API_KEY,
        llmId: process.env.RETELL_LLM_ID,
        language: String(req.body?.language || "en"),
      });
      if (llmCommand) {
        command = { ...command, ...llmCommand, source: "llm" };
        source = "llm";
      }
    } catch (error) {
      console.warn(`AI command parser fallback: ${error.message}`);
    }
  }

  try {
    const { firestore } = getAdminServices();
    await logAiCommand(firestore, {
      userUid: req.user?.uid || "",
      intent: command.intent,
      source,
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    if (!looksLikeCredentialError(error)) {
      console.warn(`AI command audit skipped: ${error.message}`);
    }
  }

  return res.json({
    ...command,
    source,
    modelVersion: "speedo-ai-dispatcher-v2",
  });
});

// Shared service-ID sign-in for traffic police kiosks and shared terminals.
// Credentials live only in backend/.env, never in the browser bundle. A
// successful login mints a short-lived Firebase custom token for the account
// referenced by POLICE_AUTH_UID, which must already carry the "police" custom
// claim — so Firestore rules keep enforcing the role on every write.
const policeLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

function policeLoginConfigured() {
  return Boolean(
    process.env.POLICE_SERVICE_ID &&
      process.env.POLICE_PASSWORD &&
      process.env.POLICE_AUTH_UID
  );
}

// Hash both sides so the comparison leaks neither length nor content.
function timingSafeMatch(expected, actual) {
  const expectedHash = createHash("sha256").update(String(expected)).digest();
  const actualHash = createHash("sha256").update(String(actual)).digest();
  return timingSafeEqual(expectedHash, actualHash);
}

app.post("/api/police/login", policeLoginLimiter, async (req, res) => {
  const { serviceId, password } = req.body || {};
  if (
    typeof serviceId !== "string" ||
    !serviceId.trim() ||
    serviceId.length > 64 ||
    typeof password !== "string" ||
    !password ||
    password.length > 128
  ) {
    return res.status(400).json({ error: "A service ID and password are required." });
  }
  if (!policeLoginConfigured()) {
    return res.status(503).json({ error: "Police sign-in is not configured on this server." });
  }

  const idOk = timingSafeMatch(process.env.POLICE_SERVICE_ID, serviceId.trim());
  const passwordOk = timingSafeMatch(process.env.POLICE_PASSWORD, password);
  if (!idOk || !passwordOk) {
    console.warn("Police service login rejected: invalid credentials.");
    return res.status(401).json({ error: "Invalid service ID or password." });
  }

  try {
    const mint =
      req.app.locals.createPoliceCustomToken ||
      (async () => {
        const { auth } = getAdminServices();
        return auth.createCustomToken(process.env.POLICE_AUTH_UID, {
          purpose: "police-service-login",
        });
      });
    const customToken = await mint(process.env.POLICE_AUTH_UID, {
      purpose: "police-service-login",
    });
    return res.json({ customToken });
  } catch (error) {
    if (looksLikeCredentialError(error)) {
      return res.status(503).json({ error: "Police sign-in is not configured on this server." });
    }
    console.error(`Police service login failed: ${error.message}`);
    return res.status(500).json({ error: "Police sign-in failed. Try again." });
  }
});

// Ride codes are never included in ride documents or available to the rider.
const rideCodeLimiter = rateLimit({ windowMs: 60 * 1000, limit: 20, standardHeaders: "draft-7", legacyHeaders: false });
app.post("/api/rides/:id/code", rideCodeLimiter, requireFirebaseAuth, async (req, res, next) => {
  try {
    res.set("Cache-Control", "no-store");
    const result = await rideSecurity.issueCode(getAdminServices().firestore, req.user.uid, req.params.id);
    return res.status(result.error ? result.status : 200).json(result);
  } catch (error) { return next(error); }
});
app.post("/api/rides/:id/verify-code", rideCodeLimiter, requireFirebaseAuth, async (req, res, next) => {
  if (typeof req.body?.code !== "string" || !/^\d{6}$/.test(req.body.code)) return res.status(400).json({ error: "Enter a six-digit code." });
  try {
    res.set("Cache-Control", "no-store");
    const result = await rideSecurity.verifyCode(getAdminServices().firestore, FieldValue, req.user.uid, req.params.id, req.body.code);
    return res.status(result.error ? result.status : 200).json(result);
  } catch (error) { return next(error); }
});

app.post("/api/rides/:id/share", rideCodeLimiter, requireFirebaseAuth, async (req, res, next) => {
  try {
    res.set("Cache-Control", "no-store");
    const result = await liveShare.createShare(getAdminServices().firestore, req.user.uid, req.params.id);
    return result ? res.json(result) : res.status(403).json({ error: "Sharing is only available to the passenger during a ride." });
  } catch (error) { return next(error); }
});
app.post("/api/rides/:id/location", apiLimiter, requireFirebaseAuth, async (req, res, next) => {
  try {
    res.set("Cache-Control", "no-store");
    const ok = await liveShare.updateShare(getAdminServices().firestore, req.user.uid, req.params.id, req.body);
    return ok ? res.json({ ok: true }) : res.status(400).json({ error: "Location sharing is unavailable or expired." });
  } catch (error) { return next(error); }
});
app.delete("/api/rides/:id/share", rideCodeLimiter, requireFirebaseAuth, async (req, res, next) => {
  try { await liveShare.stopShare(getAdminServices().firestore, req.user.uid, req.params.id); return res.status(204).end(); }
  catch (error) { return next(error); }
});
// The secret is sent in the POST body, never in a URL or server logs.
app.post("/api/share/view", apiLimiter, async (req, res, next) => {
  try {
    res.set("Cache-Control", "no-store");
    const result = await liveShare.viewShare(getAdminServices().firestore, req.body?.token);
    return result ? res.json(result) : res.status(404).json({ error: "This share is unavailable or expired." });
  } catch (error) {
    if (looksLikeCredentialError(error)) {
      return res.status(503).json({ error: "Share service is unavailable." });
    }
    return next(error);
  }
});

app.post("/api/ai/safety", aiLimiter, (req, res) => {
  const text = req.body?.message;
  if (typeof text !== "string" || !text.trim() || text.length > 1000) {
    return res.status(400).json({ error: "A message of at most 1000 characters is required." });
  }
  return res.json({
    ...aiCore.detectSafetySignal(text),
    modelVersion: "speedo-ai-dispatcher-v2",
  });
});

if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR, { index: false, maxAge: "1h" }));
}

app.use((req, res) => {
  if (req.method === "GET" && !req.path.startsWith("/api/")) {
    const indexFile = path.join(DIST_DIR, "index.html");
    if (fs.existsSync(indexFile)) return res.sendFile(indexFile);
    return res.status(404).type("text").send("Frontend build not found. Run npm run build.");
  }
  return res.status(404).json({ error: "Not found." });
});

app.use((error, _req, res, _next) => {
  console.error(`Unhandled API error: ${error.message}`);
  res.status(500).json({ error: "Internal server error." });
});

if (require.main === module) {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Speedo API listening on port ${PORT}`);
  });
}

module.exports = { app, parkingCache };
