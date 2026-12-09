import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import { getSupabaseEnv } from "./env";

/**
 * createAdminClient — the service-role client, for the few server-side writes
 * a PG must never be able to make themselves (recording a payment as paid
 * after Razorpay's signature checks out). It bypasses Row Level Security, so:
 *   - server only (`server-only` breaks the build if a client file imports it);
 *   - every caller scopes its writes to the signed-in PG explicitly.
 *
 * Uses the same URL as every other client, so the local-only guard
 * (lib/supabase/env.ts) applies here too.
 */
export function createAdminClient() {
  const { url } = getSupabaseEnv();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
  return createClient<Database>(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
}
