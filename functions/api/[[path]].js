// Cloudflare Pages Functions implementation of the Speedo /api backend.
// Mirrors backend/server.cjs endpoint-for-endpoint, using Firebase REST APIs
// (see ../_lib/google-auth.js and ../_lib/firestore.js) instead of firebase-admin.

import rideSecurity from "../../backend/ride-security.cjs";
import liveShare from "../../backend/live-share.cjs";
import aiCore from "../../backend/ai/core.cjs";
import { historicalEta, errorMetrics } from "../../backend/ai/evaluation.cjs";
import { parseCommandWithLlm } from "../../backend/ai/llm.cjs";
import {
  loadDispatcherData,
  loadEtaHistory,
  persistInsights,
  logAiCommand,
} from "../../backend/ai/store.cjs";
import parkingData from "../../shared/parking.json";
import { ConfigError, createCustomToken, verifyIdToken } from "../_lib/google-auth.js";
import { FieldValue, getFirestore } from "../_lib/firestore.js";

const DEFAULT_CENTER = [17.6599, 75.9064];
const PARKING_CACHE_TTL_MS = 5 * 60 * 1000;
const AI_CACHE_TTL_MS = 60 * 1000;
const PARKING_RADIUS_MIN_M = 500;
const PARKING_RADIUS_MAX_M = 20000;
const PARKING_RADIUS_DEFAULT_M = 3000;
const SOLAPUR_CATALOG_RANGE_M = 40000;
const MAX_BODY_BYTES = 16384;

const parkingCache = new Map();
const aiCache = { data: null, storedAt: 0 };

const parkingCatalog = Array.isArray(parkingData?.SOLAPUR_PARKING)
  ? parkingData.SOLAPUR_PARKING
  : [];

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers },
  });
}

const NO_STORE = { "Cache-Control": "no-store" };

function looksLikeCredentialError(error) {
  const code = String(error?.code || "");
  const message = String(error?.message || "");
  return (
    error instanceof ConfigError ||
    code.startsWith("app/") ||
    code === "ENOENT" ||
    /default credentials|could not load|credential|project id/i.test(message)
  );
}

// Best-effort in-memory rate limiting per isolate, mirroring server.cjs limits.
const rateBuckets = new Map();

function allowRequest(request, bucket, limit, windowMs) {
  const ip = request.headers.get("cf-connecting-ip") || "local";
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || now - entry.start >= windowMs) {
    if (rateBuckets.size > 2000) {
      for (const [bucketKey, bucketEntry] of rateBuckets) {
        if (now - bucketEntry.start >= 15 * 60 * 1000) rateBuckets.delete(bucketKey);
      }
    }
    rateBuckets.set(key, { start: now, count: 1 });
    return true;
  }
  entry.count += 1;
  return entry.count <= limit;
}

function rateLimited() {
  return json({ error: "Too many requests. Please try again later." }, 429);
}

async function readJson(request) {
  if (request.method === "GET" || request.method === "HEAD") return {};
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) throw new HttpError(413, "Request body too large.");
  if (!text) return {};
  try {
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    throw new HttpError(400, "Invalid JSON body.");
  }
}

async function authUser(request, env) {
  const authorization = request.headers.get("authorization") || "";
  const match = /^Bearer\s+(.+)$/i.exec(authorization);
  if (!match) throw new HttpError(401, "Authentication required.");
  try {
    return await verifyIdToken(env, match[1]);
  } catch (error) {
    if (looksLikeCredentialError(error)) {
      throw new HttpError(503, "Authentication service unavailable.");
    }
    throw new HttpError(401, "Invalid or expired token.");
  }
}

// Hash both sides so the comparison leaks neither length nor content.
async function timingSafeMatch(expected, actual) {
  const encoder = new TextEncoder();
  const [left, right] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(String(expected))),
    crypto.subtle.digest("SHA-256", encoder.encode(String(actual))),
  ]);
  const a = new Uint8Array(left);
  const b = new Uint8Array(right);
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0;
}

