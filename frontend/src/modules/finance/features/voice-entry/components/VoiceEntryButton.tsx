import { LoaderCircle, Mic, Square } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useVoiceEntry, type VoiceEntryCallbacks } from "../hooks/use-voice-entry.ts";

type VoiceEntryButtonProps = VoiceEntryCallbacks & {
  disabled?: boolean;
};

export function VoiceEntryButton({ disabled, ...callbacks }: VoiceEntryButtonProps) {
  const { supported, listening, processing, checking, transcript, error, start, stop, clear } =
    useVoiceEntry(callbacks);
  if (!supported && !checking) return null;

  return (
    <div className="grid min-w-0 gap-1.5">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <Button
          type="button"
          variant={listening ? "default" : "outline"}
          size="sm"
          disabled={processing || checking || (disabled && !listening)}
          aria-pressed={listening}
          onClick={listening ? stop : start}
        >
          {processing ? (
            <LoaderCircle className="animate-spin" aria-hidden />
          ) : listening ? (
            <Square aria-hidden />
          ) : (
            <Mic aria-hidden />
          )}
          {processing ? "Processing voice…" : listening ? "Listening… tap to stop" : "Speak transaction"}
        </Button>
        {error && !processing && !listening && (
          <Button type="button" variant="ghost" size="sm" onClick={clear}>
            Dismiss
          </Button>
        )}
      </div>
      <p role="status" className="min-w-0 text-xs break-words text-muted-foreground">
        {processing
          ? "Processing voice…"
          : transcript
            ? `Heard: “${transcript}”`
            : listening
              ? "Try “coffee 85 yesterday”."
              : ""}
      </p>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
