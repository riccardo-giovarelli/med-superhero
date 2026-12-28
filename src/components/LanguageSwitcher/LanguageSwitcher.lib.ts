import type { LocaleOption } from "./LanguageSwitcher.type";

export const LOCALE_OPTIONS: readonly LocaleOption[] = [
  {
    locale: "en",
    shortLabel: "EN",
    nativeLabel: "English",
  },
  {
    locale: "it",
    shortLabel: "IT",
    nativeLabel: "Italiano",
  },
] as const;
