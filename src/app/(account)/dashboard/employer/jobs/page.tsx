import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { jobs } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { expireJobs } from "@/lib/queries";
import { fmtDate, payText } from "@/lib/format";
import { StatusBadge } from "@/components/JobCard";
import { JobOwnerActions } from "@/components/JobClient";
import { Empty } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function MyJobsPage() {
  const user = await requireUser("/dashboard/employer/jobs");
  const t = await getT();
  await expireJobs();
  const rows = await db
    .select({ job: jobs, apps: sql<number>`(select count(*)::int from applications a where a.job_id = ${jobs.id})` })
    .from(jobs)
    .where(eq(jobs.employerId, user.id))
    .orderBy(desc(jobs.createdAt));
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="h2">💼 {t("dash.postedJobs")}</h1>
        <Link href="/post-job" className="btn btn-primary">➕ {t("nav.postJob")}</Link>
      </div>
      {rows.length === 0 ? (
        <div className="mt-4"><Empty icon="💼" title={t("mine.empty")}><Link href="/post-job" className="btn btn-primary btn-sm mt-2">{t("nav.postJob")}</Link></Empty></div>
      ) : (
        <ul className="mt-4 space-y-3">
          {rows.map(({ job, apps }) => (
            <li key={job.id} className="card space-y-3 p-4">
              <div className="flex flex-wrap items-start gap-2">
                <div className="min-w-0 flex-1">
                  <Link href={`/jobs/${job.id}`} className="text-lg font-extrabold text-navy hover:underline">{job.title}</Link>
                  <p className="text-sm text-slate-600">📍 {job.location} · 💰 {payText(job, t)}</p>
                </div>
                <StatusBadge status={job.status} />
                {job.moderation !== "approved" && <span className="badge bg-red-50 text-red-700">🚩 {t("mine.moderation." + job.moderation)}</span>}
              </div>
              <div className="flex flex-wrap gap-4 text-sm font-semibold text-slate-700">
                <span>📅 {fmtDate(job.createdAt)}</span>
                <span>🕐 {t("type." + job.jobType)}</span>
                <Link href={`/dashboard/employer/applications?job=${job.id}`} className="text-leaf-dark underline">👥 {t("applicants", { n: apps })}</Link>
                <span>👁 {t("job.views", { n: job.views })}</span>
              </div>
              <JobOwnerActions jobId={job.id} status={job.status} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
