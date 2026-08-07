import { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight, Check, ChevronRight, Clock, FileUp, MessageCircleHeart,
  Sparkles, UserPlus,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { demoCase, journeySteps, recentActivity } from "@/data/mock";
import { cn } from "@/lib/utils";

const completed = journeySteps.filter((s) => s.status === "complete").length;
const progress = Math.round((completed / journeySteps.length) * 100);
const currentIndex = journeySteps.findIndex((s) => s.status === "current");
const current = journeySteps[currentIndex];

const family = [
  { initials: "NM", name: "Naledi M.", role: "Executor", tone: "bg-harbor-600" },
  { initials: "LN", name: "Lerato N.", role: "Beneficiary", tone: "bg-ember-500" },
  { initials: "TK", name: "Thabo K.", role: "Beneficiary", tone: "bg-fynbos-500" },
];

const quickActions = [
  { icon: FileUp, label: "Upload a document", to: "/journey" },
  { icon: MessageCircleHeart, label: "Ask the Family Guide", to: "/guide" },
  { icon: UserPlus, label: "Invite a family member", to: "/profile" },
];

const tasks = [
  "Upload the certified ID copy for the Master's office",
  "Confirm executor details with the attorney",
  "Call the retirement fund for the membership number",
];

export function DashboardPage() {
  // Checklist state is local — this is a prototype, nothing persists yet.
  const [done, setDone] = useState<Record<number, boolean>>({});

  return (
    <div className="page-shell py-10 sm:py-14">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone="neutral">{demoCase.caseReference}</StatusBadge>
            <StatusBadge tone="neutral">Prototype data</StatusBadge>
          </div>
          <h1 className="mt-3 text-4xl font-semibold sm:text-5xl">The estate of {demoCase.name}</h1>
          <p className="record mt-3 text-[12px] text-black/45">
            {demoCase.age} years · {demoCase.province} · {demoCase.maritalStatus} · Died {demoCase.dateOfDeath}
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link to="/journey">Open full Journey <ArrowRight size={16} /></Link>
        </Button>
      </div>

      {/* The Timeline owns the page; everything else supports it. */}
      <div className="mt-10 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Card className="h-fit p-6 sm:p-7">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Journey progress</p>
              <p className="record mt-2 font-display text-4xl font-semibold">{progress}%</p>
              <p className="mt-1 text-sm text-black/50">
                Stage {currentIndex + 1} of {journeySteps.length} · {completed} stages complete
              </p>
            </div>
            <StatusBadge tone="coral">In progress</StatusBadge>
          </div>
          <div className="mt-5 h-2 overflow-hidden rounded-full bg-black/[.06]">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-fynbos-500 to-harbor-400"
              initial={{ width: 0 }} animate={{ width: `${progress}%` }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>

          <div className="mt-7">
            {journeySteps.map((step, i) => (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04, duration: 0.3 }}
                className="grid grid-cols-[1.75rem_1fr] gap-4"
              >
                <div className="relative flex justify-center">
                  {i < journeySteps.length - 1 && (
                    <span className={cn("absolute bottom-0 top-7 w-0.5", step.status === "complete" ? "bg-fynbos-500" : "bg-black/[.08]")} />
                  )}
                  <span className={cn(
                    "relative z-10 grid size-7 place-items-center rounded-full border-2",
                    step.status === "complete" && "border-fynbos-500 bg-fynbos-500 text-white",
                    step.status === "current" && "border-ember-500 bg-ember-50 text-ember-500 ring-4 ring-ember-50",
                    step.status === "upcoming" && "border-black/10 bg-white",
                  )}>
                    {step.status === "complete" ? <Check size={13} />
                      : step.status === "current" ? <Clock size={13} />
                      : <span className="record text-[9px] text-black/30">{i + 1}</span>}
                  </span>
                </div>
                <div className="pb-5">
                  <p className={cn("text-sm font-semibold leading-6", step.status === "upcoming" && "text-black/40")}>{step.title}</p>
                  <p className="record text-[10.5px] text-black/40">{step.owner} · {step.date}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </Card>

        {/* Right column: one question per card. */}
        <div className="space-y-4">
          <Card className="p-6">
            <p className="eyebrow">Current stage</p>
            <h2 className="mt-2 font-display text-xl font-semibold">{current.title}</h2>
            <p className="record mt-1 text-[11px] text-black/40">{current.owner} · {current.date}</p>
            <p className="mt-3 text-sm leading-6 text-black/50">{current.description}</p>
            <Button size="sm" className="mt-5 w-full" asChild>
              <Link to="/journey">Open this stage <ChevronRight size={14} /></Link>
            </Button>
          </Card>

          <Card className="p-6">
            <p className="eyebrow">Today</p>
            <div className="mt-3 space-y-3">
              {tasks.map((task, i) => (
                <button
                  key={task}
                  onClick={() => setDone((d) => ({ ...d, [i]: !d[i] }))}
                  className="flex w-full items-start gap-3 text-left"
                  aria-pressed={!!done[i]}
                >
                  <span className={cn(
                    "mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border transition-colors",
                    done[i] ? "border-fynbos-500 bg-fynbos-500 text-white" : "border-black/15 bg-white",
                  )}>
                    {done[i] && <Check size={12} />}
                  </span>
                  <span className={cn("text-[13px] leading-6 transition-colors", done[i] ? "text-black/35 line-through" : "text-black/65")}>
                    {task}
                  </span>
                </button>
              ))}
            </div>
          </Card>

          <Card className="bg-ember-50 p-6 shadow-none">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Sparkles size={15} className="text-ember-500" /> AI suggestion
            </p>
            <p className="mt-2.5 text-sm leading-6 text-black/60">
              Estates under R250,000 can use the simpler Letters of Authority route — want me to check whether this
              one qualifies?
            </p>
            <Button size="sm" variant="outline" className="mt-4" asChild>
              <Link to="/guide">Ask the Guide</Link>
            </Button>
          </Card>

          <Card className="p-6">
            <p className="eyebrow">Quick actions</p>
            <div className="mt-3 space-y-1">
              {quickActions.map((a) => (
                <Link key={a.label} to={a.to} className="flex items-center gap-3 rounded-xl px-2 py-2.5 text-[13px] font-medium text-black/65 transition hover:bg-harbor-50 hover:text-harbor-600">
                  <a.icon size={16} className="text-black/35" /> {a.label}
                </Link>
              ))}
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <p className="eyebrow">Family circle</p>
              <StatusBadge tone="neutral">{family.length}</StatusBadge>
            </div>
            <div className="mt-4 space-y-3">
              {family.map((m) => (
                <div key={m.initials} className="flex items-center gap-3">
                  <span className={cn("grid size-8 shrink-0 place-items-center rounded-full text-[11px] font-bold text-white", m.tone)}>{m.initials}</span>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold">{m.name}</p>
                    <p className="record text-[10px] text-black/40">{m.role}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6">
            <p className="eyebrow">Recent activity</p>
            <div className="mt-4 space-y-4">
              {recentActivity.map((a, i) => (
                <div key={a.title} className="relative flex gap-3">
                  <span className="relative z-10 mt-1.5 size-1.5 shrink-0 rounded-full bg-harbor-400 ring-4 ring-harbor-50" />
                  {i < recentActivity.length - 1 && <span className="absolute bottom-[-16px] left-[2.5px] top-4 w-px bg-black/[.07]" />}
                  <div>
                    <p className="text-[13px] font-medium leading-5">{a.title}</p>
                    <p className="record mt-0.5 text-[10px] text-black/40">{a.source} · {a.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <p className="mt-6 text-[10px] leading-5 text-black/35">
        Prototype notice: institutional statuses, benefit matches, dates and recommendations shown here are
        demonstration data only. LegacyHub is not connected to Home Affairs, the Master's Office, SARS, financial
        institutions or insurers.
      </p>
    </div>
  );
}
