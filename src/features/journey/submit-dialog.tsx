import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Building2, Check, FileText, Lock, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase, friendlyError } from "@/lib/supabase";
import { useAuth } from "@/lib/auth-context";
import { ORG_LABEL, type Organization, type OrgKind } from "@/lib/use-portal";
import { cn } from "@/lib/utils";

type Props = {
  open: boolean;
  onClose: () => void;
  onSubmitted: () => void;
  journeyId: string | null;
  stageId?: string | null;
  stageTitle: string;
  subject: { name: string; idNumber: string; province: string; dateOfDeath: string };
  /** Documents the stage calls for — pre-ticked, since the family already has them listed. */
  documents: string[];
};

/** Which institutions make sense for a given stage, so the list isn't all eight. */
function relevantKinds(stageTitle: string): OrgKind[] {
  const t = stageTitle.toLowerCase();
  if (t.includes("death regist") || t.includes("certificate")) return ["home_affairs"];
  if (t.includes("estate report") || t.includes("administration")) return ["masters_office"];
  if (t.includes("retirement") || t.includes("benefit")) return ["retirement_fund", "employer"];
  if (t.includes("insurance") || t.includes("policy")) return ["insurer"];
  if (t.includes("property") || t.includes("transfer")) return ["conveyancer"];
  if (t.includes("funeral")) return ["funeral_provider", "insurer"];
  return ["home_affairs", "masters_office", "bank", "retirement_fund", "insurer", "employer", "conveyancer"];
}

