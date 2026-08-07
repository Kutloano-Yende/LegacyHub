import { useState } from "react";
import { motion } from "framer-motion";
import {
  Bell, ChevronRight, Download, FolderLock, Globe, Moon, Trash2, UserPlus, UserRound,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { PageHeading } from "@/components/shared/page-heading";
import { StatusBadge } from "@/components/shared/status-badge";
import { demoCase, journeySteps } from "@/data/mock";
import { cn } from "@/lib/utils";

const sections = ["Family members", "Preferences", "Saved cases", "Account"] as const;
type Section = (typeof sections)[number];

const members = [
  { initials: "NM", name: "Naledi Mokoena", role: "Executor", sees: "Everything, and can act on institutions", tone: "bg-harbor-600" },
  { initials: "LN", name: "Lerato Nkosi", role: "Beneficiary", sees: "Progress and their own benefits", tone: "bg-ember-500" },
  { initials: "TK", name: "Thabo Kruger", role: "Beneficiary", sees: "Progress and their own benefits", tone: "bg-fynbos-500" },
  { initials: "AK", name: "Aisha Khan", role: "Attorney", sees: "Estate and legal stages only", tone: "bg-harbor-400" },
];

const preferences = [
  { icon: Bell, label: "Reminders", detail: "Weekly digest, plus alerts when a stage unlocks", value: "Weekly" },
  { icon: Globe, label: "Language", detail: "Interface and Guide responses", value: "English" },
  { icon: Moon, label: "Appearance", detail: "Follows your device setting", value: "System" },
  { icon: FolderLock, label: "Privacy", detail: "Who can see uploaded documents", value: "Family only" },
];

const completed = journeySteps.filter((s) => s.status === "complete").length;
const progress = Math.round((completed / journeySteps.length) * 100);

export function ProfilePage() {
  const [section, setSection] = useState<Section>("Family members");

  return (
    <div className="page-shell py-12 sm:py-16">
      <PageHeading
        eyebrow="Family workspace"
        title="Profile & case access"
        description="Manage who is part of this journey, what each person can see, and how LegacyHub reaches you."
      />

      <div className="mt-12 grid gap-6 lg:grid-cols-[15rem_1fr]">
        {/* Sub-nav */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <Card className="p-4">
            <div className="flex items-center gap-3 px-2 pb-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-harbor-100 text-sm font-bold text-harbor-600">NM</span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">Naledi Mokoena</p>
                <p className="record text-[10px] text-black/40">Case lead</p>
              </div>
            </div>
            <nav className="space-y-0.5 border-t border-black/[.06] pt-3">
              {sections.map((s) => (
                <button
                  key={s}
                  onClick={() => setSection(s)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-[13px] font-medium transition",
                    section === s ? "bg-harbor-50 text-harbor-600" : "text-black/55 hover:bg-black/[.03] hover:text-ink",
                  )}
                >
                  {s} <ChevronRight size={14} className={cn("transition", section === s ? "text-harbor-600" : "text-black/20")} />
                </button>
              ))}
            </nav>
          </Card>
        </aside>

        <motion.div key={section} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-5">
          {section === "Family members" && (
            <>
              <Card className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[.06] p-6">
                  <div>
                    <h2 className="font-display text-xl font-semibold">Family circle</h2>
                    <p className="mt-1 text-sm text-black/45">Role decides what each person sees — not just what they can edit.</p>
                  </div>
                  <Button size="sm"><UserPlus size={15} /> Invite</Button>
                </div>
                {members.map((m, i) => (
                  <div key={m.initials} className={cn("flex flex-wrap items-center gap-4 p-5", i < members.length - 1 && "border-b border-black/[.05]")}>
                    <span className={cn("grid size-10 shrink-0 place-items-center rounded-full text-[11px] font-bold text-white", m.tone)}>{m.initials}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">{m.name}</p>
                      <p className="mt-0.5 text-[12px] text-black/45">{m.sees}</p>
                    </div>
                    <StatusBadge tone={m.role === "Executor" ? "sage" : m.role === "Attorney" ? "coral" : "neutral"}>{m.role}</StatusBadge>
                  </div>
                ))}
              </Card>
            </>
          )}

          {section === "Preferences" && (
            <Card className="overflow-hidden">
              <div className="border-b border-black/[.06] p-6">
                <h2 className="font-display text-xl font-semibold">Preferences</h2>
                <p className="mt-1 text-sm text-black/45">How often we reach out, and in what language.</p>
              </div>
              {preferences.map((p, i) => (
                <button key={p.label} className={cn("flex w-full items-center gap-4 p-5 text-left transition hover:bg-harbor-50/50", i < preferences.length - 1 && "border-b border-black/[.05]")}>
                  <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-black/[.04] text-black/55"><p.icon size={17} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{p.label}</span>
                    <span className="mt-0.5 block text-[12px] text-black/45">{p.detail}</span>
                  </span>
                  <span className="record text-[11px] text-black/50">{p.value}</span>
                  <ChevronRight size={15} className="text-black/25" />
                </button>
              ))}
            </Card>
          )}

          {section === "Saved cases" && (
            <Card className="p-6">
              <h2 className="font-display text-xl font-semibold">Saved cases</h2>
              <p className="mt-1 text-sm text-black/45">Journeys you have access to. Attorneys and family members often support more than one.</p>
              <div className="mt-5 rounded-2xl border border-harbor-600/20 bg-harbor-50 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="flex items-center gap-2 text-[12px] font-semibold text-harbor-600">
                    <FolderLock size={14} /> Active
                  </p>
                  <StatusBadge tone="neutral">Demo</StatusBadge>
                </div>
                <p className="mt-2 font-display text-lg font-semibold">Estate of {demoCase.name}</p>
                <p className="record mt-1 text-[11px] text-black/45">{demoCase.caseReference} · {progress}% complete</p>
              </div>
              <div className="mt-4 rounded-2xl border border-dashed border-black/10 p-8 text-center">
                <p className="text-sm font-semibold">No other cases</p>
                <p className="mt-1 text-[12px] text-black/45">Completed journeys are archived here, never deleted.</p>
              </div>
            </Card>
          )}

          {section === "Account" && (
            <Card className="overflow-hidden">
              <div className="border-b border-black/[.06] p-6">
                <h2 className="font-display text-xl font-semibold">Account</h2>
                <p className="mt-1 text-sm text-black/45">Your details, your data, and how to take it with you.</p>
              </div>
              <div className="p-6">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="w-full sm:w-auto"><UserRound size={16} /> Edit your details</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogTitle className="font-display text-2xl font-semibold">Edit your details</DialogTitle>
                    <div className="mt-6 space-y-4">
                      <label className="block text-xs font-semibold">Full name<Input className="mt-2" defaultValue="Naledi Mokoena" /></label>
                      <label className="block text-xs font-semibold">Relationship to the deceased<Input className="mt-2" defaultValue="Spouse and executor" /></label>
                      <Button className="w-full">Save changes</Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
              <div className="border-t border-black/[.05]">
                <button className="flex w-full items-center gap-4 p-5 text-left transition hover:bg-harbor-50/50">
                  <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-black/[.04] text-black/55"><Download size={17} /></span>
                  <span className="flex-1">
                    <span className="block text-sm font-semibold">Export your data</span>
                    <span className="mt-0.5 block text-[12px] text-black/45">Every document and record, as a single archive</span>
                  </span>
                  <ChevronRight size={15} className="text-black/25" />
                </button>
                <button className="flex w-full items-center gap-4 border-t border-black/[.05] p-5 text-left transition hover:bg-red-50/40">
                  <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-black/[.04] text-black/45"><Trash2 size={17} /></span>
                  <span className="flex-1">
                    <span className="block text-sm font-semibold">Delete this journey</span>
                    <span className="mt-0.5 block text-[12px] text-black/45">Permanent. Export your data first.</span>
                  </span>
                  <ChevronRight size={15} className="text-black/25" />
                </button>
              </div>
              <div className="border-t border-black/[.06] bg-cream/60 p-5">
                <p className="text-[10px] leading-5 text-black/35">
                  Prototype workspace: no real documents, institutional records or personal information are connected.
                </p>
              </div>
            </Card>
          )}
        </motion.div>
      </div>
    </div>
  );
}
