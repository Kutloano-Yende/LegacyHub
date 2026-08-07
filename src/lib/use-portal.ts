import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/lib/supabase";

export type OrgKind =
  | "home_affairs" | "masters_office" | "retirement_fund" | "insurer"
  | "bank" | "employer" | "funeral_provider" | "conveyancer" | "attorney";

export type Portal = "family" | "institution" | "guest";

export type Organization = {
  id: string;
  kind: OrgKind;
  name: string;
  province: string | null;
  reference_prefix: string;
};

export type PortalState = {
  portal: Portal;
  /** Set only when the signed-in user is staff at an institution. */
  org: Organization | null;
  loading: boolean;
};

/**
 * Which workspace does this person belong in?
 *
 * Portal comes from org membership, not a flag on the user — the same person
 * could be an executor for their own family and an officer at work. Institution
 * membership wins, because that's the account they signed in to do a job with.
 */
export function usePortal(): PortalState {
  const { user, loading: authLoading } = useAuth();
  const [state, setState] = useState<PortalState>({ portal: "guest", org: null, loading: true });

  useEffect(() => {
    let cancelled = false;

    async function resolve() {
      if (authLoading) return;
      if (!user || !supabase) {
        if (!cancelled) setState({ portal: "guest", org: null, loading: false });
        return;
      }

      const { data, error } = await supabase
        .from("org_members")
        .select("organizations(id, kind, name, province, reference_prefix)")
        .eq("user_id", user.id)
        .limit(1)
        .maybeSingle();

      if (cancelled) return;

      const org = (data?.organizations as Organization | undefined) ?? null;
      setState({
        portal: error || !org ? "family" : "institution",
        org,
        loading: false,
      });
    }

    void resolve();
    return () => { cancelled = true; };
  }, [user, authLoading]);

  return state;
}

/** What each institution calls the thing it receives. */
export const ORG_LABEL: Record<OrgKind, { queue: string; noun: string }> = {
  home_affairs:    { queue: "Applications", noun: "application" },
  masters_office:  { queue: "Estate reports", noun: "estate report" },
  retirement_fund: { queue: "Benefit claims", noun: "claim" },
  insurer:         { queue: "Policy claims", noun: "claim" },
  bank:            { queue: "Estate accounts", noun: "account request" },
  employer:        { queue: "Employee records", noun: "record request" },
  funeral_provider:{ queue: "Service requests", noun: "request" },
  conveyancer:     { queue: "Property transfers", noun: "transfer" },
  attorney:        { queue: "Legal matters", noun: "matter" },
};
