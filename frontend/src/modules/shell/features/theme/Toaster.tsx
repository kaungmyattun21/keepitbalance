import { Check, CircleAlert } from "lucide-react";
import type { CSSProperties } from "react";
import { Toaster as Sonner } from "sonner";
import { useThemeStore } from "./theme-store.ts";

const themedToastStyle = {
  "--width": "26rem",
  "--normal-bg": "var(--popover)",
  "--normal-text": "var(--popover-foreground)",
  "--normal-border": "color-mix(in srgb, var(--foreground) 25%, var(--popover))",
  "--border-radius": "var(--radius-lg)",
} as CSSProperties;

export function Toaster() {
  const theme = useThemeStore((state) => state.theme);
  return (
    <Sonner
      theme={theme}
      position="top-center"
      offset={{ top: "calc(env(safe-area-inset-top, 0px) + 1.5rem)" }}
      mobileOffset={{ top: "calc(env(safe-area-inset-top, 0px) + 1rem)", left: 0, right: 0 }}
      icons={{
        success: <Check aria-hidden className="size-5 text-income" strokeWidth={3} />,
        error: <CircleAlert aria-hidden className="size-5 text-expense" />,
      }}
      style={themedToastStyle}
      toastOptions={{
        classNames: { toast: "font-sans", title: "font-semibold!", icon: "size-5!" },
        style: {
          width: "fit-content",
          maxWidth: "calc(100vw - 2rem)",
          insetInline: 0,
          marginInline: "auto",
          fontSize: "1rem",
          gap: "0.75rem",
          padding: "1rem 1.25rem",
          boxShadow: "var(--shadow-lg)",
        },
      }}
    />
  );
}
