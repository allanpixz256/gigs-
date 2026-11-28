"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n/client";
import { timeAgo } from "@/lib/format";
import { NOTIF_ICON, notifText, type NotifItem } from "@/lib/notif-utils";
import { markAllNotificationsReadAction, markNotificationReadAction } from "@/app/actions/social";

export default function NotificationBell() {
  const t = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotifItem[]>([]);
  const [unread, setUnread] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/notifications", { cache: "no-store" });
      if (!r.ok) return;
      const d = await r.json();
      setItems(d.items);
      setUnread(d.unread);
    } catch {}
  }, []);

  useEffect(() => {
    const initialLoad = setTimeout(() => { void load(); }, 0);
    const id = setInterval(load, 10000);
    return () => {
      clearTimeout(initialLoad);
      clearInterval(id);
    };
  }, [load]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  async function openItem(n: NotifItem) {
    setOpen(false);
    if (!n.read) {
      setItems((l) => l.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
      setUnread((u) => Math.max(0, u - 1));
      await markNotificationReadAction(n.id);
    }
    if (n.link) router.push(n.link);
  }

  async function markAll() {
    setItems((l) => l.map((x) => ({ ...x, read: true })));
    setUnread(0);
    await markAllNotificationsReadAction();
  }

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o);
          if (!open) load();
        }}
        aria-label={`${t("nav.notifications")}${unread ? ` (${unread})` : ""}`}
        className="relative flex h-11 w-11 items-center justify-center rounded-full border-2 border-slate-200 bg-white text-xl hover:border-leaf"
      >
        <span aria-hidden>🔔</span>
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="fixed inset-x-3 top-16 z-50 max-h-[75vh] overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h2 className="font-extrabold text-navy">{t("nav.notifications")}</h2>
            {unread > 0 && (
              <button onClick={markAll} className="text-sm font-semibold text-leaf-dark hover:underline">
                {t("notif.markAll")}
              </button>
            )}
          </div>
          <ul className="max-h-[55vh] overflow-y-auto">
            {items.length === 0 && <li className="px-4 py-8 text-center text-slate-500">{t("notif.none")}</li>}
            {items.map((n) => (
              <li key={n.id}>
                <button
                  onClick={() => openItem(n)}
                  className={`flex w-full gap-3 px-4 py-3 text-left hover:bg-mist ${n.read ? "" : "bg-leaf-soft/60"}`}
                >
                  <span className="text-xl" aria-hidden>
                    {NOTIF_ICON[n.type] ?? "🔔"}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm ${n.read ? "text-slate-700" : "font-semibold text-navy"}`}>{notifText(t, n)}</span>
                    <span className="text-xs text-slate-500">{timeAgo(n.createdAt, t)}</span>
                  </span>
                  {!n.read && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-leaf" aria-label="unread" />}
                </button>
              </li>
            ))}
          </ul>
          <Link
            href="/notifications"
            onClick={() => setOpen(false)}
            className="block border-t border-slate-100 px-4 py-3 text-center text-sm font-bold text-navy hover:bg-mist"
          >
            {t("notif.history")}
          </Link>
        </div>
      )}
    </div>
  );
}
