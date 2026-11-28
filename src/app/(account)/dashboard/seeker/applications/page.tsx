import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { applications, employers, jobs, users } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { payText, timeAgo } from "@/lib/format";
import { sql } from "drizzle-orm";
import ChatButton from "@/components/ChatButton";
import { StatusBadge } from "@/components/JobCard";
import { Avatar, Empty } from "@/components/ui";
import { FinishButton } from "@/components/ApplicationClient";

export const dynamic = "force-dynamic";

const COLORS: Record<string, string> = {
  submitted: "bg-slate-100 text-slate-700",
  viewed: "bg-blue-100 text-blue-800",
  shortlisted: "bg-amber-100 text-amber-800",
  contacted: "bg-indigo-100 text-indigo-800",
  hired: "bg-leaf-soft text-leaf-dark",
  rejected: "bg-red-50 text-red-700",
};

export default async function MyApplicationsPage() {
  const user = await requireUser("/dashboard/seeker/applications");
  const t = await getT();
  const rows = await db
    .select({
      app: applications,
      job: jobs,
      employerName: sql<string>`coalesce(${employers.businessName}, ${users.name})`,
      employerAvatar: users.avatarUrl,
    })
    .from(applications)
    .innerJoin(jobs, eq(jobs.id, applications.jobId))
    .innerJoin(users, eq(users.id, jobs.employerId))
    .leftJoin(employers, eq(employers.userId, jobs.employerId))
    .where(eq(applications.applicantId, user.id))
    .orderBy(desc(applications.createdAt));
  return (
    <div>
      <h1 className="h2">📨 {t("dash.applications")}</h1>
      {rows.length === 0 ? (
        <div className="mt-4"><Empty icon="📨" title={t("apps.empty")}><Link href="/jobs" className="btn btn-primary btn-sm mt-2">{t("nav.findJobs")}</Link></Empty></div>
      ) : (
        <ul className="mt-4 space-y-3">
          {rows.map(({ app, job, employerName, employerAvatar }) => (
            <li key={app.id} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <Avatar name={employerName} src={employerAvatar} size={48} />
              <div className="min-w-0 flex-1">
                <Link href={`/jobs/${job.id}`} className="text-lg font-extrabold text-navy hover:underline">{job.title}</Link>
                <p className="text-sm text-slate-600">{employerName} · 📍 {job.location} · {payText(job, t)}</p>
                <p className="mt-1 text-xs text-slate-500">{t("apps.appliedAgo", { when: timeAgo(app.createdAt, t) })}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`badge ${COLORS[app.status]}`}>{t("appstatus." + app.status)}</span>
                {job.status === "filled" && <StatusBadge status="filled" />}
                {app.completed && <span className="badge bg-leaf-soft text-leaf-dark">🏁 {t("apps.completed")}</span>}
                {job.allowChat && <ChatButton otherId={job.employerId} jobId={job.id} className="btn btn-outline btn-sm" />}
                {app.status === "hired" && !app.completed && <FinishButton appId={app.id} />}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
