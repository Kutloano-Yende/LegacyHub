import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createJourney, deleteJourney, orgIdByName, signIn, stageStatuses, supabaseConfigured,
} from "./harness";

const HOME_AFFAIRS = "Home Affairs — Polokwane";
const OTHER_ORG = "Sanlam Life";

const suite = supabaseConfigured ? describe : describe.skip;

/**
 * Officer notes are the one piece of writing that crosses from an institution
 * back to a grieving family. They used to be reachable only from the stage that
 * held the submission — and approving completes that stage, so the note vanished
 * from view at the exact moment it mattered.
 *
 * These tests assert the note is persisted, readable by the family after the
 * stage completes, and still invisible to unrelated institutions.
 */
suite("officer notes", () => {
  let family: SupabaseClient;
  let officer: SupabaseClient;
  let dhaId: string;
  let otherOrgId: string;
  let journeyId: string;
  let stageIds: string[];

  beforeAll(async () => {
    family = await signIn("family");
    officer = await signIn("officer");
    dhaId = await orgIdByName(family, HOME_AFFAIRS);
    otherOrgId = await orgIdByName(family, OTHER_ORG);
    const journey = await createJourney(family, "Officer Note Subject");
    journeyId = journey.id;
    stageIds = journey.stageIds;
  });

  afterAll(async () => {
    if (family && journeyId) await deleteJourney(family, journeyId);
    await family?.auth.signOut();
    await officer?.auth.signOut();
  });

  async function submitTo(orgId: string, stageIndex: number, title: string) {
    const { data, error } = await family.from("submissions").insert({
      journey_id: journeyId, org_id: orgId, stage_id: stageIds[stageIndex], title,
      subject_name: "Officer Note Subject", subject_id_number: "8001015009087",
      subject_province: "Limpopo",
      date_of_death: new Date(Date.now() - 40 * 864e5).toISOString().slice(0, 10),
    }).select("id, reference").single();
    if (error) throw new Error(error.message);
    return data as { id: string; reference: string };
  }

  it("persists a note when documents are requested", async () => {
    const sub = await submitTo(dhaId, 1, "Unabridged death certificate");
    const note = "Please attach a certified copy of the marriage certificate.";

    const { error } = await officer.from("submissions")
      .update({ status: "docs_requested", officer_note: note }).eq("id", sub.id);
    expect(error).toBeNull();

    const { data } = await family
      .from("submissions").select("officer_note, status").eq("id", sub.id).single();
    expect(data!.officer_note).toBe(note);
    expect(data!.status).toBe("docs_requested");
  });

  it("keeps the approval note readable after the stage completes", async () => {
    const { data: sub } = await family
      .from("submissions").select("id, stage_id")
      .eq("journey_id", journeyId).eq("org_id", dhaId).limit(1).single();
    const note = "Certificate issued. Collect at the Polokwane office.";

    await officer.from("submissions")
      .update({ status: "approved", officer_note: note }).eq("id", sub!.id);

    // The stage this submission belonged to is now complete...
    const statuses = await stageStatuses(family, journeyId);
    expect(statuses[1]).toBe("complete");

    // ...and the note must still be readable. This is the regression: the note
    // was previously only rendered for the selected stage, so completing it put
    // the reply out of reach.
    const { data } = await family
      .from("submissions")
      .select("officer_note, status, decided_at, organizations(name)")
      .eq("id", sub!.id)
      .single();

    expect(data!.officer_note).toBe(note);
    expect(data!.status).toBe("approved");
    expect(data!.decided_at).toBeTruthy();
    // The history names the institution, so it needs the join to resolve.
    expect((data!.organizations as { name?: string } | null)?.name).toBe(HOME_AFFAIRS);
  });

  it("returns every response in one query for the history panel", async () => {
    await submitTo(otherOrgId, 2, "Funeral policy claim");

    const { data, error } = await family
      .from("submissions")
      .select("*, organizations(name)")
      .eq("journey_id", journeyId)
      .order("created_at", { ascending: false });

    expect(error).toBeNull();
    expect(data!.length).toBeGreaterThanOrEqual(2);
    // Every row must carry an institution name; "Institution" fallback in the UI
    // should never be what a family actually sees.
    expect(data!.every((r) => (r.organizations as { name?: string } | null)?.name)).toBe(true);
  });

  /**
   * A family must never be able to decide their own case. Only the institution
   * holding it can, which is why the UPDATE policy is org-scoped — the family
   * has read access to the reply and nothing more.
   */
  it("does not let the family change a submission's status or write a note", async () => {
    const { data: other } = await family
      .from("submissions").select("id, status")
      .eq("journey_id", journeyId).eq("org_id", otherOrgId).limit(1).single();

    const { data: updated } = await family.from("submissions")
      .update({ status: "approved", officer_note: "Self-approved." })
      .eq("id", other!.id)
      .select("id");
    expect(updated ?? [], "family decided their own submission").toHaveLength(0);

    const { data: after } = await family
      .from("submissions").select("status, officer_note").eq("id", other!.id).single();
    expect(after!.status).toBe(other!.status);
    expect(after!.officer_note).toBeNull();
  });

  it("records a rejection note without advancing the timeline", async () => {
    const sub = await submitTo(dhaId, 5, "Insurance & policy claims");
    const before = await stageStatuses(family, journeyId);

    const { error } = await officer.from("submissions")
      .update({ status: "rejected", officer_note: "We could not verify the policy number." })
      .eq("id", sub.id);
    expect(error).toBeNull();

    const { data } = await family
      .from("submissions").select("officer_note, status, decided_at").eq("id", sub.id).single();
    expect(data!.officer_note).toBe("We could not verify the policy number.");
    expect(data!.status).toBe("rejected");
    expect(data!.decided_at).toBeTruthy();

    // A rejection must not move the timeline — only an approval does.
    expect(await stageStatuses(family, journeyId)).toEqual(before);
  });

  it("does not expose another institution's submission or note to the officer", async () => {
    const { data } = await officer.from("submissions").select("id, org_id, officer_note");
    expect(data!.every((r) => r.org_id === dhaId), "officer saw another org's submission").toBe(true);
  });

  it("still hides the family's private records from the officer", async () => {
    for (const table of ["journeys", "journey_stages", "documents", "family_members", "tasks"]) {
      const { data } = await officer.from(table).select("id");
      expect(data ?? [], `officer could read ${table}`).toHaveLength(0);
    }
  });
});
