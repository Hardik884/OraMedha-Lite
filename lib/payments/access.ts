import "server-only";
import { cache } from "react";
import { createServerClient } from "@/lib/supabase/server";

export type Access = {
  /** The paywall switch (app_setting 'paywall'). Off: everyone can use the app. */
  paywall: boolean;
  /** When the PG's paid access ends, or null if they never paid / it ended. */
  accessUntil: string | null;
  /** Can use the app's features now. */
  allowed: boolean;
};

/**
 * Whether the signed-in PG may use the app: always when the paywall is off,
 * otherwise only with paid access that hasn't ended. Cached per request.
 * The database enforces the same rule for new records (see the paywall
 * migration); this decides which screen to show.
 */
export const getAccess = cache(async (): Promise<Access> => {
  const supabase = await createServerClient();
  const [setting, paid] = await Promise.all([
    supabase.from("app_setting").select("value").eq("key", "paywall").maybeSingle(),
    supabase
      .from("payment")
      .select("access_until")
      .eq("status", "paid")
      .order("access_until", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  if (setting.error) throw new Error(`Could not load the paywall setting: ${setting.error.code}`);
  if (paid.error) throw new Error(`Could not load payments: ${paid.error.code}`);

  const paywall = setting.data?.value === true;
  const until = paid.data?.access_until ?? null;
  const active = until !== null && Date.parse(until) > Date.now();
  return { paywall, accessUntil: active ? until : null, allowed: !paywall || active };
});

/** Where a PG without access is sent. */
export const PLAN_PATH = "/plan";
