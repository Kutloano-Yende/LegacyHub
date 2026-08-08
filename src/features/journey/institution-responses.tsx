import { AlertCircle, Check, Clock, FileText, MessageSquareQuote } from "lucide-react";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/status-badge";
import { STATUS_LABEL, type Submission, type SubmissionStatus } from "@/lib/use-submissions";
import { cn } from "@/lib/utils";

const tone: Record<SubmissionStatus, "sage" | "coral" | "fynbos" | "neutral"> = {
  draft: "neutral",
  submitted: "sage",
  reviewing: "coral",
  docs_requested: "coral",
  approved: "fynbos",
  rejected: "neutral",
};

const icon: Record<SubmissionStatus, typeof Check> = {
  draft: FileText,
  submitted: Clock,
  reviewing: Clock,
  docs_requested: AlertCircle,
  approved: Check,
  rejected: AlertCircle,
};

function when(iso: string) {
  return new Date(iso).toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" });
}

/**
 * Everything the family has sent out, and what came back.
 *
 * This exists because an officer's note used to be reachable only from the stage
 * that held the submission — and approving a submission completes that stage and
 * moves the timeline on, so the note the family most needed ("collect it at the
 * Polokwane office") scrolled out of reach the instant it arrived.
 *
 * Keeping the history independent of the selected stage means a reply stays
 * readable for the rest of the journey, including after completion.
 */
export function InstitutionResponses({
  submissions,
  className,
}: {
  submissions: Submission[];
  className?: string;
}) {
  if (submissions.length === 0) return null;

  return (
    <Card className={cn("p-5", className)}>
      <p className="eyebrow">Institution responses</p>
      <p className="mt-1 text-[12px] leading-5 text-black/50">
        Everything you've sent, and what each office said back.
      </p>

      <ol className="mt-4 space-y-3">
        {submissions.map((sub) => {
          const Icon = icon[sub.status];
          const decided = sub.status === "approved" || sub.status === "rejected";
          return (
            <li key={sub.id} className="rounded-2xl border border-black/[.07] bg-white p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="record text-[10.5px] font-medium text-harbor-600">{sub.reference}</span>
                <StatusBadge tone={tone[sub.status]}>{STATUS_LABEL[sub.status]}</StatusBadge>
              </div>

              <p className="mt-1.5 text-[13px] font-semibold leading-5">{sub.title}</p>
              <p className="record mt-0.5 text-[10.5px] text-black/45">
                {sub.org_name ?? "Institution"} · sent {when(sub.created_at)}
                {decided && sub.decided_at ? ` · answered ${when(sub.decided_at)}` : ""}
              </p>

              {/* The reply itself — the reason this panel exists. */}
              {sub.officer_note && (
                <div
                  className={cn(
                    "mt-2.5 flex gap-2 rounded-xl px-3 py-2.5",
                    sub.status === "approved" ? "bg-fynbos-50"
                      : sub.status === "docs_requested" || sub.status === "rejected" ? "bg-ember-50"
                      : "bg-harbor-50",
                  )}
                >
                  <MessageSquareQuote
                    size={13}
                    aria-hidden
                    className={cn(
                      "mt-0.5 shrink-0",
                      sub.status === "approved" ? "text-fynbos-600"
                        : sub.status === "docs_requested" || sub.status === "rejected" ? "text-ember-600"
                        : "text-harbor-600",
                    )}
                  />
                  <p className="text-[12px] leading-5 text-black/70">
                    <span className="sr-only">Note from {sub.org_name ?? "the institution"}: </span>
                    {sub.officer_note}
                  </p>
                </div>
              )}

              {sub.status === "docs_requested" && !sub.officer_note && (
                <p className="mt-2 flex items-center gap-1.5 text-[12px] leading-5 text-ember-600">
                  <Icon size={13} aria-hidden /> They need more documents before they can continue.
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
