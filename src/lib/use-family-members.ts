import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { friendlyError, supabase, type FamilyMemberRow } from "@/lib/supabase";

const demoMembers: FamilyMemberRow[] = [
  { id: "demo-nm", journey_id: "demo", user_id: null, email: "naledi@example.co.za", full_name: "Naledi Mokoena", role: "Executor", created_at: "" },
  { id: "demo-ln", journey_id: "demo", user_id: null, email: "lerato@example.co.za", full_name: "Lerato Nkosi", role: "Beneficiary", created_at: "" },
  { id: "demo-ak", journey_id: "demo", user_id: null, email: "aisha@example.co.za", full_name: "Aisha Khan", role: "Attorney", created_at: "" },
];

export function useFamilyMembers(journeyId: string | null, isDemo: boolean) {
  const { user } = useAuth();
  const [members, setMembers] = useState<FamilyMemberRow[]>(demoMembers);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (isDemo || !journeyId || !user || !supabase) {
      setMembers(demoMembers);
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
    if (isDemo || !journeyId || !supabase) return "Create a saved journey before inviting family members.";
    const { data, error: insertError } = await supabase
      .from("family_members")
      .insert({ journey_id: journeyId, email: input.email, full_name: input.fullName, role: input.role })
      .select("id,journey_id,user_id,email,full_name,role,created_at")
      .single();
    if (insertError) return friendlyError(insertError.message);
    setMembers((current) => [...current, data as FamilyMemberRow]);
    return null;
  }

  async function remove(member: FamilyMemberRow): Promise<string | null> {
    if (member.id.startsWith("demo-") || !supabase) return "Demo family members can't be changed.";
    const { error: deleteError } = await supabase.from("family_members").delete().eq("id", member.id);
    if (deleteError) return friendlyError(deleteError.message);
    setMembers((current) => current.filter((item) => item.id !== member.id));
    return null;
  }

  return { members, loading, error, add, remove };
}
