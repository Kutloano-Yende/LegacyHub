import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { AlertCircle, Check, Clock, FileText, RotateCcw, Sparkles } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { PageHeading } from "@/components/shared/page-heading";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { type JourneyStatus } from "@/data/mock";
import { useJourney } from "@/lib/use-journey";
import { journeyProgress } from "@/lib/progress";
import { DemoBanner } from "@/components/shared/demo-banner";
import { SubmitDialog } from "@/features/journey/submit-dialog";
import { useJourneySubmissions, STATUS_LABEL } from "@/lib/use-submissions";
import { InstitutionResponses } from "@/features/journey/institution-responses";
import { Send } from "lucide-react";
import { cn } from "@/lib/utils";

const statusLabel: Record<JourneyStatus, string> = {
  complete: "Complete",
  current: "In progress",
  upcoming: "Ahead",
};

/** A stage-specific nudge. The value here is telling families what can run in parallel. */
function guideTip(index: number) {
  if (index === 4) return "This is the longest stage in the whole journey. Starting it early is the single biggest time-saver available to you.";
  if (index === 7) return "A conveyancer is legally required here — but only here. Everything before this you can do yourself.";
  return "Stages 5 and 6 can run at the same time — you don't have to wait for the Master before contacting the retirement fund.";
}

