import { useCallback, useEffect, useState } from "react";
import { friendlyError, supabase, type GuideMessageRow } from "@/lib/supabase";

export type GuideMessage = { id: string; role: "guide" | "user"; text: string; createdAt: string };

function readLocal(key: string): GuideMessage[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(key) ?? "[]") as GuideMessage[];
  } catch {
    return [];
  }
}

function writeLocal(key: string, messages: GuideMessage[]) {
  window.localStorage.setItem(key, JSON.stringify(messages.slice(-80)));
}

export function useGuideMessages(journeyId: string | null, isDemo: boolean, intro: string) {
  const localKey = `legacyhub-guide-${isDemo ? "demo" : journeyId ?? "offline"}`;
  const [messages, setMessages] = useState<GuideMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const cached = readLocal(localKey);
    if (isDemo || !journeyId || !supabase) {
      const next = cached.length ? cached : [{ id: "intro", role: "guide" as const, text: intro, createdAt: new Date().toISOString() }];
      setMessages(next);
      writeLocal(localKey, next);
      setLoading(false);
      return;
    }
    const { data, error: queryError } = await supabase
      .from("guide_messages")
      .select("id,journey_id,role,body,created_at")
      .eq("journey_id", journeyId)
      .order("created_at");
    if (queryError) {
      const fallback = cached.length ? cached : [{ id: "intro", role: "guide" as const, text: intro, createdAt: new Date().toISOString() }];
      setMessages(fallback);
      setError(`${friendlyError(queryError.message)} Conversation history will stay in this browser.`);
      setLoading(false);
      return;
    }
    const loaded = (data as GuideMessageRow[] | null)?.map((message) => ({ id: message.id, role: message.role, text: message.body, createdAt: message.created_at })) ?? [];
    const next = loaded.length ? loaded : [{ id: "intro", role: "guide" as const, text: intro, createdAt: new Date().toISOString() }];
    setMessages(next);
    writeLocal(localKey, next);
    setLoading(false);
  }, [intro, isDemo, journeyId, localKey]);

  useEffect(() => { void load(); }, [load]);

  async function add(role: "guide" | "user", text: string) {
    const optimistic: GuideMessage = { id: crypto.randomUUID(), role, text, createdAt: new Date().toISOString() };
    setMessages((current) => {
      const next = [...current, optimistic];
      writeLocal(localKey, next);
      return next;
    });
    if (isDemo || !journeyId || !supabase) return;
    const { data, error: insertError } = await supabase
      .from("guide_messages")
      .insert({ journey_id: journeyId, role, body: text })
      .select("id,journey_id,role,body,created_at")
      .single();
    if (insertError) {
      setError(`${friendlyError(insertError.message)} This message remains saved in this browser.`);
      return;
    }
    const saved = data as GuideMessageRow;
    setMessages((current) => {
      const next = current.map((message) => message.id === optimistic.id ? { id: saved.id, role: saved.role, text: saved.body, createdAt: saved.created_at } : message);
      writeLocal(localKey, next);
      return next;
    });
  }

  async function clear() {
    const next = [{ id: crypto.randomUUID(), role: "guide" as const, text: intro, createdAt: new Date().toISOString() }];
    setMessages(next);
    writeLocal(localKey, next);
    setError(null);
    if (!isDemo && journeyId && supabase) {
      const { error: deleteError } = await supabase.from("guide_messages").delete().eq("journey_id", journeyId);
      if (deleteError) setError(friendlyError(deleteError.message));
    }
  }

  return { messages, loading, error, add, clear };
}
