import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { QuickEntry } from "@keepitbalance/shared/quick-entry";
import type { VoiceEntryConfig, VoiceLanguage } from "@keepitbalance/shared/voice-entry";
import { api } from "@/shared/lib/api";
import { financeKeys } from "../../../shared/query-keys.ts";
import { browserSpeechSupported, useSpeechRecognition } from "./use-speech-recognition.ts";
import { recordingFormat, useRecordedVoice } from "./use-recorded-voice.ts";

export type VoiceEntryCallbacks = {
  onTranscript: (text: string) => void;
  onEntry: (entry: QuickEntry, suggestedCategory: string | null) => void;
  onBusyChange?: (busy: boolean) => void;
};

const examples: Record<VoiceLanguage, string> = {
  "my-MM": "မနေ့က ကော်ဖီ ၈၅ ဘတ် ကုန်တယ်",
  "en-US": "coffee 85 yesterday",
  "th-TH": "เมื่อวานซื้อกาแฟ 85 บาท",
};

export function useVoiceEntry({ onTranscript, onEntry, onBusyChange }: VoiceEntryCallbacks) {
  const canRecord = Boolean(recordingFormat());
  const canSpeak = canRecord || browserSpeechSupported();
  const availability = useQuery({
    queryKey: [...financeKeys.all, "voice-entry-config"],
    queryFn: ({ signal }) => api.get<VoiceEntryConfig>("/transactions/voice-entry", { signal }),
    enabled: canSpeak,
    staleTime: Infinity,
    retry: false,
  });
  const [fallback, setFallback] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);
  const language = availability.data?.language ?? "my-MM";
  const browser = useSpeechRecognition({
    lang: language,
    onFinalTranscript: (text) => {
      setTranscript(text);
      setFallback(false);
      onTranscript(text);
    },
  });
  const recorded = useRecordedVoice({
    onResult: (result) => {
      setTranscript(result.transcript);
      if (!result.transcript) {
        setError("Didn't catch that. Tap the microphone and try again.");
        return;
      }
      if (!Object.keys(result.entry).length) {
        setError("Couldn't identify a transaction. Try saying an amount and description.");
        return;
      }
      onEntry(
        { ...result.entry, amount: result.entry.amount?.replace(/\.00$/, "") },
        result.suggestedCategory,
      );
    },
    onFailure: (message) => {
      setError(browser.supported ? `${message} Tap the microphone to try browser dictation.` : message);
      setFallback(browser.supported);
    },
  });
  const aiEnabled = canRecord && availability.data?.enabled === true;
  const useAi = recorded.phase !== "idle" || (aiEnabled && !fallback && !browser.listening);
  const listening = recorded.phase === "recording" || browser.listening;
  const processing = recorded.phase === "processing" || recorded.phase === "starting";
  const busy = listening || processing;
  useEffect(() => {
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);
  useEffect(() => () => onBusyChange?.(false), [onBusyChange]);

  function start() {
    setTranscript("");
    setError(null);
    browser.clear();
    if (useAi) void recorded.start();
    else browser.start();
  }

  function stop() {
    if (recorded.phase === "recording") recorded.stop();
    else browser.stop();
  }

  function clear() {
    setFallback(false);
    setTranscript("");
    setError(null);
    browser.clear();
  }

  return {
    supported: aiEnabled || browser.supported,
    privacy: useAi
      ? "Gemini processes the recording to suggest a draft. Use synthetic audio only."
      : "Your browser may send audio to its speech service.",
    listening,
    processing,
    checking: canSpeak && availability.isPending,
    example: examples[language],
    transcript: useAi ? transcript : browser.transcript || transcript,
    error: error ?? browser.error,
    start,
    stop,
    clear,
  };
}
