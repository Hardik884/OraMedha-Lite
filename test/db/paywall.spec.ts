/**
 * The paywall in the database: with the switch on, a PG without paid access
 * can't add patients/cases (even through the SECURITY DEFINER function the
 * app uses); with access they can; with the switch off nothing changes.
 */
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/types/database.types";
import { loadTemplates, noSession, onboardedPg, signedInUser, URL, type Client, type TemplateCaseType } from "./helpers";

const admin = createClient<Database>(URL, process.env.TEST_SUPABASE_SERVICE_ROLE_KEY!, noSession);

let pg: { client: Client; id: string };
let ct: TemplateCaseType;

const setPaywall = async (on: boolean) => {
  const { error } = await admin.from("app_setting").update({ value: on }).eq("key", "paywall");
  if (error) throw error;
};

function newPatient(client: Client) {
  return client.rpc("create_patient_with_case", {
    p_patient_id: randomUUID(),
    p_case_id: randomUUID(),
    p_full_name: "Paywall Test",
    p_phone: "9876500077",
    p_case_type_id: ct.id,
    p_stage_id: ct.stageIds[0]!,
    p_tooth: ct.toothRequired ? "36" : undefined,
  });
}

async function grantAccess(pgId: string, untilMs: number) {
  const now = Date.now();
  const { error } = await admin.from("payment").insert({
    pg_id: pgId,
    plan: "lifetime",
    amount_paise: 19_900,
    order_id: `order_${randomUUID().replace(/-/g, "").slice(0, 14)}`,
    receipt: "om_test",
    status: "paid",
    payment_id: `pay_${randomUUID().replace(/-/g, "").slice(0, 14)}`,
    paid_at: new Date(now).toISOString(),
    access_from: new Date(Math.min(now, untilMs) - 1000).toISOString(),
    access_until: new Date(untilMs).toISOString(),
  });
  if (error) throw error;
}

beforeAll(async () => {
  const probe = await signedInUser("paywall-probe");
  ct = Object.values(await loadTemplates(probe.client))[0]!;
  pg = await onboardedPg("paywall", ct.specialtyId);
});

afterAll(async () => {
  // The other specs expect the paywall off (its default).
  await setPaywall(false);
});

describe("paywall", () => {
  it("is off by default: nothing changes", async () => {
    expect((await newPatient(pg.client)).error).toBeNull();
  });

  it("is readable by PGs but only the team can switch it", async () => {
    expect((await pg.client.from("app_setting").select("value").eq("key", "paywall").single()).data?.value).toBe(false);
    await pg.client.from("app_setting").update({ value: false }).eq("key", "paywall");
    await setPaywall(true);
    await pg.client.from("app_setting").update({ value: false }).eq("key", "paywall");
    expect((await admin.from("app_setting").select("value").eq("key", "paywall").single()).data?.value).toBe(true);
  });

  it("when on, refuses new records without paid access", async () => {
    await setPaywall(true);
    const { error } = await newPatient(pg.client);
    expect(error?.message).toContain("payment required");
  });

  it("refuses with access that has ended", async () => {
    const other = await onboardedPg("paywall-expired", ct.specialtyId);
    await grantAccess(other.id, Date.now() - 60_000);
    await setPaywall(true);
    expect((await newPatient(other.client)).error?.message).toContain("payment required");
  });

  it("allows it once paid", async () => {
    await setPaywall(true);
    await grantAccess(pg.id, Date.now() + 365 * 24 * 3600_000);
    expect((await newPatient(pg.client)).error).toBeNull();
  });

  it("lets in a PG with free access from the team, and not after it's removed", async () => {
    const email = `free-${randomUUID()}@oramedha.test`;
    const { data: created } = await admin.auth.admin.createUser({ email, password: `pw-${randomUUID()}`, email_confirm: true });
    const client = createClient<Database>(URL, process.env.TEST_SUPABASE_ANON_KEY!, noSession);
    const password = `pw-${randomUUID()}`;
    await admin.auth.admin.updateUserById(created.user!.id, { password });
    await client.auth.signInWithPassword({ email, password });
    await client.from("pg_profile").insert({ id: created.user!.id, full_name: "Free PG", college: "Test College", specialty_id: ct.specialtyId });
    await client.from("pg_preferences").insert({});
    await setPaywall(true);

    expect((await newPatient(client)).error?.message).toContain("payment required");

    expect((await admin.from("access_grant").insert({ email, note: "test" })).error).toBeNull();
    expect((await newPatient(client)).error).toBeNull();
    const mine = (await client.rpc("my_access").single()).data;
    expect(mine).toMatchObject({ paywall: true, free_access: true });

    await admin.from("access_grant").delete().eq("email", email);
    expect((await newPatient(client)).error?.message).toContain("payment required");
  });

  it("keeps the free-access list out of the API", async () => {
    expect((await pg.client.from("access_grant").select("email")).error).not.toBeNull();
    expect((await pg.client.from("access_grant").insert({ email: "me@oramedha.test" })).error).not.toBeNull();
  });
});