export function JourneyPage() {
  const [params] = useSearchParams();
  const { name, reference, province, idNumber, dateOfDeathISO, journeyId, steps: journeySteps, isDemo, loading, error, setStageStatus, refresh } = useJourney(params.get("id"));
  const { rows: submissions, refresh: refreshSubmissions } = useJourneySubmissions(journeyId);
  const [submitOpen, setSubmitOpen] = useState(false);
  const currentIndex = journeySteps.findIndex((s) => s.status === "current");
  const [selected, setSelected] = useState(0);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Land on the stage that needs attention once the data arrives.
  useEffect(() => {
    if (currentIndex >= 0) setSelected(currentIndex);
  }, [currentIndex]);

  const { completed, inProgress, upcoming, percent: progress } = journeyProgress(journeySteps);
  const stage = journeySteps[selected];

  async function changeStageStatus() {
    if (!stage.id) return;
    setSaving(true);
    setActionError(null);
    const result = await setStageStatus(stage.id, stage.status === "complete" ? "current" : "complete");
    setSaving(false);
    setActionError(result);
  }

  if (loading || !stage) {
    return <div className="page-shell py-16"><LoadingSkeleton /></div>;
  }

  return (
    <div className="page-shell py-12 sm:py-16">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge tone="neutral">{reference}</StatusBadge>
      </div>

      <div className="mt-5">
        <PageHeading
          eyebrow={`${name} · Recovery journey`}
          title="One clear path through everything that comes next."
          description={`${journeySteps.length} stages, from registering the death to final distribution. Always honest about what's waiting on you, and what's waiting on someone else.`}
        />
      </div>

      {isDemo && <DemoBanner className="mt-8" />}
      {error && (
        <p role="alert" className="mt-6 flex items-start gap-2 rounded-2xl bg-red-50 px-4 py-3 text-sm text-[#9c4a43]">
          <AlertCircle size={16} className="mt-0.5 shrink-0" /> {error} Showing the example journey instead.
        </p>
      )}

      <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_21rem]">
        <div>
          {/* Overall progress */}
          <Card className="p-6">
            <p className="eyebrow">Overall progress</p>
            <div className="mt-2 flex flex-wrap items-baseline gap-3">
              <span className="record font-display text-4xl font-semibold">{progress}%</span>
              <span className="text-sm text-black/60">
                {completed} complete · {inProgress} in progress · {upcoming} ahead
              </span>
            </div>
            <div className="mt-5 h-2 overflow-hidden rounded-full bg-black/[.06]">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-fynbos-500 to-harbor-400"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
          </Card>

          {/* Timeline */}
          <div className="mt-6 space-y-0">
            {journeySteps.map((step, index) => (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="grid grid-cols-[2.75rem_1fr] gap-5"
              >
                {/* Rail: node + connecting line */}
                <div className="relative flex justify-center">
                  {index < journeySteps.length - 1 && (
                    <span
                      className={cn(
                        "absolute bottom-0 top-11 w-0.5",
                        step.status === "complete" ? "bg-fynbos-500" : "bg-black/10",
                      )}
                    />
                  )}
                  <span
                    className={cn(
                      "relative z-10 grid size-11 place-items-center rounded-full border-2 transition-all duration-200",
                      step.status === "complete" && "border-fynbos-500 bg-fynbos-500 text-white",
                      step.status === "current" && "border-ember-500 bg-ember-50 text-ember-500 ring-4 ring-ember-50",
                      step.status === "upcoming" && "border-black/10 bg-white text-black/60",
                    )}
                  >
                    {step.status === "complete" ? (
                      <Check size={17} />
                    ) : step.status === "current" ? (
                      <Clock size={17} />
                    ) : (
                      <span className="record text-xs">{index + 1}</span>
                    )}
                  </span>
                </div>

                {/* Stage card */}
                <button
                  onClick={() => setSelected(index)}
                  aria-current={selected === index ? "step" : undefined}
                  className={cn(
                    "mb-4 w-full rounded-4xl border p-5 text-left transition-all duration-200 ease-settle sm:p-6",
                    "hover:-translate-y-0.5 hover:border-harbor-400 hover:shadow-lift",
                    selected === index ? "border-harbor-600 shadow-lift" : "border-black/[.07]",
                    step.status === "upcoming" ? "bg-transparent" : "bg-white shadow-card",
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className={cn("font-display text-lg font-semibold", step.status === "upcoming" && "text-black/60")}>
                        {step.title}
                      </h2>
                      <p className="record mt-1 text-[11px] text-black/60">{step.owner}</p>
                    </div>
                    <StatusBadge tone={step.status === "complete" ? "fynbos" : step.status === "current" ? "coral" : "neutral"}>
                      {statusLabel[step.status]}
                    </StatusBadge>
                  </div>

                  <p className="mt-3 max-w-xl text-sm leading-6 text-black/60">{step.description}</p>

                  <div className="mt-4 flex flex-wrap items-center gap-4 text-[11px] text-black/60">
                    <span className="flex items-center gap-1.5"><Clock size={13} /> {step.date}</span>
                    <span className="flex items-center gap-1.5"><FileText size={13} /> {step.documents.length} documents</span>
                  </div>
                </button>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Stage detail — the panel that answers "what does this need of me?" */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Card className="p-6">
            <p className="eyebrow">Stage {selected + 1} of {journeySteps.length}</p>
            <h3 className="mt-2 font-display text-lg font-semibold">{stage.title}</h3>
            <p className="record mt-1 text-[11px] text-black/60">{stage.owner}</p>

            <div className="mt-4 flex justify-between gap-3 border-t border-black/[.06] pt-4 text-sm">
              <span className="text-black/60">Typical duration</span>
              <span className="record font-medium">{stage.date}</span>
            </div>

            <p className="eyebrow mt-5 text-black/60">Required documents</p>
            <ul className="mt-2.5 space-y-2">
              {stage.documents.map((doc) => (
                <li key={doc} className="flex gap-2.5 text-sm leading-5 text-black/55">
                  <FileText size={14} className="mt-0.5 shrink-0 text-black/60" /> {doc}
                </li>
              ))}
            </ul>

            <p className="eyebrow mt-5 text-black/60">What happens next</p>
            <p className="mt-2 text-sm leading-6 text-black/55">{stage.nextStep}</p>

            {stage.id && (
              <Button size="sm" variant={stage.status === "complete" ? "outline" : "default"} className="mt-5 w-full" onClick={changeStageStatus} disabled={saving}>
                {stage.status === "complete" && <RotateCcw size={14} />}
                {saving ? "Saving…" : stage.status === "complete" ? "Reopen this stage" : "Mark stage complete"}
              </Button>
            )}
            {actionError && <p role="alert" className="mt-3 text-xs leading-5 text-[#b5544a]">{actionError}</p>}
            {(() => {
              const sub = submissions.find((r) => r.stage_id && r.stage_id === stage.id);
              if (sub) {
                return (
                  <div className="mt-4 rounded-2xl border border-harbor-600/15 bg-harbor-50 p-4">
                    <p className="record text-[10.5px] font-medium text-harbor-600">{sub.reference}</p>
                    <p className="mt-1 text-[13px] font-semibold">{STATUS_LABEL[sub.status]}</p>
                    {sub.officer_note && <p className="mt-1.5 text-[12px] leading-5 text-black/70">{sub.officer_note}</p>}
                  </div>
                );
              }
              return (
                <Button size="sm" className="mt-4 w-full" disabled={isDemo} onClick={() => setSubmitOpen(true)}>
                  <Send size={14} /> Send to an institution
                </Button>
              );
            })()}
            {isDemo && <p className="mt-2 text-[11px] leading-4 text-black/40">Start your own journey to send documents to real institutions.</p>}
            <Button size="sm" variant="ghost" className="mt-2 w-full" asChild><Link to="/guide">Ask the Guide about this stage</Link></Button>
          </Card>

          <InstitutionResponses submissions={submissions} />

          <Card className="bg-ember-50 p-5 shadow-none">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Sparkles size={15} className="text-ember-500" /> Guide tip
            </p>
            <p className="mt-2.5 text-sm leading-6 text-black/55">{guideTip(selected)}</p>
          </Card>

          <p className="px-2 text-[10px] leading-4 text-black/60">
            All timelines and institutional steps are demonstration guidance and must be verified with the relevant institution.
          </p>
        </aside>
      </div>
    <SubmitDialog
        open={submitOpen}
        onClose={() => setSubmitOpen(false)}
        onSubmitted={() => { void refresh(); void refreshSubmissions(); }}
        journeyId={journeyId}
        stageId={stage.id}
        stageTitle={stage.title}
        subject={{ name, idNumber, province, dateOfDeath: dateOfDeathISO }}
        documents={stage.documents}
      />
    </div>
  );
}
