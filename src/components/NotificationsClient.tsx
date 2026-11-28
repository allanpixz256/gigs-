"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n/client";
import { timeAgo } from "@/lib/format";
import { NOTIF_ICON, notifText, type NotifItem } from "@/lib/notif-utils";
import { deleteNotificationAction, markAllNotificationsReadAction, markNotificationReadAction } from "@/app/actions/social";
import { Empty } from "./ui";

export default function NotificationsClient() {
  const t = useT();
  const router = useRouter();
  const [items, setItems] = useState<NotifItem[] | null>(null);
  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/notifications?all=1", { cache: "no-store" });
      if (r.ok) setItems((await r.json()).items);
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
  if (!items) return <p className="text-slate-500">{t("common.loading")}</p>;
  const unread = items.filter((i) => !i.read).length;
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="h2">🔔 {t("nav.notifications")}</h1>
        {unread > 0 && <button className="btn btn-outline btn-sm" onClick={async () => { setItems(items.map((i) => ({ ...i, read: true }))); await markAllNotificationsReadAction(); router.refresh(); }}>✔ {t("notif.markAll")}</button>}
      </div>
      {items.length === 0 ? <Empty icon="🔔" title={t("notif.none")} /> : (
        <ul className="card divide-y divide-slate-100 overflow-hidden">
          {items.map((n) => (
            <li key={n.id} className={`flex items-start gap-3 p-4 ${n.read ? "" : "bg-leaf-soft/50"}`}>
              <span className="text-2xl" aria-hidden>{NOTIF_ICON[n.type] ?? "🔔"}</span>
              <button className="min-w-0 flex-1 text-left" onClick={async () => { if (!n.read) { setItems(items.map((i) => (i.id === n.id ? { ...i, read: true } : i))); await markNotificationReadAction(n.id); } if (n.link) router.push(n.link); }}>
                <span className={`block ${n.read ? "text-slate-700" : "font-bold text-navy"}`}>{notifText(t, n)}</span>
                <span className="text-xs text-slate-500">{timeAgo(n.createdAt, t)}</span>
              </button>
              {!n.read && <button className="btn btn-outline btn-sm" onClick={async () => { setItems(items.map((i) => (i.id === n.id ? { ...i, read: true } : i))); await markNotificationReadAction(n.id); router.refresh(); }}>{t("notif.markRead")}</button>}
              <button aria-label={t("mine.delete")} className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-red-50 hover:text-red-700" onClick={async () => { setItems(items.filter((i) => i.id !== n.id)); await deleteNotificationAction(n.id); router.refresh(); }}>🗑</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