export function SubmitDialog({
  open, onClose, onSubmitted, journeyId, stageId, stageTitle, subject, documents,
}: Props) {
  const { user } = useAuth();
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [orgId, setOrgId] = useState("");
  const [title, setTitle] = useState(stageTitle);
  const [chosen, setChosen] = useState<string[]>(documents);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ reference: string; org: string } | null>(null);

  const kinds = useMemo(() => relevantKinds(stageTitle), [stageTitle]);

  useEffect(() => {
    if (!open || !supabase) return;
    setTitle(stageTitle);
    setChosen(documents);
    setError("");
    setDone(null);
    void supabase
      .from("organizations")
      .select("id, kind, name, province, reference_prefix")
      .order("name")
      .then(({ data }) => {
        const all = (data ?? []) as Organization[];
        const relevant = all.filter((o) => kinds.includes(o.kind));
        const list = relevant.length ? relevant : all;
        setOrgs(list);
        setOrgId((current) => (list.some((o) => o.id === current) ? current : list[0]?.id ?? ""));
      });
  }, [open, stageTitle, documents, kinds]);

  // Escape should close a modal — expected, and often forgotten.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const org = orgs.find((o) => o.id === orgId);

  async function submit() {
    if (!supabase || !user || !journeyId || !orgId) return;
    setBusy(true);
    setError("");

    const { data, error: err } = await supabase
      .from("submissions")
      .insert({
        journey_id: journeyId,
        org_id: orgId,
        stage_id: stageId ?? null,
        submitted_by: user.id,
        title: title.trim() || stageTitle,
        subject_name: subject.name,
        subject_id_number: subject.idNumber,
        subject_province: subject.province,
        date_of_death: subject.dateOfDeath,
      })
      .select("id, reference")
      .single();

    if (err) { setError(friendlyError(err.message)); setBusy(false); return; }

    const created = data as { id: string; reference: string };
    if (chosen.length) {
      const { error: docErr } = await supabase.from("submission_documents").insert(
        chosen.map((name) => ({ submission_id: created.id, name })),
      );
      // The submission itself succeeded; a document-link failure shouldn't
      // discard it, but the family should know the list is incomplete.
      if (docErr) setError("Sent, but some documents didn't attach. You can add them from the submission.");
    }

    setBusy(false);
    setDone({ reference: created.reference, org: org?.name ?? "the institution" });
  }

  if (!open) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-end justify-center bg-harbor-900/30 p-0 backdrop-blur-sm sm:items-center sm:p-6"
        onClick={onClose}
        role="dialog" aria-modal="true" aria-label={`Send ${stageTitle} to an institution`}
      >
        <motion.div
          initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="max-h-[92vh] w-full max-w-lg overflow-auto rounded-t-[2rem] bg-white p-7 shadow-soft sm:rounded-[2rem]"
        >
          {done ? (
            <div className="text-center">
              <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-fynbos-50 text-fynbos-600"><Check size={22} /></span>
              <h2 className="mt-5 font-display text-2xl font-semibold">Sent to {done.org}</h2>
              <p className="mt-3 text-sm leading-6 text-black/55">
                Your reference is <span className="record font-semibold text-ink">{done.reference}</span>. We'll update
                your timeline the moment they respond — you don't need to check back.
              </p>
              <Button className="mt-6 w-full" onClick={() => { onSubmitted(); onClose(); }}>Back to the journey</Button>
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="eyebrow">Send for processing</p>
                  <h2 className="mt-2 font-display text-2xl font-semibold">{stageTitle}</h2>
                </div>
                <button onClick={onClose} aria-label="Close" className="text-black/35 hover:text-ink"><X size={20} /></button>
              </div>

              <label htmlFor="sub-org" className="mt-6 block text-[12.5px] font-bold text-ink">Send to</label>
              <div className="mt-2 space-y-2">
                {orgs.map((o) => (
                  <button
                    key={o.id}
                    onClick={() => setOrgId(o.id)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left transition",
                      orgId === o.id ? "border-harbor-600 bg-harbor-50" : "border-black/10 hover:border-harbor-400",
                    )}
                  >
                    <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl",
                      orgId === o.id ? "bg-white text-harbor-600" : "bg-black/[.04] text-black/45")}>
                      <Building2 size={16} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13.5px] font-semibold">{o.name}</span>
                      <span className="record block text-[10.5px] text-black/40">
                        {ORG_LABEL[o.kind].queue}{o.province ? ` · ${o.province}` : ""}
                      </span>
                    </span>
                    {orgId === o.id && <Check size={16} className="shrink-0 text-harbor-600" />}
                  </button>
                ))}
              </div>

              <label htmlFor="sub-title" className="mt-5 block text-[12.5px] font-bold text-ink">What are you asking for?</label>
              <input
                id="sub-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120}
                className="mt-1.5 h-12 w-full rounded-2xl border border-black/10 bg-white px-4 text-sm outline-none transition focus:border-harbor-400 focus:ring-4 focus:ring-harbor-50"
              />

              {documents.length > 0 && (
                <>
                  <p className="mt-5 text-[12.5px] font-bold text-ink">Documents to include</p>
                  <div className="mt-2 space-y-1.5">
                    {documents.map((d) => {
                      const on = chosen.includes(d);
                      return (
                        <button
                          key={d}
                          onClick={() => setChosen((c) => on ? c.filter((x) => x !== d) : [...c, d])}
                          aria-pressed={on}
                          className="flex w-full items-start gap-2.5 rounded-xl px-2 py-1.5 text-left transition hover:bg-harbor-50"
                        >
                          <span className={cn("mt-0.5 grid size-[18px] shrink-0 place-items-center rounded border",
                            on ? "border-fynbos-500 bg-fynbos-500 text-white" : "border-black/20 bg-white")}>
                            {on && <Check size={11} />}
                          </span>
                          <span className={cn("text-[12.5px] leading-5", on ? "text-black/65" : "text-black/40")}>{d}</span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {/* Say exactly what leaves the family's control. */}
              <div className="mt-5 flex items-start gap-2.5 rounded-2xl bg-harbor-50 px-4 py-3">
                <ShieldCheck size={14} className="mt-0.5 shrink-0 text-harbor-600" />
                <p className="text-[11.5px] leading-5 text-black/60">
                  {org?.name ?? "The institution"} will see only <strong className="text-ink">{subject.name}</strong>'s
                  name, ID number, province and date of death, plus the documents you tick. Nothing else from this
                  estate is shared.
                </p>
              </div>

              {error && (
                <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-[13px] leading-5 text-[#b5544a]">{error}</p>
              )}

              <Button className="mt-5 w-full" size="lg" disabled={busy || !orgId} onClick={submit}>
                {busy ? "Sending…" : "Send securely"} {!busy && <ArrowRight size={16} />}
              </Button>
              <p className="record mt-3 flex items-center justify-center gap-1.5 text-[10px] text-black/35">
                <Lock size={11} /> <FileText size={11} /> Encrypted in transit · Tracked with a reference number
              </p>
            </>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
