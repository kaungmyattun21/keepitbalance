import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  VOICE_MAX_BYTES,
  VOICE_MAX_SECONDS,
  type UploadVoice,
  type VoiceEntryResult,
} from "@keepitbalance/shared/voice-entry";
import { api } from "@/shared/lib/api";

const recordingFormats: { mimeType: string; contentType: UploadVoice["contentType"] }[] = [
  { mimeType: "audio/webm;codecs=opus", contentType: "audio/webm" },
  { mimeType: "audio/webm", contentType: "audio/webm" },
  { mimeType: "audio/ogg;codecs=opus", contentType: "audio/ogg" },
  { mimeType: "audio/mp4", contentType: "audio/m4a" },
  { mimeType: "audio/wav", contentType: "audio/wav" },
];

export function recordingFormat() {
  if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) return undefined;
  return recordingFormats.find(({ mimeType }) => MediaRecorder.isTypeSupported(mimeType));
}

type Phase = "idle" | "starting" | "recording" | "processing";
type Recording = {
  controller: AbortController;
  stream?: MediaStream;
  recorder?: MediaRecorder;
  timer?: ReturnType<typeof setTimeout>;
};

function releaseRecording(recording: Recording) {
  clearTimeout(recording.timer);
  recording.stream?.getTracks().forEach((track) => track.stop());
  recording.stream = undefined;
}

function cancelRecording(recording: Recording) {
  recording.controller.abort();
  if (recording.recorder && recording.recorder.state !== "inactive") {
    recording.recorder.ondataavailable = null;
    recording.recorder.onstop = null;
    recording.recorder.onerror = null;
    recording.recorder.stop();
  }
  releaseRecording(recording);
}

async function encodeAudio(blob: Blob, contentType: UploadVoice["contentType"]): Promise<UploadVoice> {
  if (!blob.size) throw new Error("No audio was recorded. Please try again.");
  if (blob.size > VOICE_MAX_BYTES) throw new Error("The recording is too large. Try a shorter entry.");
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]!);
    reader.onerror = () => reject(new Error("Couldn't read the voice recording. Please try again."));
    reader.readAsDataURL(blob);
  });
  return { contentType, data };
}

export function useRecordedVoice({
  onResult,
  onFailure,
}: {
  onResult: (result: VoiceEntryResult) => void;
  onFailure: (message: string) => void;
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const active = useRef<Recording | null>(null);
  const callbacks = useRef({ onResult, onFailure });
  useEffect(() => {
    callbacks.current = { onResult, onFailure };
  }, [onResult, onFailure]);
  useEffect(
    () => () => {
      const recording = active.current;
      active.current = null;
      if (recording) cancelRecording(recording);
    },
    [],
  );

  const transcribe = useMutation({
    mutationFn: async ({
      blob,
      contentType,
      signal,
    }: {
      blob: Blob;
      contentType: UploadVoice["contentType"];
      signal: AbortSignal;
    }) => {
      const payload = await encodeAudio(blob, contentType);
      signal.throwIfAborted();
      return api.post<{ data: VoiceEntryResult }>("/transactions/voice-entry", payload, { signal });
    },
    retry: false,
    gcTime: 0,
  });

  function finish(recording: Recording) {
    if (active.current !== recording) return false;
    active.current = null;
    releaseRecording(recording);
    setPhase("idle");
    return true;
  }

  function stop() {
    const recorder = active.current?.recorder;
    if (recorder?.state === "recording") recorder.stop();
  }

  async function start() {
    const format = recordingFormat();
    if (!format || active.current) return;
    const recording: Recording = { controller: new AbortController() };
    active.current = recording;
    setPhase("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recording.stream = stream;
      if (active.current !== recording) {
        releaseRecording(recording);
        return;
      }
      const recorder = new MediaRecorder(stream, { mimeType: format.mimeType, audioBitsPerSecond: 64_000 });
      recording.recorder = recorder;
      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data);
      };
      recorder.onerror = () => {
        if (finish(recording))
          callbacks.current.onFailure("The microphone recording failed. Please try again.");
      };
      recorder.onstop = () => {
        releaseRecording(recording);
        if (active.current !== recording) return;
        setPhase("processing");
        const blob = new Blob(chunks, { type: format.contentType });
        void transcribe
          .mutateAsync({ blob, contentType: format.contentType, signal: recording.controller.signal })
          .then(({ data }) => {
            if (finish(recording)) callbacks.current.onResult(data);
          })
          .catch((error: unknown) => {
            if (finish(recording))
              callbacks.current.onFailure(error instanceof Error ? error.message : "AI voice entry failed.");
          })
          .finally(() => transcribe.reset());
      };
      recorder.start();
      recording.timer = setTimeout(stop, VOICE_MAX_SECONDS * 1000);
      setPhase("recording");
    } catch (error) {
      if (finish(recording))
        callbacks.current.onFailure(
          error instanceof DOMException && error.name === "NotAllowedError"
            ? "Microphone access is blocked. Allow it in your browser settings and try again."
            : "Couldn't start microphone recording. Please try again.",
        );
    }
  }

  return { phase, start, stop };
}
