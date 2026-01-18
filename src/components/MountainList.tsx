import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  {
    auth: {
      persistSession: true, // WAJIB TRUE
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: "pkce", // Gunakan flow PKCE untuk Next.js App Router yang lebih stabil
    },
  },
);
