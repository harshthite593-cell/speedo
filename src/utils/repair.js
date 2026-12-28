// Shared helpers for the roadside assistance directory (repair and towing).
// Firestore rules are the real authority; these mirrors give fast local
// validation and keep contact links consistent.

export const REPAIR_SERVICE_KINDS = ["repair", "towing", "tyre", "battery", "fuel", "other"];
export const REPAIR_ISSUES = [
  "flat_tyre",
  "battery",
  "fuel",
  "engine",
  "brakes",
  "accident",
  "towing",
  "other",
];
export const VEHICLE_TYPES = ["bike", "car", "auto", "other"];

export function normalizeRepairPhone(value) {
  return String(value || "").replace(/[^\d]/g, "");
}

export function isValidRepairPhone(value) {
  const digits = normalizeRepairPhone(value);
  return digits.length >= 10 && digits.length <= 15;
}

export function normalizeChoice(value, choices = []) {
  const candidate = String(value || "").trim().toLowerCase();
  return choices.includes(candidate) ? candidate : "";
}

// wa.me needs a country code; Indian local numbers are 10 digits.
export function waMeLink(phone, text) {
  const digits = normalizeRepairPhone(phone);
  if (digits.length < 10) return "";
  const withCode = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${withCode}?text=${encodeURIComponent(text)}`;
}

export function telLink(phone) {
  const digits = normalizeRepairPhone(phone);
  return digits.length >= 10 ? `tel:+${digits.length === 10 ? `91${digits}` : digits}` : "";
}

// Joins pre-translated lines of the emergency brief. Empty optional lines
// (place or note) are skipped so the shared text stays clean.
export function buildRepairMessage({ emergencyLine = "", locationLine = "", noteLine = "", viaLine = "" } = {}) {
  return [emergencyLine, locationLine, noteLine, viaLine]
    .map((line) => String(line || "").trim())
    .filter(Boolean)
    .join(". ");
}

// Services at the chosen place first, then live ones, then by name.
export function sortServicesForPlace(services = [], place = "") {
  return [...(services || [])].sort((a, b) => {
    const aPlace = a?.place === place ? 0 : 1;
    const bPlace = b?.place === place ? 0 : 1;
    if (aPlace !== bPlace) return aPlace - bPlace;
    const aLive = a?.isLive ? 0 : 1;
    const bLive = b?.isLive ? 0 : 1;
    if (aLive !== bLive) return aLive - bLive;
    return String(a?.name || "").localeCompare(String(b?.name || ""));
  });
}
