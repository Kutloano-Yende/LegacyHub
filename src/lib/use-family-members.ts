import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { friendlyError, supabase, type FamilyMemberRow } from "@/lib/supabase";

const demoMembers: FamilyMemberRow[] = [
  { id: "demo-nm", journey_id: "demo", user_id: null, email: "naledi@example.co.za", full_name: "Naledi Mokoena", role: "Executor", created_at: "" },
  { id: "demo-ln", journey_id: "demo", user_id: null, email: "lerato@example.co.za", full_name: "Lerato Nkosi", role: "Beneficiary", created_at: "" },
  { id: "demo-ak", journey_id: "demo", user_id: null, email: "aisha@example.co.za", full_name: "Aisha Khan", role: "Attorney", created_at: "" },
];
const DEMO_KEY = "legacyhub-demo-family";

function loadDemoMembers(): FamilyMemberRow[] {
  if (typeof window === "undefined") return demoMembers;
  try {
    const value = window.localStorage.getItem(DEMO_KEY);
    return value ? JSON.parse(value) as FamilyMemberRow[] : demoMembers;
  } catch {
    return demoMembers;
  }
}

function saveDemoMembers(members: FamilyMemberRow[]) {
  window.localStorage.setItem(DEMO_KEY, JSON.stringify(members));
}

export function useFamilyMembers(journeyId: string | null, isDemo: boolean) {
  const { user } = useAuth();
  const [members, setMembers] = useState<FamilyMemberRow[]>(() => isDemo ? loadDemoMembers() : []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (isDemo || !journeyId || !user || !supabase) {
      setMembers(loadDemoMembers());
      setError(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error: queryError } = await supabase
      .from("family_members")
      .select("id,journey_id,user_id,email,full_name,role,created_at")
      .eq("journey_id", journeyId)
      .order("created_at");
    setLoading(false);
    if (queryError) {
      setError(friendlyError(queryError.message));
      return;
    }
    setMembers((data as FamilyMemberRow[] | null) ?? []);
    setError(null);
  }, [isDemo, journeyId, user]);

  useEffect(() => { void load(); }, [load]);

  async function add(input: { email: string; fullName: string; role: string }): Promise<string | null> {
    if (isDemo) {
      if (members.some((member) => member.email.toLowerCase() === input.email.toLowerCase())) return "That family member is already part of this journey.";
      const member: FamilyMemberRow = { id: `demo-${crypto.randomUUID()}`, journey_id: "demo", user_id: null, email: input.email, full_name: input.fullName, role: input.role, created_at: new Date().toISOString() };
      const next = [...members, member];
      setMembers(next);
      saveDemoMembers(next);
      return null;
    }
    if (!journeyId || !supabase) return "Create a saved journey before inviting family members.";
    const { data, error: insertError } = await supabase
      .from("family_members")
      .insert({ journey_id: journeyId, email: input.email, full_name: input.fullName, role: input.role })
      .select("id,journey_id,user_id,email,full_name,role,created_at")
      .single();
    if (insertError) return friendlyError(insertError.message);
    setMembers((current) => [...current, data as FamilyMemberRow]);
    return null;
  }

  async function update(member: FamilyMemberRow, input: { email: string; fullName: string; role: string }): Promise<string | null> {
    if (isDemo || member.id.startsWith("demo-")) {
      const next = members.map((item) => item.id === member.id ? { ...item, email: input.email, full_name: input.fullName, role: input.role } : item);
      setMembers(next);
      saveDemoMembers(next);
      return null;
    }
    if (!supabase) return "Family changes are unavailable right now.";
    const { data, error: updateError } = await supabase
      .from("family_members")
      .update({ email: input.email, full_name: input.fullName, role: input.role })
      .eq("id", member.id)
      .select("id,journey_id,user_id,email,full_name,role,created_at")
      .single();
    if (updateError) return friendlyError(updateError.message);
    setMembers((current) => current.map((item) => item.id === member.id ? data as FamilyMemberRow : item));
    return null;
  }

  async function remove(member: FamilyMemberRow): Promise<string | null> {
    if (isDemo || member.id.startsWith("demo-")) {
      const next = members.filter((item) => item.id !== member.id);
      setMembers(next);
      saveDemoMembers(next);
      return null;
    }
    if (!supabase) return "Family changes are unavailable right now.";
    const { error: deleteError } = await supabase.from("family_members").delete().eq("id", member.id);
    if (deleteError) return friendlyError(deleteError.message);
    setMembers((current) => current.filter((item) => item.id !== member.id));
    return null;
  }

  return { members, loading, error, add, update, remove };
}
