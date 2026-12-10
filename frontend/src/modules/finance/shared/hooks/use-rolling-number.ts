import { useEffect, useRef, useState } from "react";

const DURATION_MS = 700;

// Eases the shown value toward the target. Reduced motion jumps straight to it.
export function useRollingNumber(target: number): number {
  const [value, setValue] = useState(0);
  const latest = useRef(0);

  useEffect(() => {
    const from = latest.current;
    if (from === target || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      latest.current = target;
      setValue(target);
      return;
    }
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const progress = Math.min((now - start) / DURATION_MS, 1);
      const eased = 1 - (1 - progress) ** 3;
      latest.current = from + (target - from) * eased;
      setValue(latest.current);
      if (progress < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return Math.round(value);
}