function isValidPoliceId(value) {
  return /^[A-Za-z0-9][A-Za-z0-9 ./_-]{2,63}$/.test(value);
}

function haversineMeters(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function catalogElementsNear(lat, lon, radiusMeters) {
  if (haversineMeters(lat, lon, DEFAULT_CENTER[0], DEFAULT_CENTER[1]) > SOLAPUR_CATALOG_RANGE_M) {
    return [];
  }
  return parkingCatalog
    .filter((lot) => haversineMeters(lat, lon, lot.lat, lot.lon) <= radiusMeters)
    .map((lot) => {
      const tags = {
        name: lot.name,
        amenity: "parking",
        "speedo:parkingId": lot.id,
        "speedo:area": lot.area,
        "speedo:totalSlots": String(lot.totalSlots || 6),
      };
      if (lot.access) tags.access = lot.access;
      if (lot.parking) tags.parking = lot.parking;
      if (lot.capacity) tags.capacity = String(lot.capacity);
      return {
        id: `speedo-${lot.id}`,
        lat: lot.lat,
        lon: lot.lon,
        source: "catalog",
        tags,
      };
    });
}

function mergeParkingElements(osmElements, catalogElements) {
  const osmNames = new Set(
    osmElements
      .map((element) => String(element.tags?.name || "").trim().toLowerCase())
      .filter(Boolean)
  );
  const merged = [...osmElements];
  for (const spot of catalogElements) {
    const name = String(spot.tags?.name || "").trim().toLowerCase();
    if (name && osmNames.has(name)) continue;
    merged.push(spot);
  }
  return merged;
}

async function handleParkingGet(url, env) {
  const hasLat = url.searchParams.has("lat") && url.searchParams.get("lat") !== "";
  const hasLon = url.searchParams.has("lon") && url.searchParams.get("lon") !== "";
  let center = DEFAULT_CENTER;
  let radius = PARKING_RADIUS_DEFAULT_M;
  let customLocation = false;

  if (hasLat || hasLon) {
    const lat = Number(url.searchParams.get("lat"));
    const lon = Number(url.searchParams.get("lon"));
    if (
      !hasLat ||
      !hasLon ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      Math.abs(lat) > 90 ||
      Math.abs(lon) > 180
    ) {
      return json({ error: "Valid lat and lon are required." }, 400);
    }
    center = [lat, lon];
    customLocation = true;
  }

  if (url.searchParams.has("radius") && url.searchParams.get("radius") !== "") {
    const requestedRadius = Number(url.searchParams.get("radius"));
    if (Number.isFinite(requestedRadius)) {
      radius = Math.min(
        PARKING_RADIUS_MAX_M,
        Math.max(PARKING_RADIUS_MIN_M, Math.round(requestedRadius))
      );
    }
  }

  const cacheKey = customLocation
    ? `parking:${center[0].toFixed(3)}:${center[1].toFixed(3)}:${radius}`
    : "solapur-parking";
  const cached = parkingCache.get(cacheKey);
  if (cached && Date.now() - cached.storedAt < PARKING_CACHE_TTL_MS) {
    return json(cached.data);
  }

  const catalogElements = catalogElementsNear(center[0], center[1], radius);
  const query = `
    [out:json][timeout:25];
    nwr["amenity"="parking"]
    (around:${radius}, ${center[0]}, ${center[1]});
    out center;
  `;
  const body = `data=${encodeURIComponent(query)}`;
  const endpoints = (env.OVERPASS_ENDPOINTS ||
    "https://overpass-api.de/api/interpreter,https://overpass.kumi.systems/api/interpreter")
    .split(",")
    .map((endpoint) => endpoint.trim())
    .filter(Boolean);

  for (const endpoint of endpoints) {
    try {
      // Overpass mirrors reject bare fetch requests (no User-Agent / Accept) with 406.
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
          "User-Agent": "Speedo/1.0 (Solapur parking lookup)",
        },
        body,
        signal: AbortSignal.timeout(8000),
      });

      if (!response.ok) continue;
      const data = JSON.parse(await response.text());
      if (!data || !Array.isArray(data.elements)) continue;

      const osmElements = data.elements
        .map((element) =>
          element.lat != null && element.lon != null
            ? element
            : { ...element, lat: element.center?.lat, lon: element.center?.lon }
        )
        .filter((element) => element.lat != null && element.lon != null);
      const payload = { ...data, elements: mergeParkingElements(osmElements, catalogElements) };
      parkingCache.set(cacheKey, { data: payload, storedAt: Date.now() });
      return json(payload);
    } catch (error) {
      console.warn(`Overpass endpoint failed: ${endpoint}: ${error.message}`);
    }
  }

  if (catalogElements.length > 0) {
    // Overpass is unreachable, but curated city parking keeps the map usable.
    const payload = {
      elements: catalogElements,
      partial: true,
      source: "catalog",
    };
    parkingCache.set(cacheKey, { data: payload, storedAt: Date.now() });
    return json(payload);
  }

  return json({ error: "Parking data is temporarily unavailable." }, 502);
}

