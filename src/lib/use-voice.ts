import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Optional voice input and output for the Family Guide, via the Web Speech API.
 *
 * Deliberately no cloud speech service: this needs no key, no audio upload and
 * no extra privacy disclosure, and the text interface remains the primary path.
 * Where the browser doesn't support it, `supported` is false and the UI simply
 * doesn't offer a microphone — never a broken button.
 */

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
};

function recognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function useVoice(onTranscript: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recognition = useRef<SpeechRecognitionLike | null>(null);

  const Ctor = recognitionCtor();
  const canListen = Ctor !== null;
  const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

  useEffect(() => () => {
    recognition.current?.stop();
    if (canSpeak) window.speechSynthesis.cancel();
  }, [canSpeak]);

  const start = useCallback(() => {
    if (!Ctor) return;
    setError(null);

    const rec = new Ctor();
    // en-ZA so South African place names and surnames transcribe sensibly.
    rec.lang = "en-ZA";
    rec.continuous = false;
    rec.interimResults = false;

    rec.onresult = (e) => {
      const text = Array.from({ length: e.results.length }, (_, i) => e.results[i]?.[0]?.transcript ?? "")
        .join(" ")
        .trim();
      if (text) onTranscript(text);
    };
    rec.onerror = (e) => {
      setError(e.error === "not-allowed"
        ? "Microphone access was blocked. You can still type your question."
        : "We couldn't catch that. Try again, or type your question.");
      setListening(false);
    };
    rec.onend = () => setListening(false);

    recognition.current = rec;
    rec.start();
    setListening(true);
  }, [Ctor, onTranscript]);

  const stop = useCallback(() => {
    recognition.current?.stop();
    setListening(false);
  }, []);

  const speak = useCallback((text: string) => {
    if (!canSpeak) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-ZA";
    // Slightly under default: this is difficult material to take in.
    utterance.rate = 0.95;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }, [canSpeak]);

  const stopSpeaking = useCallback(() => {
    if (!canSpeak) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [canSpeak]);

  return { canListen, canSpeak, listening, speaking, error, start, stop, speak, stopSpeaking };
}
