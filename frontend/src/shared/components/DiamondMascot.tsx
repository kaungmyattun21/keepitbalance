import { useId } from "react";
import { cn } from "@/shared/lib/utils";

export type MascotState = "idle" | "under-budget" | "steady" | "near-limit" | "logging" | "lost";

const c = (token: string) => `var(--mascot-${token})`;

const limb = {
  stroke: c("outline"),
  strokeWidth: 2.1,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  fill: "none",
} as const;

const ink = (width: number) =>
  ({ stroke: c("ink"), strokeWidth: width, strokeLinecap: "round", fill: "none" }) as const;

export function DiamondMascot({ state, className }: { state: MascotState; className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const attentive = state === "steady";
  const levitating = state === "idle" || attentive;
  const logging = state === "logging";
  const joyful = state === "under-budget";
  const worried = state === "near-limit";
  const lost = state === "lost";
  const url = (name: string) => `url(#${uid}-${name})`;

  return (
    <svg
      viewBox="0 0 128 132"
      aria-hidden
      data-pose={state}
      className={cn("mascot size-24 shrink-0 overflow-visible", className)}
    >
      <defs>
        <radialGradient id={`${uid}-aura`} cx="50%" cy="46%" r="50%">
          <stop offset="0%" stopColor={c("glow")} />
          <stop offset="100%" stopColor="transparent" />
        </radialGradient>
        <linearGradient id={`${uid}-table`} x1="64" y1="22" x2="64" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={c("table")} />
          <stop offset="100%" stopColor={c("table-bottom")} />
        </linearGradient>
        <linearGradient id={`${uid}-pavilion`} x1="64" y1="42" x2="64" y2="92" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={c("pavilion-center")} />
          <stop offset="100%" stopColor={c("crown-left")} />
        </linearGradient>
        <linearGradient id={`${uid}-wallet`} x1="45" y1="72" x2="83" y2="95" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={c("wallet")} />
          <stop offset="100%" stopColor={c("wallet-flap")} />
        </linearGradient>
      </defs>

      <circle cx="64" cy="60" r="52" fill={url("aura")} />
      <ellipse
        className="m-shadow"
        cx="64"
        cy={levitating ? 116 : 114}
        rx={levitating ? 21 : 25}
        ry="4"
        fill={c("shadow")}
      />

      {joyful && (
        <g>
          <g className="m-coin-a">
            <circle cx="24" cy="23" r="7.5" fill={c("coin")} stroke={c("coin-rim")} strokeWidth="1.5" />
            <circle
              cx="24"
              cy="23"
              r="4.8"
              fill="none"
              stroke={c("coin-rim")}
              strokeWidth="0.9"
              strokeOpacity="0.65"
            />
            <path d="M24 20.3V25.7" stroke={c("coin-rim")} strokeWidth="1.2" strokeLinecap="round" />
          </g>
          <g className="m-coin-b">
            <circle cx="108" cy="80" r="6.8" fill={c("coin")} stroke={c("coin-rim")} strokeWidth="1.4" />
            <circle
              cx="108"
              cy="80"
              r="4.2"
              fill="none"
              stroke={c("coin-rim")}
              strokeWidth="0.85"
              strokeOpacity="0.65"
            />
            <path d="M108 77.6V82.4" stroke={c("coin-rim")} strokeWidth="1.15" strokeLinecap="round" />
          </g>
          <path
            className="m-twinkle"
            d="M103 18L105.2 24.8L112 27L105.2 29.2L103 36L100.8 29.2L94 27L100.8 24.8Z"
            fill={c("gold")}
          />
          <path
            className="m-twinkle-soft"
            d="M15 62L16.5 66.5L21 68L16.5 69.5L15 74L13.5 69.5L9 68L13.5 66.5Z"
            fill={c("mint")}
          />
        </g>
      )}

      {levitating && (
        <g className="m-twinkle-idle">
          <path d="M101 20L103 26L109 28L103 30L101 36L99 30L93 28L99 26Z" fill={c("gold")} />
          <circle cx="24" cy="30" r="2.2" fill={c("mint")} opacity="0.75" />
        </g>
      )}

      <g className="m-body">
        {lost && (
          <g {...limb}>
            <path d="M31 51Q14 59 10 43M6 43Q9 39 13 42" />
            <path d="M97 51Q114 59 118 43M115 42Q119 39 122 43" />
            <path d="M56 86V107Q56 110 52 110M72 86V107Q72 110 76 110" />
            <path d="M100 19C100 10 114 11 111 19C110 22 105 21 105 25M105 29v.5" stroke="var(--brand)" />
          </g>
        )}
        {levitating && (
          <g {...limb}>
            <path d="M55 86L51 96Q50 100 54 101" />
            <path d="M73 86L77 96Q78 100 74 101" />
            <path d="M29 53Q20 62 24 72" />
            <path d="M99 53Q108 62 104 72" />
          </g>
        )}
        {logging && (
          <g {...limb}>
            <path d="M55 86V107Q55 110 51 110" />
            <path d="M73 86V107Q73 110 77 110" />
          </g>
        )}
        {joyful && (
          <>
            <g className="m-hop" {...limb}>
              <path d="M55 86Q50 97 46 105Q44 108 41 107" />
              <path d="M73 86Q79 95 85 101Q88 103 90 100" />
            </g>
            <g className="m-cheer" {...limb}>
              <path d="M29 48Q16 38 19 25" />
              <path d="M99 48Q112 38 109 25" />
            </g>
          </>
        )}
        {worried && (
          <g {...limb}>
            <path d="M56 86V107Q56 110 52 110" />
            <path d="M72 86V107Q72 110 76 110" />
          </g>
        )}

        <path d="M41 24H87L105 44L64 92L23 44Z" fill={c("crown-center")} />
        <polygon points="41,24 87,24 77,44 51,44" fill={url("table")} />
        <polygon points="41,24 51,44 23,44" fill={c("crown-left")} />
        <polygon points="87,24 105,44 77,44" fill={c("crown-right")} />
        <polygon points="23,44 51,44 64,92" fill={c("pavilion-left")} />
        <polygon points="51,44 77,44 64,92" fill={url("pavilion")} />
        <polygon points="77,44 105,44 64,92" fill={c("pavilion-right")} />
        <polygon points="44,26 62,26 55,41 47,41" fill="#fff" style={{ opacity: c("highlight") }} />
        <path
          d="M23 44H105M41 24L51 44M87 24L77 44M51 44L64 92M77 44L64 92"
          stroke={c("facet")}
          strokeWidth="1.25"
          strokeLinecap="round"
          opacity="0.72"
        />
        <path
          d="M41 24H87L105 44L64 92L23 44Z"
          fill="none"
          stroke={c("outline")}
          strokeWidth="1.95"
          strokeLinejoin="round"
        />

        <ellipse cx="45.5" cy="59.5" rx="5.2" ry="3.1" fill={c("blush")} opacity="0.82" />
        <ellipse cx="82.5" cy="59.5" rx="5.2" ry="3.1" fill={c("blush")} opacity="0.82" />

        {joyful ? (
          <g {...ink(2.35)} strokeLinejoin="round">
            <path d="M47 55.5Q51.5 49 56 55.5" />
            <path d="M72 55.5Q76.5 49 81 55.5" />
          </g>
        ) : (
          <>
            <g className="m-eye m-eye-left">
              <ellipse cx="51.5" cy="54" rx="2.9" ry="3.3" fill={c("ink")} />
              <circle cx="52.4" cy="52.7" r="0.95" fill="#fff" />
            </g>
            <g className="m-eye m-eye-right">
              <ellipse cx="76.5" cy="54" rx="2.9" ry="3.3" fill={c("ink")} />
              <circle cx="77.4" cy="52.7" r="0.95" fill="#fff" />
            </g>
          </>
        )}
        {worried && (
          <g {...ink(1.5)} opacity="0.78">
            <path d="M47 47.5Q51 46 54.5 44.5" />
            <path d="M81 47.5Q77 46 73.5 44.5" />
          </g>
        )}
        {attentive && (
          <g {...ink(1.4)} opacity="0.72">
            <path d="M47.5 47.5Q51.5 45.2 55 47" />
            <path d="M73 46.5Q76.5 44 80.5 46" />
          </g>
        )}

        {joyful ? (
          <g>
            <path
              d="M57 59H71Q64 69 57 59Z"
              fill={c("ink")}
              stroke={c("ink")}
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <path d="M60.2 63.4Q64 61.5 67.8 63.4Q64 66.5 60.2 63.4Z" fill="#ec8b88" />
          </g>
        ) : attentive ? (
          <ellipse cx="64" cy="61.5" rx="2.3" ry="1.8" fill={c("ink")} />
        ) : (
          <path
            {...ink(1.85)}
            d={
              worried
                ? "M60 63.2Q64 60.2 68 63.2"
                : logging
                  ? "M60.5 61Q64 62.6 67.5 61"
                  : "M59.5 60.5Q64 64.5 68.5 60.5"
            }
          />
        )}

        {logging && (
          <g>
            <path {...limb} d="M31 53Q22 65 34 71" />
            <g transform="translate(27 63) rotate(-6)">
              <rect
                y="3"
                width="22"
                height="26"
                rx="2.5"
                fill={c("notepad")}
                stroke={c("notepad-edge")}
                strokeWidth="1.4"
              />
              <path d="M20 5V27" stroke="#ebf1fa" strokeWidth="1.6" strokeLinecap="round" />
              <rect x="4" y="10" width="11" height="2" rx="1" fill="#dce6fa" opacity="0.55" />
              <rect x="4" y="15" width="8" height="2" rx="1" fill="#dce6fa" opacity="0.4" />
              <path
                d="M4.5 1.5Q5.5 0 6.5 3.5M9.5 1.5Q10.5 0 11.5 3.5M14.5 1.5Q15.5 0 16.5 3.5M18.5 1.5Q19.5 0 20.5 3.5"
                stroke={c("notepad-edge")}
                strokeWidth="1.35"
                strokeLinecap="round"
                fill="none"
              />
            </g>
            <g className="m-jot">
              <path {...limb} d="M95 54Q103 65 88 73" />
              <g transform="translate(86 62) rotate(36)" stroke={c("notepad-edge")}>
                <rect y="-12" width="4.4" height="3.2" rx="1" fill="#efa2a4" strokeWidth="1" />
                <rect y="-9" width="4.4" height="15" fill={c("notepad")} strokeWidth="1.1" />
                <polygon points="0,6 4.4,6 2.2,11" fill="#f2d2b4" strokeWidth="1" strokeLinejoin="round" />
                <polygon points="1.4,9 3,9 2.2,11.2" fill={c("ink")} stroke="none" />
              </g>
            </g>
          </g>
        )}

        {worried && (
          <g className="m-bob">
            <g stroke={c("wallet-edge")} strokeLinejoin="round">
              <path
                d="M47 75L49 69Q49.5 67 52 67H76Q78.5 67 79 69L81 75Z"
                fill={c("wallet-flap")}
                strokeWidth="1.5"
              />
              <path d="M46 75Q64 70 82 75Q64 81 46 75Z" fill={c("wallet-inner")} strokeWidth="1.3" />
              <path
                d="M54 73.2Q64 71.5 74 73.2"
                fill="none"
                stroke={c("wallet")}
                strokeWidth="0.9"
                strokeLinecap="round"
                opacity="0.55"
              />
              <path
                d="M45 75Q64 79.5 83 75L81 91Q80.6 94 77 94H51Q47.4 94 47 91Z"
                fill={url("wallet")}
                strokeWidth="1.55"
              />
              <path
                d="M50 90.8H78"
                strokeWidth="1"
                strokeDasharray="2.2 2.2"
                strokeLinecap="round"
                opacity="0.55"
              />
              <path d="M60.5 76.8H67.5V81.5Q64 83.5 60.5 81.5Z" fill={c("wallet-flap")} strokeWidth="1.25" />
              <circle cx="64" cy="79.8" r="1.25" fill={c("coin")} strokeWidth="0.7" />
            </g>
            <g className="m-puff">
              <path
                d="M84 68Q87 65 89 67Q92 65 92 68.5Q94 71 90 71.5Q87 72 85 70Z"
                fill={c("puff")}
                opacity="0.55"
              />
              <circle cx="81.5" cy="72" r="1.2" fill={c("puff")} opacity="0.65" />
              <path
                d="M78 68Q80 65.5 79 63"
                stroke={c("puff")}
                strokeWidth="1.1"
                strokeLinecap="round"
                fill="none"
                opacity="0.75"
              />
            </g>
            <path {...limb} d="M34 59Q29 75 45.5 80" />
            <path {...limb} d="M94 59Q99 75 82.5 80" />
          </g>
        )}
      </g>
    </svg>
  );
}
