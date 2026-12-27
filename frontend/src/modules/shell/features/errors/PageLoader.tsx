import { ViewTransition } from "react";
import { LoaderCircle } from "lucide-react";

export function PageLoader() {
  return (
    <ViewTransition enter="view-swap" exit="view-swap">
      <div
        className="flex min-h-svh items-center justify-center bg-background motion-safe:animate-content-fade"
        role="status"
      >
        <LoaderCircle className="size-6 animate-spin text-muted-foreground" aria-hidden />
        <span className="sr-only">Loading…</span>
      </div>
    </ViewTransition>
  );
}
