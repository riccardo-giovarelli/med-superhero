import { cookies, headers } from "next/headers";
import {
  type AppLocale,
  LOCALE_COOKIE_NAME,
  isValidLocale,
  resolveLocaleFromAcceptLanguage,
} from "./config";

/** Resolves the active locale from the preference cookie, falling back to `Accept-Language`. */
export async function getUserLocale(): Promise<AppLocale> {
  const cookieStore = await cookies();
  const cookieLocale = cookieStore.get(LOCALE_COOKIE_NAME)?.value;

  if (isValidLocale(cookieLocale)) {
    return cookieLocale;
  }

  const headerStore = await headers();
  return resolveLocaleFromAcceptLanguage(headerStore.get("accept-language"));
}
