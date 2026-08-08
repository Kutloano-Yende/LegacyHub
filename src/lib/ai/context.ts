import type { JourneyStep } from "@/data/mock";
import type { Submission } from "@/lib/use-submissions";
import type { NearbyResource } from "@/lib/resources/types";
import { journeyProgress } from "@/lib/progress";
import { formatDistance } from "@/lib/resources/types";

export type CaseTask = { label: string; done: boolean; dueDate?: string | null };
export type CaseDocumentSummary = { name: string; secured: boolean };

export type ContextInput = {
  /** Null when the visitor is signed out or viewing the demo estate. */
  journeyId: string | null;
  isDemo: boolean;
  deceasedName: string;
  province: string;
  reference: string;
  dateOfDeath: string;
  relationship: string;
  steps: JourneyStep[];
  tasks: CaseTask[];
  documents: CaseDocumentSummary[];
  submissions: Submission[];
  nearby?: NearbyResource[];
};

/**
 * What the AI is allowed to know about a family.
 *
 * PRIVACY BOUNDARY. Two rules are enforced here rather than trusted to the
 * prompt:
 *
 * 1. The ID number never leaves the app. It is the single most sensitive field
 *    in the product, it is of no use to the model, and under POPIA sending it
 *    to a third party needs a justification we do not have.
 *
 * 2. Everything else comes from rows the signed-in family member already read
 *    under RLS. An institution officer has no journey, no stages, no documents
 *    and no tasks — so calling this on their session produces an empty context,
 *    not somebody else's estate.
 */
export function buildCaseContext(input: ContextInput): string {
  const progress = journeyProgress(input.steps);
  const current = input.steps[progress.currentIndex];
  const lines: string[] = [];

  lines.push(input.isDemo
    ? "MODE: demonstration estate. Say so if the family asks whether this is their real case."
    : "MODE: this family's own case.");

  lines.push("", "JOURNEY");
  lines.push(`- Deceased: ${input.deceasedName}`);
  lines.push(`- Province: ${input.province}`);
  lines.push(`- Date of death: ${input.dateOfDeath}`);
  lines.push(`- Relationship of the person asking: ${input.relationship}`);
  lines.push(`- Case reference: ${input.reference}`);
  // Deliberately absent: deceased_id_number. See the note above.
  lines.push(`- Progress: ${progress.percent}% (${progress.completed} of ${progress.total} stages complete)`);

  if (current) {
    lines.push("", "CURRENT STAGE");
    lines.push(`- ${current.title} (${current.status})`);
    lines.push(`- Handled by: ${current.owner}`);
    if (current.date) lines.push(`- Typical duration: ${current.date}`);
    if (current.description) lines.push(`- What it involves: ${current.description}`);
    if (current.nextStep) lines.push(`- Suggested next step: ${current.nextStep}`);
    if (current.documents?.length) lines.push(`- Documents this stage needs: ${current.documents.join("; ")}`);
  }

  lines.push("", "ALL STAGES");
  input.steps.forEach((s, i) => lines.push(`${i + 1}. ${s.title} — ${s.status} (${s.owner})`));

  const secured = input.documents.filter((d) => d.secured);
  const missing = input.documents.filter((d) => !d.secured);
  lines.push("", "DOCUMENTS");
  lines.push(secured.length ? `- Secured: ${secured.map((d) => d.name).join("; ")}` : "- Secured: none recorded");
  lines.push(missing.length ? `- Still outstanding: ${missing.map((d) => d.name).join("; ")}` : "- Still outstanding: none recorded");

  lines.push("", "TASKS");
  if (input.tasks.length === 0) {
    lines.push("- No tasks recorded.");
  } else {
    for (const t of input.tasks) {
      lines.push(`- [${t.done ? "done" : "open"}] ${t.label}${t.dueDate ? ` (due ${t.dueDate})` : ""}`);
    }
  }

  lines.push("", "INSTITUTION SUBMISSIONS AND RESPONSES");
  if (input.submissions.length === 0) {
    lines.push("- Nothing has been submitted to an institution yet.");
  } else {
    for (const s of input.submissions) {
      lines.push(`- ${s.reference} · ${s.title} · sent to ${s.org_name ?? "an institution"} · status: ${s.status}`);
      if (s.officer_note) lines.push(`    Their note: "${s.officer_note}"`);
      if (s.decided_at) lines.push(`    Answered on ${new Date(s.decided_at).toISOString().slice(0, 10)}`);
    }
  }

  if (input.nearby?.length) {
    lines.push("", "NEARBY RESOURCES THE FAMILY IS LOOKING AT");
    for (const r of input.nearby.slice(0, 6)) {
      const tag = r.source === "demo" ? " [illustrative, not a verified branch record]" : "";
      lines.push(`- ${r.name} · ${formatDistance(r.distanceMeters)} away · ${r.address}${tag}`);
    }
  }

  lines.push("", "REMINDER: everything you know about this family is above. Do not invent anything else.");
  return lines.join("\n");
}

/**
 * Belt-and-braces check used by the tests: no 13-digit SA ID number should ever
 * appear in an assembled context, whatever future field is added upstream.
 */
export function containsIdNumber(context: string): boolean {
  return /\b\d{13}\b/.test(context);
}
