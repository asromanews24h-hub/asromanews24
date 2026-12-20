import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
/** Service-role client: server only. Never import in Client Components. */
export function createAdminClient() {
  return createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
}