function parkingNameFromId(parkingId) {
  return (
    String(parkingId)
      .split("-")
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ") || "Parking"
  );
}

async function handleParkingPrepare(request, env, parkingId) {
  await authUser(request, env);
  if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(parkingId)) {
    return json({ error: "Invalid parking id." }, 400);
  }
  const body = await readJson(request);
  const requestedName = typeof body?.name === "string" ? body.name.trim().slice(0, 120) : "";
  const name = requestedName || parkingNameFromId(parkingId);
  const requestedSlots = Number(body?.totalSlots);
  const totalSlots = Number.isInteger(requestedSlots)
    ? Math.min(Math.max(requestedSlots, 1), 24)
    : 6;

  try {
    const firestore = getFirestore(env);
    const lotRef = firestore.collection("parkingLots").doc(parkingId);
    const slotRefs = Array.from({ length: totalSlots }, (_, index) =>
      firestore.collection("slots").doc(`${parkingId}_A${index + 1}`)
    );

    const result = await firestore.runTransaction(async (transaction) => {
      const lotSnap = await transaction.get(lotRef);
      const slotSnaps = await transaction.getAll(...slotRefs);
      const now = FieldValue.serverTimestamp();
      let createdLot = false;
      let createdSlots = 0;
      let lotName = name;

      if (!lotSnap.exists) {
        transaction.set(lotRef, { parkingId, name, totalSlots, createdAt: now, updatedAt: now });
        createdLot = true;
      } else {
        lotName = lotSnap.data().name || name;
      }

      slotSnaps.forEach((snap, index) => {
        if (snap.exists) return;
        transaction.set(slotRefs[index], {
          parkingId,
          slotNumber: `A${index + 1}`,
          status: "vacant",
          currentVehicleId: "",
          createdAt: now,
          updatedAt: now,
        });
        createdSlots += 1;
      });

      return { createdLot, createdSlots, lotName };
    });

    return json({
      parkingId,
      name: result.lotName,
      totalSlots,
      createdLot: result.createdLot,
      createdSlots: result.createdSlots,
    });
  } catch (error) {
    if (looksLikeCredentialError(error)) {
      return json({ error: "Parking service is unavailable." }, 503);
    }
    console.error(`Parking lot prepare failed: ${error.message}`);
    return json({ error: "Unable to prepare parking lot." }, 500);
  }
}

