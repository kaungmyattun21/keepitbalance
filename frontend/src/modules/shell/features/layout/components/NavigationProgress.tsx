import { useNavigation } from "react-router";

export function NavigationProgress() {
  const navigation = useNavigation();
  if (navigation.state === "idle") return null;

  return (
    <div
      role="progressbar"
      aria-label="Loading page"
      className="fixed inset-x-0 top-0 z-50 h-0.5 bg-brand motion-safe:animate-[navigation-progress_180ms_ease-out_160ms_both]"
    />
  );
}
