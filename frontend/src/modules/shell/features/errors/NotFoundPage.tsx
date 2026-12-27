import { ViewTransition } from "react";
import { ArrowLeft } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router";
import { DiamondMascot } from "@/shared/components/DiamondMascot";
import { Button } from "@/shared/components/ui/button";

export function NotFoundPage() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  function goBack() {
    if (window.history.state?.idx > 0) {
      return navigate(-1);
    }
    return navigate("/", { replace: true });
  }

  return (
    <ViewTransition enter="page" exit="page" update="none">
      <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-8 text-center motion-safe:animate-page-fade sm:pb-24">
        <DiamondMascot state="lost" className="size-44 sm:size-[14.5rem]" />
        <p className="mt-3 max-w-full text-brand">
          404 <span className="[overflow-wrap:anywhere] text-muted-foreground/75">· {pathname}</span>
        </p>
        <h1 className="mt-3 font-heading text-3xl leading-tight font-semibold text-balance sm:text-[2.625rem]">
          No page found
        </h1>
        <p className="mt-4 text-muted-foreground sm:text-lg">
          The page you’re looking for may have moved or been deleted.
        </p>
        <div className="mt-9 flex flex-wrap justify-center gap-3 sm:gap-4">
          <Button asChild size="lg" className="h-12 rounded-2xl px-4 text-base font-bold sm:h-14 sm:px-6">
            <Link to="/" replace>
              Back to Overview
            </Link>
          </Button>
          <Button
            size="lg"
            variant="secondary"
            className="h-12 rounded-2xl px-4 text-base sm:h-14 sm:px-5"
            onClick={goBack}
          >
            <ArrowLeft aria-hidden /> Go Back
          </Button>
        </div>
        <nav
          aria-label="Main"
          className="mt-8 flex w-full max-w-81 items-center justify-center border-t pt-5 text-muted-foreground"
        >
          {["Budgets", "Bills", "Settings"].map((label) => (
            <Link
              key={label}
              to={`/${label.toLowerCase()}`}
              className="relative px-3 py-2 before:absolute before:left-0 before:text-border before:content-['·'] first:before:hidden hover:text-brand hover:underline sm:px-4"
            >
              {label}
            </Link>
          ))}
        </nav>
      </main>
    </ViewTransition>
  );
}
