import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { LocaleHtmlSync } from "@/components/LocaleHtmlSync/LocaleHtmlSync";
import { DEFAULT_LOCALE, isValidLocale } from "@/i18n/config";
import type { IntlProviderProps } from "./IntlProvider.type";

export async function IntlProvider({ children }: IntlProviderProps) {
  const rawLocale = await getLocale();
  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const messages = await getMessages();

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <LocaleHtmlSync locale={locale} />
      {children}
    </NextIntlClientProvider>
  );
}
