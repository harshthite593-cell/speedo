// Pure, dependency-free logic for the Speedo AI Dispatcher.
// No Firebase, network, or LLM calls happen in this module.

const { PLACES, TRAFFIC_HOTSPOTS } = require("../../shared/places.json");

const PLACE_ALIASES = {
  satrasta: "Saat Rasta",
  satrastha: "Saat Rasta",
  "sat rasta": "Saat Rasta",
  "saat rasta": "Saat Rasta",
  "sath rasta": "Saat Rasta",
  "7 rasta": "Saat Rasta",
  "shivaji chowk": "Shivaji Chowk",
  "central bus stand shivaji chowk": "Central Bus Stand Shivaji Chowk",
  "central bus stand": "Central Bus Stand Shivaji Chowk",
  "bus stand": "Central Bus Stand Shivaji Chowk",
  "railway station": "Solapur Railway Station",
  "solapur railway station": "Solapur Railway Station",
  "solapur station": "Solapur Railway Station",
  station: "Solapur Railway Station",
  "market yard": "Market Yard Chowk",
  "market yard chowk": "Market Yard Chowk",
  "siddheshwar temple": "Siddheshwar Temple and Lake",
  "hotgi road": "Hotgi Road",
  "vijapur road": "Vijapur Road",
};

const AFFIRMATIVE_WORDS = [
  "yes", "yeah", "yep", "yup", "sure", "ok", "okay", "confirm",
  "book it", "book", "haan", "han", "हो", "होय", "हां",
  "ठीक", "नक्की", "बुक", "हाँ",
];

const NEGATIVE_WORDS = [
  "no", "nope", "nah", "cancel", "dont", "do not", "नाही",
  "नहीं", "मत", "रद्द", "ना",
];

const SAFETY_KEYWORDS = [
  "emergency", "accident", "help", "bachao", "call police",
  "बचाओ", "मदत", "मदद", "दुर्घटना", "पोलिस बोलवा", "पुलिस बुलाओ",
];

const HIGH_SEVERITY_KEYWORDS = [
  "emergency", "accident", "bachao", "call police",
  "बचाओ", "दुर्घटना", "पोलिस बोलवा", "पुलिस बुलाओ",
];

