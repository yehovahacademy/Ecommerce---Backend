// Allow a Google account to sign in to the admin panel: creates an admin
// account for the email, or gives an existing account an admin role.
// Admins sign in with Google only, so no password is set (any old one is removed).
// Use it to create the first SUPER_ADMIN; after that, a SUPER_ADMIN can add
// admins from the admin panel (POST /api/admin/admins).
// Usage: ADMIN_EMAIL=you@gmail.com ADMIN_ROLE=SUPER_ADMIN ADMIN_NAME='Admin' npm run create-admin
import "dotenv/config";
import { prisma } from "../src/config/prisma.js";
import { ADMIN_ROLES } from "../src/config/permissions.js";

const createAdmin = async () => {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const name = process.env.ADMIN_NAME?.trim() || "Admin";
    const role = process.env.ADMIN_ROLE?.trim().toUpperCase() || "SUPER_ADMIN";

    if (!email) {
        throw new Error("Set ADMIN_EMAIL to the admin's Google account email");
    }

    if (!ADMIN_ROLES.includes(role)) {
        throw new Error(`ADMIN_ROLE must be one of: ${ADMIN_ROLES.join(", ")}`);
    }

    const user = await prisma.user.upsert({
        where: { email },
        update: { role, passwordHash: null },
        create: { email, name, role },
    });

    console.log(`Admin ready: ${user.email} as ${user.role} (id ${user.id}). Sign in to the admin panel with this Google account.`);
};

createAdmin()
    .catch((error) => {
        console.error("Create admin failed:", error.message);
        process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
