import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { QuickEntry } from "@keepitbalance/shared/quick-entry";
import { api } from "@/shared/lib/api";
import { financeKeys } from "../../../shared/query-keys.ts";
import { useSpeechRecognition } from "./use-speech-recognition.ts";
import { recordingFormat, useRecordedVoice } from "./use-recorded-voice.ts";

export type VoiceEntryCallbacks = {
  onTranscript: (text: string) => void;
  onEntry: (entry: QuickEntry, suggestedCategory: string | null) => void;
  onBusyChange?: (busy: boolean) => void;
};

export function useVoiceEntry({ onTranscript, onEntry, onBusyChange }: VoiceEntryCallbacks) {
  const canRecord = Boolean(recordingFormat());
  const availability = useQuery({
    queryKey: [...financeKeys.all, "voice-entry-config"],
    queryFn: ({ signal }) => api.get<{ enabled: boolean }>("/transactions/voice-entry", { signal }),
    enabled: canRecord,
    staleTime: Infinity,
    retry: false,
  });
  const [fallback, setFallback] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);
  const browser = useSpeechRecognition({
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
    listening,
    processing,
    checking: canRecord && availability.isPending,
    transcript: useAi ? transcript : browser.transcript || transcript,
    error: error ?? browser.error,
    start,
    stop,
    clear,
  };
}
