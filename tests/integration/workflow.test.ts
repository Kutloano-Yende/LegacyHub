import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  DEMO, anonClient, createJourney, deleteJourney, orgIdByName,
  signIn, stageStatuses, supabaseConfigured, waitFor,
} from "./harness";
import { journeyProgress } from "@/lib/progress";

const HOME_AFFAIRS = "Home Affairs — Polokwane";
const OTHER_ORG = "Sanlam Life";

const suite = supabaseConfigured ? describe : describe.skip;

suite("LegacyHub family → institution workflow", () => {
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
    const journey = await createJourney(family, "Regression Test Subject");
    journeyId = journey.id;
    stageIds = journey.stageIds;
  });

  afterAll(async () => {
    if (family && journeyId) await deleteJourney(family, journeyId);
    await family?.auth.signOut();
    await officer?.auth.signOut();
  });

  /* ---------------- Authentication & session ---------------- */

  describe("authentication", () => {
    it("signs a family member in and exposes their user", async () => {
      const { data } = await family.auth.getUser();
      expect(data.user?.email).toBe(DEMO.family.email);
    });

    it("restores a session from a stored refresh token", async () => {
      const { data: session } = await family.auth.getSession();
      expect(session.session?.refresh_token).toBeTruthy();

      const restored = anonClient();
      const { data, error } = await restored.auth.setSession({
        access_token: session.session!.access_token,
        refresh_token: session.session!.refresh_token,
      });
      expect(error).toBeNull();
      expect(data.user?.email).toBe(DEMO.family.email);
      await restored.auth.signOut();
    });

    it("rejects a wrong password", async () => {
      const client = anonClient();
      const { error } = await client.auth.signInWithPassword({
        email: DEMO.family.email, password: "not-the-password",
      });
      expect(error).toBeTruthy();
    });

    it("gives a signed-out client no access to any journey", async () => {
      const { data } = await anonClient().from("journeys").select("id");
      expect(data ?? []).toHaveLength(0);
    });
  });

  /* ---------------- Journey loading ---------------- */

  describe("family journey loading", () => {
    it("seeds ten stages automatically on creation", async () => {
      const statuses = await stageStatuses(family, journeyId);
      expect(statuses).toHaveLength(10);
    });

    it("starts with exactly one current stage", async () => {
      const statuses = await stageStatuses(family, journeyId);
      expect(statuses.filter((s) => s === "current")).toHaveLength(1);
      expect(statuses[0]).toBe("current");
    });

    it("stores the ID number in the 13-digit form the schema requires", async () => {
      const { data } = await family
        .from("journeys").select("deceased_id_number").eq("id", journeyId).single();
      expect(data!.deceased_id_number).toMatch(/^\d{13}$/);
    });
  });

  /* ---------------- Submission & routing ---------------- */

  describe("family submission", () => {
    it("creates a submission and assigns a readable reference", async () => {
      const { data, error } = await family
        .from("submissions")
        .insert({
          journey_id: journeyId, org_id: dhaId, stage_id: stageIds[1],
          title: "Unabridged death certificate",
          subject_name: "Regression Test Subject", subject_id_number: "8001015009087",
          subject_province: "Limpopo",
          date_of_death: new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10),
        })
        .select("id, reference, status")
        .single();

      expect(error).toBeNull();
      expect(data!.status).toBe("submitted");
      // The prefix comes from the organisation, so routing is visible in the ref.
      expect(data!.reference).toMatch(/^DHA-\d{4}-\d{4}$/);
    });

    it("attaches documents without orphaning them", async () => {
      const { data: sub } = await family
        .from("submissions").select("id").eq("journey_id", journeyId).limit(1).single();

      const names = ["Death certificate", "ID of the deceased"];
      const { error } = await family
        .from("submission_documents")
        .insert(names.map((name) => ({ submission_id: sub!.id, name })));
      expect(error).toBeNull();

      // The regression: the insert used to send an undefined submission_id, so
      // rows either failed or pointed at nothing.
      const { data: docs } = await family
        .from("submission_documents").select("id, submission_id").eq("submission_id", sub!.id);
      expect(docs).toHaveLength(2);
      expect(docs!.every((d) => d.submission_id === sub!.id)).toBe(true);
    });

    it("logs a creation event", async () => {
      const { data } = await family
        .from("events").select("kind, message").eq("journey_id", journeyId).order("created_at");
      expect(data!.length).toBeGreaterThan(0);
      expect(data![0].kind).toBe("submission.created");
      expect(data![0].message).toContain(HOME_AFFAIRS);
    });
  });

  /* ---------------- RLS isolation ---------------- */

  describe("institution RLS boundary", () => {
    it("hides the family's private records from the officer", async () => {
      for (const table of ["journeys", "journey_stages", "documents", "family_members", "tasks"]) {
        const { data } = await officer.from(table).select("id");
        expect(data ?? [], `officer could read ${table}`).toHaveLength(0);
      }
    });

    it("shows the officer only submissions addressed to their own organisation", async () => {
      const { data: other } = await family.from("submissions").insert({
        journey_id: journeyId, org_id: otherOrgId, stage_id: stageIds[2],
        title: "Funeral policy claim",
        subject_name: "Regression Test Subject", subject_id_number: "8001015009087",
        subject_province: "Limpopo",
        date_of_death: new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10),
      }).select("id, reference").single();

      const { data: visible } = await officer.from("submissions").select("id, org_id");
      expect(visible!.some((s) => s.id === other!.id), "officer saw another org's submission").toBe(false);
      expect(visible!.every((s) => s.org_id === dhaId)).toBe(true);
    });

    it("does not leak which other institutions the family contacted", async () => {
      // The bug this locks down: events were scoped by journey, so a Home Affairs
      // officer could read "submitted to Sanlam Life" and learn the family's insurer.
      const { data } = await officer.from("events").select("message, actor_label");
      const leaked = (data ?? []).filter((e) => e.actor_label !== HOME_AFFAIRS);
      expect(leaked, `officer saw events from ${leaked.map((l) => l.actor_label).join(", ")}`).toHaveLength(0);
    });

    it("blocks the officer from deciding another organisation's submission", async () => {
      const { data: theirs } = await family
        .from("submissions").select("id").eq("org_id", otherOrgId).limit(1).single();

      const { data: updated } = await officer
        .from("submissions").update({ status: "approved" }).eq("id", theirs!.id).select("id");
      expect(updated ?? [], "officer decided another org's case").toHaveLength(0);

      const { data: after } = await family
        .from("submissions").select("status").eq("id", theirs!.id).single();
      expect(after!.status).toBe("submitted");
    });

    it("lets the officer read their own queue", async () => {
      const { data } = await officer.from("submissions").select("id, reference").eq("org_id", dhaId);
      expect(data!.length).toBeGreaterThan(0);
    });
  });

  /* ---------------- Officer decisions ---------------- */

  describe("officer decisions", () => {
    async function ourSubmission() {
      const { data } = await family
        .from("submissions").select("id, stage_id")
        .eq("journey_id", journeyId).eq("org_id", dhaId).limit(1).single();
      return data!;
    }

    it("records a request for more documents, with the note", async () => {
      const sub = await ourSubmission();
      const { error } = await officer.from("submissions")
        .update({ status: "docs_requested", officer_note: "Please attach the marriage certificate." })
        .eq("id", sub.id);
      expect(error).toBeNull();

      const { data } = await family
        .from("submissions").select("status, officer_note").eq("id", sub.id).single();
      expect(data!.status).toBe("docs_requested");
      expect(data!.officer_note).toBe("Please attach the marriage certificate.");
    });

    it("moves to reviewing and logs an event for each change", async () => {
      const sub = await ourSubmission();
      await officer.from("submissions").update({ status: "reviewing" }).eq("id", sub.id);

      const { data } = await family
        .from("events").select("kind").eq("submission_id", sub.id);
      expect(data!.map((e) => e.kind)).toContain("submission.reviewing");
    });

    it("approves, advancing the timeline and stamping decided_at", async () => {
      const sub = await ourSubmission();
      const before = await stageStatuses(family, journeyId);
      expect(before[1]).not.toBe("complete");

      const { error } = await officer.from("submissions")
        .update({ status: "approved", officer_note: "Certificate issued." })
        .eq("id", sub.id);
      expect(error).toBeNull();

      const after = await stageStatuses(family, journeyId);
      // Everything up to the approved stage completes, and the next becomes current.
      expect(after[0]).toBe("complete");
      expect(after[1]).toBe("complete");
      expect(after[2]).toBe("current");
      expect(after.filter((s) => s === "current"), "more than one current stage").toHaveLength(1);

      const { data } = await family
        .from("submissions").select("decided_at, officer_note").eq("id", sub.id).single();
      expect(data!.decided_at).toBeTruthy();
      expect(data!.officer_note).toBe("Certificate issued.");
    });

    it("logs an approval event naming the institution", async () => {
      const sub = await ourSubmission();
      const { data } = await family
        .from("events").select("kind, message").eq("submission_id", sub.id);
      const approval = data!.find((e) => e.kind === "submission.approved");
      expect(approval).toBeTruthy();
      expect(approval!.message).toContain(HOME_AFFAIRS);
    });

    it("records a rejection without advancing the timeline", async () => {
      const { data: other } = await family
        .from("submissions").select("id").eq("org_id", otherOrgId).limit(1).single();
      const before = await stageStatuses(family, journeyId);

      // Rejection is exercised through the owning family here; the officer-side
      // permission for another org is covered by the RLS block above.
      await family.from("submissions").update({ status: "rejected" }).eq("id", other!.id);

      const after = await stageStatuses(family, journeyId);
      expect(after).toEqual(before);
    });
  });

  /* ---------------- Realtime ---------------- */

  describe("realtime", () => {
    it("pushes a stage change to a subscribed family client without refetching", async () => {
      const listener = await signIn("family");
      const received: string[] = [];

      const channel = listener
        .channel(`test-stages-${journeyId}`)
        .on("postgres_changes",
          { event: "*", schema: "public", table: "journey_stages", filter: `journey_id=eq.${journeyId}` },
          (payload) => { received.push((payload.new as { status?: string })?.status ?? "?"); });

      await new Promise<void>((resolve, reject) => {
        channel.subscribe((status) => {
          if (status === "SUBSCRIBED") resolve();
          if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") reject(new Error(status));
        });
        setTimeout(() => reject(new Error("subscribe timed out")), 15_000);
      });

      // SUBSCRIBED means the channel is joined, not that server-side replication
      // is already streaming to it. Mutating immediately races that setup and was
      // the cause of this test intermittently missing the event.
      await new Promise((r) => setTimeout(r, 1_500));

      // Approving stage 4 must reach the listener with no polling on its part.
      const { data: sub } = await family.from("submissions").insert({
        journey_id: journeyId, org_id: dhaId, stage_id: stageIds[3],
        title: "Estate reported to the Master",
        subject_name: "Regression Test Subject", subject_id_number: "8001015009087",
        subject_province: "Limpopo",
        date_of_death: new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10),
      }).select("id").single();

      await officer.from("submissions").update({ status: "approved" }).eq("id", sub!.id);

      await waitFor(async () => received.length > 0, { timeout: 30_000 });
      expect(received.length).toBeGreaterThan(0);

      await listener.removeChannel(channel);
      await listener.auth.signOut();
    });
  });

  /* ---------------- Progress consistency ---------------- */

  describe("progress consistency", () => {
    it("derives the same percentage from live database state", async () => {
      const { data } = await family
        .from("journey_stages").select("id, status").eq("journey_id", journeyId).order("position");

      const steps = data!.map((row, i) => ({
        id: row.id as string, title: `Stage ${i + 1}`, owner: "",
        status: row.status as "complete" | "current" | "upcoming",
        date: "", description: "", documents: [], nextStep: "",
      }));

      const p = journeyProgress(steps);
      const completed = data!.filter((s) => s.status === "complete").length;

      // Every surface renders this one number, so a single assertion covers all.
      expect(p.completed).toBe(completed);
      expect(p.percent).toBe(Math.round((completed / data!.length) * 100));
      expect(p.total).toBe(10);
    });

    it("keeps exactly one current stage after all the decisions above", async () => {
      const statuses = await stageStatuses(family, journeyId);
      expect(statuses.filter((s) => s === "current")).toHaveLength(1);
    });
  });
});
