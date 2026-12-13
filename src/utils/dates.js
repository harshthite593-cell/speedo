export function toDate(value) {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value.toDate === "function") {
    const date = value.toDate();
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function isWithin(date, start, end) {
  const target = toDate(date);
  const from = toDate(start);
  const until = toDate(end);
  if (!target || !from || !until) return true;
  return target >= from && target <= until;
}
