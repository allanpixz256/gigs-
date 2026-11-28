import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { applications, jobs, users } from "@/db/schema";
import { getT } from "@/lib/i18n/server";
import { APP_STATUSES } from "@/lib/constants";
import { timeAgo } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AdminApplications() {
  const t = await getT();
  const counts = await db.select({ status: applications.status, n: sql<number>`count(*)::int` }).from(applications).groupBy(applications.status);
  const rows = await db
    .select({ app: applications, job: jobs.title, jobId: jobs.id, name: users.name })
    .from(applications)
    .innerJoin(jobs, eq(jobs.id, applications.jobId))
    .innerJoin(users, eq(users.id, applications.applicantId))
    .orderBy(desc(applications.createdAt))
    .limit(60);
  return (
    <div className="space-y-4">
      <h1 className="h2">📨 {t("admin.applications")}</h1>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {APP_STATUSES.map((s) => <div key={s} className="card p-3"><p className="text-2xl font-black text-navy">{counts.find((c) => c.status === s)?.n ?? 0}</p><p className="text-sm font-semibold text-slate-600">{t("appstatus.emp." + s)}</p></div>)}
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="bg-mist text-slate-600"><tr><th className="p-3">{t("admin.applicant")}</th><th className="p-3">{t("admin.job")}</th><th className="p-3">{t("apps.status")}</th><th className="p-3">{t("admin.when")}</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.app.id} className="border-t border-slate-100">
              <td className="p-3 font-semibold"><Link href={`/workers/${r.app.applicantId}`} className="text-navy hover:underline">{r.name}</Link></td>
              <td className="p-3"><Link href={`/jobs/${r.jobId}`} className="hover:underline">{r.job}</Link></td>
              <td className="p-3"><span className="badge bg-mist text-slate-700">{t("appstatus.emp." + r.app.status)}</span>{r.app.completed && " 🏁"}</td>
              <td className="p-3 text-slate-500">{timeAgo(r.app.createdAt, t)}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}
