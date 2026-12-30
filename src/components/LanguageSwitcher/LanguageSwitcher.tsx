"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setUserLocale } from "@/i18n/actions";
import type { AppLocale } from "@/i18n/config";
import { cn } from "@/lib/utils";
import { LOCALE_OPTIONS } from "./LanguageSwitcher.lib";
import type { LanguageSwitcherProps } from "./LanguageSwitcher.type";
import "./LanguageSwitcher.style.css";

/** Interactive `EN` / `IT` language selector backed by the `setUserLocale` Server Action. */
export function LanguageSwitcher({ className }: LanguageSwitcherProps) {
  const currentLocale = useLocale();
  const t = useTranslations("Common.languageSwitcher");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  /** Persists the chosen locale cookie and refreshes the current route tree. */
  function handleSelect(nextLocale: AppLocale) {
    if (nextLocale === currentLocale || isPending) {
      return;
    }

    startTransition(async () => {
      await setUserLocale(nextLocale);
      router.refresh();
    });
  }

  return (
    <div
      className={cn("language-switcher", className)}
      role="group"
      aria-label={t("ariaLabel")}
    >
      <span className="language-switcher__icon" aria-hidden="true">
        <Languages className="size-4" />
      </span>
      {LOCALE_OPTIONS.map((option) => {
        const isActive = option.locale === currentLocale;

        return (
          <Button
            key={option.locale}
            type="button"
            size="sm"
            variant={isActive ? "default" : "ghost"}
            disabled={isPending}
            aria-pressed={isActive}
            aria-label={t("switchTo", { language: option.nativeLabel })}
            onClick={() => handleSelect(option.locale)}
          >
            {option.shortLabel}
          </Button>
        );
      })}
    </div>
  );
}
