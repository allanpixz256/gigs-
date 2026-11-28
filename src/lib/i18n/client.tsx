"use client";
import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { LANG_COOKIE, isLang, makeT, type Lang, type TFn } from "./index";
import { setLanguageAction } from "@/app/actions/settings";

const Ctx = createContext<{ lang: Lang; t: TFn }>({ lang: "en", t: makeT("en") });

export function I18nProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const router = useRouter();
  const value = useMemo(() => ({ lang, t: makeT(lang) }), [lang]);

  // Remember the device language: if the cookie is missing but localStorage has a choice, restore it.
  useEffect(() => {
    try {
      const hasCookie = document.cookie.split("; ").some((c) => c.startsWith(LANG_COOKIE + "="));
      const stored = localStorage.getItem(LANG_COOKIE);
      if (!hasCookie && isLang(stored) && stored !== lang) {
        setLanguageAction(stored).then(() => router.refresh());
      } else if (isLang(lang)) {
        localStorage.setItem(LANG_COOKIE, lang);
      }
    } catch {
      /* storage unavailable */
    }
  }, [lang, router]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useT(): TFn {
  return useContext(Ctx).t;
}

export function useLang(): Lang {
  return useContext(Ctx).lang;
}
