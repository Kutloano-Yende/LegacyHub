import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { anonClient, createJourney, deleteJourney, signIn, supabaseConfigured } from "./harness";
import { journeySteps } from "@/data/mock";

/**
 * Foundation for the corrected LegacyHub workflow model.
 *
 * The central correction: death registration and deceased-estate administration
 * are SEPARATE processes, and administration cannot begin until the Master
 * appoints a representative. These tests lock that model in — both the seeded
 * database timeline and the signed-out demo — and confirm the new death_event /
 * estate entities exist and stay family-private.
 */
const suite = supabaseConfigured ? describe : describe.skip;

describe("workflow model (signed-out demo)", () => {
  it("registers the death before any Master stage", () => {
    const firstMaster = journeySteps.findIndex((s) => s.owner.includes("Master"));
    const certificate = journeySteps.findIndex((s) => s.title.toLowerCase().includes("certificate"));
    expect(certificate).toBeGreaterThanOrEqual(0);
    // Death certificate is a Home Affairs step and must precede the Master.
    expect(certificate).toBeLessThan(firstMaster);
  });

  it("never implies the Master registers the death or issues the certificate", () => {
    const registration = journeySteps.filter(
      (s) => s.title.toLowerCase().includes("death regist") || s.title.toLowerCase().includes("certificate"),
    );
    expect(registration.length).toBeGreaterThan(0);
    for (const s of registration) {
      expect(s.owner).toContain("Home Affairs");
      expect(s.owner).not.toContain("Master");
    }
  });

  it("places the representative-appointment stage between reporting and administration", () => {
    const reported = journeySteps.findIndex((s) => s.title === "Estate reported to the Master");
    const appointed = journeySteps.findIndex((s) => s.title === "Representative appointed");
    const admin = journeySteps.findIndex((s) => s.title === "Estate administration");
    expect(appointed).toBeGreaterThan(reported);
    expect(admin).toBeGreaterThan(appointed);
  });

  it("does not state an unverified small-estate rand threshold in stage copy", () => {
    // The R250,000 figure changes over time; it must be verified before it is
    // presented as a rule. The appointment stage says "a small estate" instead.
    const appt = journeySteps.find((s) => s.title === "Representative appointed");
    expect(appt?.description).not.toMatch(/R\s?250|250\s?000/);
  });
});

suite("estate foundation (real database)", () => {
  let family: SupabaseClient;
  let journeyId: string;

  beforeAll(async () => {
    family = await signIn("family");
    journeyId = (await createJourney(family, "Estate Foundation Subject")).id;
  });

  afterAll(async () => {
    if (family && journeyId) await deleteJourney(family, journeyId);
    await family?.auth.signOut();
  });

  it("seeds ten stages including the appointment, in order", async () => {
    const { data } = await family
      .from("journey_stages").select("position,title,owner").eq("journey_id", journeyId).order("position");
    const stages = data ?? [];
    expect(stages).toHaveLength(10);

    const titleAt = (p: number) => stages.find((s) => s.position === p)?.title;
    expect(titleAt(4)).toBe("Estate reported to the Master");
    expect(titleAt(5)).toBe("Representative appointed");
    expect(titleAt(8)).toBe("Estate administration");
  });

  it("keeps death-registration stages under Home Affairs, not the Master", async () => {
    const { data } = await family
      .from("journey_stages").select("title,owner").eq("journey_id", journeyId).order("position");
    const cert = (data ?? []).find((s) => s.title.includes("certificate"));
    expect(cert?.owner).toContain("Home Affairs");
  });

  it("creates a death_event for the journey, distinct from the estate", async () => {
    const { data, error } = await family
      .from("death_event").select("id,notification_status,certificate_status").eq("journey_id", journeyId).single();
    expect(error).toBeNull();
    expect(data!.notification_status).toBe("not_started");
    expect(data!.certificate_status).toBe("not_issued");
  });

  it("creates an estate for the journey with a starting status", async () => {
    const { data, error } = await family
      .from("estate").select("estate_reference,estate_status,will_status").eq("journey_id", journeyId).single();
    expect(error).toBeNull();
    expect(data!.estate_status).toBe("identified");
    expect(data!.will_status).toBe("unknown");
    expect(data!.estate_reference).toMatch(/^EST-/);
  });

  it("lets the family update their own death_event and estate", async () => {
    const d = await family.from("death_event")
      .update({ has_will: true, notification_status: "in_progress" }).eq("journey_id", journeyId).select("has_will");
    expect(d.error).toBeNull();
    expect(d.data![0].has_will).toBe(true);

    const e = await family.from("estate")
      .update({ estimated_value: 2_400_000, will_status: "testate" }).eq("journey_id", journeyId).select("estimated_value");
    expect(e.error).toBeNull();
  });

  it("keeps death_event and estate invisible to a signed-out caller", async () => {
    const anon = anonClient();
    for (const table of ["death_event", "estate"]) {
      const { data } = await anon.from(table).select("id");
      expect(data ?? [], `anon could read ${table}`).toHaveLength(0);
    }
  });

  it("keeps death_event and estate invisible to an institution officer", async () => {
    const officer = await signIn("officer");
    for (const table of ["death_event", "estate"]) {
      const { data } = await officer.from(table).select("id");
      expect(data ?? [], `officer could read ${table}`).toHaveLength(0);
    }
    await officer.auth.signOut();
  });
});
