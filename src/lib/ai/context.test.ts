import { describe, expect, it } from "vitest";
import { buildCaseContext, containsIdNumber, type ContextInput } from "@/lib/ai/context";
import type { JourneyStep } from "@/data/mock";
import type { Submission } from "@/lib/use-submissions";

const steps: JourneyStep[] = [
  { id: "s1", title: "Death registered", owner: "Home Affairs", status: "complete", date: "1–3 days", description: "", documents: ["DHA-1663"], nextStep: "" },
  { id: "s2", title: "Death certificate issued", owner: "Home Affairs", status: "complete", date: "Same day", description: "", documents: [], nextStep: "" },
  { id: "s3", title: "Funeral arrangements", owner: "Funeral parlour", status: "current", date: "48 hours", description: "Burial or cremation.", documents: ["Policy schedule", "Death certificate"], nextStep: "Keep the invoice." },
  ...Array.from({ length: 6 }, (_, i): JourneyStep => ({
    id: `s${i + 4}`, title: `Stage ${i + 4}`, owner: "Someone", status: "upcoming",
    date: "—", description: "", documents: [], nextStep: "",
  })),
];

const submissions: Submission[] = [{
  id: "sub1", journey_id: "j1", org_id: "o1", stage_id: "s2",
  reference: "DHA-2026-9455", title: "Unabridged death certificate", status: "approved",
  subject_name: "Thabo Nkosi", subject_id_number: "8001015009087", subject_province: "Limpopo",
  date_of_death: "2026-06-23", officer_note: "Collect at the Polokwane office.",
  created_at: "2026-08-07T10:00:00Z", decided_at: "2026-08-08T09:00:00Z",
  org_name: "Home Affairs — Polokwane",
}];

const base: ContextInput = {
  journeyId: "j1",
  isDemo: false,
  deceasedName: "Thabo Nkosi",
  province: "Limpopo",
  reference: "LH-20260623-3478",
  dateOfDeath: "23 June 2026",
  relationship: "Spouse or partner",
  steps,
  tasks: [
    { label: "Upload certified ID copy", done: false, dueDate: "2026-08-20" },
    { label: "Confirm executor details", done: true },
  ],
  documents: [
    { name: "Death certificate", secured: true },
    { name: "Original will", secured: false },
  ],
  submissions,
};

describe("buildCaseContext", () => {
  const ctx = buildCaseContext(base);

  it("includes the journey basics the AI needs to be specific", () => {
    expect(ctx).toContain("Thabo Nkosi");
    expect(ctx).toContain("Limpopo");
    expect(ctx).toContain("LH-20260623-3478");
  });

  it("states the current stage and its status", () => {
    expect(ctx).toContain("CURRENT STAGE");
    expect(ctx).toContain("Funeral arrangements");
    expect(ctx).toContain("current");
  });

  it("separates secured documents from outstanding ones", () => {
    expect(ctx).toMatch(/Secured:.*Death certificate/);
    expect(ctx).toMatch(/Still outstanding:.*Original will/);
  });

  it("includes tasks with their state", () => {
    expect(ctx).toContain("[open] Upload certified ID copy");
    expect(ctx).toContain("[done] Confirm executor details");
  });

  it("includes submissions, their status and the officer's note", () => {
    expect(ctx).toContain("DHA-2026-9455");
    expect(ctx).toContain("Home Affairs — Polokwane");
    expect(ctx).toContain("approved");
    expect(ctx).toContain("Collect at the Polokwane office.");
  });

  it("reports accurate progress rather than letting the model guess", () => {
    // Two of nine complete.
    expect(ctx).toContain("22%");
    expect(ctx).toContain("2 of 9");
  });

  it("instructs the model not to invent case information", () => {
    expect(ctx.toLowerCase()).toContain("do not invent");
  });

  it("flags demo mode so the AI never implies a demo estate is real", () => {
    expect(buildCaseContext({ ...base, isDemo: true })).toContain("demonstration estate");
  });

  /* ---------------- privacy boundary ---------------- */

  it("never sends the deceased's ID number to the model", () => {
    // The single most sensitive field in the product. It is of no use to the
    // model, and under POPIA sending it to a third party needs a justification
    // we do not have.
    expect(ctx).not.toContain("8001015009087");
    expect(containsIdNumber(ctx)).toBe(false);
  });

  it("does not leak an ID number that appears on a submission row", () => {
    // Submissions carry subject_id_number; the builder must not copy it through.
    const withIds = buildCaseContext({
      ...base,
      submissions: [{ ...submissions[0], subject_id_number: "9202204720083" }],
    });
    expect(withIds).not.toContain("9202204720083");
    expect(containsIdNumber(withIds)).toBe(false);
  });

  it("produces an effectively empty case for someone with no journey data", () => {
    // An institution officer reads no journeys, stages, documents or tasks under
    // RLS, so their context must contain no family information to leak.
    const officerView = buildCaseContext({
      ...base,
      journeyId: null, deceasedName: "", province: "", reference: "", dateOfDeath: "",
      relationship: "", steps: [], tasks: [], documents: [], submissions: [],
    });
    expect(officerView).toContain("Nothing has been submitted");
    expect(officerView).toContain("No tasks recorded");
    expect(officerView).not.toContain("Thabo Nkosi");
    expect(officerView).not.toContain("DHA-2026-9455");
    expect(containsIdNumber(officerView)).toBe(false);
  });

  it("marks demo resources as illustrative so the AI cannot present them as verified", () => {
    const withDemo = buildCaseContext({
      ...base,
      nearby: [{
        id: "d1", name: "Home Affairs — Polokwane", kind: "home_affairs", source: "demo",
        address: "Polokwane", location: { lat: -23.9, lng: 29.46 }, distanceMeters: 2800,
      }],
    });
    expect(withDemo).toContain("illustrative");
  });
});

describe("containsIdNumber", () => {
  it("detects a 13-digit number", () => {
    expect(containsIdNumber("ID is 8001015009087 here")).toBe(true);
  });
  it("ignores shorter and longer runs", () => {
    expect(containsIdNumber("reference 800101500")).toBe(false);
    expect(containsIdNumber("value 80010150090871234")).toBe(false);
  });
});
