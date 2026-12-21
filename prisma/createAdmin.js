// Allow a Google account to sign in to the admin panel: creates an ADMIN
// account for the email, or gives an existing account the ADMIN role.
// Admins sign in with Google only, so no password is set (any old one is removed).
// Usage: ADMIN_EMAIL=you@gmail.com ADMIN_NAME='Admin' npm run create-admin
import "dotenv/config";
import { prisma } from "../src/config/prisma.js";

const createAdmin = async () => {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const name = process.env.ADMIN_NAME?.trim() || "Admin";

    if (!email) {
        throw new Error("Set ADMIN_EMAIL to the admin's Google account email");
    }

    const user = await prisma.user.upsert({
        where: { email },
        update: { role: "ADMIN", passwordHash: null },
        create: { email, name, role: "ADMIN" },
    });

    console.log(`Admin ready: ${user.email} (id ${user.id}). Sign in to the admin panel with this Google account.`);
};

createAdmin()
    .catch((error) => {
        console.error("Create admin failed:", error.message);
        process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
