import { prisma } from "../config/prisma.js";
import { PERMISSIONS, hasPermission } from "../config/permissions.js";

// Use after `protect`. Allows the request only if the user's role has the
// permission (see src/config/permissions.js).
// The role is read from the database, not the token, so promoting, demoting
// or removing an admin takes effect on their next request instead of when
// their 7-day token expires.
export const requirePermission = (permission) => {
    if (!PERMISSIONS[permission]) {
        throw new Error(`Unknown permission: ${permission}`);
    }

    return async (req, res, next) => {
        try {
            if (!req.user?.id) {
                return res.status(401).json({
                    success: false,
                    message: "Authentication required"
                });
            }

            const user = await prisma.user.findUnique({
                where: { id: req.user.id },
                select: { role: true },
            });

            if (!user) {
                return res.status(401).json({
                    success: false,
                    message: "Account no longer exists"
                });
            }

            req.user.role = user.role;

            if (!hasPermission(user.role, permission)) {
                return res.status(403).json({
                    success: false,
                    message: "You are not authorized to access this resource"
                });
            }

            return next();
        } catch (error) {
            console.error("Authorization error:", error);

            return res.status(500).json({
                success: false,
                message: "Authorization failed"
            });
        }
    };
};
