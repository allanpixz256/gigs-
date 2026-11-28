"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n/client";
import { adminCategoryAction, adminJobAction, adminLocationAction, adminReportAction, adminUserAction, adminVerificationAction } from "@/app/actions/admin";

function useRun() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [err, setErr] = useState("");
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, confirm?: string) => {
    if (confirm && !window.confirm(confirm)) return;
    start(async () => {
      const r = await fn();
      if (!r.ok) setErr(r.error ?? "error");
      else { setErr(""); router.refresh(); }
    });
  };
  return { pending, err, run };
}

const B = "btn btn-outline btn-sm";

export function UserActions({ id, status, role, phoneVerified, identityVerified, businessVerified }: { id: number; status: string; role: string; phoneVerified: boolean; identityVerified: boolean; businessVerified: boolean }) {
  const t = useT();
  const { pending, err, run } = useRun();
  if (role === "admin") return <span className="text-xs text-slate-500">Admin</span>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {!phoneVerified && <button disabled={pending} className={B} onClick={() => run(() => adminUserAction(id, "verify_phone"))}>📱 {t("admin.verifyPhone")}</button>}
      <button disabled={pending} className={B} onClick={() => run(() => adminUserAction(id, identityVerified ? "unverify_identity" : "verify_identity"))}>🪪 {identityVerified ? t("admin.unverify") : t("admin.verifyId")}</button>
      <button disabled={pending} className={B} onClick={() => run(() => adminUserAction(id, businessVerified ? "unverify_business" : "verify_business"))}>🏢 {businessVerified ? t("admin.unverify") : t("admin.verifyBiz")}</button>
      {status === "active" ? (
        <button disabled={pending} className={`${B} text-amber-700`} onClick={() => run(() => adminUserAction(id, "suspend"), t("admin.confirmSuspend"))}>⏸ {t("admin.suspend")}</button>
      ) : (
        <button disabled={pending} className={`${B} text-leaf-dark`} onClick={() => run(() => adminUserAction(id, "restore"))}>▶ {t("admin.restore")}</button>
      )}
      <button disabled={pending} className={`${B} text-red-700`} onClick={() => run(() => adminUserAction(id, "delete"), t("admin.confirmDelete"))}>🗑 {t("mine.delete")}</button>
      {err && <span className="text-xs text-red-700">{t(err)}</span>}
    </div>
  );
}

export function JobActions({ id, moderation, reviewed }: { id: number; moderation: string; reviewed: boolean }) {
  const t = useT();
  const { pending, err, run } = useRun();
  return (
    <div className="flex flex-wrap gap-1.5">
      {moderation !== "approved" && <button disabled={pending} className={`${B} text-leaf-dark`} onClick={() => run(() => adminJobAction(id, "approve"))}>✔ {t("admin.approve")}</button>}
      {moderation === "approved" && !reviewed && <button disabled={pending} className={B} onClick={() => run(() => adminJobAction(id, "reviewed"))}>👁 {t("admin.markReviewed")}</button>}
      {moderation !== "suspended" && moderation !== "removed" && <button disabled={pending} className={`${B} text-amber-700`} onClick={() => run(() => adminJobAction(id, "suspend"))}>⏸ {t("admin.suspend")}</button>}
      {moderation !== "removed" && <button disabled={pending} className={`${B} text-red-700`} onClick={() => run(() => adminJobAction(id, "remove"), t("admin.confirmRemove"))}>⛔ {t("admin.removeFraud")}</button>}
      <button disabled={pending} className={`${B} text-red-700`} onClick={() => run(() => adminJobAction(id, "delete"), t("admin.confirmDelete"))}>🗑</button>
      {err && <span className="text-xs text-red-700">{t(err)}</span>}
    </div>
  );
}

