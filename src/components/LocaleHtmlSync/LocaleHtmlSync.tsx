"use client";

import { useEffect } from "react";
import type { LocaleHtmlSyncProps } from "./LocaleHtmlSync.type";

/** Keeps `<html lang>` synchronized on the client when the resolved locale differs from the static shell. */
export function LocaleHtmlSync({ locale }: LocaleHtmlSyncProps) {
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return null;
}
