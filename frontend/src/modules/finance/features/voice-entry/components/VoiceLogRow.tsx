import type { ReactNode } from "react";
import { LoaderCircle, Mic, Square, X } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";
import { useVoiceEntry, type VoiceEntryCallbacks } from "../hooks/use-voice-entry.ts";

type VoiceLogRowProps = VoiceEntryCallbacks & {
  disabled?: boolean;
  buttonClassName?: string;
  children: ReactNode;
};

export function VoiceLogRow({ disabled, buttonClassName, children, ...callbacks }: VoiceLogRowProps) {
  const {
    supported,
    privacy,
    listening,
    processing,
    checking,
    example,
    transcript,
    error,
    start,
    stop,
    clear,
  } = useVoiceEntry(callbacks);

  return (
    <div className="grid min-w-0 gap-1.5">
      <div className="grid min-w-0 auto-cols-fr grid-flow-col gap-2">
        {(supported || checking) && (
          <Button
            type="button"
            variant="outline"
            className={cn(
              buttonClassName,
              "text-sapphire aria-pressed:bg-primary aria-pressed:text-primary-foreground",
            )}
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
            {processing ? "Processing…" : listening ? "Stop" : "Voice Log"}
          </Button>
        )}
        {children}
      </div>
      {supported && !checking && !listening && !processing && !transcript && (
        <p className="text-center text-xs text-muted-foreground">{privacy}</p>
      )}
      {supported && (listening || transcript || error) && (
        <div className="flex min-w-0 items-center justify-center gap-1">
          <p role="status" className="min-w-0 text-center text-body break-words text-emerald empty:sr-only">
            {processing
              ? "Processing voice…"
              : transcript
                ? `“${transcript}”`
                : listening
                  ? `Try “${example}”.`
                  : ""}
          </p>
          {!listening && !processing && (transcript || error) && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground"
              aria-label="Dismiss voice message"
              onClick={clear}
            >
              <X aria-hidden />
            </Button>
          )}
        </div>
      )}
      {error && (
        <p role="alert" className="text-center text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
