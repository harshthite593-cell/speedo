import { toDate } from "./dates";

// Client-side validation helpers for crowdReports. Firestore rules are the
// real authority; these mirrors exist so users get fast, local feedback.
export const CROWD_KINDS = ["jam", "construction", "event", "hazard", "other"];
export const CROWD_SEVERITIES = ["low", "medium", "high"];
export const CROWD_STATUSES = ["pending", "verified", "rejected"];
export const CROWD_MIN_DURATION_MINUTES = 15;
export const CROWD_MAX_DURATION_MINUTES = 360;
export const CROWD_NOTE_MAX_LENGTH = 200;
// Unverified reports influence forecasts at half weight until police review.
export const CROWD_PENDING_WEIGHT = 0.5;
const SEVERITY_WEIGHTS = { low: 1, medium: 1.5, high: 2 };

export function normalizeCrowdKind(value) {
  const kind = String(value || "").trim().toLowerCase();
  return CROWD_KINDS.includes(kind) ? kind : "";
}

export function normalizeCrowdSeverity(value) {
  const severity = String(value || "").trim().toLowerCase();
  return CROWD_SEVERITIES.includes(severity) ? severity : "";
}

export function isValidCrowdNote(value) {
  return typeof value === "string" && value.trim().length <= CROWD_NOTE_MAX_LENGTH;
}

export function normalizeCrowdDuration(value) {
  const minutes = Number(value);
  if (!Number.isFinite(minutes)) return 0;
  const rounded = Math.round(minutes);
  return rounded >= CROWD_MIN_DURATION_MINUTES && rounded <= CROWD_MAX_DURATION_MINUTES
    ? rounded
    : 0;
}

export function crowdSeverityWeight(severity) {
  return SEVERITY_WEIGHTS[normalizeCrowdSeverity(severity)] || SEVERITY_WEIGHTS.low;
}

export function crowdStatus(report) {
  const status = String(report?.status || "");
  return CROWD_STATUSES.includes(status) ? status : "pending";
}

export function isActiveCrowdReport(report, now = new Date()) {
  if (crowdStatus(report) === "rejected") return false;
  const expiresAt = toDate(report?.expiresAt);
  return !expiresAt || expiresAt > now;
}

export function crowdReportWeight(report, now = new Date()) {
  if (!isActiveCrowdReport(report, now)) return 0;
  const severityWeight = crowdSeverityWeight(report?.severity);
  return crowdStatus(report) === "verified"
    ? severityWeight
    : severityWeight * CROWD_PENDING_WEIGHT;
}

export function activeCrowdReports(reports = [], now = new Date()) {
  return (reports || []).filter((report) => isActiveCrowdReport(report, now));
}

export function crowdSignalForPlace(reports = [], place = "", now = new Date()) {
  let signal = 0;
  let verifiedCount = 0;
  let pendingCount = 0;
  for (const report of reports || []) {
    if (report?.place !== place) continue;
    if (!isActiveCrowdReport(report, now)) continue;
    if (crowdStatus(report) === "verified") verifiedCount += 1;
    else pendingCount += 1;
    signal += crowdReportWeight(report, now);
  }
  // Hard cap keeps one flooded hotspot from drowning the whole forecast.
  return { signal: Math.min(4, Number(signal.toFixed(2))), verifiedCount, pendingCount };
}