async function handleSpeedoAiText(request, env) {
  await authUser(request, env);
  const body = await readJson(request);
  const message = body?.message;
  if (typeof message !== "string" || !message.trim() || message.length > 1000) {
    return json({ error: "A message of at most 1000 characters is required." }, 400);
  }
  if (!env.RETELL_API_KEY || !env.RETELL_LLM_ID) {
    return json({ error: "Speedo AI is not configured." }, 503);
  }

  try {
    const retellResponse = await fetch("https://api.retell.ai/v1/llm/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.RETELL_API_KEY}`,
      },
      body: JSON.stringify({
        llm_id: env.RETELL_LLM_ID,
        messages: [{ role: "user", content: message.trim() }],
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!retellResponse.ok) {
      return json({ error: "Speedo AI is temporarily unavailable." }, 502);
    }

    const data = await retellResponse.json();
    const reply =
      data?.choices?.[0]?.message?.content ||
      data?.reply ||
      "I could not answer that.";

    return json({ reply: String(reply).slice(0, 4000) });
  } catch (error) {
    console.error(`Retell request failed: ${error.message}`);
    return json({ error: "Speedo AI is temporarily unavailable." }, 502);
  }
}

async function handleRatings(request, env) {
  const user = await authUser(request, env);
  const body = await readJson(request);
  const { requestId, rating } = body || {};
  const passengerId = user?.uid;
  const numericRating = Number(rating);

  if (
    typeof requestId !== "string" ||
    !/^[A-Za-z0-9_-]{1,128}$/.test(requestId) ||
    !Number.isFinite(numericRating) ||
    numericRating < 1 ||
    numericRating > 5
  ) {
    return json({ error: "A valid requestId and rating from 1 to 5 are required." }, 400);
  }

  try {
    const firestore = getFirestore(env);
    const result = await firestore.runTransaction(async (transaction) => {
      const ratingRef = firestore.collection("ratings").doc(`${requestId}_${passengerId}`);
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
      const nextAverage = (previousAverage * previousCount + numericRating) / nextCount;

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

    return json({ ok: true, ...result });
  } catch (error) {
    if (error instanceof HttpError) {
      return json({ error: error.message }, error.status);
    }
    if (looksLikeCredentialError(error)) {
      return json({ error: "Rating service is unavailable." }, 503);
    }
    console.error(`Rating transaction failed: ${error.message}`);
    return json({ error: "Unable to save rating." }, 500);
  }
}

function demoAiResponse(now = new Date()) {
  const raw = aiCore.buildSimulationData("normal", now);
  return aiCore.buildDemandResponse(raw, { now, source: "demo" });
}

async function loadAiSnapshot(env, force = false) {
  if (!force && aiCache.data && Date.now() - aiCache.storedAt < AI_CACHE_TTL_MS) {
    return aiCache.data;
  }

  const now = new Date();
  let raw = null;
  try {
    raw = await loadDispatcherData(getFirestore(env));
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
      await persistInsights(getFirestore(env), response.insights, response.generatedAt);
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

let etaCache = { data: null, at: 0 };
let etaRefresh = null;

async function handleEta(url, env) {
  const from = String(url.searchParams.get("from") || "");
  const to = String(url.searchParams.get("to") || "");
  if (!aiCore.PLACES.includes(from) || !aiCore.PLACES.includes(to) || from === to) {
    return json({ error: "Choose two different fixed locations." }, 400);
  }
  try {
    if (!etaCache.data || Date.now() - etaCache.at > 60000) {
      if (!etaRefresh) {
        etaRefresh = loadEtaHistory(getFirestore(env))
          .then((data) => {
            etaCache = { data, at: Date.now() };
          })
          .finally(() => {
            etaRefresh = null;
          });
      }
      await etaRefresh;
    }
    return json({ ...historicalEta(etaCache.data, from, to), source: "historical" });
  } catch {
    return json({ error: "Historical estimates are unavailable." }, 503);
  }
}

async function handleDemand(url, env) {
  try {
    const force = url.searchParams.get("refresh") === "1";
    return json(await loadAiSnapshot(env, force));
  } catch (error) {
    console.error(`AI demand failed: ${error.message}`);
    return json({ error: "AI insights are temporarily unavailable." }, 503);
  }
}

async function handleMatch(url, env) {
  try {
    const startArea = aiCore.canonicalPlace(String(url.searchParams.get("startArea") || "")) || "";
    const endArea = aiCore.canonicalPlace(String(url.searchParams.get("endArea") || "")) || "";
    const hotspot = aiCore.canonicalPlace(String(url.searchParams.get("hotspot") || "")) || "";
    const timeBucket = String(url.searchParams.get("timeBucket") || "").slice(0, 16);
    const snapshot = await loadAiSnapshot(env, false);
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

    return json({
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
    return json({ error: "AI route ranking is temporarily unavailable." }, 503);
  }
}

async function handleAiCommand(request, env) {
  const user = await authUser(request, env);
  const body = await readJson(request);
  const text = body?.message;
  if (typeof text !== "string" || !text.trim() || text.length > 1000) {
    return json({ error: "A message of at most 1000 characters is required." }, 400);
  }

  let command = aiCore.parseAiCommand(text, { source: "rules" });
  let source = "rules";

  if (env.RETELL_API_KEY && env.RETELL_LLM_ID) {
    try {
      const llmCommand = await parseCommandWithLlm({
        text,
        apiKey: env.RETELL_API_KEY,
        llmId: env.RETELL_LLM_ID,
        language: String(body?.language || "en"),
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
    await logAiCommand(getFirestore(env), {
      userUid: user?.uid || "",
      intent: command.intent,
      source,
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    if (!looksLikeCredentialError(error)) {
      console.warn(`AI command audit skipped: ${error.message}`);
    }
  }

  return json({
    ...command,
    source,
    modelVersion: "speedo-ai-dispatcher-v2",
  });
}

async function handlePoliceLogin(request, env) {
  const body = await readJson(request);
  const { policeId, password } = body || {};
  if (
    typeof policeId !== "string" ||
    !policeId.trim() ||
    !isValidPoliceId(policeId.trim()) ||
    typeof password !== "string" ||
    !password ||
    password.length > 128
  ) {
    return json({ error: "A police ID and password are required." }, 400);
  }
  if (!env.POLICE_PASSWORD || !env.POLICE_AUTH_UID) {
    return json({ error: "Police sign-in is not configured on this server." }, 503);
  }

  if (!(await timingSafeMatch(env.POLICE_PASSWORD, password))) {
    console.warn(`Police login rejected for ID ${policeId.trim()}.`);
    return json({ error: "Invalid police ID or password." }, 401);
  }

  try {
    // The entered ID rides on the token for audit visibility; the police
    // claim itself comes from the pre-authorized POLICE_AUTH_UID account.
    const customToken = await createCustomToken(env, env.POLICE_AUTH_UID, {
      purpose: "police-service-login",
      policeId: policeId.trim(),
    });
    return json({ customToken, policeId: policeId.trim() });
  } catch (error) {
    if (looksLikeCredentialError(error)) {
      return json({ error: "Police sign-in is not configured on this server." }, 503);
    }
    console.error(`Police service login failed: ${error.message}`);
    return json({ error: "Police sign-in failed. Try again." }, 500);
  }
}

async function handleRideAction(request, env, rideId, action) {
  const method = request.method;
  const rideCodeLimiter = () =>
    allowRequest(request, "ridecode", 20, 60 * 1000)
      ? null
      : rateLimited();
  const apiLimiter = () =>
    allowRequest(request, "api", 30, 60 * 1000) ? null : rateLimited();

  if (action === "code" && method === "POST") {
    const limited = rideCodeLimiter();
    if (limited) return limited;
    const user = await authUser(request, env);
    try {
      const result = await rideSecurity.issueCode(getFirestore(env), user.uid, rideId);
      return json(result, result.error ? result.status : 200, NO_STORE);
    } catch (error) {
      if (looksLikeCredentialError(error)) {
        return json({ error: "Ride service is unavailable." }, 503, NO_STORE);
      }
      console.error(`Ride code issue failed: ${error.message}`);
      return json({ error: "Unable to issue ride code." }, 500, NO_STORE);
    }
  }

  if (action === "verify-code" && method === "POST") {
    const limited = rideCodeLimiter();
    if (limited) return limited;
    const user = await authUser(request, env);
    const body = await readJson(request);
    if (typeof body?.code !== "string" || !/^\d{6}$/.test(body.code)) {
      return json({ error: "Enter a six-digit code." }, 400, NO_STORE);
    }
    try {
      const result = await rideSecurity.verifyCode(
        getFirestore(env),
        FieldValue,
        user.uid,
        rideId,
        body.code
      );
      return json(result, result.error ? result.status : 200, NO_STORE);
    } catch (error) {
      if (looksLikeCredentialError(error)) {
        return json({ error: "Ride service is unavailable." }, 503, NO_STORE);
      }
      console.error(`Ride code verify failed: ${error.message}`);
      return json({ error: "Unable to verify ride code." }, 500, NO_STORE);
    }
  }

  if (action === "share" && method === "POST") {
    const limited = rideCodeLimiter();
    if (limited) return limited;
    const user = await authUser(request, env);
    try {
      const result = await liveShare.createShare(getFirestore(env), user.uid, rideId);
      return result
        ? json(result, 200, NO_STORE)
        : json(
            { error: "Sharing is only available to the passenger during a ride." },
            403,
            NO_STORE
          );
    } catch (error) {
      if (looksLikeCredentialError(error)) {
        return json({ error: "Share service is unavailable." }, 503, NO_STORE);
      }
      console.error(`Share creation failed: ${error.message}`);
      return json({ error: "Unable to start sharing." }, 500, NO_STORE);
    }
  }

  if (action === "location" && method === "POST") {
    const limited = apiLimiter();
    if (limited) return limited;
    const user = await authUser(request, env);
    const body = await readJson(request);
    try {
      const ok = await liveShare.updateShare(getFirestore(env), user.uid, rideId, body);
      return ok
        ? json({ ok: true }, 200, NO_STORE)
        : json({ error: "Location sharing is unavailable or expired." }, 400, NO_STORE);
    } catch (error) {
      if (looksLikeCredentialError(error)) {
        return json({ error: "Share service is unavailable." }, 503, NO_STORE);
      }
      console.error(`Share update failed: ${error.message}`);
      return json({ error: "Unable to update share." }, 500, NO_STORE);
    }
  }

  if (action === "share" && method === "DELETE") {
    const limited = rideCodeLimiter();
    if (limited) return limited;
    const user = await authUser(request, env);
    try {
      await liveShare.stopShare(getFirestore(env), user.uid, rideId);
      return new Response(null, { status: 204 });
    } catch (error) {
      if (looksLikeCredentialError(error)) {
        return json({ error: "Share service is unavailable." }, 503, NO_STORE);
      }
      console.error(`Share stop failed: ${error.message}`);
      return json({ error: "Unable to stop sharing." }, 500, NO_STORE);
    }
  }

  return null;
}

async function handleShareView(request, env) {
  const body = await readJson(request);
  try {
    const result = await liveShare.viewShare(getFirestore(env), body?.token);
    return result
      ? json(result, 200, NO_STORE)
      : json({ error: "This share is unavailable or expired." }, 404, NO_STORE);
  } catch (error) {
    if (looksLikeCredentialError(error)) {
      return json({ error: "Share service is unavailable." }, 503, NO_STORE);
    }
    console.error(`Share view failed: ${error.message}`);
    return json({ error: "Unable to load share." }, 500, NO_STORE);
  }
}

async function route(request, env, url) {
  const path = url.pathname;
  const method = request.method;

  if (path === "/api/health" && method === "GET") {
    return json({ ok: true, service: "speedo-api" });
  }

  if (path === "/api/parking" && method === "GET") {
    if (!allowRequest(request, "parking", 15, 60 * 1000)) return rateLimited();
    return handleParkingGet(url, env);
  }

  const prepareMatch = /^\/api\/parking\/lots\/([^/]+)\/prepare$/.exec(path);
  if (prepareMatch && method === "POST") {
    if (!allowRequest(request, "api", 30, 60 * 1000)) return rateLimited();
    return handleParkingPrepare(request, env, decodeURIComponent(prepareMatch[1]));
  }

  if (path === "/api/speedo-ai-text" && method === "POST") {
    if (!allowRequest(request, "api", 30, 60 * 1000)) return rateLimited();
    return handleSpeedoAiText(request, env);
  }

  if (path === "/api/ratings" && method === "POST") {
    if (!allowRequest(request, "api", 30, 60 * 1000)) return rateLimited();
    return handleRatings(request, env);
  }

  if (path === "/api/ai/eta" && method === "GET") {
    if (!allowRequest(request, "ai", 45, 60 * 1000)) return rateLimited();
    return handleEta(url, env);
  }

  if (path === "/api/ai/evaluation" && method === "GET") {
    if (!allowRequest(request, "ai", 45, 60 * 1000)) return rateLimited();
    const rows = [
      { actual: 4, predicted: 3 },
      { actual: 2, predicted: 4 },
      { actual: 7, predicted: 6 },
      { actual: 5, predicted: 5 },
    ];
    return json({ source: "synthetic_example", metrics: errorMetrics(rows), productionMetricsAvailable: false });
  }

  if (path === "/api/ai/demand" && method === "GET") {
    if (!allowRequest(request, "ai", 45, 60 * 1000)) return rateLimited();
    return handleDemand(url, env);
  }

  if (path === "/api/ai/simulate" && method === "GET") {
    if (!allowRequest(request, "ai", 45, 60 * 1000)) return rateLimited();
    const scenario = url.searchParams.get("scenario") === "rush" ? "rush" : "normal";
    const now = new Date();
    const raw = aiCore.buildSimulationData(scenario, now);
    return json(aiCore.buildDemandResponse(raw, { now, source: "simulation", scenario }));
  }

  if (path === "/api/ai/match" && method === "GET") {
    if (!allowRequest(request, "ai", 45, 60 * 1000)) return rateLimited();
    return handleMatch(url, env);
  }

  if (path === "/api/ai/command" && method === "POST") {
    if (!allowRequest(request, "ai", 45, 60 * 1000)) return rateLimited();
    return handleAiCommand(request, env);
  }

  if (path === "/api/ai/safety" && method === "POST") {
    if (!allowRequest(request, "ai", 45, 60 * 1000)) return rateLimited();
    const body = await readJson(request);
    const text = body?.message;
    if (typeof text !== "string" || !text.trim() || text.length > 1000) {
      return json({ error: "A message of at most 1000 characters is required." }, 400);
    }
    return json({
      ...aiCore.detectSafetySignal(text),
      modelVersion: "speedo-ai-dispatcher-v2",
    });
  }

  if (path === "/api/police/login" && method === "POST") {
    if (!allowRequest(request, "police", 10, 15 * 60 * 1000)) return rateLimited();
    return handlePoliceLogin(request, env);
  }

  const rideMatch = /^\/api\/rides\/([^/]+)\/(code|verify-code|share|location)$/.exec(path);
  if (rideMatch) {
    return handleRideAction(request, env, decodeURIComponent(rideMatch[1]), rideMatch[2]);
  }

  if (path === "/api/share/view" && method === "POST") {
    if (!allowRequest(request, "api", 30, 60 * 1000)) return rateLimited();
    return handleShareView(request, env);
  }

  return null;
}

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  try {
    const response = await route(request, env, url);
    return response || json({ error: "Not found." }, 404);
  } catch (error) {
    if (error instanceof HttpError) {
      return json({ error: error.message }, error.status);
    }
    console.error(`Unhandled API error: ${error?.message || error}`);
    return json({ error: "Internal server error." }, 500);
  }
}
