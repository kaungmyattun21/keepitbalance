import { Mic, Square } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useSpeechRecognition } from "../hooks/use-speech-recognition.ts";

type VoiceEntryButtonProps = {
  disabled?: boolean;
  onTranscript: (text: string) => void;
};

export function VoiceEntryButton({ disabled, onTranscript }: VoiceEntryButtonProps) {
  const { supported, listening, transcript, error, start, stop } = useSpeechRecognition({
    onFinalTranscript: onTranscript,
  });
  if (!supported) return null;

  return (
    <div className="contents">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <Button
          type="button"
          variant={listening ? "default" : "outline"}
          size="sm"
          disabled={disabled && !listening}
          aria-pressed={listening}
          aria-label={listening ? "Stop listening" : "Speak transaction"}
          onClick={listening ? stop : start}
        >
          {listening ? <Square aria-hidden /> : <Mic aria-hidden />}
          {listening ? "Stop" : "Speak"}
        </Button>
      </div>
      <p role="status" className="w-full min-w-0 text-xs break-words text-muted-foreground empty:hidden">
        {transcript ? `Heard: “${transcript}”` : listening ? "Try “coffee 85 yesterday”." : ""}
      </p>
      {error && (
        <p role="alert" className="w-full text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
