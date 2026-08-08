import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, ArrowRight, ArrowUp, Check, ListChecks, LockKeyhole, MessageCircleHeart, Mic, Plus, Sparkles, Square, Volume2, VolumeX, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { journeySteps as demoSteps, type JourneyStep } from "@/data/mock";
import { supabase } from "@/lib/supabase";
import { useJourney } from "@/lib/use-journey";
import { useVoice } from "@/lib/use-voice";
import { useGuideMessages } from "@/lib/use-guide-messages";

const suggestions = [
  "Do we need a lawyer for the Master's office?",
  "Which documents are still missing?",
  "How long will the retirement fund take?",
  "What is a Section 37C decision?",
];

/**
 * Scripted replies. The Guide is not wired to a model yet — these are keyed to
 * the suggested questions so the demo stays honest about what it knows.
 */
function repliesFor(current: JourneyStep): { match: RegExp; text: string }[] { return [
  {
    match: /lawyer|attorney|conveyanc/i,
    text: "Not necessarily. Estates under R250,000 usually qualify for the simpler Letters of Authority route, which you can handle yourself at the Master's office. The one stage that does legally require a conveyancer is the property transfer at the Deeds Office — everything before that you can do as a family.",
  },
  {
    match: /document|missing|need/i,
    text: `For the current stage — ${current.title} — you'll need: ${current.documents.join(", ")}. The death certificate is already on file, so it's the J294 and the asset inventory that are outstanding.`,
  },
  {
    match: /how long|time|take|wait/i,
    text: "The Master's office typically takes around 21 working days to issue Letters of Executorship. The retirement fund is the long one — 4 to 6 months, because trustees have to trace every dependant under Section 37C. That clock runs independently, so it's worth starting now rather than waiting.",
  },
  {
    match: /37c|section|pension|retirement/i,
    text: "Section 37C of the Pension Funds Act means the fund's trustees decide how a retirement benefit is split — not the will. They must trace everyone financially dependent on the deceased, which is why it takes months. Your job is to make sure the fund knows about every dependant, including any the family might not think to mention.",
  },
]; }

