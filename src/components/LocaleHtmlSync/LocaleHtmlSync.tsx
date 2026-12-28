"use client";

import { useEffect } from "react";
import type { LocaleHtmlSyncProps } from "./LocaleHtmlSync.type";

export function LocaleHtmlSync({ locale }: LocaleHtmlSyncProps) {
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return null;
}
