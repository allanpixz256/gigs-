import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { reports, users, verificationRecords } from "@/db/schema";
import { getT } from "@/lib/i18n/server";
import { timeAgo } from "@/lib/format";
import { VerificationActions } from "@/components/AdminActions";

export const dynamic = "force-dynamic";

export default async function AdminOverview() {
  const t = await getT();
  const r = await db.execute(sql`select
    (select count(*)::int from users where role <> 'admin') as users,
    (select count(*)::int from users where mode in ('seeker','both') and role <> 'admin') as seekers,
    (select count(*)::int from users where mode in ('employer','both')) as employers,
    (select count(*)::int from jobs where status in ('open','urgent') and moderation = 'approved') as active_jobs,
    (select count(*)::int from jobs where status = 'filled') as filled_jobs,
    (select count(*)::int from jobs where moderation = 'flagged') as flagged_jobs,
    (select count(*)::int from applications) as apps,
    (select count(*)::int from applications where completed) as completed,
    (select count(*)::int from reports where status = 'open' and target_type = 'user') as reported_users,
    (select count(*)::int from reports where status = 'open' and target_type = 'job') as reported_jobs,
    (select count(*)::int from reports where status = 'open') as open_reports`);
  const s = r.rows[0] as Record<string, number>;
  const cards: [string, string, number, string][] = [
    ["👥", t("admin.totalUsers"), s.users, "/admin/users"],
    ["🔍", t("admin.jobSeekers"), s.seekers, "/admin/users"],
    ["🧑‍🔧", t("admin.employers"), s.employers, "/admin/users"],
    ["💼", t("admin.activeJobs"), s.active_jobs, "/admin/jobs"],
    ["✅", t("admin.filledJobs"), s.filled_jobs, "/admin/jobs?status=filled"],
    ["📨", t("admin.totalApplications"), s.apps, "/admin/applications"],
    ["🏁", t("admin.completedGigs"), s.completed, "/admin/applications"],
    ["🚩", t("admin.reportedJobs"), s.reported_jobs, "/admin/reports"],
    ["⚠️", t("admin.reportedUsers"), s.reported_users, "/admin/reports"],
    ["🔎", t("admin.flaggedJobs"), s.flagged_jobs, "/admin/jobs?moderation=flagged"],
  ];
  const recent = await db.select().from(reports).where(eq(reports.status, "open")).orderBy(desc(reports.createdAt)).limit(5);
  const pend = await db.select({ v: verificationRecords, name: users.name }).from(verificationRecords).innerJoin(users, eq(users.id, verificationRecords.userId)).where(eq(verificationRecords.status, "pending")).orderBy(desc(verificationRecords.createdAt)).limit(10);
  return (
    <div className="space-y-6">
      <h1 className="h2">{t("admin.overview")}</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        {cards.map(([icon, label, n, href]) => (
          <Link key={label} href={href} className="card p-4 transition hover:border-leaf"><span className="text-2xl" aria-hidden>{icon}</span><p className="mt-1 text-3xl font-black text-navy">{n}</p><p className="text-sm font-semibold text-slate-600">{label}</p></Link>
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="text-lg font-extrabold text-navy">🚩 {t("admin.openReports")} ({s.open_reports})</h2>
          {recent.length === 0 ? <p className="mt-2 text-slate-500">{t("admin.noReports")}</p> : (
            <ul className="mt-3 space-y-2">{recent.map((x) => <li key={x.id} className="flex items-center justify-between gap-2 rounded-2xl bg-mist p-3 text-sm"><span><b className="capitalize">{x.targetType}</b> #{x.targetId} — {t("report.reason." + x.reason)}</span><span className="text-slate-500">{timeAgo(x.createdAt, t)}</span></li>)}</ul>
          )}
          <Link href="/admin/reports" className="mt-3 inline-block font-bold text-leaf-dark hover:underline">{t("common.seeAll")} →</Link>
        </section>
        <section className="card p-5">
          <h2 className="text-lg font-extrabold text-navy">🛡️ {t("admin.pendingVerification")}</h2>
          {pend.length === 0 ? <p className="mt-2 text-slate-500">{t("admin.noPending")}</p> : (
            <ul className="mt-3 space-y-2">{pend.map((p) => <li key={p.v.id} className="flex items-center justify-between gap-2 rounded-2xl bg-mist p-3 text-sm"><span><b>{p.name}</b> — {t("trust." + p.v.type + "Verified")}</span><VerificationActions id={p.v.id} /></li>)}</ul>
          )}
        </section>
      </div>
    </div>
  );
}
