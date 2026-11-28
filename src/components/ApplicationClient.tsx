"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n/client";
import { APP_STATUSES } from "@/lib/constants";
import { markCompletedAction, submitReviewAction, toggleSavedWorkerAction, updateApplicationStatusAction } from "@/app/actions/jobs";
import { Alert } from "./ui";

export function FinishButton({ appId }: { appId: number }) {
  const t = useT();
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  if (done) return <span className="badge bg-leaf-soft text-leaf-dark">✔ {t("apps.finishSent")}</span>;
  return (
    <button disabled={pending} className="btn btn-primary btn-sm" onClick={() => start(async () => { const r = await markCompletedAction(appId); if (r.ok) setDone(true); })}>
      🏁 {t("apps.finish")}
    </button>
  );
}

export function ApplicantControls({ appId, status, completed, hasReview }: { appId: number; status: string; completed: boolean; hasReview: boolean }) {
  const t = useT();
  const router = useRouter();
  const [s, setS] = useState(status);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="sr-only" htmlFor={`st-${appId}`}>{t("apps.status")}</label>
      <select
        id={`st-${appId}`}
        disabled={pending || completed}
        value={s}
        className="input min-h-10 w-auto py-1.5 text-sm font-semibold"
        onChange={(e) => {
          const v = e.target.value;
          const prev = s;
          setS(v);
          setErr("");
          start(async () => {
            const r = await updateApplicationStatusAction(appId, v);
            if (!r.ok) { setS(prev); setErr(t(r.error)); } else router.refresh();
          });
        }}
      >
        {APP_STATUSES.map((a) => <option key={a} value={a}>{t("appstatus.emp." + a)}</option>)}
      </select>
      {s === "hired" && !completed && (
        <button disabled={pending} className="btn btn-outline btn-sm" onClick={() => start(async () => { const r = await markCompletedAction(appId); if (r.ok) router.refresh(); else setErr(t(r.error)); })}>🏁 {t("apps.markCompleted")}</button>
      )}
      {completed && !hasReview && <a href={`/dashboard/employer/reviews?app=${appId}`} className="btn btn-primary btn-sm">⭐ {t("review.leave")}</a>}
      {completed && hasReview && <span className="badge bg-leaf-soft text-leaf-dark">⭐ {t("review.done")}</span>}
      {err && <span className="text-xs font-medium text-red-700">{err}</span>}
    </div>
  );
}

export function SaveWorkerButton({ workerId, initial }: { workerId: number; initial: boolean }) {
  const t = useT();
  const router = useRouter();
  const [saved, setSaved] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <button disabled={pending} aria-pressed={saved} className={`btn btn-sm ${saved ? "btn-primary" : "btn-outline"}`} onClick={() => start(async () => { const r = await toggleSavedWorkerAction(workerId); if (r.ok) { setSaved(r.saved); router.refresh(); } })}>
      {saved ? "⭐ " + t("worker.saved") : "☆ " + t("worker.save")}
    </button>
  );
}

function StarInput({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm font-semibold text-navy">{label}</span>
      <span role="radiogroup" aria-label={label} className="flex">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n}`} onClick={() => onChange(n)} className={`h-10 w-9 text-3xl leading-none ${n <= value ? "text-amber-400" : "text-slate-300"}`}>★</button>
        ))}
      </span>
    </div>
  );
}

export function ReviewForm({ appId, workerName, jobTitle, open: initialOpen = false }: { appId: number; workerName: string; jobTitle: string; open?: boolean }) {
  const t = useT();
  const router = useRouter();
  const [open, setOpen] = useState(initialOpen);
  const [v, setV] = useState({ rating: 0, reliability: 0, punctuality: 0, quality: 0, communication: 0 });
  const [comment, setComment] = useState("");
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  if (!open) return <button className="btn btn-primary btn-sm" onClick={() => setOpen(true)}>⭐ {t("review.leave")}</button>;
  return (
    <form
      className="mt-3 space-y-3 rounded-2xl bg-mist p-4"
      onSubmit={(e) => {
        e.preventDefault();
        setErr("");
        start(async () => {
          const r = await submitReviewAction({ applicationId: appId, ...v, comment });
          if (!r.ok) setErr(r.error); else router.refresh();
        });
      }}
    >
      <p className="font-bold text-navy">{t("review.for", { name: workerName, job: jobTitle })}</p>
      <StarInput label={t("review.overall")} value={v.rating} onChange={(n) => setV({ ...v, rating: n })} />
      <StarInput label={t("review.reliability")} value={v.reliability} onChange={(n) => setV({ ...v, reliability: n })} />
      <StarInput label={t("review.punctuality")} value={v.punctuality} onChange={(n) => setV({ ...v, punctuality: n })} />
      <StarInput label={t("review.quality")} value={v.quality} onChange={(n) => setV({ ...v, quality: n })} />
      <StarInput label={t("review.communication")} value={v.communication} onChange={(n) => setV({ ...v, communication: n })} />
      <textarea className="input" rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t("review.placeholder")} maxLength={1000} />
      {err && <Alert kind="error">{t(err)}</Alert>}
      <div className="flex gap-2">
        <button disabled={pending} className="btn btn-primary btn-sm">{t("review.submit")}</button>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => setOpen(false)}>{t("act.cancel")}</button>
      </div>
    </form>
  );
}
