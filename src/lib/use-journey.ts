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
  relationship: string;
  steps: JourneyStep[];
  isDemo: boolean;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  setStageStatus: (stageId: string, status: JourneyStatus) => Promise<string | null>;
};

const demo: Omit<JourneyView, "refresh" | "setStageStatus"> = {
  journeyId: null,
  name: demoCase.name,
  province: demoCase.province,
  reference: demoCase.caseReference,
  dateOfDeath: demoCase.dateOfDeath,
  relationship: "Spouse or partner",
  steps: journeySteps,
  isDemo: true,
  loading: false,
  error: null,
};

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
  const [view, setView] = useState<Omit<JourneyView, "refresh" | "setStageStatus">>({ ...demo, loading: true });

  const load = useCallback(async () => {
    if (authLoading) return;
    if (!user || !supabase) {
      setView(demo);
      return;
    }

    setView((current) => ({ ...current, loading: true, error: null }));
    let query = supabase.from("journeys").select("*").eq("owner_id", user.id);
    query = requestedId
      ? query.eq("id", requestedId)
      : query.eq("status", "active").order("created_at", { ascending: false }).limit(1);

    const { data: journey, error: journeyError } = await query.maybeSingle<JourneyRow>();
    if (journeyError) {
      setView({ ...demo, error: friendlyError(journeyError.message) });
      return;
    }
    if (!journey) {
      setView({ ...demo, error: null });
      return;
    }

    const { data: stages, error: stageError } = await supabase
      .from("journey_stages")
      .select("*")
      .eq("journey_id", journey.id)
      .order("position");

    if (stageError) {
      setView({ ...demo, error: friendlyError(stageError.message) });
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
      relationship: journey.relationship,
      steps: mappedStages.length ? mappedStages : journeySteps,
      isDemo: false,
      loading: false,
      error: mappedStages.length ? null : "This journey has no generated stages yet.",
    });
  }, [authLoading, requestedId, user]);

  useEffect(() => { void load(); }, [load]);

  const setStageStatus = useCallback(async (stageId: string, status: JourneyStatus) => {
    if (!supabase || !user) return "Sign in to update journey stages.";
    const { error } = await supabase
      .from("journey_stages")
      .update({ status, completed_at: status === "complete" ? new Date().toISOString() : null })
      .eq("id", stageId);
    if (error) return friendlyError(error.message);
    if (status === "complete") {
      const index = view.steps.findIndex((step) => step.id === stageId);
      const next = view.steps[index + 1];
      if (next?.id && next.status === "upcoming") {
        const { error: nextError } = await supabase
          .from("journey_stages")
          .update({ status: "current", completed_at: null })
          .eq("id", next.id);
        if (nextError) return friendlyError(nextError.message);
      }
    }
    await load();
    return null;
  }, [load, user, view.steps]);

  return { ...view, refresh: load, setStageStatus };
}
