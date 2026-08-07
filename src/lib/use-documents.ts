import { useCallback, useEffect, useMemo, useState } from "react";
import { demoDocuments, type CaseDocument, type DocumentCategory } from "@/data/mock";
import { useAuth } from "@/lib/auth-context";
import { friendlyError, supabase, type DocumentRow } from "@/lib/supabase";

const DEMO_KEY = "legacyhub-demo-documents";
const BUCKET = "journey-documents";
const ACCEPTED = new Set(["application/pdf", "image/jpeg", "image/png"]);

function loadDemo(): CaseDocument[] {
  if (typeof window === "undefined") return demoDocuments;
  try {
    const value = window.localStorage.getItem(DEMO_KEY);
    return value ? JSON.parse(value) as CaseDocument[] : demoDocuments;
  } catch {
    return demoDocuments;
  }
}

function saveDemo(documents: CaseDocument[]) {
  const serializable = documents.map((document) => ({ ...document, previewUrl: undefined }));
  window.localStorage.setItem(DEMO_KEY, JSON.stringify(serializable));
}

function toDocument(row: DocumentRow): CaseDocument {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    status: row.status,
    mimeType: row.mime_type ?? undefined,
    sizeBytes: row.size_bytes ?? undefined,
    storagePath: row.storage_path,
    createdAt: row.created_at,
  };
}

function safeFileName(value: string) {
  return value.normalize("NFKD").replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/-+/g, "-").slice(0, 120);
}

export function useDocuments(journeyId: string | null, isDemo: boolean) {
  const { user } = useAuth();
  const [documents, setDocuments] = useState<CaseDocument[]>(() => isDemo ? loadDemo() : []);
  const [loading, setLoading] = useState(!isDemo);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (isDemo || !journeyId || !user || !supabase) {
      setDocuments(loadDemo());
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    const { data, error: queryError } = await supabase
      .from("documents")
      .select("*")
      .eq("journey_id", journeyId)
      .order("created_at", { ascending: false });
    setLoading(false);
    if (queryError) {
      setError(friendlyError(queryError.message));
      return;
    }
    const uploaded = (data as DocumentRow[] | null)?.map(toDocument) ?? [];
    const missing = demoDocuments
      .filter((required) => !uploaded.some((document) => document.name.toLowerCase() === required.name.toLowerCase()))
      .map((document) => ({ ...document, id: `required-${document.id}`, status: "missing" as const, mimeType: undefined, sizeBytes: undefined, createdAt: undefined, isDemo: false }));
    setDocuments([...uploaded, ...missing]);
    setError(null);
  }, [isDemo, journeyId, user]);

  useEffect(() => { void load(); }, [load]);

  async function upload(file: File, category: DocumentCategory, requirement?: CaseDocument): Promise<string | null> {
    if (!ACCEPTED.has(file.type)) return "Use a PDF, JPG or PNG file.";
    if (file.size > 10 * 1024 * 1024) return "That file is too large. Upload a file smaller than 10 MB.";
    const name = requirement?.name ?? file.name;
    if (isDemo || !journeyId || !user || !supabase) {
      const uploaded: CaseDocument = {
        id: requirement?.id ?? `demo-${crypto.randomUUID()}`,
        name,
        category,
        status: "uploaded",
        mimeType: file.type,
        sizeBytes: file.size,
        previewUrl: URL.createObjectURL(file),
        createdAt: new Date().toISOString(),
        isDemo: true,
      };
      const next = requirement
        ? documents.map((document) => document.id === requirement.id ? uploaded : document)
        : [uploaded, ...documents];
      setDocuments(next);
      saveDemo(next);
      return null;
    }

    const storagePath = `${user.id}/${journeyId}/${crypto.randomUUID()}-${safeFileName(file.name)}`;
    const { error: storageError } = await supabase.storage.from(BUCKET).upload(storagePath, file, { contentType: file.type, upsert: false });
    if (storageError) return friendlyError(storageError.message);

    const { data, error: insertError } = await supabase
      .from("documents")
      .insert({
        journey_id: journeyId,
        name,
        category,
        status: "uploaded",
        storage_path: storagePath,
        mime_type: file.type,
        size_bytes: file.size,
        uploaded_by: user.id,
      })
      .select("*")
      .single();
    if (insertError) {
      await supabase.storage.from(BUCKET).remove([storagePath]);
      return friendlyError(insertError.message);
    }
    const uploaded = toDocument(data as DocumentRow);
    setDocuments((current) => requirement
      ? current.map((document) => document.id === requirement.id ? uploaded : document)
      : [uploaded, ...current]);
    return null;
  }

  async function remove(document: CaseDocument): Promise<string | null> {
    const previous = documents;
    const next = documents.filter((item) => item.id !== document.id);
    setDocuments(next);
    if (isDemo || document.isDemo || !supabase) {
      saveDemo(next);
      if (document.previewUrl) URL.revokeObjectURL(document.previewUrl);
      return null;
    }
    const { error: deleteError } = await supabase.from("documents").delete().eq("id", document.id);
    if (deleteError) {
      setDocuments(previous);
      return friendlyError(deleteError.message);
    }
    if (document.storagePath) await supabase.storage.from(BUCKET).remove([document.storagePath]);
    return null;
  }

  async function preview(document: CaseDocument): Promise<{ url?: string; error?: string }> {
    if (document.previewUrl) return { url: document.previewUrl };
    if (isDemo || document.isDemo) return {};
    if (!document.storagePath || !supabase) return { error: "A preview is not available for this document." };
    const { data, error: signedError } = await supabase.storage.from(BUCKET).createSignedUrl(document.storagePath, 60);
    return signedError ? { error: friendlyError(signedError.message) } : { url: data.signedUrl };
  }

  const summary = useMemo(() => {
    const uploaded = documents.filter((document) => document.status === "uploaded").length;
    const total = documents.length;
    return { uploaded, missing: total - uploaded, total, progress: total ? Math.round((uploaded / total) * 100) : 0 };
  }, [documents]);

  return { documents, loading, error, summary, upload, remove, preview, refresh: load };
}
