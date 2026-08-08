import { useCallback, useState } from "react";

export type GuideMessage = { role: "user" | "assistant"; content: string };

export type GuideState = {
  messages: GuideMessage[];
  thinking: boolean;
  /** Null until a request reveals whether the endpoint is configured. */
  configured: boolean | null;
  error: string | null;
};

/**
 * Talks to /api/guide. No model key is involved on this side — that is the
 * whole point of the proxy.
 *
 * A 501 means the deployment has no model key. That is not an error the family
 * caused, so it is surfaced as an "unavailable" state with the scripted
 * fallback still working, rather than a red failure message.
 */
export function useGuide(initial: GuideMessage[] = []) {
  const [messages, setMessages] = useState<GuideMessage[]>(initial);
  const [thinking, setThinking] = useState(false);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  const ask = useCallback(async (question: string, context: string): Promise<
    { ok: true; reply: string } | { ok: false; unavailable: boolean; error: string }
  > => {
    const q = question.trim();
    if (!q) return { ok: false, unavailable: false, error: "Type a question first." };

    const next = [...messages, { role: "user" as const, content: q }];
    setMessages(next);
    setThinking(true);
    setError(null);

    try {
      const res = await fetch("/api/guide", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: next, context }),
      });

      if (res.status === 501) {
        setConfigured(false);
        setThinking(false);
        return { ok: false, unavailable: true, error: "The AI Guide isn't switched on for this deployment yet." };
      }

      const body = (await res.json()) as { reply?: string; error?: string };

      if (!res.ok || !body.reply) {
        const message = body.error ?? "The Guide couldn't answer just now.";
        setError(message);
        setThinking(false);
        return { ok: false, unavailable: false, error: message };
      }

      setConfigured(true);
      setMessages([...next, { role: "assistant", content: body.reply }]);
      setThinking(false);
      return { ok: true, reply: body.reply };
    } catch {
      const message = "We couldn't reach the Guide. Check your connection and try again.";
      setError(message);
      setThinking(false);
      return { ok: false, unavailable: false, error: message };
    }
  }, [messages]);

  /** Used when the model is unavailable so the conversation still reads sensibly. */
  const appendAssistant = useCallback((content: string) => {
    setMessages((m) => [...m, { role: "assistant", content }]);
  }, []);

  const reset = useCallback((seed: GuideMessage[] = []) => {
    setMessages(seed);
    setError(null);
  }, []);

  return { messages, thinking, configured, error, ask, appendAssistant, reset, setMessages } satisfies
    GuideState & Record<string, unknown>;
}
