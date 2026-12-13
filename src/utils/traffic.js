import { toDate } from "./dates";

export function trafficPlace(data = {}) {
  return data.place || data.hotspot || "";
}

export function isActiveTraffic(data = {}, now = new Date()) {
  if (!data.expiresAt) return true;
  const expiresAt = toDate(data.expiresAt);
  return !expiresAt || expiresAt >= now;
}
