import { prisma } from "../config/prisma.js";
import { ADMIN_ROLES, isAdminRole, permissionsFor } from "../config/permissions.js";

const adminSelect = {
    id: true,
    name: true,
    email: true,
    avatarUrl: true,
    role: true,
    supabaseId: true,
    createdAt: true,
};

const toAdmin = ({ supabaseId, ...admin }) => ({
    ...admin,
    // False until the admin has signed in with Google for the first time.
    hasSignedIn: Boolean(supabaseId),
    permissions: permissionsFor(admin.role),
});

const invalidRole = (res) =>
    res.status(400).json({
        success: false,
        message: `role must be one of: ${ADMIN_ROLES.join(", ")}`
    });

// GET /api/admin/admins
export const listAdmins = async (req, res) => {
    try {
        const admins = await prisma.user.findMany({
            where: { role: { in: ADMIN_ROLES } },
            select: adminSelect,
            orderBy: { createdAt: "asc" },
        });

        return res.status(200).json({
            success: true,
            data: admins.map(toAdmin),
        });
    } catch (error) {
        console.error("List admins error:", error);
        return res.status(500).json({ success: false, message: "Failed to load admins" });
    }
};

// POST /api/admin/admins  { email, role, name? }
// Lets a Google account into the admin panel with the given role. If the email
// already has a customer account, that account becomes an admin account (and
// can no longer sign in to the storefront).
export const addAdmin = async (req, res) => {
    try {
        const { email, role, name } = req.body;
        const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return res.status(400).json({ success: false, message: "A valid email is required" });
        }

        if (!isAdminRole(role)) return invalidRole(res);

        const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });

        if (existing && isAdminRole(existing.role)) {
            return res.status(409).json({
                success: false,
                message: `${normalizedEmail} is already an admin (${existing.role})`
            });
        }

        const admin = existing
            ? await prisma.user.update({
                where: { id: existing.id },
                data: { role },
                select: adminSelect,
            })
            : await prisma.user.create({
                data: {
                    email: normalizedEmail,
                    name: (typeof name === "string" && name.trim()) || normalizedEmail.split("@")[0],
                    role,
                },
                select: adminSelect,
            });

        return res.status(201).json({
            success: true,
            message: "Admin added. They can now sign in with Google.",
            data: toAdmin(admin),
        });
    } catch (error) {
        console.error("Add admin error:", error);
        return res.status(500).json({ success: false, message: "Failed to add admin" });
    }
};

const findOtherAdmin = async (req, res) => {
    if (req.params.id === req.user.id) {
        // Also guarantees there is always at least one SUPER_ADMIN.
        res.status(400).json({ success: false, message: "You can't change your own admin access" });
        return null;
    }

    const user = await prisma.user.findUnique({ where: { id: req.params.id } });

    if (!user || !isAdminRole(user.role)) {
        res.status(404).json({ success: false, message: "Admin not found" });
        return null;
    }

    return user;
};

// PATCH /api/admin/admins/:id  { role }
export const updateAdminRole = async (req, res) => {
    try {
        const { role } = req.body;

        if (!isAdminRole(role)) return invalidRole(res);

        const user = await findOtherAdmin(req, res);
        if (!user) return;

        const admin = await prisma.user.update({
            where: { id: user.id },
            data: { role },
            select: adminSelect,
        });

        return res.status(200).json({
            success: true,
            message: "Admin role updated",
            data: toAdmin(admin),
        });
    } catch (error) {
        console.error("Update admin role error:", error);
        return res.status(500).json({ success: false, message: "Failed to update admin role" });
    }
};

// DELETE /api/admin/admins/:id
// Removes admin access. The account is kept (orders etc. stay intact) and
// becomes a customer account.
export const removeAdmin = async (req, res) => {
    try {
        const user = await findOtherAdmin(req, res);
        if (!user) return;

        await prisma.user.update({
            where: { id: user.id },
            data: { role: "USER" },
        });

        return res.status(200).json({
            success: true,
            message: "Admin access removed"
        });
    } catch (error) {
        console.error("Remove admin error:", error);
        return res.status(500).json({ success: false, message: "Failed to remove admin" });
    }
};
