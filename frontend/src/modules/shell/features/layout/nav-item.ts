import type { LucideIcon } from "lucide-react";

export type NavItem = {
  label: string;
  to: string;
  end?: boolean;
  icon: LucideIcon;
  preload?: () => Promise<unknown>;
  comingSoon?: boolean;
};
