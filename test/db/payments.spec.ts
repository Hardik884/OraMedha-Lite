/**
 * Payments: only the server (service role) writes; a PG reads their own rows
 * and can never insert one or mark one paid.
 */
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/types/database.types";
import { loadTemplates, noSession, onboardedPg, signedInUser, URL, type Client } from "./helpers";

const SERVICE = process.env.TEST_SUPABASE_SERVICE_ROLE_KEY!;
const admin = createClient<Database>(URL, SERVICE, noSession);

let a: { client: Client; id: string };
let b: { client: Client; id: string };
const orderId = () => `order_${randomUUID().replace(/-/g, "").slice(0, 14)}`;

beforeAll(async () => {
  const probe = await signedInUser("pay-probe");
  const ct = Object.values(await loadTemplates(probe.client))[0]!;
  a = await onboardedPg("pay-a", ct.specialtyId);
  b = await onboardedPg("pay-b", ct.specialtyId);
});

describe("payment", () => {
  it("lets a PG read only their own payments", async () => {
    const id = orderId();
    const inserted = await admin.from("payment").insert({ pg_id: a.id, plan: "lifetime", amount_paise: 99_900, order_id: id, receipt: "om_test" });
    expect(inserted.error).toBeNull();
    expect((await a.client.from("payment").select("order_id").eq("order_id", id)).data).toEqual([{ order_id: id }]);
    expect((await b.client.from("payment").select("order_id").eq("order_id", id)).data).toEqual([]);
  });

  it("never lets a PG create a payment or mark one paid", async () => {
    const forged = await a.client
      .from("payment")
      .insert({ pg_id: a.id, plan: "lifetime", amount_paise: 100, order_id: orderId(), receipt: "om_forged" });
    expect(forged.error).not.toBeNull();

    const id = orderId();
    await admin.from("payment").insert({ pg_id: a.id, plan: "lifetime", amount_paise: 99_900, order_id: id, receipt: "om_test" });
    await a.client
      .from("payment")
      .update({ status: "paid", payment_id: "pay_FORGED000001", paid_at: new Date().toISOString() })
      .eq("order_id", id);
    const row = await admin.from("payment").select("status").eq("order_id", id).single();
    expect(row.data?.status).toBe("created");
  });

  it("refuses amounts under ₹1 and a paid row without its payment id", async () => {
    expect((await admin.from("payment").insert({ pg_id: a.id, plan: "lifetime", amount_paise: 99, order_id: orderId(), receipt: "x" })).error).not.toBeNull();
    expect(
      (await admin.from("payment").insert({ pg_id: a.id, plan: "lifetime", amount_paise: 99_900, order_id: orderId(), receipt: "x", status: "paid" })).error,
    ).not.toBeNull();
  });
});
