import { useRef, useState, type ChangeEvent } from "react";
import { motion } from "framer-motion";
import { Check, Eye, FileImage, FileText, FileUp, LoaderCircle, ShieldCheck, Trash2, TriangleAlert } from "lucide-react";
import { DemoBanner } from "@/components/shared/demo-banner";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { PageHeading } from "@/components/shared/page-heading";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { type CaseDocument, type DocumentCategory } from "@/data/mock";
import { useDocuments } from "@/lib/use-documents";
import { useJourney } from "@/lib/use-journey";
import { cn } from "@/lib/utils";

const categories: DocumentCategory[] = ["Identity", "Estate", "Benefits", "Insurance", "Property"];

function formatSize(size?: number) {
  if (!size) return "Size unavailable";
  return size > 1_000_000 ? `${(size / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(size / 1_000))} KB`;
}

export function DocumentsPage() {
  const journey = useJourney();
  const vault = useDocuments(journey.journeyId, journey.isDemo);
  const inputRef = useRef<HTMLInputElement>(null);
  const [category, setCategory] = useState<DocumentCategory>("Estate");
  const [requirement, setRequirement] = useState<CaseDocument | undefined>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ document: CaseDocument; url?: string } | null>(null);

  async function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setBusy(true);
    setMessage(null);
    setActionError(null);
    const error = await vault.upload(file, requirement?.category ?? category, requirement);
    setBusy(false);
    setRequirement(undefined);
    if (error) setActionError(error);
    else setMessage(`${requirement?.name ?? file.name} is now in the secure vault.`);
  }

  function beginUpload(document?: CaseDocument) {
    setRequirement(document);
    if (document) setCategory(document.category);
    inputRef.current?.click();
  }

  async function openPreview(document: CaseDocument) {
    setActionError(null);
    const result = await vault.preview(document);
    if (result.error) setActionError(result.error);
    else setPreview({ document, url: result.url });
  }

  async function remove(document: CaseDocument) {
    setMessage(null);
    setActionError(null);
    const error = await vault.remove(document);
    if (error) setActionError(error);
    else setMessage(`${document.name} was removed from the vault.`);
  }

  if (journey.loading || vault.loading) return <div className="page-shell py-16"><LoadingSkeleton /></div>;

  return (
    <div className="page-shell py-12 sm:py-16">
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <PageHeading eyebrow={`${journey.name} · Secure vault`} title="Every document, ready when it is needed." description="Track outstanding paperwork, upload verified copies and preview everything without leaving the recovery journey." />
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="sr-only" htmlFor="document-category">Document category</label>
          <select id="document-category" value={category} onChange={(event) => setCategory(event.target.value as DocumentCategory)} className="h-11 rounded-2xl border border-black/10 bg-white px-4 text-sm outline-none focus:border-harbor-400 focus:ring-4 focus:ring-harbor-50">
            {categories.map((item) => <option key={item}>{item}</option>)}
          </select>
          <input ref={inputRef} id="document-upload" type="file" accept="application/pdf,image/jpeg,image/png" className="sr-only" aria-hidden="true" tabIndex={-1} onChange={chooseFile} />
          <Button onClick={() => beginUpload()} disabled={busy}>{busy ? <LoaderCircle className="animate-spin" size={16}/> : <FileUp size={16}/>} {busy ? "Securing file…" : "Upload document"}</Button>
        </div>
      </div>

      {journey.isDemo && <DemoBanner className="mt-8" />}
      {(vault.error || actionError) && <p role="alert" className="mt-5 flex items-start gap-2 rounded-2xl bg-red-50 px-4 py-3 text-sm text-[#9c4a43]"><TriangleAlert size={16} className="mt-0.5 shrink-0"/>{vault.error ?? actionError}</p>}
      {message && <p role="status" className="mt-5 rounded-2xl bg-fynbos-50 px-4 py-3 text-sm text-fynbos-600">{message}</p>}

      <section aria-label="Document completion" className="mt-8 grid gap-4 sm:grid-cols-3">
        <Card className="p-5 shadow-none"><p className="eyebrow">Vault completion</p><p className="record mt-2 text-3xl font-semibold">{vault.summary.progress}%</p><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-black/[.06]"><motion.div initial={{ width: 0 }} animate={{ width: `${vault.summary.progress}%` }} className="h-full rounded-full bg-fynbos-500"/></div></Card>
        <Card className="p-5 shadow-none"><p className="eyebrow">Uploaded</p><p className="record mt-2 text-3xl font-semibold text-fynbos-600">{vault.summary.uploaded}</p><p className="mt-1 text-xs text-black/45">Secure copies available</p></Card>
        <Card className="p-5 shadow-none"><p className="eyebrow">Still needed</p><p className="record mt-2 text-3xl font-semibold text-ember-600">{vault.summary.missing}</p><p className="mt-1 text-xs text-black/45">Highlighted for the family</p></Card>
      </section>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {vault.documents.map((document, index) => (
          <motion.div key={document.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * .035 }}>
            <Card className={cn("flex h-full flex-col p-5", document.status === "missing" && "border-ember-500/25 bg-ember-50/35 shadow-none")}>
              <div className="flex items-start justify-between gap-3">
                <span className={cn("grid size-11 place-items-center rounded-2xl", document.status === "uploaded" ? "bg-fynbos-50 text-fynbos-600" : "bg-white text-ember-500")}>
                  {document.mimeType?.startsWith("image/") ? <FileImage size={19}/> : <FileText size={19}/>} 
                </span>
                <StatusBadge tone={document.status === "uploaded" ? "fynbos" : "coral"}>{document.status === "uploaded" ? "Uploaded" : "Missing"}</StatusBadge>
              </div>
              <h2 className="mt-4 font-display text-lg font-semibold">{document.name}</h2>
              <p className="record mt-1 text-[10.5px] text-black/40">{document.category} · {document.status === "uploaded" ? formatSize(document.sizeBytes) : "Required for a later stage"}</p>
              <div className="mt-5 flex gap-2 border-t border-black/[.06] pt-4">
                {document.status === "missing" ? (
                  <Button size="sm" className="w-full" onClick={() => beginUpload(document)}><FileUp size={14}/> Upload this item</Button>
                ) : (
                  <>
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => void openPreview(document)}><Eye size={14}/> Preview</Button>
                    <Button size="icon" variant="ghost" aria-label={`Delete ${document.name}`} onClick={() => void remove(document)}><Trash2 size={15}/></Button>
                  </>
                )}
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      <p className="record mt-8 flex items-center gap-2 text-[10px] text-black/35"><ShieldCheck size={13}/> Private files use signed previews and remain restricted to the journey owner. Demo uploads stay only in this browser.</p>

      <Dialog open={!!preview} onOpenChange={(open) => { if (!open) setPreview(null); }}>
        <DialogContent className="max-w-3xl">
          <DialogTitle className="font-display text-2xl font-semibold">{preview?.document.name}</DialogTitle>
          {preview?.url ? (
            preview.document.mimeType?.startsWith("image/")
              ? <img src={preview.url} alt={`Preview of ${preview.document.name}`} className="mt-5 max-h-[65vh] w-full rounded-2xl object-contain"/>
              : <iframe src={preview.url} title={`Preview of ${preview.document.name}`} className="mt-5 h-[65vh] w-full rounded-2xl border border-black/10 bg-cream"/>
          ) : (
            <div className="mt-5 grid min-h-80 place-items-center rounded-3xl border border-dashed border-black/10 bg-cream p-8 text-center">
              <div><span className="mx-auto grid size-16 place-items-center rounded-3xl bg-white text-harbor-600 shadow-card"><Check size={26}/></span><p className="mt-5 font-semibold">Secure demonstration preview</p><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-black/50">This sample record confirms the document is available. Demo mode intentionally contains no real personal document content.</p></div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
