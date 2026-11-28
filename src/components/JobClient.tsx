"use client";
import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLang, useT } from "@/lib/i18n/client";
import { jobStatusAction, trackJobViewAction } from "@/app/actions/jobs";

export function ViewTracker({ jobId }: { jobId: number }) {
  useEffect(() => {
    trackJobViewAction(jobId).catch(() => {});
  }, [jobId]);
  return null;
}

/** Optional translation: hands the text to Google Translate (external integration; no API key needed). */
export function TranslateButton({ text }: { text: string }) {
  const t = useT();
  const lang = useLang();
  const target = lang === "ach" ? "ach" : lang === "xog" ? "lg" : lang === "nyo" ? "nyn" : lang;
  const url = `https://translate.google.com/?sl=auto&tl=${target}&op=translate&text=${encodeURIComponent(text.slice(0, 1500))}`;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">
      🌐 {t("job.translate")}
    </a>
  );
}

export function JobOwnerActions({ jobId, status, compact = false, redirectOnDelete }: { jobId: number; status: string; compact?: boolean; redirectOnDelete?: string }) {
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [err, setErr] = useState("");
  const run = (action: "close" | "reopen" | "filled" | "delete" | "repost" | "urgent", confirmKey?: string) => {
    if (confirmKey && !window.confirm(t(confirmKey))) return;
    start(async () => {
      setErr("");
      const r = await jobStatusAction(jobId, action);
      if (!r.ok) return setErr(t(r.error));
      if (action === "delete" && redirectOnDelete) router.push(redirectOnDelete);
      else router.refresh();
    });
  };
  const b = `btn btn-sm ${compact ? "" : ""}`;
  const active = status === "open" || status === "urgent";
  return (
    <div className="flex flex-wrap gap-2">
      <Link href={`/jobs/${jobId}`} className={`${b} btn-outline`}>{t("mine.view")}</Link>
      <Link href={`/dashboard/employer/jobs/${jobId}/edit`} className={`${b} btn-outline`}>✏️ {t("mine.edit")}</Link>
      {active && (
        <button disabled={pending} onClick={() => run("filled", "mine.confirmFilled")} className={`${b} btn-primary`}>✅ {t("mine.markFilled")}</button>
      )}
      {active && (
        <button disabled={pending} onClick={() => run("close")} className={`${b} btn-outline`}>{t("mine.close")}</button>
      )}
      {!active && (
        <button disabled={pending} onClick={() => run("reopen")} className={`${b} btn-primary`}>🔓 {t("mine.reopen")}</button>
      )}
      <button disabled={pending} onClick={() => run("repost")} className={`${b} btn-outline`}>🔁 {t("mine.repost")}</button>
      <button disabled={pending} onClick={() => run("delete", "mine.confirmDelete")} className={`${b} btn-outline text-red-700`}>🗑 {t("mine.delete")}</button>
      {pending && <span className="w-full text-sm text-slate-500" role="status">{t("common.loading")}</span>}
      {err && <span className="w-full text-sm font-medium text-red-700" role="alert">{err}</span>}
    </div>
  );
}
