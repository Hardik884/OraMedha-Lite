import "server-only";
import { cache } from "react";
import { createServerClient } from "@/lib/supabase/server";

export type Access = {
  /** The paywall switch (app_setting 'paywall'). Off: everyone can use the app. */
  paywall: boolean;
  /** When the PG's paid access ends (far future for lifetime), or null if they haven't paid. */
  accessUntil: string | null;
  /** Free access given by the team (access_grant). */
  freeAccess: boolean;
  /** Can use the app's features now. */
  allowed: boolean;
};

/**
 * Whether the signed-in PG may use the app: always when the paywall is off,
 * otherwise with paid access or free access from the team. Cached per
 * request. The database enforces the same rule for new records (paywall
 * migration); this decides which screen to show.
 */
export const getAccess = cache(async (): Promise<Access> => {
  const supabase = await createServerClient();
  const { data, error } = await supabase.rpc("my_access").maybeSingle();
  if (error) throw new Error(`Could not load access: ${error.code}`);
  const paywall = data?.paywall === true;
  const accessUntil = data?.paid_until ?? null;
  const freeAccess = data?.free_access === true;
  return { paywall, accessUntil, freeAccess, allowed: !paywall || accessUntil !== null || freeAccess };
});

/** Where a PG without access is sent. */
export const PLAN_PATH = "/plan";
