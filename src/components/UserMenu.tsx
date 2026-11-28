"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n/client";
import { logoutAction } from "@/app/actions/auth";
import { Avatar } from "./ui";

export function useLogout() {
  const router = useRouter();
  return async () => {
    await logoutAction();
    router.push("/");
    router.refresh();
  };
}

export function accountLinks(t: (k: string) => string, isAdmin: boolean) {
  return [
    { href: "/dashboard", label: t("nav.dashboard"), icon: "📊" },
    { href: "/profile", label: t("nav.profile"), icon: "👤" },
    { href: "/messages", label: t("nav.messages"), icon: "💬" },
    { href: "/notifications", label: t("nav.notifications"), icon: "🔔" },
    { href: "/settings", label: t("nav.settings"), icon: "⚙️" },
    ...(isAdmin ? [{ href: "/admin", label: t("nav.admin"), icon: "🛡️" }] : []),
  ];
}

export default function UserMenu({
  name,
  avatarUrl,
  isAdmin,
}: {
  name: string;
  avatarUrl: string | null;
  isAdmin: boolean;
  mode: string;
}) {
  const t = useT();
  const logout = useLogout();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  return (
    <div ref={box} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex min-h-11 items-center gap-2 rounded-full border-2 border-slate-200 bg-white py-1 pl-1 pr-3 hover:border-leaf"
      >
        <Avatar name={name} src={avatarUrl} size={34} />
        <span className="max-w-[110px] truncate text-sm font-semibold text-navy">{name.split(" ")[0]}</span>
        <span aria-hidden className="text-xs">▾</span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1 shadow-xl">
          {accountLinks(t, isAdmin).map((l) => (
            <Link key={l.href} href={l.href} role="menuitem" onClick={() => setOpen(false)} className="flex items-center gap-3 px-4 py-2.5 hover:bg-mist">
              <span aria-hidden>{l.icon}</span>
              {l.label}
            </Link>
          ))}
          <button onClick={logout} role="menuitem" className="flex w-full items-center gap-3 border-t border-slate-100 px-4 py-2.5 text-left text-red-700 hover:bg-red-50">
            <span aria-hidden>🚪</span>
            {t("nav.logout")}
          </button>
        </div>
      )}
    </div>
  );
}
