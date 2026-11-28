"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LANGUAGES, LANG_COOKIE } from "@/lib/i18n";
import { useLang, useT } from "@/lib/i18n/client";
import { setLanguageAction } from "@/app/actions/settings";

export default function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const lang = useLang();
  const t = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const current = LANGUAGES.find((l) => l.code === lang)?.label ?? "English";

  function choose(code: string) {
    try {
      localStorage.setItem(LANG_COOKIE, code);
    } catch {}
    start(async () => {
      await setLanguageAction(code);
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t("nav.language")}
        className="flex min-h-11 items-center gap-1.5 rounded-full border-2 border-slate-200 bg-white px-3 text-sm font-semibold text-navy hover:border-leaf"
      >
        <span aria-hidden>🌐</span>
        <span className={compact ? "hidden sm:inline" : ""}>{pending ? "…" : current}</span>
        <span aria-hidden className="text-xs">▾</span>
      </button>
      {open && (
        <ul
          role="listbox"
          className="absolute right-0 z-50 mt-2 w-52 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1 shadow-xl"
        >
          <li className="px-4 py-2 text-xs font-bold uppercase tracking-wide text-slate-500">🌐 {t("nav.language")}</li>
          {LANGUAGES.map((l) => (
            <li key={l.code} role="option" aria-selected={l.code === lang}>
              <button
                type="button"
                onClick={() => choose(l.code)}
                className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-base hover:bg-mist ${l.code === lang ? "font-bold text-leaf-dark" : "text-ink"}`}
              >
                {l.label}
                {l.code === lang && <span aria-hidden>✔</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
