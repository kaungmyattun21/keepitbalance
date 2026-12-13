import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

function NavIcon({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-5", className)}
      aria-hidden
    >
      {children}
    </svg>
  );
}

export function OverviewIcon({ className }: { className?: string }) {
  return (
    <NavIcon className={className}>
      <path d="M6 3h12l4 6.5L12 21 2 9.500z" />
      <path d="M9 9.500h.01M15 9.500h.01" strokeWidth="2.6" />
      <path d="M10 12.500q2 2 4 0" />
    </NavIcon>
  );
}

export function TransactionsIcon({ className }: { className?: string }) {
  return (
    <NavIcon className={className}>
      <path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4" />
    </NavIcon>
  );
}

export function BudgetsIcon({ className }: { className?: string }) {
  return (
    <NavIcon className={className}>
      <path d="M11 4a9 9 0 1 0 9 9h-9z" />
      <path d="M15 2a7 7 0 0 1 7 7h-7z" />
    </NavIcon>
  );
}

export function BillsIcon({ className }: { className?: string }) {
  return (
    <NavIcon className={className}>
      <rect x="3" y="4.500" width="18" height="17" rx="4" />
      <path d="M3 10h18M8 2.500v4M16 2.500v4M12 12.800l3 3-3 3-3-3z" />
    </NavIcon>
  );
}
