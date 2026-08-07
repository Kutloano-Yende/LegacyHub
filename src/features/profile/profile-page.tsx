import { useEffect, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { Bell, ChevronRight, Download, FolderLock, Globe, LogIn, Pencil, Sun, Trash2, UserPlus, UserRound } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { PageHeading } from "@/components/shared/page-heading";
import { StatusBadge } from "@/components/shared/status-badge";
import { useAuth } from "@/lib/auth-context";
import { useFamilyMembers } from "@/lib/use-family-members";
import { useJourney } from "@/lib/use-journey";
import { friendlyError, supabase, type FamilyMemberRow } from "@/lib/supabase";
import { cn } from "@/lib/utils";

const sections = ["Family members", "Preferences", "Saved cases", "Account"] as const;
type Section = (typeof sections)[number];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const roles = ["Executor", "Beneficiary", "Attorney", "Family member"];

const preferences = [
  { icon: Bell, label: "Reminders", detail: "Weekly digest, plus alerts when a stage unlocks", value: "Weekly" },
  { icon: Globe, label: "Language", detail: "Interface and Guide responses", value: "English" },
  { icon: Sun, label: "Appearance", detail: "Calm light interface for this release", value: "Light" },
  { icon: FolderLock, label: "Privacy", detail: "Who can see uploaded documents", value: "Family only" },
];

function initials(member: FamilyMemberRow) {
  return (member.full_name || member.email).split(/\s|@/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
}

export function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const journey = useJourney();
  const family = useFamilyMembers(journey.journeyId, journey.isDemo);
  const navigate = useNavigate();
  const [section, setSection] = useState<Section>("Family members");
  const [fullName, setFullName] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState(roles[0]);
  const [memberDialogOpen, setMemberDialogOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<FamilyMemberRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setFullName(String(user?.user_metadata.full_name ?? user?.email?.split("@")[0] ?? ""));
  }, [user]);

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    setMessage(null);
    setError(null);
    if (fullName.trim().length < 2 || fullName.trim().length > 120) {
      setError("Enter a name between 2 and 120 characters.");
      return;
    }
    setBusy(true);
    const result = await updateProfile(fullName.trim());
    setBusy(false);
    if (result.error) setError(result.error);
    else setMessage("Your profile has been updated.");
  }

  async function inviteMember(event: FormEvent) {
    event.preventDefault();
    setMessage(null);
    setError(null);
    if (inviteName.trim().length < 2) { setError("Enter the family member's name."); return; }
    if (!EMAIL.test(inviteEmail.trim())) { setError("Enter a valid email address."); return; }
    setBusy(true);
    const input = { email: inviteEmail.trim().toLowerCase(), fullName: inviteName.trim(), role: inviteRole };
    const result = editingMember ? await family.update(editingMember, input) : await family.add(input);
    setBusy(false);
    if (result) setError(result);
    else {
      setInviteName("");
      setInviteEmail("");
      setEditingMember(null);
      setMemberDialogOpen(false);
      setMessage(editingMember ? "The family member's details have been updated." : "The family member has been added to this journey.");
    }
  }

  function openMemberDialog(member?: FamilyMemberRow) {
    setEditingMember(member ?? null);
    setInviteName(member?.full_name ?? "");
    setInviteEmail(member?.email ?? "");
    setInviteRole(member?.role ?? roles[0]);
    setError(null);
    setMemberDialogOpen(true);
  }

  async function removeMember(member: FamilyMemberRow) {
    setError(null);
    const result = await family.remove(member);
    if (result) setError(result);
    else setMessage(`${member.full_name || member.email} was removed.`);
  }

  function exportData() {
    const payload = { exportedAt: new Date().toISOString(), account: { email: user?.email, fullName }, journey: { name: journey.name, reference: journey.reference, province: journey.province, dateOfDeath: journey.dateOfDeath, steps: journey.steps }, family: family.members };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${journey.reference || "legacyhub"}-export.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function deleteJourney() {
    if (!supabase || !journey.journeyId) return;
    setBusy(true);
    const { error: deleteError } = await supabase.from("journeys").delete().eq("id", journey.journeyId);
    setBusy(false);
    if (deleteError) { setError(friendlyError(deleteError.message)); return; }
    navigate("/start", { replace: true });
  }

  const completed = journey.steps.filter((step) => step.status === "complete").length;
  const progress = journey.steps.length ? Math.round((completed / journey.steps.length) * 100) : 0;

  return (
    <div className="page-shell py-12 sm:py-16">
      <PageHeading eyebrow="Family workspace" title="Profile & case access" description="Manage who is part of this journey, what each person can see, and your account data." />
      {(error || family.error) && <p role="alert" className="mt-6 rounded-2xl bg-red-50 px-4 py-3 text-sm text-[#9c4a43]">{error ?? family.error}</p>}
      {journey.error && <p role="alert" className="mt-4 rounded-2xl bg-ember-50 px-4 py-3 text-sm text-black/60">{journey.error} Showing the built-in example case where possible.</p>}
      {message && <p role="status" className="mt-6 rounded-2xl bg-fynbos-50 px-4 py-3 text-sm text-fynbos-600">{message}</p>}

      <div className="mt-12 grid gap-6 lg:grid-cols-[15rem_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start"><Card className="p-4"><div className="flex items-center gap-3 px-2 pb-4"><span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-harbor-100 text-sm font-bold text-harbor-600">{fullName.slice(0, 2).toUpperCase() || "LH"}</span><div className="min-w-0"><p className="truncate text-sm font-semibold">{fullName || "LegacyHub member"}</p><p className="record truncate text-[10px] text-black/60">{user?.email}</p></div></div><nav className="space-y-0.5 border-t border-black/[.06] pt-3">{sections.map((item) => <button key={item} onClick={() => { setSection(item); setError(null); setMessage(null); }} className={cn("flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-[13px] font-medium transition", section === item ? "bg-harbor-50 text-harbor-600" : "text-black/55 hover:bg-black/[.03] hover:text-ink")}>{item}<ChevronRight size={14} /></button>)}</nav></Card></aside>

        <motion.div key={section} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-5">
          {section === "Family members" && <Card className="overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[.06] p-6"><div><h2 className="font-display text-xl font-semibold">Family circle</h2><p className="mt-1 text-sm text-black/60">Add the people helping manage this journey.</p></div><Button size="sm" onClick={() => openMemberDialog()}><UserPlus size={15}/> Add member</Button><Dialog open={memberDialogOpen} onOpenChange={setMemberDialogOpen}><DialogContent><DialogTitle className="font-display text-2xl font-semibold">{editingMember ? "Edit family member" : "Add a family member"}</DialogTitle><form onSubmit={inviteMember} className="mt-6 space-y-4"><label className="block text-xs font-semibold" htmlFor="invite-name">Full name<Input id="invite-name" className="mt-2" value={inviteName} onChange={(event) => setInviteName(event.target.value)} maxLength={120}/></label><label className="block text-xs font-semibold" htmlFor="invite-email">Email<Input id="invite-email" type="email" className="mt-2" value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} /></label><label className="block text-xs font-semibold" htmlFor="invite-role">Role<select id="invite-role" value={inviteRole} onChange={(event) => setInviteRole(event.target.value)} className="mt-2 h-12 w-full rounded-2xl border border-black/10 bg-white px-4 text-sm">{roles.map((role) => <option key={role}>{role}</option>)}</select></label><Button className="w-full" type="submit" disabled={busy}>{busy ? "Saving…" : editingMember ? "Save changes" : "Add to journey"}</Button></form></DialogContent></Dialog></div>{family.loading ? <p role="status" className="p-6 text-sm text-black/60">Loading family members…</p> : family.members.length ? family.members.map((member, index) => <div key={member.id} className={cn("flex flex-wrap items-center gap-4 p-5", index < family.members.length - 1 && "border-b border-black/[.05]")}><span className="grid size-10 shrink-0 place-items-center rounded-full bg-harbor-600 text-[11px] font-bold text-white">{initials(member)}</span><div className="min-w-0 flex-1"><p className="text-sm font-semibold">{member.full_name || member.email}</p><p className="mt-0.5 text-[12px] text-black/60">{member.email}</p></div><StatusBadge tone={member.role === "Executor" ? "sage" : member.role === "Attorney" ? "coral" : "neutral"}>{member.role}</StatusBadge><button onClick={() => openMemberDialog(member)} aria-label={`Edit ${member.full_name || member.email}`} className="grid size-9 place-items-center rounded-xl text-black/60 hover:bg-harbor-50 hover:text-harbor-600"><Pencil size={15}/></button><button onClick={() => void removeMember(member)} aria-label={`Remove ${member.full_name || member.email}`} className="grid size-9 place-items-center rounded-xl text-black/60 hover:bg-red-50 hover:text-[#b5544a]"><Trash2 size={15}/></button></div>) : <p className="p-6 text-sm text-black/60">No family members have been added yet.</p>}</Card>}

          {section === "Preferences" && <Card className="overflow-hidden"><div className="border-b border-black/[.06] p-6"><h2 className="font-display text-xl font-semibold">Preferences</h2><p className="mt-1 text-sm text-black/60">These prototype preferences are currently read-only.</p></div>{preferences.map((preference, index) => <div key={preference.label} className={cn("flex items-center gap-4 p-5", index < preferences.length - 1 && "border-b border-black/[.05]")}><span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-black/[.04] text-black/55"><preference.icon size={17}/></span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{preference.label}</span><span className="mt-0.5 block text-[12px] text-black/60">{preference.detail}</span></span><span className="record text-[11px] text-black/60">{preference.value}</span></div>)}</Card>}

          {section === "Saved cases" && <Card className="p-6"><h2 className="font-display text-xl font-semibold">Saved cases</h2><p className="mt-1 text-sm text-black/60">Your latest accessible recovery journey.</p><div className="mt-5 rounded-2xl border border-harbor-600/20 bg-harbor-50 p-5"><div className="flex flex-wrap items-center justify-between gap-3"><p className="flex items-center gap-2 text-[12px] font-semibold text-harbor-600"><FolderLock size={14}/> {journey.isDemo ? "Example" : "Active"}</p><StatusBadge tone="neutral">{journey.isDemo ? "Demo" : "Saved"}</StatusBadge></div><p className="mt-2 font-display text-lg font-semibold">Estate of {journey.name}</p><p className="record mt-1 text-[11px] text-black/60">{journey.reference} · {progress}% complete</p>{!journey.isDemo && journey.journeyId && <Button size="sm" variant="outline" className="mt-4" asChild><Link to={`/start?edit=${journey.journeyId}`}><Pencil size={14}/> Edit case details</Link></Button>}</div></Card>}

          {section === "Account" && <Card className="overflow-hidden"><div className="border-b border-black/[.06] p-6"><h2 className="font-display text-xl font-semibold">Account</h2><p className="mt-1 text-sm text-black/60">Update your details or export your case data.</p></div>{user ? <form onSubmit={saveProfile} className="space-y-4 p-6"><label className="block text-xs font-semibold" htmlFor="profile-name">Full name<Input id="profile-name" className="mt-2" value={fullName} onChange={(event) => setFullName(event.target.value)} maxLength={120}/></label><label className="block text-xs font-semibold" htmlFor="profile-email">Email<Input id="profile-email" className="mt-2" value={user.email ?? ""} disabled/></label><Button type="submit" disabled={busy}><UserRound size={16}/>{busy ? "Saving…" : "Save profile"}</Button></form> : <div className="p-6"><p className="text-sm leading-6 text-black/55">Demo changes stay in this browser. Sign in to manage a saved profile and sync a recovery case securely.</p><Button className="mt-4" asChild><Link to="/signin?next=/profile"><LogIn size={16}/> Sign in</Link></Button></div>}<div className="border-t border-black/[.05]"><button onClick={exportData} className="flex w-full items-center gap-4 p-5 text-left transition hover:bg-harbor-50/50"><span className="grid size-10 place-items-center rounded-2xl bg-black/[.04] text-black/55"><Download size={17}/></span><span className="flex-1"><span className="block text-sm font-semibold">Export your data</span><span className="mt-0.5 block text-[12px] text-black/60">Download the current case as JSON</span></span><ChevronRight size={15}/></button>{!journey.isDemo && <Dialog><DialogTrigger asChild><button className="flex w-full items-center gap-4 border-t border-black/[.05] p-5 text-left transition hover:bg-red-50/40"><span className="grid size-10 place-items-center rounded-2xl bg-black/[.04] text-black/60"><Trash2 size={17}/></span><span className="flex-1"><span className="block text-sm font-semibold">Delete this journey</span><span className="mt-0.5 block text-[12px] text-black/60">Permanent. Export your data first.</span></span><ChevronRight size={15}/></button></DialogTrigger><DialogContent><DialogTitle className="font-display text-2xl font-semibold">Delete this journey?</DialogTitle><p className="mt-3 text-sm leading-6 text-black/55">This permanently removes the journey and its related records. This action cannot be undone.</p><div className="mt-6 flex justify-end"><Button variant="coral" onClick={() => void deleteJourney()} disabled={busy}>{busy ? "Deleting…" : "Delete permanently"}</Button></div></DialogContent></Dialog>}</div></Card>}
        </motion.div>
      </div>
    </div>
  );
}
