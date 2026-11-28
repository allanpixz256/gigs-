import { cookies } from "next/headers";
import { cache } from "react";
import { DEFAULT_LANG, LANG_COOKIE, isLang, makeT, type Lang } from "./index";

export const getLang = cache(async (): Promise<Lang> => {
  const c = (await cookies()).get(LANG_COOKIE)?.value;
  return isLang(c) ? c : DEFAULT_LANG;
});

export async function getT() {
  const lang = await getLang();
  return makeT(lang);
}
