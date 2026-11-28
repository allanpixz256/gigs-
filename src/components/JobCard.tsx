"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n/client";
import { fmtDate, payText, timeAgo, tx } from "@/lib/format";
import type { JobCardData } from "@/lib/types";
import { toggleSaveJobAction } from "@/app/actions/jobs";
import { VerifiedBadge } from "./ui";

export function StatusBadge({ status }: { status: string }) {
  const t = useT();
  const cls: Record<string, string> = {
    open: "bg-leaf-soft text-leaf-dark",
    urgent: "bg-orange-100 text-orange-700",
    filled: "bg-slate-200 text-slate-700",
    closed: "bg-slate-200 text-slate-600",
    expired: "bg-slate-200 text-slate-600",
  };
  const icon = status === "urgent" ? "⚡ " : status === "open" ? "● " : "";
  return <span className={`badge ${cls[status] ?? cls.closed}`}>{icon}{t("status." + status)}</span>;
}

export function AcademicBadge({ requirement, level }: { requirement: string; level: string | null }) {
  const t = useT();
  if (requirement === "required") {
    const label = tx(t, "acad.req." + level, t("acad.required"));
    return <span className="badge bg-navy/10 text-navy">🎓 {label}</span>;
  }
  if (requirement === "optional") return <span className="badge bg-blue-50 text-blue-800">📘 {t("acad.optional")}</span>;
  return <span className="badge bg-leaf-soft text-leaf-dark">✅ {t("acad.none")}</span>;
}

export function SaveJobButton({ jobId, initial, loggedIn = true }: { jobId: number; initial: boolean; loggedIn?: boolean }) {
  const t = useT();
  const router = useRouter();
  const [saved, setSaved] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      aria-pressed={saved}
      aria-label={saved ? t("act.saved") : t("act.save")}
      onClick={() =>
        start(async () => {
          if (!loggedIn) return router.push(`/login?next=/jobs/${jobId}`);
          const r = await toggleSaveJobAction(jobId);
          if (r.ok) setSaved(r.saved);
          else if (r.error === "err.login") router.push(`/login?next=/jobs/${jobId}`);
        })
      }
      className={`flex h-11 min-w-11 items-center justify-center gap-1 rounded-full border-2 px-3 text-sm font-semibold transition ${saved ? "border-leaf bg-leaf-soft text-leaf-dark" : "border-slate-200 text-navy hover:border-leaf"}`}
    >
      <span aria-hidden>{saved ? "♥" : "♡"}</span>
      <span className="hidden sm:inline">{saved ? t("act.saved") : t("act.save")}</span>
    </button>
  );
}

export default function JobCard({
  job,
  saved = false,
  loggedIn = true,
  quick = false,
}: {
  job: JobCardData;
  saved?: boolean;
  loggedIn?: boolean;
  quick?: boolean;
}) {
  const t = useT();
  const active = job.status === "open" || job.status === "urgent";
  const catName = job.categorySlug ? tx(t, "cat." + job.categorySlug, job.categoryName ?? "") : "";
  return (
    <article className={`card flex flex-col gap-3 p-4 sm:p-5 ${active ? "" : "bg-slate-50"}`}>
      <div className="flex flex-wrap items-center gap-1.5">
        <StatusBadge status={job.status} />
        {job.employerVerified && <VerifiedBadge label={t("trust.verified")} />}
        {job.isQuickGig && <span className="badge bg-amber-100 text-amber-800">⚡ {t("nav.quickGigs")}</span>}
        <span className="ml-auto text-xs text-slate-500">{timeAgo(job.createdAt, t)}</span>
      </div>
      <div>
        <h3 className="text-lg font-extrabold leading-snug text-navy sm:text-xl">
          <Link href={`/jobs/${job.id}`} className="hover:underline">
            {job.title}
          </Link>
        </h3>
        <p className="text-sm font-medium text-slate-600">
          <Link href={`/employers/${job.employerId}`} className="hover:underline">
            {job.employerName}
          </Link>
          {catName && <span className="text-slate-400"> · {catName}</span>}
        </p>
      </div>
      <ul className="space-y-1 text-[15px] text-ink">
        <li>📍 {job.location}</li>
        <li className="font-bold text-leaf-dark">💰 {payText(job, t)}</li>
        <li>
          🕐 {t("type." + job.jobType)}
          {job.duration ? ` | ${job.duration}` : ""}
          {quick && job.workersNeeded > 1 ? ` | 👥 ${t("job.peopleNeeded", { n: job.workersNeeded })}` : ""}
        </li>
        {quick && (job.startDate || job.startTime || job.immediateStart) && (
          <li>
            📅 {job.immediateStart && !job.startDate ? t("job.immediate") : fmtDate(job.startDate)}
            {job.startTime ? `, ${job.startTime}` : ""}
          </li>
        )}
      </ul>
      <p className="line-clamp-2 text-[15px] text-slate-700">&ldquo;{job.description}&rdquo;</p>
      <div className="flex flex-wrap items-center gap-2">
        <AcademicBadge requirement={job.academicRequirement} level={job.qualificationLevel} />
        <span className="badge bg-mist text-slate-700">👥 {t("applicants", { n: job.applicantCount })}</span>
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
        <Link href={`/jobs/${job.id}`} className="btn btn-outline btn-sm">
          {t("act.viewDetails")}
        </Link>
        {active ? (
          <Link href={`/jobs/${job.id}#apply`} className="btn btn-primary btn-sm">
            {quick ? t("act.applyGig") : t("act.applyNow")}
          </Link>
        ) : (
          <span className="btn btn-sm cursor-not-allowed bg-slate-200 text-slate-600">{t("job.filledShort")}</span>
        )}
        <div className="ml-auto">
          <SaveJobButton jobId={job.id} initial={saved} loggedIn={loggedIn} />
        </div>
      </div>
    </article>
  );
}
