import { useMemo, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertCircle, ArrowRight, Bell, Check, ChevronRight, Clock, FileUp, MessageCircleHeart, Plus, Sparkles, Trash2, UserPlus, X } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { DemoBanner } from "@/components/shared/demo-banner";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { recentActivity } from "@/data/mock";
import { useJourney } from "@/lib/use-journey";
import { useTasks, type JourneyTask } from "@/lib/use-tasks";
import { useFamilyMembers } from "@/lib/use-family-members";
import { useDocuments } from "@/lib/use-documents";
import { useReminders } from "@/lib/use-reminders";
import { cn } from "@/lib/utils";

const quickActions = [
  { icon: FileUp, label: "Review required documents", to: "/documents" },
  { icon: MessageCircleHeart, label: "Ask the Family Guide", to: "/guide" },
  { icon: UserPlus, label: "Manage family access", to: "/profile?demo=1" },
];

export function DashboardPage() {
  const [params] = useSearchParams();
  const journey = useJourney(params.get("id"));
  const { tasks, loading: tasksLoading, error: tasksError, add, toggle, remove } = useTasks(journey.journeyId, journey.isDemo);
  const family = useFamilyMembers(journey.journeyId, journey.isDemo);
  const vault = useDocuments(journey.journeyId, journey.isDemo);
  const reminderState = useReminders(journey.journeyId ?? "demo", tasks, journey.isDemo);
  const [taskLabel, setTaskLabel] = useState("");
  const [taskDueDate, setTaskDueDate] = useState("");
  const [taskBusy, setTaskBusy] = useState(false);
  const [taskActionError, setTaskActionError] = useState<string | null>(null);

  const completed = journey.steps.filter((step) => step.status === "complete").length;
  const doneTasks = tasks.filter((task) => task.done).length;
  const progressUnits = journey.steps.length + tasks.length;
  const progress = progressUnits ? Math.round(((completed + doneTasks) / progressUnits) * 100) : 0;
  const foundCurrentIndex = journey.steps.findIndex((step) => step.status === "current");
  const currentIndex = foundCurrentIndex >= 0 ? foundCurrentIndex : Math.max(0, journey.steps.length - 1);
  const current = journey.steps[currentIndex];
  const caseMeta = useMemo(() => `${journey.province} · ${journey.relationship} · Died ${journey.dateOfDeath}`, [journey]);
  const stageData = useMemo(() => journey.steps.map((step, index) => ({
    name: `S${index + 1}`,
    status: step.status,
    value: step.status === "complete" ? 100 : step.status === "current" ? 55 : 0,
  })), [journey.steps]);
  const pendingTasks = tasks.filter((task) => !task.done).length;

  async function addTask(event: FormEvent) {
    event.preventDefault();
    setTaskBusy(true);
    setTaskActionError(null);
    const error = await add(taskLabel, taskDueDate);
    setTaskBusy(false);
    if (error) setTaskActionError(error);
    else { setTaskLabel(""); setTaskDueDate(""); }
  }

  async function toggleTask(task: JourneyTask) {
    const error = await toggle(task);
    setTaskActionError(error);
  }

  async function removeTask(task: JourneyTask) {
    const error = await remove(task);
    setTaskActionError(error);
  }

  if (journey.loading || !current) return <div className="page-shell py-16"><LoadingSkeleton /></div>;

  return (
    <div className="page-shell py-10 sm:py-14">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone="neutral">{journey.reference}</StatusBadge>
            {journey.isDemo && <StatusBadge tone="neutral">Prototype data</StatusBadge>}
          </div>
          <h1 className="mt-3 text-4xl font-semibold sm:text-5xl">The estate of {journey.name}</h1>
          <p className="record mt-3 text-[12px] text-black/60">{caseMeta}</p>
        </div>
        <Button variant="outline" asChild><Link to={journey.journeyId ? `/journey?id=${journey.journeyId}` : "/journey"}>Open full Journey <ArrowRight size={16} /></Link></Button>
      </div>

      {journey.isDemo && <DemoBanner className="mt-8" />}
      {journey.error && <p role="alert" className="mt-5 flex items-start gap-2 rounded-2xl bg-red-50 px-4 py-3 text-sm text-[#9c4a43]"><AlertCircle size={16} className="mt-0.5 shrink-0" />{journey.error} Showing demonstration data instead.</p>}

      <section aria-label="Case statistics" className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Card className="p-5 shadow-none"><p className="eyebrow">Stages complete</p><p className="record mt-2 text-2xl font-semibold">{completed}<span className="text-base text-black/60">/{journey.steps.length}</span></p></Card>
        <Card className="p-5 shadow-none"><p className="eyebrow">Tasks remaining</p><p className="record mt-2 text-2xl font-semibold">{pendingTasks}<span className="text-base text-black/60"> open</span></p></Card>
        <Card className="p-5 shadow-none"><p className="eyebrow">Family circle</p><p className="record mt-2 text-2xl font-semibold">{family.members.length}<span className="text-base text-black/60"> members</span></p></Card>
        <Card className="p-5 shadow-none"><p className="eyebrow">Documents</p><p className="record mt-2 text-2xl font-semibold">{vault.summary.progress}<span className="text-base text-black/60">%</span></p><Link to="/documents" className="mt-1 block text-xs font-semibold text-harbor-600 hover:underline">Open secure vault</Link></Card>
        <Card className="p-5 shadow-none"><p className="eyebrow">Potential benefits</p><p className="record mt-2 text-2xl font-semibold">5<span className="text-base text-black/60"> checks</span></p><Link to="/benefits" className="mt-1 block text-xs font-semibold text-harbor-600 hover:underline">Review matches</Link></Card>
      </section>

      <div className="mt-10 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Card className="h-fit p-6 sm:p-7">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><p className="eyebrow">Journey progress</p><p className="record mt-2 font-display text-4xl font-semibold">{progress}%</p><p className="mt-1 text-sm text-black/60">Stage {currentIndex + 1} of {journey.steps.length} · {completed} stages complete</p></div>
            <StatusBadge tone="coral">In progress</StatusBadge>
          </div>
          <div className="mt-5 h-2 overflow-hidden rounded-full bg-black/[.06]"><motion.div className="h-full rounded-full bg-gradient-to-r from-fynbos-500 to-harbor-400" initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} /></div>
          <div className="mt-7 rounded-2xl bg-cream/70 p-4">
            <div className="flex items-center justify-between gap-3"><p className="eyebrow">Stage completion chart</p><p className="record text-[10px] text-black/60">Each bar shows stage readiness</p></div>
            <div className="mt-3 h-36" aria-label="Recovery stage completion chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stageData} margin={{ top: 2, right: 2, left: -28, bottom: 0 }} aria-label="Recovery stage completion: three complete stages, one in progress and five upcoming stages">
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "#737a76", fontSize: 10 }} />
                  <YAxis domain={[0, 100]} ticks={[0, 50, 100]} axisLine={false} tickLine={false} tick={{ fill: "#929894", fontSize: 10 }} />
                  <Tooltip cursor={{ fill: "rgba(24, 59, 61, .04)" }} formatter={(value) => [`${value ?? 0}%`, "Readiness"]} contentStyle={{ borderRadius: 14, border: "1px solid rgba(0,0,0,.08)", boxShadow: "0 8px 24px rgba(0,0,0,.08)", fontSize: 12 }} />
                  <Bar dataKey="value" radius={[5, 5, 2, 2]} maxBarSize={22}>{stageData.map((entry) => <Cell key={entry.name} fill={entry.status === "complete" ? "#4e8a68" : entry.status === "current" ? "#d77b5f" : "#d7dcda"} />)}</Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="mt-7">{journey.steps.map((step, index) => (
            <motion.div key={step.id ?? step.title} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.04, duration: 0.3 }} className="grid grid-cols-[1.75rem_1fr] gap-4">
              <div className="relative flex justify-center">{index < journey.steps.length - 1 && <span className={cn("absolute bottom-0 top-7 w-0.5", step.status === "complete" ? "bg-fynbos-500" : "bg-black/[.08]")} />}<span className={cn("relative z-10 grid size-7 place-items-center rounded-full border-2", step.status === "complete" && "border-fynbos-500 bg-fynbos-500 text-white", step.status === "current" && "border-ember-500 bg-ember-50 text-ember-500 ring-4 ring-ember-50", step.status === "upcoming" && "border-black/10 bg-white")}>{step.status === "complete" ? <Check size={13} /> : step.status === "current" ? <Clock size={13} /> : <span className="record text-[9px] text-black/60">{index + 1}</span>}</span></div>
              <div className="pb-5"><p className={cn("text-sm font-semibold leading-6", step.status === "upcoming" && "text-black/60")}>{step.title}</p><p className="record text-[10.5px] text-black/60">{step.owner} · {step.date}</p></div>
            </motion.div>
          ))}</div>
        </Card>

        <div className="space-y-4">
          <Card className="p-6"><p className="eyebrow">Current stage</p><h2 className="mt-2 font-display text-xl font-semibold">{current.title}</h2><p className="record mt-1 text-[11px] text-black/60">{current.owner} · {current.date}</p><p className="mt-3 text-sm leading-6 text-black/60">{current.description}</p><Button size="sm" className="mt-5 w-full" asChild><Link to={journey.journeyId ? `/journey?id=${journey.journeyId}` : "/journey"}>Open this stage <ChevronRight size={14} /></Link></Button></Card>

          <Card className="p-6">
            <div className="flex items-center justify-between"><p className="eyebrow">Tasks</p><StatusBadge tone="neutral">{tasks.filter((task) => task.done).length}/{tasks.length}</StatusBadge></div>
            {tasksLoading ? <p role="status" className="mt-4 text-sm text-black/60">Loading tasks…</p> : (
              <div className="mt-3 space-y-3">{tasks.length ? tasks.map((task) => { const overdue = !task.done && !!task.dueDate && new Date(`${task.dueDate}T23:59:59`).getTime() < Date.now(); return <div key={task.id} className={cn("group flex items-start gap-3 rounded-xl", overdue && "bg-red-50/70 p-2")}><button onClick={() => void toggleTask(task)} className="flex min-w-0 flex-1 items-start gap-3 text-left" aria-pressed={task.done}><span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border transition-colors", task.done ? "border-fynbos-500 bg-fynbos-500 text-white" : "border-black/15 bg-white")}>{task.done && <Check size={12} />}</span><span><span className={cn("block text-[13px] leading-6 transition-colors", task.done ? "text-black/60 line-through" : "text-black/65")}>{task.label}</span>{task.dueDate && <span className={cn("record block text-[9.5px]", overdue ? "font-semibold text-[#b5544a]" : "text-black/60")}>{overdue ? "Overdue · " : "Due · "}{new Date(`${task.dueDate}T00:00:00`).toLocaleDateString("en-ZA", { day: "numeric", month: "short" })}</span>}</span></button><button onClick={() => void removeTask(task)} aria-label={`Delete ${task.label}`} className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg text-black/60 transition hover:bg-red-50 hover:text-[#b5544a]"><Trash2 size={13} /></button></div>; }) : <p className="rounded-xl bg-cream px-3 py-3 text-xs leading-5 text-black/60">No tasks yet. Add the next small action for your family.</p>}</div>
            )}
            <form onSubmit={addTask} className="mt-4 grid grid-cols-[1fr_auto] gap-2"><label className="sr-only" htmlFor="new-task">New task</label><input id="new-task" value={taskLabel} onChange={(event) => setTaskLabel(event.target.value)} placeholder="Add a family task" maxLength={180} className="h-10 min-w-0 rounded-xl border border-black/10 bg-white px-3 text-[13px] outline-none focus:border-harbor-400 focus:ring-4 focus:ring-harbor-50"/><Button type="submit" size="icon" disabled={taskBusy || !taskLabel.trim()} aria-label="Add task"><Plus size={15}/></Button><label className="sr-only" htmlFor="task-due-date">Task due date</label><input id="task-due-date" type="date" value={taskDueDate} onChange={(event) => setTaskDueDate(event.target.value)} className="record col-span-2 h-9 rounded-xl border border-black/10 bg-white px-3 text-[11px] text-black/55 outline-none focus:border-harbor-400"/></form>
            {(tasksError || taskActionError) && <p role="alert" className="mt-3 text-xs leading-5 text-[#b5544a]">{tasksError ?? taskActionError}</p>}
          </Card>

          <Card className="bg-ember-50 p-6 shadow-none"><p className="flex items-center gap-2 text-sm font-semibold"><Sparkles size={15} className="text-ember-500" /> AI suggestion</p><p className="mt-2.5 text-sm leading-6 text-black/60">Estates under R250,000 can use the simpler Letters of Authority route — want me to check whether this one qualifies?</p><Button size="sm" variant="outline" className="mt-4" asChild><Link to="/guide">Ask the Guide</Link></Button></Card>

          <Card className="p-6"><div className="flex items-center justify-between"><p className="flex items-center gap-2 text-sm font-semibold"><Bell size={15} className="text-ember-500"/> Reminders</p><StatusBadge tone={reminderState.reminders.some((item) => item.overdue) ? "coral" : "neutral"}>{reminderState.reminders.length}</StatusBadge></div><div className="mt-4 space-y-3">{reminderState.reminders.length ? reminderState.reminders.map((reminder) => <div key={reminder.id} className={cn("relative rounded-2xl border p-4 pr-10", reminder.overdue ? "border-red-100 bg-red-50/70" : "border-black/[.07] bg-cream/60")}><button onClick={() => reminderState.dismiss(reminder.id)} aria-label={`Dismiss ${reminder.title}`} className="absolute right-2.5 top-2.5 grid size-7 place-items-center rounded-lg text-black/60 hover:bg-white"><X size={13}/></button><p className="text-[12.5px] font-semibold">{reminder.title}</p><p className="mt-1 text-[11.5px] leading-5 text-black/60">{reminder.detail}</p><p className={cn("record mt-2 text-[9.5px]", reminder.overdue ? "text-[#b5544a]" : "text-black/60")}>{reminder.dueLabel}</p></div>) : <p className="rounded-xl bg-fynbos-50 px-3 py-3 text-xs text-fynbos-600">No active reminders. Your family is up to date.</p>}</div></Card>

          <Card className="p-6"><p className="eyebrow">Quick actions</p><div className="mt-3 space-y-1">{quickActions.map((action) => <Link key={action.label} to={action.to} className="flex items-center gap-3 rounded-xl px-2 py-2.5 text-[13px] font-medium text-black/65 transition hover:bg-harbor-50 hover:text-harbor-600"><action.icon size={16} className="text-black/60" /> {action.label}</Link>)}</div></Card>

          <Card className="p-6"><div className="flex items-center justify-between"><p className="eyebrow">Family circle</p><StatusBadge tone="neutral">{family.members.length}</StatusBadge></div><div className="mt-4 space-y-3">{family.members.map((member) => { const label = member.full_name || member.email; const initials = label.split(/\s|@/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join(""); return <div key={member.id} className="flex items-center gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-harbor-600 text-[11px] font-bold text-white">{initials}</span><div className="min-w-0"><p className="truncate text-[13px] font-semibold">{label}</p><p className="record text-[10px] text-black/60">{member.role}</p></div></div>; })}</div><Button size="sm" variant="ghost" className="mt-3 w-full" asChild><Link to={journey.isDemo ? "/profile?demo=1" : "/profile"}>Manage family</Link></Button></Card>

          <Card className="p-6"><p className="eyebrow">Recent activity</p><div className="mt-4 space-y-4">{recentActivity.map((activity, index) => <div key={activity.title} className="relative flex gap-3"><span className="relative z-10 mt-1.5 size-1.5 shrink-0 rounded-full bg-harbor-400 ring-4 ring-harbor-50" />{index < recentActivity.length - 1 && <span className="absolute bottom-[-16px] left-[2.5px] top-4 w-px bg-black/[.07]" />}<div><p className="text-[13px] font-medium leading-5">{activity.title}</p><p className="record mt-0.5 text-[10px] text-black/60">{activity.source} · {activity.time}</p></div></div>)}</div></Card>
        </div>
      </div>

      <p className="mt-6 text-[10px] leading-5 text-black/60">Institutional statuses, benefit matches, dates and recommendations must be verified with the relevant institution. Demo mode never writes to Supabase.</p>
    </div>
  );
}
