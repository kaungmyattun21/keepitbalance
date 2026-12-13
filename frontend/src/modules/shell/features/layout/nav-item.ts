import type { ComponentType } from "react";

export type NavItem = {
  label: string;
  to: string;
  end?: boolean;
  icon: ComponentType<{ className?: string }>;
  preload?: () => Promise<unknown>;
  comingSoon?: boolean;
};
