import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle, Check, Clock, FileText, Inbox, Search, ShieldCheck, X,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/shared/status-badge";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { usePortal, ORG_LABEL } from "@/lib/use-portal";
import { useOrgQueue, STATUS_LABEL, type Submission, type SubmissionStatus } from "@/lib/use-submissions";
import { cn } from "@/lib/utils";

const OPEN: SubmissionStatus[] = ["submitted", "reviewing", "docs_requested"];

const tone: Record<SubmissionStatus, "sage" | "coral" | "fynbos" | "neutral"> = {
  draft: "neutral",
  submitted: "sage",
  reviewing: "coral",
  docs_requested: "coral",
  approved: "fynbos",
  rejected: "neutral",
};

export function InstitutionPage() {
  const { org, loading: portalLoading } = usePortal();
  const { rows, loading, error, decide } = useOrgQueue(org?.id ?? null);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Submission | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  const labels = org ? ORG_LABEL[org.kind] : { queue: "Queue", noun: "item" };
  // The noun changes per institution ("application", "claim", "estate report"),
  // so the article has to follow it rather than being hard-coded.
  const article = /^[aeiou]/i.test(labels.noun) ? "an" : "a";

  const filtered = useMemo(
    () => rows.filter((r) =>
      (r.reference + r.subject_name + r.title).toLowerCase().includes(query.toLowerCase())),
    [rows, query],
  );

  const stats = useMemo(() => ({
    open: rows.filter((r) => OPEN.includes(r.status)).length,
    today: rows.filter((r) => new Date(r.created_at).toDateString() === new Date().toDateString()).length,
    approved: rows.filter((r) => r.status === "approved").length,
  }), [rows]);

  if (portalLoading || loading) {
    return <div className="page-shell py-16"><LoadingSkeleton /></div>;
  }

  if (!org) {
    return (
      <div className="page-shell py-16">
        <Card className="mx-auto max-w-lg p-8 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-harbor-50 text-harbor-600"><ShieldCheck size={22} /></span>
          <h1 className="mt-5 font-display text-2xl font-semibold">Institution access only</h1>
          <p className="mt-3 text-sm leading-6 text-black/55">
            This workspace is for staff at a registered institution. Your account isn't linked to one.
          </p>
        </Card>
      </div>
    );
  }

  async function act(status: SubmissionStatus) {
    if (!selected) return;
    setBusy(true);
    const err = await decide(selected.id, status, note.trim() || undefined);
    setBusy(false);
    if (!err) { setSelected(null); setNote(""); }
  }

  return (
    <div className="page-shell py-10 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone="sage">Institution portal</StatusBadge>
            {org.province && <StatusBadge tone="neutral">{org.province}</StatusBadge>}
          </div>
          <h1 className="mt-3 text-4xl font-semibold sm:text-5xl">{org.name}</h1>
          <p className="record mt-3 text-[12px] text-black/45">
            {labels.queue} · reference prefix {org.reference_prefix}
          </p>
        </div>
        <label className="relative block w-full sm:max-w-xs">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-black/35" size={17} />
          <Input className="pl-11" placeholder="Search reference or name" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      </div>

      {/* Data minimisation, stated plainly. An officer should know the limits. */}
      <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-harbor-600/15 bg-harbor-50 px-5 py-3.5">
        <ShieldCheck size={15} className="mt-0.5 shrink-0 text-harbor-600" />
        <p className="text-[12.5px] leading-5 text-black/60">
          You are seeing only what your process requires — the applicant's identity details and the documents
          attached to this {labels.noun}. Estate values, beneficiaries and other institutions' records are not visible.
        </p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Stat label={`Open ${labels.queue.toLowerCase()}`} value={stats.open} icon={Inbox} accent />
        <Stat label="Arrived today" value={stats.today} icon={Clock} />
        <Stat label="Approved" value={stats.approved} icon={Check} />
      </div>

      {error && (
        <p role="alert" className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-[13px] text-[#b5544a]">{error}</p>
      )}

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Card className="overflow-hidden">
          <div className="border-b border-black/[.06] px-6 py-4">
            <h2 className="font-display text-lg font-semibold">{labels.queue}</h2>
            <p className="mt-0.5 text-[12.5px] text-black/45">Newest first · updates live as families submit</p>
          </div>

          {filtered.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <span className="mx-auto grid size-11 place-items-center rounded-2xl bg-black/[.04] text-black/35"><Inbox size={19} /></span>
              <p className="mt-4 text-sm font-semibold">{query ? "Nothing matches that search" : "The queue is clear"}</p>
              <p className="mt-1 text-[12.5px] text-black/45">
                {query ? "Try a different reference or name." : `New ${labels.noun}s appear here the moment a family submits.`}
              </p>
            </div>
          ) : (
            filtered.map((row, i) => (
              <motion.button
                key={row.id}
                initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03, duration: 0.25 }}
                onClick={() => { setSelected(row); setNote(row.officer_note ?? ""); }}
                className={cn(
                  "flex w-full flex-wrap items-center gap-4 border-b border-black/[.05] px-6 py-4 text-left transition last:border-0",
                  selected?.id === row.id ? "bg-harbor-50" : "hover:bg-harbor-50/50",
                )}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="record text-[11px] font-medium text-harbor-600">{row.reference}</span>
                    <StatusBadge tone={tone[row.status]}>{STATUS_LABEL[row.status]}</StatusBadge>
                  </div>
                  <p className="mt-1 text-sm font-semibold">{row.title}</p>
                  <p className="record mt-0.5 text-[10.5px] text-black/40">
                    {row.subject_name} · {row.subject_province}
                  </p>
                </div>
                <span className="record shrink-0 text-[10.5px] text-black/35">
                  {new Date(row.created_at).toLocaleDateString("en-ZA", { day: "numeric", month: "short" })}
                </span>
              </motion.button>
            ))
          )}
        </Card>

        {/* Review panel */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          {selected ? (
            <Card className="p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="record text-[11px] font-medium text-harbor-600">{selected.reference}</span>
                  <h2 className="mt-1 font-display text-xl font-semibold">{selected.title}</h2>
                </div>
                <button onClick={() => setSelected(null)} aria-label="Close" className="text-black/35 hover:text-ink"><X size={18} /></button>
              </div>

              <dl className="mt-5 space-y-2.5 border-t border-black/[.06] pt-4 text-[13px]">
                <Row term="Applicant" value={selected.subject_name} />
                <Row term="ID number" value={selected.subject_id_number} mono />
                <Row term="Province" value={selected.subject_province} />
                <Row term="Date of death" value={new Date(selected.date_of_death).toLocaleDateString("en-ZA", { day: "numeric", month: "long", year: "numeric" })} mono />
                <Row term="Status" value={STATUS_LABEL[selected.status]} />
              </dl>

              <label htmlFor="officer-note" className="mt-5 block text-[12.5px] font-bold text-ink">
                Note to the family
              </label>
              <textarea
                id="officer-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)}
                placeholder="Optional — explain what's needed or why"
                className="mt-1.5 w-full resize-none rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none transition focus:border-harbor-400 focus:ring-4 focus:ring-harbor-50"
              />

              <div className="mt-4 grid gap-2">
                <Button disabled={busy || selected.status === "approved"} onClick={() => act("approved")}>
                  <Check size={15} /> Approve
                </Button>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" size="sm" disabled={busy} onClick={() => act("docs_requested")}>
                    <FileText size={14} /> Request docs
                  </Button>
                  <Button variant="outline" size="sm" disabled={busy} onClick={() => act("reviewing")}>
                    <Clock size={14} /> Reviewing
                  </Button>
                </div>
                <Button variant="outline" size="sm" disabled={busy} onClick={() => act("rejected")}
                  className="border-[#b5544a]/25 text-[#b5544a] hover:bg-red-50">
                  <AlertCircle size={14} /> Cannot approve
                </Button>
              </div>

              <p className="record mt-4 text-[10px] leading-4 text-black/35">
                Approving completes the family's current stage and unlocks the next one automatically.
              </p>
            </Card>
          ) : (
            <Card className="p-8 text-center">
              <span className="mx-auto grid size-11 place-items-center rounded-2xl bg-black/[.04] text-black/35"><FileText size={19} /></span>
              <p className="mt-4 text-sm font-semibold">Select {article} {labels.noun}</p>
              <p className="mt-1 text-[12.5px] leading-5 text-black/45">
                Choose an item from the queue to review its details and decide.
              </p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, icon: Icon, accent }: {
  label: string; value: number; icon: typeof Inbox; accent?: boolean;
}) {
  return (
    <Card className={cn("p-5", accent && "border-ember-500/25 bg-ember-50")}>
      <div className="flex items-center justify-between">
        <span className={cn("grid size-9 place-items-center rounded-xl",
          accent ? "bg-white text-ember-500" : "bg-black/[.04] text-black/50")}>
          <Icon size={16} />
        </span>
        <span className="record font-display text-3xl font-semibold">{value}</span>
      </div>
      <p className="mt-3 text-[12.5px] font-medium text-black/55">{label}</p>
    </Card>
  );
}

function Row({ term, value, mono }: { term: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-black/45">{term}</dt>
      <dd className={cn("text-right font-medium", mono && "record")}>{value}</dd>
    </div>
  );
}
