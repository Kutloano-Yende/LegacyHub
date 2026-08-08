import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { friendlyError, supabase, type JourneyRow, type StageRow } from "@/lib/supabase";
import { demoCase, journeySteps, type JourneyStep, type JourneyStatus } from "@/data/mock";

export type JourneyView = {
  journeyId: string | null;
  name: string;
  province: string;
  reference: string;
  dateOfDeath: string;
  /** Raw values the submission flow needs; display strings above are formatted. */
  idNumber: string;
  dateOfDeathISO: string;
  relationship: string;
  steps: JourneyStep[];
  isDemo: boolean;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  setStageStatus: (stageId: string, status: JourneyStatus) => Promise<string | null>;
};

const DEMO_STAGE_KEY = "legacyhub-demo-stage-statuses";

function demoSteps(): JourneyStep[] {
  if (typeof window === "undefined") return journeySteps;
  try {
    const stored = JSON.parse(window.localStorage.getItem(DEMO_STAGE_KEY) ?? "{}") as Record<string, JourneyStatus>;
    return journeySteps.map((step, index) => ({ ...step, id: `demo-stage-${index}`, status: stored[`demo-stage-${index}`] ?? step.status }));
  } catch {
    return journeySteps;
  }
}

function demoView(): Omit<JourneyView, "refresh" | "setStageStatus"> { return {
  journeyId: null,
  name: demoCase.name,
  province: demoCase.province,
  reference: demoCase.caseReference,
  dateOfDeath: demoCase.dateOfDeath,
  idNumber: "8001015009087",
  dateOfDeathISO: new Date().toISOString().slice(0, 10),
  relationship: "Spouse or partner",
  steps: demoSteps(),
  isDemo: true,
  loading: false,
  error: null,
}; }

function toStep(row: StageRow): JourneyStep {
  return {
    id: row.id,
    title: row.title,
    owner: row.owner,
    status: row.status,
    date: row.duration ?? "—",
    description: row.description ?? "",
    documents: row.documents ?? [],
    nextStep: row.next_step ?? "",
  };
}

function reference(journey: JourneyRow): string {
  return `LH-${journey.date_of_death.replace(/-/g, "").slice(0, 8)}-${journey.id.slice(0, 4).toUpperCase()}`;
}

export function useJourney(requestedId?: string | null): JourneyView {
  const { user, loading: authLoading } = useAuth();
  const [view, setView] = useState<Omit<JourneyView, "refresh" | "setStageStatus">>({ ...demoView(), loading: true });

  const load = useCallback(async () => {
    if (authLoading) return;
    if (!user || !supabase) {
      setView(demoView());
      return;
    }

    setView((current) => ({ ...current, loading: true, error: null }));
    let query = supabase.from("journeys").select("*").eq("owner_id", user.id);
    query = requestedId
      ? query.eq("id", requestedId)
      : query.eq("status", "active").order("created_at", { ascending: false }).limit(1);

    const { data: journey, error: journeyError } = await query.maybeSingle<JourneyRow>();
    if (journeyError) {
      setView({ ...demoView(), error: friendlyError(journeyError.message) });
      return;
    }
    if (!journey) {
      setView({ ...demoView(), error: null });
      return;
    }

    const { data: stages, error: stageError } = await supabase
      .from("journey_stages")
      .select("*")
      .eq("journey_id", journey.id)
      .order("position");

    if (stageError) {
      setView({ ...demoView(), error: friendlyError(stageError.message) });
      return;
    }

    const mappedStages = (stages ?? []).map(toStep);
    setView({
      journeyId: journey.id,
      name: journey.deceased_name,
      province: journey.province,
      reference: reference(journey),
      dateOfDeath: new Date(`${journey.date_of_death}T00:00:00`).toLocaleDateString("en-ZA", {
        day: "numeric", month: "long", year: "numeric",
      }),
      idNumber: journey.deceased_id_number,
      dateOfDeathISO: journey.date_of_death,
      relationship: journey.relationship,
      steps: mappedStages.length ? mappedStages : journeySteps,
      isDemo: false,
      loading: false,
      error: mappedStages.length ? null : "This journey has no generated stages yet.",
    });
  }, [authLoading, requestedId, user]);

  useEffect(() => { void load(); }, [load]);

  /**
   * Realtime was enabled on journey_stages in the database, but nothing
   * subscribed to it — so when an institution approved a submission the trigger
   * advanced the stages server-side and the family's screen kept showing the old
   * timeline until they happened to reload. The whole "your timeline moves the
   * moment they respond" promise silently did nothing.
   *
   * Subscribing here is what actually delivers it. RLS applies to realtime too,
   * so a family only ever receives rows from their own journey.
   */
  useEffect(() => {
    if (!supabase || !view.journeyId) return;
    const client = supabase;
    const channel = client
      .channel(`journey-stages-${view.journeyId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "journey_stages", filter: `journey_id=eq.${view.journeyId}` },
        () => { void load(); },
      )
      .subscribe();
    return () => { void client.removeChannel(channel); };
  }, [view.journeyId, load]);

  const setStageStatus = useCallback(async (stageId: string, status: JourneyStatus) => {
    if (view.isDemo) {
      const index = view.steps.findIndex((step) => step.id === stageId);
      if (index < 0) return "We couldn't find that stage.";
      const steps = view.steps.map((step, stepIndex) => {
        if (status === "complete") {
          if (stepIndex <= index) return { ...step, status: "complete" as const };
          if (stepIndex === index + 1) return { ...step, status: "current" as const };
          return { ...step, status: "upcoming" as const };
        }
        if (stepIndex < index) return { ...step, status: "complete" as const };
        if (stepIndex === index) return { ...step, status: "current" as const };
        return { ...step, status: "upcoming" as const };
      });
      window.localStorage.setItem(DEMO_STAGE_KEY, JSON.stringify(Object.fromEntries(steps.map((step) => [step.id, step.status]))));
      setView((current) => ({ ...current, steps }));
      return null;
    }
    if (!supabase || !user) return "Sign in to update journey stages.";
    const client = supabase;
    const index = view.steps.findIndex((step) => step.id === stageId);
    if (index < 0) return "We couldn't find that stage.";
    const currentIndex = status === "complete" ? Math.min(index + 1, view.steps.length - 1) : index;
    const results = await Promise.all(view.steps.map((step, stepIndex) => {
      if (!step.id) return Promise.resolve({ error: null });
      const nextStatus: JourneyStatus = stepIndex < currentIndex ? "complete" : stepIndex === currentIndex ? (currentIndex === view.steps.length - 1 && status === "complete" ? "complete" : "current") : "upcoming";
      return client.from("journey_stages").update({ status: nextStatus, completed_at: nextStatus === "complete" ? new Date().toISOString() : null }).eq("id", step.id);
    }));
    const failed = results.find((result) => result.error)?.error;
    if (failed) return friendlyError(failed.message);
    await load();
    return null;
  }, [load, user, view.isDemo, view.steps]);

  return { ...view, refresh: load, setStageStatus };
}
