// Who can do what in the admin panel. To change access, edit this map only:
// routes ask for a permission (requirePermission), never for a role.

export const ADMIN_ROLES = ["SUPER_ADMIN", "PRODUCT_MANAGER", "ORDER_MANAGER", "SUPPORT"];

export const PERMISSIONS = {
    "dashboard:read":   ["SUPER_ADMIN", "PRODUCT_MANAGER", "ORDER_MANAGER", "SUPPORT"],

    "products:read":    ["SUPER_ADMIN", "PRODUCT_MANAGER"],
    "products:write":   ["SUPER_ADMIN", "PRODUCT_MANAGER"],
    "products:import":  ["SUPER_ADMIN", "PRODUCT_MANAGER"],
    "categories:read":  ["SUPER_ADMIN", "PRODUCT_MANAGER"],
    "categories:write": ["SUPER_ADMIN", "PRODUCT_MANAGER"],

    "orders:read":      ["SUPER_ADMIN", "ORDER_MANAGER", "SUPPORT"],
    "orders:write":     ["SUPER_ADMIN", "ORDER_MANAGER"],
    "customers:read":   ["SUPER_ADMIN", "ORDER_MANAGER", "SUPPORT"],

    "admins:manage":    ["SUPER_ADMIN"],
};

export const isAdminRole = (role) => ADMIN_ROLES.includes(role);

export const hasPermission = (role, permission) =>
    Boolean(PERMISSIONS[permission]?.includes(role));

// Sent to the admin panel so it can hide pages and buttons the admin can't use.
// The backend still checks every request.
export const permissionsFor = (role) =>
    Object.keys(PERMISSIONS).filter((permission) => hasPermission(role, permission));
