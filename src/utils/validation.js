import { toDate } from "./dates";

export function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());
}

export function isValidPhone(value) {
  const digits = String(value || "").replace(/[^\d]/g, "");
  return digits.length >= 10 && digits.length <= 15;
}

export function isValidPassword(value) {
  return typeof value === "string" && value.length >= 8 && value.length <= 128;
}

export function normalizeVehicleReg(value) {
  return String(value || "").toUpperCase().replace(/[\s-]/g, "");
}

export function isValidVehicleReg(value) {
  return /^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{1,4}$/.test(normalizeVehicleReg(value));
}

export function isValidSlotNumber(value) {
  return /^[A-Z0-9][A-Z0-9-]{0,15}$/.test(
    String(value || "").trim().toUpperCase()
  );
}

export function normalizeSlotNumber(value) {
  const text = String(value || "").trim().toUpperCase();
  return isValidSlotNumber(text) ? text : "";
}

export function isValidRating(value) {
  const rating = Number(value);
  return Number.isFinite(rating) && rating >= 1 && rating <= 5;
}

export function isValidTimeWindow(startValue, endValue) {
  const start = toDate(startValue);
  const end = toDate(endValue);
  if (!start || !end || end <= start) return false;
  if (start < new Date()) return false;
  const hourIsAllowed = (date) => date.getHours() >= 6 && date.getHours() < 22;
  return hourIsAllowed(start) && hourIsAllowed(end);
}

export function isValidLicenceFile(file) {
  if (!file) return true;
  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
  return allowedTypes.includes(file.type) && file.size > 0 && file.size <= 5 * 1024 * 1024;
}
