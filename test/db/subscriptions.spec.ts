/**
 * Monthly autopay: only the server writes subscriptions, a PG reads their
 * own, and a subscription gives no access by itself — a paid month does.
 */
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/types/database.types";
import { loadTemplates, noSession, onboardedPg, signedInUser, URL, type Client } from "./helpers";

const admin = createClient<Database>(URL, process.env.TEST_SUPABASE_SERVICE_ROLE_KEY!, noSession);
const id = (prefix: string) => `${prefix}_${randomUUID().replace(/-/g, "").slice(0, 14)}`;

let a: { client: Client; id: string };
let b: { client: Client; id: string };
const sub = id("sub");

beforeAll(async () => {
  const probe = await signedInUser("sub-probe");
  const ct = Object.values(await loadTemplates(probe.client))[0]!;
  a = await onboardedPg("sub-a", ct.specialtyId);
  b = await onboardedPg("sub-b", ct.specialtyId);
  const { error } = await admin
    .from("subscription")
    .insert({ pg_id: a.id, subscription_id: sub, plan: "monthly", amount_paise: 19_900, status: "active" });
  if (error) throw error;
});

describe("subscription", () => {
  it("is readable only by its own PG", async () => {
    expect((await a.client.from("subscription").select("subscription_id")).data).toEqual([{ subscription_id: sub }]);
    expect((await b.client.from("subscription").select("subscription_id")).data).toEqual([]);
  });

  it("can't be created or changed by a PG", async () => {
    const forged = await b.client
      .from("subscription")
      .insert({ pg_id: b.id, subscription_id: id("sub"), plan: "monthly", amount_paise: 19_900, status: "active" });
    expect(forged.error).not.toBeNull();
    expect((await a.client.from("subscription").update({ status: "cancelled" }).eq("subscription_id", sub)).error).not.toBeNull();
    expect((await a.client.from("subscription").delete().eq("subscription_id", sub)).error).not.toBeNull();
  });

  it("gives no access until a month is paid", async () => {
    expect((await a.client.rpc("my_access").single()).data?.paid_until).toBeNull();

    const until = new Date(Date.now() + 34 * 24 * 3600_000).toISOString();
    const month = {
      pg_id: a.id,
      plan: "monthly",
      amount_paise: 19_900,
      payment_id: id("pay"),
      subscription_id: sub,
      status: "paid",
      paid_at: new Date().toISOString(),
      access_from: new Date().toISOString(),
      access_until: until,
    };
    expect((await admin.from("payment").insert(month)).error).toBeNull();
    expect(Date.parse((await a.client.rpc("my_access").single()).data!.paid_until)).toBe(Date.parse(until));
    // The same charge reported twice is recorded once.
    expect((await admin.from("payment").insert(month)).error?.code).toBe("23505");
  });
});
