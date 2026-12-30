import Link from "next/link";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { LegalFooterProps } from "./LegalFooter.type";

/** Compact footer showing the demo medical disclaimer and links to `/terms` and `/privacy`. */
export function LegalFooter({ className }: LegalFooterProps) {
  const t = useTranslations("Legal.footer");

  return (
    <footer
      className={cn(
        "border-t border-border bg-card/60 px-4 py-5 pb-safe text-xs text-muted-foreground sm:px-6",
        className
      )}
    >
      <div className="mx-auto flex w-full max-w-5xl flex-col items-center justify-between gap-3 text-center sm:flex-row sm:text-left">
        <p>{t("shortDisclaimer")}</p>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/terms"
            className="transition-colors hover:text-foreground hover:underline underline-offset-4"
          >
            {t("termsLink")}
          </Link>
          <Link
            href="/privacy"
            className="transition-colors hover:text-foreground hover:underline underline-offset-4"
          >
            {t("privacyLink")}
          </Link>
          <span className="text-muted-foreground/80">© 2026 Med Superhero</span>
        </div>
      </div>
    </footer>
  );
}