export function ReportActions({ id, type, status }: { id: number; type: string; status: string }) {
  const t = useT();
  const { pending, err, run } = useRun();
  if (status !== "open") return <span className="badge bg-slate-100 text-slate-600">{t("admin.status." + status)}</span>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {type === "job" && <button disabled={pending} className={`${B} text-amber-700`} onClick={() => run(() => adminReportAction(id, "suspend_job"))}>⏸ {t("admin.suspendJob")}</button>}
      {type === "job" && <button disabled={pending} className={`${B} text-red-700`} onClick={() => run(() => adminReportAction(id, "remove_job"), t("admin.confirmRemove"))}>⛔ {t("admin.removeFraud")}</button>}
      {type === "user" && <button disabled={pending} className={`${B} text-amber-700`} onClick={() => run(() => adminReportAction(id, "suspend_user"), t("admin.confirmSuspend"))}>⏸ {t("admin.suspendUser")}</button>}
      {type === "review" && <button disabled={pending} className={`${B} text-red-700`} onClick={() => run(() => adminReportAction(id, "hide_review"))}>🙈 {t("admin.hideReview")}</button>}
      <button disabled={pending} className={`${B} text-leaf-dark`} onClick={() => run(() => adminReportAction(id, "resolve"))}>✔ {t("admin.resolve")}</button>
      <button disabled={pending} className={B} onClick={() => run(() => adminReportAction(id, "dismiss"))}>✕ {t("admin.dismiss")}</button>
      {err && <span className="text-xs text-red-700">{t(err)}</span>}
    </div>
  );
}

export function VerificationActions({ id }: { id: number }) {
  const t = useT();
  const { pending, run } = useRun();
  return (
    <span className="flex gap-1.5">
      <button disabled={pending} className={`${B} text-leaf-dark`} onClick={() => run(() => adminVerificationAction(id, true))}>✔ {t("admin.approve")}</button>
      <button disabled={pending} className={`${B} text-red-700`} onClick={() => run(() => adminVerificationAction(id, false))}>✕</button>
    </span>
  );
}

export function CategoryManager({ items }: { items: { id: number; name: string; icon: string; active: boolean }[] }) {
  const t = useT();
  const { pending, run } = useRun();
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("✨");
  return (
    <div className="space-y-3">
      <ul className="grid gap-2 sm:grid-cols-2">
        {items.map((c) => (
          <li key={c.id} className="flex items-center gap-2 rounded-2xl bg-mist p-2.5">
            <span className="text-xl">{c.icon}</span>
            <span className={`flex-1 font-semibold ${c.active ? "text-navy" : "text-slate-400 line-through"}`}>{c.name}</span>
            <button disabled={pending} className={B} onClick={() => run(() => adminCategoryAction({ id: c.id, active: !c.active }))}>{c.active ? t("admin.hide") : t("admin.show")}</button>
          </li>
        ))}
      </ul>
      <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (name.trim()) { run(() => adminCategoryAction({ name, icon })); setName(""); } }}>
        <input className="input w-20" value={icon} onChange={(e) => setIcon(e.target.value)} aria-label="Icon" maxLength={4} />
        <input className="input min-w-48 flex-1" value={name} onChange={(e) => setName(e.target.value)} placeholder={t("admin.newCategory")} />
        <button className="btn btn-primary" disabled={pending}>+ {t("profile.add")}</button>
      </form>
    </div>
  );
}

export function LocationManager({ items }: { items: { id: number; name: string; kind: string; active: boolean }[] }) {
  const t = useT();
  const { pending, run } = useRun();
  const [name, setName] = useState("");
  const [kind, setKind] = useState("town");
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {items.map((l) => (
          <button key={l.id} disabled={pending} onClick={() => run(() => adminLocationAction({ id: l.id, active: !l.active }))} className={`chip ${l.active ? "chip-on" : "opacity-50 line-through"}`} title={l.kind}>{l.name}</button>
        ))}
      </div>
      <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (name.trim()) { run(() => adminLocationAction({ name, kind })); setName(""); } }}>
        <input className="input min-w-48 flex-1" value={name} onChange={(e) => setName(e.target.value)} placeholder={t("admin.newLocation")} />
        <select className="input w-auto" value={kind} onChange={(e) => setKind(e.target.value)}>{["city", "district", "town", "neighbourhood"].map((k) => <option key={k}>{k}</option>)}</select>
        <button className="btn btn-primary" disabled={pending}>+ {t("profile.add")}</button>
      </form>
    </div>
  );
}