export function GuidePage() {
  const journey = useJourney();
  // null until a request tells us whether a model key is configured server-side.
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [speakReplies, setSpeakReplies] = useState(false);
  const current = journey.steps.find((step) => step.status === "current") ?? journey.steps[0] ?? demoSteps[0];
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [generatedPlan, setGeneratedPlan] = useState(false);
  const [offline, setOffline] = useState(() => typeof navigator !== "undefined" && !navigator.onLine);
  const messagesRef = useRef<HTMLDivElement>(null);
  const fallback = `I can help with anything on ${journey.name}'s journey — the documents each office wants, how long a stage usually takes, or what to do next. In this prototype I answer from a fixed script rather than a live model, so try one of the suggested questions for the fullest answer.`;

  const introMessage = useCallback(() => {
    const index = Math.max(0, journey.steps.findIndex((step) => step.id === current.id || step.title === current.title));
    return `I'm sorry for your loss. I can see you're on stage ${index + 1} of ${journey.steps.length} — ${current.title.toLowerCase()}. That one sits with the ${current.owner} and usually takes ${current.date}. Ask me anything, or pick a question below.`;
  }, [current, journey.steps]);
  const chat = useGuideMessages(journey.journeyId, journey.isDemo, introMessage());
  const voice = useVoice((transcript) => { void send(transcript); });

  useEffect(() => {
    const messages = messagesRef.current;
    if (messages && messages.scrollHeight > messages.clientHeight) messages.scrollTop = messages.scrollHeight;
  }, [chat.messages, thinking]);
  useEffect(() => {
    const goOnline = () => setOffline(false);
    const goOffline = () => setOffline(true);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);
  if (journey.loading || chat.loading) return <div className="page-shell py-16"><LoadingSkeleton /></div>;

  async function send(text = input) {
    const q = text.trim();
    if (!q || thinking) return;
    void chat.add("user", q);
    setInput("");
    setThinking(true);

    if (offline) {
      void chat.add("guide", "You’re offline, so LegacyHub can’t contact an AI service. The built-in journey guide is still available: open the current stage to see its documents, typical timing and next step.");
      setThinking(false);
      return;
    }

    try {
      const history = chat.messages
        .filter((m) => m.role === "user" || m.role === "guide")
        .slice(-10)
        .map((m) => ({ role: m.role === "guide" ? "assistant" as const : "user" as const, content: m.text }));

      // The endpoint authenticates the caller and reads their case itself, under
      // RLS. We deliberately no longer send context from the browser: a
      // client-supplied context could be forged, and the server deriving it from
      // the access token is what makes cross-account access impossible.
      const { data: { session } } = supabase ? await supabase.auth.getSession() : { data: { session: null } };
      if (!session) {
        void chat.add("guide", "Please sign in to use the Family Guide — I read your case to answer, so I need to know who you are.");
        setThinking(false);
        return;
      }

      const res = await fetch("/api/guide", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ messages: [...history, { role: "user", content: q }] }),
      });

      if (res.status === 429) {
        const body = (await res.json()) as { error?: string };
        void chat.add("guide", body.error ?? "You've asked a lot of questions recently. Please try again shortly.");
        setThinking(false);
        return;
      }
      if (res.status === 401) {
        void chat.add("guide", "Your session has expired. Please sign in again and I'll pick up where we left off.");
        setThinking(false);
        return;
      }

      if (res.status === 501) {
        // No model key on this deployment. Fall back to the built-in guidance
        // rather than showing the family an error they cannot act on.
        setAiConfigured(false);
        const hit = repliesFor(current).find((r) => r.match.test(q));
        void chat.add("guide", hit ? hit.text : fallback);
        setThinking(false);
        return;
      }

      const body = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !body.reply) {
        void chat.add("guide", body.error ?? "I couldn’t answer just now. Please try again in a moment.");
        setThinking(false);
        return;
      }

      setAiConfigured(true);
      void chat.add("guide", body.reply);
      if (speakReplies) voice.speak(body.reply);
      setThinking(false);
    } catch {
      const hit = repliesFor(current).find((r) => r.match.test(q));
      void chat.add("guide", hit ? hit.text : fallback);
      setThinking(false);
    }
  }

  function resetConversation() {
    setInput("");
    setThinking(false);
    setGeneratedPlan(false);
    void chat.clear();
  }

  function generatePlan() {
    if (thinking) return;
    setGeneratedPlan(true);
    void chat.add("user", "Generate my personalised recovery plan.");
    setThinking(true);
    window.setTimeout(() => {
      void chat.add("guide", `I’ve prepared a plan for ${journey.name}. Start with ${current.nextStep} Then collect the documents shown below and begin retirement and insurance checks in parallel. The full checklist is now open beside this conversation.`);
      setThinking(false);
    }, 700);
  }

  return (
    <div className="page-shell py-8 sm:py-12">
      <div className="grid gap-5 lg:grid-cols-[1fr_19rem]">
        {/* Conversation */}
        <div className="flex h-[calc(100dvh-8.5rem)] min-h-[36rem] flex-col overflow-hidden rounded-[2rem] border border-black/[.07] bg-white shadow-card sm:h-[calc(100vh-11rem)]">
          <header className="flex items-center justify-between gap-3 border-b border-black/[.06] px-5 py-4 sm:px-7">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-harbor-900 text-white">
                <MessageCircleHeart size={18} />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="font-display text-base font-semibold">Family Guide</h1>
                  <StatusBadge tone={aiConfigured ? "fynbos" : "neutral"}>{offline ? "Offline fallback" : aiConfigured === true ? "Live AI" : aiConfigured === false ? "Built-in guidance" : "Guide"}</StatusBadge>
                </div>
                <p className="record flex items-center gap-1.5 truncate text-[10.5px] text-black/60">
                  <span className="size-1.5 rounded-full bg-fynbos-500" /> Journey for {journey.name}
                </p>
              </div>
            </div>
            <Button variant="ghost" size="icon" aria-label="New conversation" onClick={resetConversation}><Plus size={18} /></Button>
          </header>

          <div className="border-b border-black/[.05] bg-cream/70 px-5 py-2.5 sm:px-7">
            <p className="text-[10px] leading-4 text-black/60">
              <strong className="font-semibold text-black/55">Prototype:</strong> answers come from a fixed script, not
              a live model, and are not legal, financial or institutional confirmation.
            </p>
          </div>
          {journey.error && <p role="alert" className="mx-5 mt-4 flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2.5 text-xs leading-5 text-[#9c4a43]"><AlertCircle size={14} className="mt-0.5 shrink-0" />{journey.error} Using the example journey instead.</p>}
          {chat.error && <p role="alert" className="mx-5 mt-4 flex items-start gap-2 rounded-xl bg-ember-50 px-3 py-2.5 text-xs leading-5 text-black/60"><AlertCircle size={14} className="mt-0.5 shrink-0 text-ember-500" />{chat.error}</p>}
          {offline && <p role="status" className="mx-5 mt-4 flex items-start gap-2 rounded-xl bg-ember-50 px-3 py-2.5 text-xs leading-5 text-black/60"><WifiOff size={14} className="mt-0.5 shrink-0 text-ember-500" />Offline fallback is active. Your messages stay in this browser and guide responses use the built-in demo.</p>}

          <div ref={messagesRef} className="flex-1 scroll-smooth overflow-auto px-4 py-7 sm:px-10">
            <div className="mx-auto flex max-w-2xl flex-col gap-4">
              <AnimatePresence initial={false}>
                {chat.messages.map((m) => (
                  <motion.div
                    key={m.id}
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className={
                      m.role === "user"
                        ? "ml-auto max-w-[85%] rounded-3xl rounded-br-md bg-harbor-900 px-5 py-3.5 text-sm leading-6 text-white"
                        : "mr-auto max-w-[92%] rounded-3xl rounded-bl-md bg-cream px-5 py-3.5 text-sm leading-6 text-black/70"
                    }
                  >
                    {m.text}
                  </motion.div>
                ))}
              </AnimatePresence>

              {thinking && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} role="status" aria-label="Family Guide is preparing a response" className="mr-auto flex gap-1.5 rounded-3xl rounded-bl-md bg-cream px-5 py-4">
                  {[0, 1, 2].map((d) => (
                    <motion.span
                      key={d}
                      className="size-1.5 rounded-full bg-black/25"
                      animate={{ opacity: [0.25, 1, 0.25] }}
                      transition={{ duration: 1.2, repeat: Infinity, delay: d * 0.18 }}
                    />
                  ))}
                </motion.div>
              )}

              {chat.messages.length === 1 && !thinking && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      onClick={() => send(s)}
                      disabled={thinking}
                      className="rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-medium text-black/55 transition hover:border-harbor-400 hover:text-harbor-600 disabled:pointer-events-none disabled:opacity-50"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <footer className="border-t border-black/[.06] p-4 sm:p-5">
            <div className="mx-auto flex max-w-2xl items-end gap-2 rounded-3xl border border-black/10 bg-cream p-2 pl-5 transition focus-within:border-harbor-400">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
                placeholder={`Ask about ${journey.name}'s estate, benefits or documents…`}
                rows={1}
                aria-label="Message the Family Guide"
                className="max-h-32 min-h-10 flex-1 resize-none bg-transparent py-2 text-sm outline-none"
              />
              {/* Voice is optional throughout — the textarea above is always the primary path. */}
              {voice.canListen && (
                <Button
                  size="icon"
                  variant={voice.listening ? "default" : "ghost"}
                  onClick={() => (voice.listening ? voice.stop() : voice.start())}
                  aria-label={voice.listening ? "Stop listening" : "Ask by voice"}
                  aria-pressed={voice.listening}
                  disabled={thinking}
                >
                  {voice.listening ? <Square size={15} /> : <Mic size={17} />}
                </Button>
              )}
              {voice.canSpeak && (
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => { const next = !speakReplies; setSpeakReplies(next); if (!next) voice.stopSpeaking(); }}
                  aria-label={speakReplies ? "Turn off spoken replies" : "Read replies aloud"}
                  aria-pressed={speakReplies}
                >
                  {speakReplies ? <Volume2 size={17} /> : <VolumeX size={17} />}
                </Button>
              )}
              <Button size="icon" onClick={() => void send()} aria-label="Send message" disabled={thinking || !input.trim()}><ArrowUp size={17} /></Button>
            </div>
            <p className="record mt-3 flex items-center justify-center gap-1.5 text-[10px] text-black/60">
              <LockKeyhole size={11} /> Private prototype conversation · No live institutional access
            </p>
          </footer>
        </div>

        {/* Context panel */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-3xl border border-black/[.07] bg-white p-5 shadow-card">
            <p className="eyebrow">Where you are</p>
            <h2 className="mt-2 font-display text-base font-semibold">{current.title}</h2>
            <p className="record mt-1 text-[10.5px] text-black/60">{current.owner} · {current.date}</p>
            <p className="mt-3 text-[13px] leading-6 text-black/60">{current.nextStep}</p>
          </div>

          <div className="rounded-3xl border border-harbor-600/10 bg-harbor-50 p-5">
            <p className="flex items-center gap-2 text-sm font-semibold"><ListChecks size={15} className="text-harbor-600"/> Personal recovery plan</p>
            {!generatedPlan ? <><p className="mt-2.5 text-[13px] leading-6 text-black/55">Turn the current journey, missing documents and parallel benefit checks into one focused checklist.</p><Button size="sm" className="mt-4 w-full" onClick={generatePlan} disabled={thinking}>Generate plan <Sparkles size={14}/></Button></> : <div className="mt-4 space-y-4"><div className="rounded-2xl bg-white p-4 shadow-sm"><p className="eyebrow text-black/60">Next action</p><p className="mt-2 text-[12.5px] font-semibold leading-5 text-harbor-900">{current.nextStep}</p></div><ol className="space-y-3">{journey.steps.slice(Math.max(0, journey.steps.findIndex((step) => step.title === current.title)), Math.max(0, journey.steps.findIndex((step) => step.title === current.title)) + 4).map((step, index) => <li key={step.title} className="flex gap-3 text-[12px] leading-5 text-black/55"><span className="record grid size-6 shrink-0 place-items-center rounded-full bg-white text-[9px] font-semibold text-harbor-600">{index + 1}</span><span><strong className="block font-semibold text-ink">{step.title}</strong>{step.owner}</span></li>)}</ol><div className="border-t border-harbor-600/10 pt-3">{current.documents.slice(0, 3).map((document) => <p key={document} className="mt-1.5 flex gap-2 text-[11.5px] text-black/55"><Check size={13} className="mt-0.5 shrink-0 text-fynbos-600"/>{document}</p>)}</div><Button size="sm" variant="outline" className="w-full" onClick={() => send("Which plan item should I do first?")} disabled={thinking}>Discuss this plan <ArrowRight size={14}/></Button></div>}
          </div>

          <div className="rounded-3xl border border-black/[.07] bg-white p-5 shadow-card">
            <p className="eyebrow">Suggested questions</p>
            <div className="mt-3 space-y-1.5">
              {suggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="block w-full rounded-xl px-2.5 py-2 text-left text-[12.5px] leading-5 text-black/55 transition hover:bg-harbor-50 hover:text-harbor-600"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-3xl bg-ember-50 p-5">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Sparkles size={15} className="text-ember-500" /> Smart recommendation
            </p>
            <p className="mt-2.5 text-[13px] leading-6 text-black/60">
              Stages 5 and 6 can run in parallel with the Master's office. Contacting the retirement fund now could
              save the family two to three months.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
