import { cn } from "@/shared/lib/utils";
import type { MascotState } from "../mascot-state";

const fill = (token: string) => `var(--mascot-${token})`;

const SPARKLE = "M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6Z";

export function DiamondMascot({ state, className }: { state: MascotState; className?: string }) {
  const happy = state === "under-budget";
  const worried = state === "near-limit";
  return (
    <svg
      viewBox="0 0 128 132"
      aria-hidden
      data-state={state}
      className={cn("mascot size-24 shrink-0 overflow-visible motion-safe:animate-float", className)}
    >
      <ellipse cx="64" cy="116" rx="22" ry="4" fill={fill("shadow")} />

      <path d="M41 24H87L105 44L64 92L23 44Z" fill={fill("crown-center")} />
      <polygon points="41,24 87,24 77,44 51,44" fill={fill("table")} />
      <polygon points="41,24 51,44 23,44" fill={fill("crown-left")} />
      <polygon points="87,24 105,44 77,44" fill={fill("crown-right")} />
      <polygon points="23,44 51,44 64,92" fill={fill("pavilion-left")} />
      <polygon points="51,44 77,44 64,92" fill={fill("pavilion-center")} />
      <polygon points="77,44 105,44 64,92" fill={fill("pavilion-right")} />
      <polygon points="44,26 62,26 55,41 47,41" fill="#fff" opacity="0.4" />
      <path
        d="M23 44H105M41 24L51 44M87 24L77 44M51 44L64 92M77 44L64 92"
        stroke={fill("facet")}
        strokeWidth="1.25"
        strokeLinecap="round"
        opacity="0.7"
      />
      <path d="M41 24H87L105 44L64 92L23 44Z" fill="none" stroke={fill("outline")} strokeWidth="2" strokeLinejoin="round" />

      <ellipse cx="45.5" cy="59.5" rx="5.2" ry="3.1" fill={fill("blush")} opacity="0.8" />
      <ellipse cx="82.5" cy="59.5" rx="5.2" ry="3.1" fill={fill("blush")} opacity="0.8" />

      {happy ? (
        <g stroke={fill("ink")} strokeWidth="2.3" strokeLinecap="round" fill="none">
          <path d="M47 55.5Q51.5 49 56 55.5" />
          <path d="M72 55.5Q76.5 49 81 55.5" />
        </g>
      ) : (
        <g fill={fill("ink")}>
          <ellipse cx="51.5" cy="54" rx="2.9" ry="3.3" />
          <ellipse cx="76.5" cy="54" rx="2.9" ry="3.3" />
          <circle cx="52.4" cy="52.7" r="0.95" fill="#fff" />
          <circle cx="77.4" cy="52.7" r="0.95" fill="#fff" />
        </g>
      )}
      {worried && (
        <path
          d="M47 47.5Q51 46 54.5 44.5M81 47.5Q77 46 73.5 44.5"
          stroke={fill("ink")}
          strokeWidth="1.5"
          strokeLinecap="round"
          fill="none"
          opacity="0.8"
        />
      )}
      {happy ? (
        <path d="M57 59H71Q64 69 57 59Z" fill={fill("ink")} stroke={fill("ink")} strokeWidth="1.2" strokeLinejoin="round" />
      ) : (
        <path
          d={worried ? "M60 63.2Q64 60.2 68 63.2" : state === "logging" ? "M60.5 61Q64 62.6 67.5 61" : "M59.5 60.5Q64 64.5 68.5 60.5"}
          stroke={fill("ink")}
          strokeWidth="1.85"
          strokeLinecap="round"
          fill="none"
        />
      )}

      {(happy || state === "idle") && (
        <g fill={fill("gold")}>
          <path d={SPARKLE} transform="translate(104 24)" />
          {happy && <path d={SPARKLE} transform="translate(18 66) scale(0.8)" fill={fill("mint")} />}
        </g>
      )}
      {worried && (
        <path d="M96 40C96 40 91 46 91 49.5A5 5 0 0 0 101 49.5C101 46 96 40 96 40Z" fill={fill("mint")} />
      )}
      {state === "logging" && (
        <g>
          <rect x="24" y="66" width="22" height="26" rx="2.5" fill={fill("notepad")} stroke={fill("notepad-edge")} strokeWidth="1.4" />
          <path d="M28 74H40M28 80H36" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
          <path d="M84 84L98 66" stroke={fill("notepad-edge")} strokeWidth="4" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}
