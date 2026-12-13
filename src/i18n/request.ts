import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";

import { type Locale, routing } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const cookieStore = await cookies();
  const cookieLocale = cookieStore.get("NEXT_LOCALE")?.value;
  const candidate = requested ?? cookieLocale;
  const locale = routing.locales.includes(candidate as Locale)
    ? (candidate as Locale)
    : routing.defaultLocale;

  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
  };
});
