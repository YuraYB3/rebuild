/** Next.js inlines NEXT_PUBLIC_ values at build time, so each name has to be written out in full. */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

/** Null when cloud sync is not configured. The app then works on this device only. */
export const supabaseConfig = url && key ? { url, key } : null;
