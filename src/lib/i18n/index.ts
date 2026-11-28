import en from "./en";
import lg from "./lg";
import nyn from "./nyn";
import nyo from "./nyo";
import sw from "./sw";
import ach from "./ach";
import xog from "./xog";
import teo from "./teo";

export const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "lg", label: "Luganda" },
  { code: "nyn", label: "Runyankole" },
  { code: "nyo", label: "Runyoro" },
  { code: "sw", label: "Swahili" },
  { code: "ach", label: "Acholi" },
  { code: "xog", label: "Lusoga" },
  { code: "teo", label: "Ateso" },
] as const;

export type Lang = (typeof LANGUAGES)[number]["code"];
export const DEFAULT_LANG: Lang = "en";
export const LANG_COOKIE = "gigs_lang";

const dictionaries: Record<Lang, Record<string, string>> = { en, lg, nyn, nyo, sw, ach, xog, teo };

export function isLang(v: unknown): v is Lang {
  return typeof v === "string" && LANGUAGES.some((l) => l.code === v);
}

export type TFn = (key: string, params?: Record<string, string | number>) => string;

/** Translate a key. Falls back to English, then to the key itself. */
export function translate(lang: Lang, key: string, params?: Record<string, string | number>): string {
  const s = dictionaries[lang]?.[key] ?? dictionaries.en[key] ?? key;
  if (!params) return s;
  return s.replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? ""));
}

export function makeT(lang: Lang): TFn {
  return (key, params) => translate(lang, key, params);
}