function toDate(value) {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value.toDate === "function") {
    const date = value.toDate();
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function normalizeText(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsWord(text, word) {
  if (/^[a-z]/i.test(word)) {
    return new RegExp(`\\b${escapeRegExp(word)}\\b`, "i").test(text);
  }
  return text.includes(word);
}

function canonicalPlace(value) {
  const normalized = normalizeText(value);
  if (!normalized) return null;

  const exact = PLACES.find((place) => normalizeText(place) === normalized);
  if (exact) return exact;

  const aliases = Object.entries(PLACE_ALIASES).sort(([a], [b]) => b.length - a.length);
  for (const [alias, place] of aliases) {
    if (containsWord(normalized, alias) || normalized.includes(alias)) return place;
  }

  const containing = PLACES.find((place) => {
    const candidate = normalizeText(place);
    return normalized.length >= 4 && (normalized.includes(candidate) || candidate.includes(normalized));
  });
  if (containing) return containing;

  const candidateTokens = new Set(normalized.split(" ").filter((token) => token.length > 2));
  let bestPlace = null;
  let bestScore = 0;
  for (const place of PLACES) {
    const tokens = new Set(normalizeText(place).split(" ").filter((token) => token.length > 2));
    const overlap = [...candidateTokens].filter((token) => tokens.has(token)).length;
    const score = overlap / Math.max(tokens.size, 1);
    if (score > bestScore) {
      bestScore = score;
      bestPlace = place;
    }
  }
  return bestScore >= 0.6 ? bestPlace : null;
}

function bucketStart(date, bucketMinutes = 30) {
  const value = toDate(date) || new Date();
  const ms = bucketMinutes * 60 * 1000;
  return new Date(Math.floor(value.getTime() / ms) * ms);
}

function bucketKey(date, bucketMinutes = 30) {
  return bucketStart(date, bucketMinutes).toISOString().slice(0, 16);
}

function bucketLabel(date, bucketMinutes = 30) {
  const start = bucketStart(date, bucketMinutes);
  return `${String(start.getHours()).padStart(2, "0")}:${String(start.getMinutes()).padStart(2, "0")}`;
}

function makeBuckets(now, horizonHours = 6, bucketMinutes = 30) {
  const first = bucketStart(now, bucketMinutes);
  const count = Math.max(1, Math.ceil((horizonHours * 60) / bucketMinutes));
  return Array.from({ length: count }, (_, index) => {
    const start = new Date(first.getTime() + index * bucketMinutes * 60 * 1000);
    return {
      key: bucketKey(start, bucketMinutes),
      label: bucketLabel(start, bucketMinutes),
      start: start.toISOString(),
      hour: start.getHours(),
      day: start.getDay(),
    };
  });
}

function detectSafetySignal(text) {
  const normalized = normalizeText(text);
  const keywords = SAFETY_KEYWORDS.filter((keyword) =>
    normalized.includes(normalizeText(keyword))
  );
  const rideIntentWords = [
    "book", "ride", "seat", "from", "to", "se", "tak",
    "बुक", "राइड", "पासून", "पर्यंत",
  ];
  const hasRideIntent = rideIntentWords.some((word) => containsWord(normalized, word));
  const hasHighSeverity = keywords.some((keyword) =>
    HIGH_SEVERITY_KEYWORDS.includes(keyword)
  );
  const triggered = keywords.length > 0 && (!hasRideIntent || hasHighSeverity);
  return {
    triggered,
    keywords,
    severity: triggered ? "high" : "none",
    action: triggered ? "show_emergency_options" : "none",
    autoDispatch: false,
  };
}

function isAffirmative(value) {
  const normalized = normalizeText(value);
  return AFFIRMATIVE_WORDS.some((word) => containsWord(normalized, word));
}

function isNegative(value) {
  const normalized = normalizeText(value);
  return NEGATIVE_WORDS.some((word) => containsWord(normalized, word));
}

function hasLocationMarkers(value) {
  const normalized = normalizeText(value);
  return /\b(from|form|fom|to|till|until|towards|pickup|drop|se|tak)\b/i.test(normalized) ||
    /(से|तक|पासून|पर्यंत|येथून|कडे|को)/.test(normalized);
}

function parseAiCommand(text, options = {}) {
  const rawText = String(text || "").slice(0, 1000);
  const normalized = normalizeText(rawText);
  const safetySignal = detectSafetySignal(rawText);
  const base = {
    rawText,
    startArea: "",
    endArea: "",
    confirm: false,
    cancel: false,
    safetySignal,
    needsClarification: false,
    source: options.source || "rules",
    languageHints: [],
  };

  if (safetySignal.triggered) {
    return { ...base, intent: "safety", needsClarification: false };
  }
  if (!hasLocationMarkers(normalized) && isNegative(normalized)) {
    return { ...base, intent: "cancel", cancel: true };
  }
  if (!hasLocationMarkers(normalized) && isAffirmative(normalized)) {
    return { ...base, intent: "confirm", confirm: true };
  }

  let startArea = "";
  let endArea = "";

  const englishMatch = normalized.match(
    /\b(?:from|form|fom|pickup|pick up)\s+(.+?)\s+(?:to|till|until|towards|drop|drop at|destination)\s+(.+)$/i
  );
  const hinglishMatch = normalized.match(
    /(.+?)\s+(?:se|से|पासून|येथून)\s+(.+?)\s+(?:tak|तक|को|कडे|पर्यंत)(?:\s+.*)?$/i
  );
  const pickupDropMatch = normalized.match(
    /\bpickup\s+(.+?)\s+drop\s+(.+)$/i
  );

  const match = englishMatch || hinglishMatch || pickupDropMatch;
  if (match) {
    startArea = canonicalPlace(match[1]) || "";
    endArea = canonicalPlace(match[2]) || "";
  }

  if (startArea && endArea) {
    return {
      ...base,
      intent: "book_ride",
      startArea,
      endArea,
      languageHints: hinglishMatch ? ["hi", "mr"] : ["en"],
    };
  }

  return { ...base, intent: "unknown", needsClarification: true };
}

function validateAiCommand(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const allowedIntents = new Set([
    "book_ride", "find_ride", "confirm", "cancel", "safety", "unknown",
  ]);
  const intent = allowedIntents.has(value.intent) ? value.intent : "unknown";
  const startArea = canonicalPlace(value.startArea) || "";
  const endArea = canonicalPlace(value.endArea) || "";
  return {
    intent,
    startArea,
    endArea,
    confirm: Boolean(value.confirm),
    cancel: Boolean(value.cancel),
    safetySignal: value.safetySignal?.triggered
      ? detectSafetySignal("emergency")
      : detectSafetySignal(""),
    needsClarification: intent === "unknown" && !(startArea && endArea),
    rawText: "",
    source: "llm",
    languageHints: Array.isArray(value.languageHints)
      ? value.languageHints.filter((hint) => ["en", "mr", "hi"].includes(hint))
      : [],
  };
}

const CROWD_KINDS = ["jam", "construction", "event", "hazard", "other"];
const CROWD_SEVERITY_WEIGHTS = { low: 1, medium: 1.5, high: 2 };
const CROWD_PENDING_WEIGHT = 0.5;
const CROWD_SIGNAL_CAP = 4;

function activeCrowdFor(crowdReports, hotspot, now) {
  return (crowdReports || []).filter((report) => {
    if (report.place !== hotspot) return false;
    if (report.status !== "verified" && report.status !== "pending") return false;
    const expiresAt = toDate(report.expiresAt);
    return !expiresAt || expiresAt > now;
  });
}

// Verified community reports count fully; pending ones count at half weight
// until police review. The total is capped so one hotspot cannot flood the model.
function crowdSignalFor(crowdReports, hotspot, now) {
  const active = activeCrowdFor(crowdReports, hotspot, now);
  let verifiedCount = 0;
  let pendingCount = 0;
  let signal = 0;
  for (const report of active) {
    const severityWeight = CROWD_SEVERITY_WEIGHTS[report.severity] || 1;
    if (report.status === "verified") {
      verifiedCount += 1;
      signal += severityWeight;
    } else {
      pendingCount += 1;
      signal += severityWeight * CROWD_PENDING_WEIGHT;
    }
  }
  return { signal: Math.min(CROWD_SIGNAL_CAP, signal), verifiedCount, pendingCount };
}

function activeTrafficFor(updates, hotspot, now) {
  return (updates || []).filter((update) => {
    const expiresAt = toDate(update.expiresAt);
    const place = update.hotspot || update.place || "";
    return place === hotspot && (!expiresAt || expiresAt > now);
  });
}

function computeDemandForecast({
  routes = [],
  rideRequests = [],
  trafficUpdates = [],
  crowdReports = [],
  parkingRecords = [],
  now = new Date(),
  hotspots = TRAFFIC_HOTSPOTS,
  horizonHours = 6,
  bucketMinutes = 30,
} = {}) {
  const buckets = makeBuckets(now, horizonHours, bucketMinutes);
  const routeById = new Map((routes || []).map((route) => [route.id, route]));
  const requests = (rideRequests || []).map((request) => ({
    ...request,
    startArea: request.startArea || routeById.get(request.routeId)?.startArea || "",
    endArea: request.endArea || routeById.get(request.routeId)?.endArea || "",
    desiredDate: toDate(request.desiredTime),
  }));

  const insights = [];
  for (const hotspot of hotspots) {
    for (const bucket of buckets) {
      const bucketStartDate = new Date(bucket.start);
      const bucketEndDate = new Date(bucketStartDate.getTime() + bucketMinutes * 60 * 1000);
      const recent = requests.filter((request) =>
        (request.startArea === hotspot || request.endArea === hotspot) &&
        request.desiredDate &&
        request.desiredDate >= bucketStartDate &&
        request.desiredDate < bucketEndDate
      ).length;

      const sameSlot = requests.filter((request) => {
        if (!request.desiredDate) return false;
        const date = request.desiredDate;
        return (request.startArea === hotspot || request.endArea === hotspot) &&
          date.getHours() === bucket.hour &&
          (date.getDay() === 0 || date.getDay() === 6) === (bucket.day === 0 || bucket.day === 6);
      }).length;

      const baseline = sameSlot
        ? Math.max(1, Math.round(sameSlot / Math.max(1, buckets.length)))
        : 1;

      const supplyScore = (routes || [])
        .filter((route) => {
          if (route.status !== "active") return false;
          if (route.startArea !== hotspot && route.endArea !== hotspot) return false;
          const start = toDate(route.timeWindowStart);
          const end = toDate(route.timeWindowEnd);
          return (!start || start <= bucketEndDate) && (!end || end >= bucketStartDate);
        })
        .reduce((sum, route) => sum + Number(route.seatsAvailable || 0), 0);

      const activeTraffic = activeTrafficFor(trafficUpdates, hotspot, now).length;
      const crowd = crowdSignalFor(crowdReports, hotspot, now);
      const parking = (parkingRecords || []).find(
        (record) =>
          record.place === hotspot ||
          hotspot.includes(record.place) ||
          record.place.includes(hotspot)
      );
      const parkingPressure = parking
        ? Number(parking.occupiedSlots || 0) / Math.max(1, Number(parking.totalSlots || 0))
        : 0;
      const rushBoost = bucket.hour >= 17 && bucket.hour <= 20
        ? 2
        : bucket.hour >= 8 && bucket.hour <= 10
          ? 1
          : 0;

      const demandScore = Math.round(
        baseline + recent * 1.5 + activeTraffic * 1.2 + parkingPressure * 2 + rushBoost + crowd.signal
      );
      const gap = Math.max(0, demandScore - supplyScore);
      const confidence = Math.min(
        0.95,
        0.45 + Math.min(requests.length, 100) / 200 + Math.min((routes || []).length, 50) / 100
      );

      const reasons = [];
      if (rushBoost) reasons.push("Evening or morning peak-hour pattern");
      if (activeTraffic) reasons.push(`${activeTraffic} active traffic alert(s) near ${hotspot}`);
      if (crowd.verifiedCount) reasons.push(`${crowd.verifiedCount} verified community report(s) near ${hotspot}`);
      if (crowd.pendingCount) reasons.push(`${crowd.pendingCount} unverified community report(s) (down-weighted until police review)`);
      if (parkingPressure > 0.6) reasons.push("Parking pressure is high nearby");
      if (recent) reasons.push(`${recent} recent ride request(s) in this window`);
      if (!reasons.length) reasons.push("Baseline demand from historical patterns");

      let recommendedAction = "Monitor this hotspot";
      if (gap >= 4) {
        recommendedAction = `Nudge verified riders to publish routes for ${hotspot}`;
      } else if (crowd.verifiedCount >= 2 && activeTraffic === 0) {
        recommendedAction = "Cross-check community reports and publish a verified alert if confirmed";
      } else if (activeTraffic >= 2) {
        recommendedAction = "Suggest a diversion and publish a multilingual alert";
      } else if (parkingPressure > 0.7) {
        recommendedAction = "Recommend alternate parking nearby";
      }

      insights.push({
        hotspot,
        timeBucket: bucket.key,
        bucketLabel: bucket.label,
        demandScore,
        supplyScore,
        gap,
        confidence: Number(confidence.toFixed(2)),
        reasons,
        recommendedAction,
        generatedAt: now.toISOString(),
      });
    }
  }

  return insights.sort(
    (a, b) => b.gap - a.gap || b.demandScore - a.demandScore || a.timeBucket.localeCompare(b.timeBucket)
  );
}

function rankRoutes({
  routes = [],
  trafficUpdates = [],
  riderProfiles = [],
  demandInsight = null,
  startArea = "",
  endArea = "",
  now = new Date(),
} = {}) {
  const profileById = new Map((riderProfiles || []).map((profile) => [profile.id, profile]));
  const activeTrafficPlaces = new Set(
    (trafficUpdates || [])
      .filter((update) => {
        const expiresAt = toDate(update.expiresAt);
        return !expiresAt || expiresAt > now;
      })
      .map((update) => update.hotspot || update.place || "")
  );

  return (routes || [])
    .filter((route) => route.status === "active" && Number(route.seatsAvailable || 0) > 0)
    .filter((route) => !startArea || route.startArea === startArea)
    .filter((route) => !endArea || route.endArea === endArea)
    .map((route) => {
      const profile = profileById.get(route.riderId) || {};
      const fare = Number(route.charge || 0);
      const rating = Number(profile.ratingAvg ?? route.riderRatingAvg ?? 0);
      const seats = Number(route.seatsAvailable || 0);
      const trafficRisk =
        activeTrafficPlaces.has(route.startArea) || activeTrafficPlaces.has(route.endArea);

      let score = 100;
      score -= Math.min(35, fare / 5);
      score += Math.min(15, rating * 3);
      score += Math.min(10, seats * 2);
      if (trafficRisk) score -= 12;
      if (demandInsight && demandInsight.hotspot === route.startArea) score += 8;
      const windowStart = toDate(route.timeWindowStart);
      if (windowStart) {
        const minutesAway = Math.abs(windowStart.getTime() - now.getTime()) / 60000;
        score -= Math.min(15, minutesAway / 30);
      }

      const reasons = [];
      reasons.push(fare > 0 ? `Fare ₹${Math.round(fare)}` : "Fare not set");
      if (rating > 0) reasons.push(`Rider rating ${rating.toFixed(1)}★`);
      reasons.push(`${seats} seat(s) available`);
      if (trafficRisk) reasons.push("Traffic alert on this corridor");
      if (demandInsight && demandInsight.hotspot === route.startArea) {
        reasons.push("Matches a high-demand window");
      }

      return {
        ...route,
        riderName: profile.name || route.riderName || "Rider",
        riderRatingAvg: rating,
        vehicleRegNo: profile.vehicleRegNo || route.vehicleRegNo || "",
        aiScore: Math.max(0, Math.round(score)),
        aiReasons: reasons,
        aiExplanation: reasons.join(" · "),
      };
    })
    .sort((a, b) => b.aiScore - a.aiScore);
}

function summarizeCrowdReports(reports = [], now = new Date()) {
  const active = (reports || []).filter((report) => {
    if (report.status !== "verified" && report.status !== "pending") return false;
    const expiresAt = toDate(report.expiresAt);
    return !expiresAt || expiresAt > now;
  });
  const verifiedCount = active.filter((report) => report.status === "verified").length;
  const pendingCount = active.length - verifiedCount;
  const kindCounts = new Map();
  for (const report of active) {
    const kind = CROWD_KINDS.includes(report.kind) ? report.kind : "other";
    kindCounts.set(kind, (kindCounts.get(kind) || 0) + 1);
  }
  const topKinds = [...kindCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([kind, count]) => ({ kind, count }));
  const digest = active.length
    ? `${verifiedCount} verified and ${pendingCount} unverified community report(s) active. Most common: ${topKinds[0]?.kind || "other"}.`
    : "No active community reports right now.";
  return { activeCount: active.length, verifiedCount, pendingCount, topKinds, digest };
}

function summarizeTraffic(updates = [], now = new Date()) {
  const active = (updates || []).filter((update) => {
    const expiresAt = toDate(update.expiresAt);
    return !expiresAt || expiresAt > now;
  });
  const counts = new Map();
  for (const update of active) {
    const place = update.hotspot || update.place || "Unknown";
    counts.set(place, (counts.get(place) || 0) + 1);
  }
  const topHotspots = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([place, count]) => ({ place, count }));
  const alternative = TRAFFIC_HOTSPOTS.find((hotspot) => hotspot !== topHotspots[0]?.place) || "Hotgi Road";
  const suggestedDiversion = topHotspots.length
    ? `Divert through ${alternative} and publish a multilingual alert.`
    : "No diversion needed right now.";
  const digest = topHotspots.length
    ? `${active.length} active alert(s). Highest pressure at ${topHotspots[0].place}.`
    : "No active traffic alerts in the current snapshot.";
  return { activeCount: active.length, topHotspots, suggestedDiversion, digest };
}

function forecastParking(records = [], now = new Date()) {
  return (records || [])
    .map((record) => {
      const totalSlots = Math.max(1, Number(record.totalSlots || 0));
      const occupiedSlots = Math.max(0, Number(record.occupiedSlots || 0));
      const occupancyPct = Math.min(100, Math.round((occupiedSlots / totalSlots) * 100));
      const trend = occupancyPct >= 80 ? "Rising fast" : occupancyPct >= 50 ? "Steady" : "Low pressure";
      const confidence = Math.min(0.95, 0.5 + Math.min(totalSlots, 30) / 60);
      return {
        place: record.place || "Unknown",
        totalSlots,
        occupiedSlots,
        occupancyPct,
        trend,
        confidence: Number(confidence.toFixed(2)),
        generatedAt: now.toISOString(),
      };
    })
    .sort((a, b) => b.occupancyPct - a.occupancyPct)
    .slice(0, 6);
}

function buildSimulationData(scenario = "normal", now = new Date(), hotspots = TRAFFIC_HOTSPOTS) {
  const rush = scenario === "rush";
  const routes = [];
  const rideRequests = [];
  const trafficUpdates = [];
  const crowdReports = [];
  const parkingRecords = [];
  const riderProfiles = [];

  hotspots.forEach((hotspot, index) => {
    const destination = hotspots[(index + 1) % hotspots.length];
    const start = new Date(now.getTime() + (rush ? 20 : 60) * 60 * 1000 + index * 8 * 60 * 1000);
    const end = new Date(start.getTime() + 90 * 60 * 1000);
    const seatsAvailable = rush ? 1 + (index % 2) : 3 + (index % 3);
    const charge = 80 + index * 20 + (rush ? 40 : 0);
    const route = {
      id: `sim-route-${index}`,
      riderId: `sim-rider-${index}`,
      riderName: `Demo Rider ${index + 1}`,
      startArea: hotspot,
      endArea: destination,
      timeWindowStart: start,
      timeWindowEnd: end,
      seatsAvailable,
      charge,
      status: "active",
      createdAt: now,
    };
    routes.push(route);
    riderProfiles.push({
      id: `sim-rider-${index}`,
      name: `Demo Rider ${index + 1}`,
      ratingAvg: 4.2 + (index % 5) * 0.1,
      vehicleRegNo: `MH13SIM${index}`,
    });

    const requestCount = rush ? 4 + index : 1 + (index % 2);
    for (let j = 0; j < requestCount; j += 1) {
      rideRequests.push({
        id: `sim-request-${index}-${j}`,
        routeId: route.id,
        riderId: route.riderId,
        passengerId: `sim-passenger-${index}-${j}`,
        status: j % 3 === 0 ? "completed" : "pending",
        desiredTime: new Date(start.getTime() + j * 5 * 60 * 1000),
        startArea: hotspot,
        endArea: destination,
        createdAt: now,
      });
    }

    if (rush && index < 3) {
      trafficUpdates.push({
        id: `sim-traffic-${index}`,
        place: hotspot,
        hotspot,
        reason: "vehicle_jam",
        message: `Heavy traffic near ${hotspot}`,
        durationMinutes: 45,
        createdAt: now,
        expiresAt: new Date(now.getTime() + 45 * 60 * 1000),
        createdBy: "simulator",
      });
    }

    // Community signals: verified reports in both scenarios, one pending
    // during rush so the down-weighting path is visible in demos.
    if (!rush && index < 2) {
      crowdReports.push({
        id: `sim-crowd-${index}`,
        place: hotspot,
        kind: "jam",
        severity: index === 0 ? "medium" : "low",
        note: "",
        durationMinutes: 45,
        status: "verified",
        createdBy: `sim-reporter-${index}`,
        createdAt: now,
        updatedAt: now,
        expiresAt: new Date(now.getTime() + 45 * 60 * 1000),
      });
    }
    if (rush && index < 4) {
      crowdReports.push({
        id: `sim-crowd-${index}`,
        place: hotspot,
        kind: "jam",
        severity: "high",
        note: "",
        durationMinutes: 60,
        status: index === 3 ? "pending" : "verified",
        createdBy: `sim-reporter-${index}`,
        createdAt: now,
        updatedAt: now,
        expiresAt: new Date(now.getTime() + 60 * 60 * 1000),
      });
    }

    parkingRecords.push({
      place: hotspot,
      totalSlots: 20,
      occupiedSlots: rush ? 16 + index : 6 + index,
      createdAt: now,
    });
  });

  return { routes, rideRequests, trafficUpdates, crowdReports, parkingRecords, riderProfiles, scenario };
}

function buildDemandResponse(raw = {}, options = {}) {
  const now = toDate(options.now) || new Date();
  const source = options.source || "live";
  const horizonHours = Number(options.horizonHours) || 6;
  const bucketMinutes = Number(options.bucketMinutes) || 30;
  const hotspots = options.hotspots || TRAFFIC_HOTSPOTS;
  const buckets = makeBuckets(now, horizonHours, bucketMinutes);
  const insights = computeDemandForecast({
    ...raw,
    now,
    hotspots,
    horizonHours,
    bucketMinutes,
  });
  const trafficSummary = summarizeTraffic(raw.trafficUpdates || [], now);
  const crowdSummary = summarizeCrowdReports(raw.crowdReports || [], now);
  const parkingForecast = forecastParking(raw.parkingRecords || [], now);
  const routeCatalog = rankRoutes({
    routes: raw.routes || [],
    trafficUpdates: raw.trafficUpdates || [],
    riderProfiles: raw.riderProfiles || [],
    now,
  });
  const kpis = {
    hotspots: hotspots.length,
    predictedDemand: insights.reduce((sum, insight) => sum + insight.demandScore, 0),
    supplyGap: insights.reduce((sum, insight) => sum + insight.gap, 0),
    averageConfidence: insights.length
      ? Number((insights.reduce((sum, insight) => sum + insight.confidence, 0) / insights.length).toFixed(2))
      : 0,
  };

  return {
    generatedAt: now.toISOString(),
    source,
    scenario: options.scenario || null,
    modelVersion: "speedo-ai-dispatcher-v2",
    hotspots,
    buckets,
    insights,
    trafficSummary,
    crowdSummary,
    parkingForecast,
    routeCatalog,
    kpis,
  };
}

module.exports = {
  PLACES,
  TRAFFIC_HOTSPOTS,
  toDate,
  normalizeText,
  canonicalPlace,
  bucketStart,
  bucketKey,
  bucketLabel,
  makeBuckets,
  detectSafetySignal,
  parseAiCommand,
  validateAiCommand,
  computeDemandForecast,
  rankRoutes,
  summarizeTraffic,
  summarizeCrowdReports,
  forecastParking,
  buildSimulationData,
  buildDemandResponse,
};
