import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { supabase, type JourneyRow, type StageRow } from "@/lib/supabase";
import { demoCase, journeySteps, type JourneyStep } from "@/data/mock";

export type JourneyView = {
  name: string;
  province: string;
  reference: string;
  dateOfDeath: string;
  steps: JourneyStep[];
  /** True when showing the built-in example rather than the user's own estate. */
  isDemo: boolean;
  loading: boolean;
};

const demo: JourneyView = {
  name: demoCase.name,
  province: demoCase.province,
  reference: demoCase.caseReference,
  dateOfDeath: demoCase.dateOfDeath,
  steps: journeySteps,
  isDemo: true,
  loading: false,
};

function toStep(row: StageRow): JourneyStep {
  return {
    title: row.title,
    owner: row.owner,
    status: row.status,
    date: row.duration ?? "—",
    description: row.description ?? "",
    documents: row.documents ?? [],
    nextStep: row.next_step ?? "",
  };
}

/** Short, human-readable case reference derived from the journey UUID. */
function reference(j: JourneyRow): string {
  return `LH-${j.date_of_death.replace(/-/g, "").slice(0, 8)}-${j.id.slice(0, 4).toUpperCase()}`;
}

/**
 * Returns the signed-in user's most recent journey, falling back to the demo
 * estate when signed out or when they haven't created one yet. Every surface
 * stays populated, so the product is never a set of empty shells.
 */
export function useJourney(): JourneyView {
  const { user, loading: authLoading } = useAuth();
  const [view, setView] = useState<JourneyView>({ ...demo, loading: true });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (authLoading) return;
      if (!user || !supabase) { if (!cancelled) setView(demo); return; }

      const { data: journey, error } = await supabase
        .from("journeys")
        .select("*")
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (cancelled) return;
      if (error || !journey) { setView(demo); return; }

      const { data: stages } = await supabase
        .from("journey_stages")
        .select("*")
        .eq("journey_id", journey.id)
        .order("position");

      if (cancelled) return;
      setView({
        name: journey.deceased_name,
        province: journey.province,
        reference: reference(journey),
        dateOfDeath: new Date(journey.date_of_death).toLocaleDateString("en-ZA", {
          day: "numeric", month: "long", year: "numeric",
        }),
        steps: (stages ?? []).map(toStep),
        isDemo: false,
        loading: false,
      });
    }

    load();
    return () => { cancelled = true; };
  }, [user, authLoading]);

  return view;
}
