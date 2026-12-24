import type { ReactNode } from "react";
import { Mic, Square, X } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";
import { useSpeechRecognition } from "../hooks/use-speech-recognition.ts";

type VoiceLogRowProps = {
  disabled?: boolean;
  onTranscript: (text: string) => void;
  buttonClassName?: string;
  children: ReactNode;
};

export function VoiceLogRow({ disabled, onTranscript, buttonClassName, children }: VoiceLogRowProps) {
  const { supported, listening, transcript, error, start, stop, clear } = useSpeechRecognition({
    onFinalTranscript: onTranscript,
  });

  return (
    <div className="grid min-w-0 gap-1.5">
      <div className="grid min-w-0 auto-cols-fr grid-flow-col gap-2">
        {supported && (
          <Button
            type="button"
            variant="outline"
            className={cn(
              buttonClassName,
              "text-sapphire aria-pressed:bg-primary aria-pressed:text-primary-foreground",
            )}
            disabled={disabled && !listening}
            aria-pressed={listening}
            onClick={listening ? stop : start}
          >
            {listening ? <Square aria-hidden /> : <Mic aria-hidden />}
            {listening ? "Stop" : "Voice Log"}
          </Button>
        )}
        {children}
      </div>
      {supported && (listening || transcript || error) && (
        <div className="flex min-w-0 items-center justify-center gap-1">
          <p role="status" className="min-w-0 text-center text-body break-words text-emerald empty:sr-only">
            {transcript ? `“${transcript}”` : listening ? "Try “coffee 85 yesterday”." : ""}
          </p>
          {!listening && (transcript || error) && (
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
