"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "@/lib/i18n/client";

export default function BottomNav({ loggedIn }: { loggedIn: boolean }) {
  const t = useT();
  const path = usePathname();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!loggedIn) return;
    let live = true;
    const load = async () => {
      try {
        const r = await fetch("/api/notifications", { cache: "no-store" });
        if (r.ok && live) setUnread((await r.json()).unreadMessages ?? 0);
      } catch {}
    };
    load();
    const id = setInterval(load, 15000);
    return () => {
      live = false;
      clearInterval(id);
    };
  }, [loggedIn]);

  if (path.startsWith("/admin")) return null;
  const items = [
    { href: "/", label: t("nav.home"), icon: "🏠" },
    { href: "/jobs", label: t("nav.findJobs"), icon: "🔍" },
    { href: "/post-job", label: t("nav.postJob"), icon: "➕", main: true },
    { href: loggedIn ? "/messages" : "/login?next=/messages", label: t("nav.messages"), icon: "💬", badge: unread },
    { href: loggedIn ? "/dashboard" : "/login", label: loggedIn ? t("nav.dashboard") : t("nav.login"), icon: "👤" },
  ];
  return (
    <nav aria-label="Bottom" className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/98 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(16,24,40,0.06)] md:hidden">
      <ul className="grid grid-cols-5">
        {items.map((i) => {
          const active = i.href === "/" ? path === "/" : path.startsWith(i.href.split("?")[0]);
          return (
            <li key={i.href + i.label}>
              <Link href={i.href} className={`relative flex min-h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${active ? "text-leaf-dark" : "text-slate-600"}`}>
                {i.main ? (
                  <span className="-mt-6 flex h-12 w-12 items-center justify-center rounded-full bg-leaf text-2xl text-white shadow-lg">+</span>
                ) : (
                  <span className="text-xl" aria-hidden>
                    {i.icon}
                  </span>
                )}
                <span className="max-w-full truncate px-1">{i.label}</span>
                {!!i.badge && (
                  <span className="absolute right-4 top-1.5 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">{i.badge}</span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
