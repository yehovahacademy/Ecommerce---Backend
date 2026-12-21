// Accepts the full project URL, or just the project ref (e.g. "abcd1234"),
// which is expanded to https://abcd1234.supabase.co.
const normalizeSupabaseUrl = (value) => {
    const trimmed = value?.trim().replace(/\/+$/, "");
    if (!trimmed) return "";
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    if (/^[a-z0-9]+$/i.test(trimmed)) return `https://${trimmed}.supabase.co`;
    return `https://${trimmed}`;
};

export const isSupabaseConfigured = () =>
    Boolean(normalizeSupabaseUrl(process.env.SUPABASE_URL) && process.env.SUPABASE_ANON_KEY?.trim());

// Asks Supabase who an access token (session.access_token from supabase-js)
// belongs to, so revoked or expired sessions are rejected and no JWT signing
// keys are needed here. Returns the Supabase user, or null if the token is
// invalid or the email is not confirmed.
export const fetchSupabaseUser = async (accessToken) => {
    const response = await fetch(`${normalizeSupabaseUrl(process.env.SUPABASE_URL)}/auth/v1/user`, {
        headers: {
            Authorization: `Bearer ${accessToken}`,
            apikey: process.env.SUPABASE_ANON_KEY.trim(),
        },
    });

    const supabaseUser = response.ok ? await response.json() : null;

    if (!supabaseUser?.id || !supabaseUser.email || !supabaseUser.email_confirmed_at) return null;

    return supabaseUser;
};
