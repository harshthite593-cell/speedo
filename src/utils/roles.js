export function normalizeRoles(claims = {}) {
  const roles = new Set();
  if (typeof claims.role === "string" && claims.role) roles.add(claims.role);
  if (Array.isArray(claims.roles)) {
    for (const role of claims.roles) {
      if (typeof role === "string" && role) roles.add(role);
    }
  }
  for (const role of ["admin", "police", "parkingAdmin"]) {
    if (claims[role] === true) roles.add(role);
  }
  return [...roles].sort();
}

export function hasAnyRole(availableRoles = [], requiredRoles = []) {
  const available = new Set(availableRoles);
  if (available.has("admin")) return true;
  return requiredRoles.some((role) => available.has(role));
}
