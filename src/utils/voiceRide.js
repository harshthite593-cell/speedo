import { PLACES } from "../data/places.js";

const PLACE_ALIASES = {
  satrasta: "Saat Rasta",
  satrastha: "Saat Rasta",
  "sat rasta": "Saat Rasta",
  "saat rasta": "Saat Rasta",
  "sath rasta": "Saat Rasta",
  "saat rasta chowk": "Saat Rasta",
  "7 rasta": "Saat Rasta",
  "shivaji chowk": "Shivaji Chowk",
  "shivaji chowk bus stand": "Central Bus Stand Shivaji Chowk",
  "central bus stand shivaji chowk": "Central Bus Stand Shivaji Chowk",
  "central bus stand": "Central Bus Stand Shivaji Chowk",
  "bus stand": "Central Bus Stand Shivaji Chowk",
  "solapur bus stand": "Central Bus Stand Shivaji Chowk",
  "railway station": "Solapur Railway Station",
  "solapur railway station": "Solapur Railway Station",
  "solapur station": "Solapur Railway Station",
  station: "Solapur Railway Station",
  "market yard": "Market Yard Chowk",
  "market yard chowk": "Market Yard Chowk",
  "siddheshwar temple": "Siddheshwar Temple and Lake",
  "siddheshwar lake": "Siddheshwar Temple and Lake",
  "bhuikot fort": "Bhuikot Fort",
  "hotgi road": "Hotgi Road",
  "vijapur road": "Vijapur Road",
  "jule solapur road": "Jule Solapur Road",
  "gandhi nagar kambar talav": "Gandhi Nagar Kambar Talav",
};

const FROM_MARKERS = [
  "starting from",
  "start from",
  "pick up from",
  "pickup from",
  "pick up",
  "pickup",
  "source",
  "form",
  "fom",
  "from",
  "पासून",
  "येथून",
  "से",
];

const TO_MARKERS = [
  "drop off at",
  "drop at",
  "drop off",
  "destination",
  "towards",
  "till",
  "until",
  "drop",
  "to",
  "पर्यंत",
  "कडे",
  "तक",
  "को",
];

const CLEANUP_WORDS = new Set([
  "please",
  "today",
  "now",
  "tomorrow",
  "for",
  "me",
  "voice",
  "message",
  "book",
  "ride",
  "yes",
  "no",
  "confirm",
  "cancel",
  "the",
  "a",
  "an",
  "at",
  "in",
  "near",
  "and",
  "tell",
  "price",
  "i",
  "want",
  "would",
  "like",
  "can",
  "you",
  "could",
  "need",
  "form",
  "fom",
  "from",
  "starting",
  "start",
  "pickup",
  "pick",
  "up",
]);

const AFFIRMATIVE_WORDS = [
  "yes",
  "yeah",
  "yep",
  "yup",
  "sure",
  "ok",
  "okay",
  "confirm",
  "book it",
  "book",
  "haan",
  "han",
  "ho",
  "हो",
  "होय",
  "हां",
  "ठीक",
  "नक्की",
  "करा",
  "बुक",
];

const NEGATIVE_WORDS = [
  "no",
  "nope",
  "nah",
  "cancel",
  "dont",
  "do not",
  "नाही",
  "नहीं",
  "मत",
  "रद्द",
];

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function normalizeVoiceText(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function containsWord(text, word) {
  if (/^[a-z]/i.test(word)) {
    return new RegExp(`\\b${escapeRegExp(word)}\\b`, "i").test(text);
  }
  return text.includes(word);
}

function findFirstMarker(text, markers, fromIndex = 0) {
  let best = null;
  const haystack = text.slice(fromIndex);

  for (const marker of markers) {
    const isLatin = /^[a-z]/i.test(marker);
    const pattern = isLatin
      ? new RegExp(`\\b${escapeRegExp(marker)}\\b`, "i")
      : null;
    const index = pattern ? haystack.search(pattern) : haystack.indexOf(marker);
    if (index < 0) continue;

    const candidate = {
      index,
      start: fromIndex + index,
      end: fromIndex + index + marker.length,
      marker,
    };
    if (
      !best ||
      candidate.index < best.index ||
      (candidate.index === best.index && candidate.marker.length > best.marker.length)
    ) {
      best = candidate;
    }
  }
  return best;
}

function cleanCandidate(value) {
  return normalizeVoiceText(value)
    .split(" ")
    .filter((token) => token && !CLEANUP_WORDS.has(token))
    .join(" ")
    .trim();
}

export function canonicalVoicePlace(value) {
  const normalized = normalizeVoiceText(value);
  if (!normalized) return null;

  const normalizedPlaces = PLACES.map((place) => [normalizeVoiceText(place), place]);
  const exactPlace = normalizedPlaces.find(([candidate]) => candidate === normalized);
  if (exactPlace) return exactPlace[1];

  const aliases = Object.entries(PLACE_ALIASES).sort(
    ([a], [b]) => b.length - a.length
  );
  for (const [alias, place] of aliases) {
    if (containsWord(normalized, alias) || normalized.includes(alias)) {
      return place;
    }
  }

  const containing = normalizedPlaces.find(
    ([candidate]) =>
      normalized.length >= 4 &&
      (normalized.includes(candidate) || candidate.includes(normalized))
  );
  if (containing) return containing[1];

  const candidateTokens = new Set(
    normalized.split(" ").filter((token) => token.length > 2 && !CLEANUP_WORDS.has(token))
  );
  let bestPlace = null;
  let bestScore = 0;
  for (const [candidate, place] of normalizedPlaces) {
    const tokens = new Set(candidate.split(" ").filter((token) => token.length > 2));
    const overlap = [...candidateTokens].filter((token) => tokens.has(token)).length;
    const score = overlap / Math.max(tokens.size, 1);
    if (score > bestScore) {
      bestScore = score;
      bestPlace = place;
    }
  }
  return bestScore >= 0.6 ? bestPlace : null;
}

export function extractRideLocations(transcript) {
  const normalized = normalizeVoiceText(transcript);
  const fromMatch = findFirstMarker(normalized, FROM_MARKERS);
  const toMatch = findFirstMarker(
    normalized,
    TO_MARKERS,
    fromMatch ? fromMatch.end : 0
  );
  if (!fromMatch || !toMatch || toMatch.start <= fromMatch.end) return null;

  const rawStart = cleanCandidate(normalized.slice(fromMatch.end, toMatch.start));
  const rawEnd = cleanCandidate(normalized.slice(toMatch.end));
  const startArea = canonicalVoicePlace(rawStart);
  const endArea = canonicalVoicePlace(rawEnd);

  return {
    rawStart,
    rawEnd,
    startArea,
    endArea,
    valid: Boolean(startArea && endArea),
  };
}

export function isAffirmativeCommand(value) {
  const normalized = normalizeVoiceText(value);
  return AFFIRMATIVE_WORDS.some((word) => containsWord(normalized, word));
}

export function isNegativeCommand(value) {
  const normalized = normalizeVoiceText(value);
  return NEGATIVE_WORDS.some((word) => containsWord(normalized, word));
}

export function pickCheapestRoute(routes) {
  return (
    [...(routes || [])].sort(
      (a, b) =>
        Number(a.charge || 0) - Number(b.charge || 0) ||
        Number(b.seatsAvailable || 0) - Number(a.seatsAvailable || 0)
    )[0] || null
  );
}

export function formatRidePrice(value) {
  return `₹${Math.max(0, Math.round(Number(value) || 0))}`;
}
