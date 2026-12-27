import { useCallback, useMemo, useSyncExternalStore } from "react";

export function useBelowBreakpoint(breakpoint: "40rem" | "48rem") {
  const media = useMemo(() => globalThis.matchMedia?.(`(width < ${breakpoint})`), [breakpoint]);
  const subscribe = useCallback(
    (onChange: () => void) => {
      media?.addEventListener("change", onChange);
      return () => media?.removeEventListener("change", onChange);
    },
    [media],
  );

  return useSyncExternalStore(subscribe, () => media?.matches ?? false);
}
