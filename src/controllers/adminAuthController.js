import { prisma } from "../config/prisma.js";
import { generateToken } from "../utils/generateToken.js";
import { isAdminRole, permissionsFor } from "../config/permissions.js";
import { fetchSupabaseUser, isSupabaseConfigured } from "../utils/supabaseAuth.js";

// Supabase has already verified the token (fetchSupabaseUser), so its payload
// can be read here without checking the signature again.
const readTokenClaims = (accessToken) => {
    try {
        const payload = accessToken.split(".")[1];
        return JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    } catch {
        return {};
    }
};

// The session must come from a Google sign-in (an OAuth session) and the
// Supabase account must have a Google identity for the same email. A Supabase
// session from email + password or a magic link is rejected.
const isGoogleSession = (accessToken, supabaseUser) => {
    const { amr = [] } = readTokenClaims(accessToken);
    const signedInWithOAuth = amr.some((entry) => entry?.method === "oauth");

    const email = supabaseUser.email.toLowerCase();
    const hasGoogleIdentity = (supabaseUser.identities || []).some(
        (identity) =>
            identity.provider === "google" &&
            (identity.identity_data?.email || "").toLowerCase() === email
    );

    return signedInWithOAuth && hasGoogleIdentity;
};

// POST /api/admin/auth/google  { accessToken }
// The admin panel signs in with Google through Supabase Auth
// (supabase.auth.signInWithOAuth({ provider: "google" })) and sends
// session.access_token here. Admins are never created by signing in: the
// email must already belong to an admin account (added by a SUPER_ADMIN via
// POST /api/admin/admins, or with `npm run create-admin`).
// On first sign-in the Supabase user ID is stored on the account, and later
// sign-ins must come from that same Google account.
export const googleAdminLogin = async (req, res) => {
    try {
        const { accessToken } = req.body || {};

        if (!isSupabaseConfigured()) {
            console.error("Google admin login: SUPABASE_URL or SUPABASE_ANON_KEY is not set");
            return res.status(500).json({
                success: false,
                message: "Google sign-in is not configured"
            });
        }

        if (!accessToken) {
            return res.status(400).json({
                success: false,
                message: "Supabase access token is required"
            });
        }

        const supabaseUser = await fetchSupabaseUser(accessToken);

        if (!supabaseUser) {
            return res.status(401).json({
                success: false,
                message: "Google account verification failed"
            });
        }

        if (!isGoogleSession(accessToken, supabaseUser)) {
            return res.status(403).json({
                success: false,
                message: "Admins must sign in with Google"
            });
        }

        let user = await prisma.user.findUnique({
            where: { email: supabaseUser.email.toLowerCase() },
        });

        if (!user || !isAdminRole(user.role)) {
            return res.status(403).json({
                success: false,
                message: "Admin access denied"
            });
        }

        if (user.supabaseId && user.supabaseId !== supabaseUser.id) {
            return res.status(403).json({
                success: false,
                message: "This email is linked to a different Google account"
            });
        }

        if (!user.supabaseId) {
            const meta = supabaseUser.user_metadata || {};
            user = await prisma.user.update({
                where: { id: user.id },
                data: {
                    supabaseId: supabaseUser.id,
                    avatarUrl: user.avatarUrl || meta.avatar_url || meta.picture || null,
                },
            });
        }

        return res.status(200).json({
            success: true,
            message: "Admin login successful",
            token: generateToken(user),
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                permissions: permissionsFor(user.role),
            },
        });
    } catch (error) {
        console.error("Google admin login error:", error);

        return res.status(500).json({
            success: false,
            message: "Google sign-in failed"
        });
    }
};

// GET /api/admin/auth/me  (Bearer token)
// The signed-in admin with their current role and permissions, read from the
// database so the admin panel sees role changes without signing in again.
export const getAdminMe = async (req, res) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            select: { id: true, name: true, email: true, avatarUrl: true, role: true },
        });

        if (!user || !isAdminRole(user.role)) {
            return res.status(403).json({
                success: false,
                message: "Admin access denied"
            });
        }

        return res.status(200).json({
            success: true,
            user: { ...user, permissions: permissionsFor(user.role) },
        });
    } catch (error) {
        console.error("Admin me error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to load admin"
        });
    }
};
