export const LOCALES = ["en", "it"] as const;

export type AppLocale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: AppLocale = "en";

export const LOCALE_COOKIE_NAME = "MED_SUPERHERO_LOCALE";

/** Type guard checking whether a string is one of the supported application locales. */
export function isValidLocale(
  value: string | null | undefined
): value is AppLocale {
  return value != null && (LOCALES as readonly string[]).includes(value);
}

/** Resolves the best matching supported locale from an HTTP `Accept-Language` header, falling back to `DEFAULT_LOCALE`. */
export function resolveLocaleFromAcceptLanguage(
  acceptLanguage: string | null
): AppLocale {
  if (!acceptLanguage) {
    return DEFAULT_LOCALE;
  }

  const parsed = acceptLanguage
    .split(",")
    .map((entry) => {
      const [rawTag, ...params] = entry.trim().split(";");
      const tag = rawTag?.trim().toLowerCase() ?? "";
      const qParam = params
        .map((param) => param.trim())
        .find((param) => param.startsWith("q="));
      const parsedQ = qParam ? Number.parseFloat(qParam.slice(2)) : 1;
      const quality = Number.isFinite(parsedQ) ? parsedQ : 0;

      return { tag, quality };
    })
    .filter((item) => item.tag.length > 0 && item.quality > 0)
    .sort((a, b) => b.quality - a.quality);

  for (const { tag } of parsed) {
    const primary = tag.split("-")[0];
    if (isValidLocale(primary)) {
      return primary;
    }
  }

  return DEFAULT_LOCALE;
}
