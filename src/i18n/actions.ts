"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { type AppLocale, LOCALE_COOKIE_NAME, isValidLocale } from "./config";

const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365;

/** Persists the user's preferred locale in a cookie and revalidates the root layout cache. */
export async function setUserLocale(locale: AppLocale): Promise<void> {
  if (!isValidLocale(locale)) {
    throw new Error(`Unsupported locale: ${String(locale)}`);
  }

  const cookieStore = await cookies();
  cookieStore.set(LOCALE_COOKIE_NAME, locale, {
    path: "/",
    maxAge: ONE_YEAR_IN_SECONDS,
    sameSite: "lax",
  });

  revalidatePath("/", "layout");
}
