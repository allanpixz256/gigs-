"use client";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { useT } from "@/lib/i18n/client";
import { accountLinks, useLogout } from "./UserMenu";

export default function MobileMenu({
  links,
  labels,
  loggedIn,
  children,
}: {
  links: { href: string; label: string }[];
  labels: { home: string; menu: string; login: string; signUp: string };
  loggedIn: boolean;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const t = useT();
  const logout = useLogout();
  const close = () => setOpen(false);
  return (
    <div>
      <button
        onClick={() => setOpen(true)}
        aria-label={labels.menu}
        aria-expanded={open}
        className="flex h-11 items-center justify-center gap-2 rounded-xl bg-leaf px-4 text-sm font-bold text-white shadow-sm transition-colors hover:bg-leaf-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf"
      >
        <span aria-hidden className="text-lg leading-none">☰</span>
        <span>{labels.menu}</span>
      </button>
      {open &&
        createPortal(
          <div className="fixed inset-0 z-50">
            <button aria-label="Close" className="absolute inset-0 bg-navy/50" onClick={close} />
            <aside className="fixed inset-y-0 right-0 flex h-dvh w-80 max-w-[85vw] flex-col overflow-y-auto bg-white p-5 shadow-2xl">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-xl font-black text-navy">{labels.menu}</span>
                <button onClick={close} aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-xl bg-leaf-soft text-xl text-leaf-dark hover:bg-leaf hover:text-white">
                  ✕
                </button>
              </div>
              {children}
              <nav className="flex flex-col gap-2">
                <Link href="/" onClick={close} className="rounded-2xl px-4 py-3 text-lg font-semibold text-navy hover:bg-leaf-soft">
                  🏠 {labels.home}
                </Link>
                {links.map((l) => (
                  <Link key={l.href} href={l.href} onClick={close} className="rounded-2xl px-4 py-3 text-lg font-semibold text-navy hover:bg-leaf-soft">
                    {l.label}
                  </Link>
                ))}
              </nav>
              <div className="my-4 border-t border-slate-200" />
              {loggedIn ? (
                <div className="flex flex-col gap-1">
                  {accountLinks(t, true)
                    .filter((l) => l.href !== "/admin")
                    .map((l) => (
                      <Link key={l.href} href={l.href} onClick={close} className="rounded-2xl px-4 py-3 font-semibold text-slate-700 hover:bg-mist">
                        {l.icon} {l.label}
                      </Link>
                    ))}
                  <button
                    onClick={() => {
                      close();
                      logout();
                    }}
                    className="rounded-2xl px-4 py-3 text-left font-semibold text-red-700 hover:bg-red-50"
                  >
                    🚪 {t("nav.logout")}
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <Link href="/login" onClick={close} className="btn btn-outline">
                    {labels.login}
                  </Link>
                  <Link href="/signup" onClick={close} className="btn btn-primary">
                    {labels.signUp}
                  </Link>
                </div>
              )}
            </aside>
          </div>,
          document.body,
        )}
    </div>
  );
}
