import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { friendlyError, supabase } from "@/lib/supabase";

export type SubmissionStatus =
  | "draft" | "submitted" | "reviewing" | "docs_requested" | "approved" | "rejected";

export type Submission = {
  id: string;
  journey_id: string;
  org_id: string;
  stage_id: string | null;
  reference: string;
  title: string;
  status: SubmissionStatus;
  subject_name: string;
  subject_id_number: string;
  subject_province: string;
  date_of_death: string;
  officer_note: string | null;
  created_at: string;
  decided_at: string | null;
  /** Joined from organizations on the family side; absent on the officer queue. */
  org_name?: string | null;
};

export const STATUS_LABEL: Record<SubmissionStatus, string> = {
  draft: "Draft",
  submitted: "Submitted",
  reviewing: "Under review",
  docs_requested: "Documents needed",
  approved: "Approved",
  rejected: "Not approved",
};

/**
 * Institution-side queue. RLS restricts this to submissions addressed to the
 * caller's own organisation — there is no client-side filtering to get wrong.
 */
export function useOrgQueue(orgId: string | null) {
  const { user } = useAuth();
  const [rows, setRows] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase || !orgId || !user) { setLoading(false); return; }
    const { data, error: err } = await supabase
      .from("submissions")
      .select("*")
      .eq("org_id", orgId)
      .order("created_at", { ascending: false });

    if (err) { setError(friendlyError(err.message)); setLoading(false); return; }
    setRows((data ?? []) as Submission[]);
    setError(null);
    setLoading(false);
  }, [orgId, user]);

  useEffect(() => { void load(); }, [load]);

  // The queue must move on its own — an officer shouldn't refresh to see work arrive.
  useEffect(() => {
    if (!supabase || !orgId) return;
    const channel = supabase
      .channel(`org-queue-${orgId}`)
      .on("postgres_changes",
        { event: "*", schema: "public", table: "submissions", filter: `org_id=eq.${orgId}` },
        () => { void load(); })
      .subscribe();
    return () => { void supabase?.removeChannel(channel); };
  }, [orgId, load]);

  const decide = useCallback(
    async (id: string, status: SubmissionStatus, note?: string) => {
      if (!supabase) return "Not connected.";
      const { error: err } = await supabase
        .from("submissions")
        .update({ status, officer_note: note ?? null })
        .eq("id", id);
      if (err) return friendlyError(err.message);
      await load();
      return null;
    },
    [load],
  );

  return { rows, loading, error, refresh: load, decide };
}

/** Family-side view of everything they've sent out, across institutions. */
export function useJourneySubmissions(journeyId: string | null) {
  const [rows, setRows] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!supabase || !journeyId) { setRows([]); setLoading(false); return; }
    // The institution's name comes along so the family can see who replied
    // without a second lookup. Reading the directory is allowed for any signed-in
    // user; it carries no case data.
    const { data } = await supabase
      .from("submissions")
      .select("*, organizations(name)")
      .eq("journey_id", journeyId)
      .order("created_at", { ascending: false });

    setRows((data ?? []).map((row) => {
      const { organizations, ...rest } = row as Submission & { organizations?: { name?: string } | null };
      return { ...rest, org_name: organizations?.name ?? null } as Submission;
    }));
    setLoading(false);
  }, [journeyId]);

  useEffect(() => { void load(); }, [load]);

  // This subscription is what makes an approval land on the family's screen
  // the moment the officer clicks it.
  useEffect(() => {
    if (!supabase || !journeyId) return;
    const channel = supabase
      .channel(`journey-subs-${journeyId}`)
      .on("postgres_changes",
        { event: "*", schema: "public", table: "submissions", filter: `journey_id=eq.${journeyId}` },
        () => { void load(); })
      .subscribe();
    return () => { void supabase?.removeChannel(channel); };
  }, [journeyId, load]);

  return { rows, loading, refresh: load };
}
