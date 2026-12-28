import { getRequestConfig } from "next-intl/server";
import type enMessages from "../../messages/en";
import type { AppLocale } from "./config";
import { getUserLocale } from "./locale";

const messageLoaders: Record<AppLocale, () => Promise<typeof enMessages>> = {
  en: () => import("../../messages/en").then((m) => m.default),
  it: () => import("../../messages/it").then((m) => m.default),
};

export default getRequestConfig(async () => {
  const locale = await getUserLocale();

  return {
    locale,
    messages: await messageLoaders[locale](),
  };
});
