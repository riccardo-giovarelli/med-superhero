import type { AppLocale } from "@/i18n/config";

export interface LocaleOption {
  locale: AppLocale;
  shortLabel: string;
  nativeLabel: string;
}

export interface LanguageSwitcherProps {
  className?: string;
}
