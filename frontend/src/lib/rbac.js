export const ROLES = {
  ADMIN: 'admin',
  WAITER: 'waiter',
  CHEF: 'chef',
  CUSTOMER: 'customer',
};

export const normalizeRole = (role) => {
  if (!role) return ROLES.WAITER;
  const normalized = String(role).toLowerCase().trim().replace(/\s+/g, '_');
  if (normalized === 'kitchen_staff' || normalized === 'kitchen') return ROLES.CHEF;
  if (normalized === 'staff') return ROLES.WAITER;
  return normalized;
};

export const DEFAULT_ROUTE_BY_ROLE = {
  [ROLES.ADMIN]: '/dashboard',
  [ROLES.WAITER]: '/orders',
  [ROLES.CHEF]: '/kitchen',
  [ROLES.CUSTOMER]: '/customer-display',
};

export const getDefaultRouteForRole = (role) =>
  DEFAULT_ROUTE_BY_ROLE[normalizeRole(role)] || '/orders';

export const canAccessRole = (userRole, allowedRoles = []) => {
  if (!allowedRoles.length) return true;
  const role = normalizeRole(userRole);
  return allowedRoles.map(normalizeRole).includes(role);
};
