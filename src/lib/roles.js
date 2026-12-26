export const ROLE_HOME_PATHS = {
  patient: "/dashboard/patient",
  operator: "/dashboard/operator",
  admin: "/dashboard/admin",
};

export const ROLE_LABELS = {
  patient: "Patient",
  operator: "Doctor / Operator",
  admin: "Administrator",
};

export function getRoleHomePath(role) {
  return ROLE_HOME_PATHS[role] || null;
}

export function isKnownRole(role) {
  return Object.hasOwn(ROLE_HOME_PATHS, role || "");
}
