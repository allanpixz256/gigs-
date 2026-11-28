import Link from "next/link";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { applications, jobs, notifications, users } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { expireJobs } from "@/lib/queries";
import { notify } from "@/lib/notify";
import { timeAgo } from "@/lib/format";
import { Avatar, Empty } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function EmployerOverview() {
  const user = await requireUser("/dashboard/employer");
  const t = await getT();
  await expireJobs();
  const mine = await db.select().from(jobs).where(eq(jobs.employerId, user.id));
  const active = mine.filter((j) => ["open", "urgent"].includes(j.status));
  const expiringRows = await db
    .select({ id: jobs.id })
    .from(jobs)
    .where(and(
      eq(jobs.employerId, user.id),
      inArray(jobs.status, ["open", "urgent"]),
      sql`${jobs.expiresAt} > now()`,
      sql`${jobs.expiresAt} < now() + interval '3 days'`,
    ));
  const expiringIds = new Set(expiringRows.map((job) => job.id));
  const expiring = active.filter((job) => expiringIds.has(job.id));
  // Raise an "expiring soon" notification once per job.
  for (const j of expiring) {
    const ex = await db.select({ id: notifications.id }).from(notifications).where(and(eq(notifications.userId, user.id), eq(notifications.type, "job_expiring"), sql`${notifications.params}->>'job' = ${j.title}`)).limit(1);
    if (!ex.length) await notify(user.id, "job_expiring", { job: j.title }, "/dashboard/employer/jobs");
  }
  const ids = mine.map((j) => j.id);
  const apps = ids.length
    ? await db
        .select({ app: applications, job: jobs, name: users.name, avatar: users.avatarUrl })
        .from(applications)
        .innerJoin(jobs, eq(jobs.id, applications.jobId))
        .innerJoin(users, eq(users.id, applications.applicantId))
        .where(inArray(applications.jobId, ids))
        .orderBy(desc(applications.createdAt))
    : [];
  const fresh = apps.filter((a) => a.app.status === "submitted");
  const viewed = apps.filter((a) => a.app.status !== "submitted").slice(0, 5);
  const stats = [
    ["💼", t("overview.active"), active.length, "/dashboard/employer/jobs"],
    ["👥", t("overview.total"), apps.length, "/dashboard/employer/applications"],
    ["🆕", t("overview.new"), fresh.length, "/dashboard/employer/applications?status=submitted"],
    ["⏰", t("overview.expiring"), expiring.length, "/dashboard/employer/jobs"],
  ] as const;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="h2">{t("dash.welcome", { name: user.name.split(" ")[0] })}</h1>
        <div className="flex gap-2">
          <Link href="/post-job" className="btn btn-primary">➕ {t("nav.postJob")}</Link>
          <Link href="/hire-quickly" className="btn btn-outline">⚡ {t("cta.hireQuick")}</Link>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([icon, label, n, href]) => (
          <Link key={label} href={href} className="card p-4 transition hover:border-leaf">
            <span className="text-2xl" aria-hidden>{icon}</span>
            <p className="mt-1 text-3xl font-black text-navy">{n}</p>
            <p className="text-sm font-semibold text-slate-600">{label}</p>
          </Link>
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="text-lg font-extrabold text-navy">🆕 {t("overview.newApplications")}</h2>
          {fresh.length === 0 ? <p className="mt-3 text-slate-500">{t("overview.noNew")}</p> : (
            <ul className="mt-3 space-y-3">
              {fresh.slice(0, 5).map(({ app, job, name, avatar }) => (
                <li key={app.id} className="flex items-center gap-3">
                  <Avatar name={name} src={avatar} size={40} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/workers/${app.applicantId}`} className="font-bold text-navy hover:underline">{name}</Link>
                    <p className="truncate text-sm text-slate-600">{job.title} · {timeAgo(app.createdAt, t)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Link href="/dashboard/employer/applications" className="mt-4 inline-block font-bold text-leaf-dark hover:underline">{t("common.seeAll")} →</Link>
        </section>
        <section className="card p-5">
          <h2 className="text-lg font-extrabold text-navy">👀 {t("overview.recentViewed")}</h2>
          {viewed.length === 0 ? <p className="mt-3 text-slate-500">{t("overview.noViewed")}</p> : (
            <ul className="mt-3 space-y-3">
              {viewed.map(({ app, job, name, avatar }) => (
                <li key={app.id} className="flex items-center gap-3">
                  <Avatar name={name} src={avatar} size={40} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/workers/${app.applicantId}`} className="font-bold text-navy hover:underline">{name}</Link>
                    <p className="truncate text-sm text-slate-600">{job.title}</p>
                  </div>
                  <span className="badge bg-mist text-slate-700">{t("appstatus.emp." + app.status)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      {expiring.length > 0 && (
        <section className="card border-amber-200 bg-amber-50 p-5">
          <h2 className="text-lg font-extrabold text-amber-900">⏰ {t("overview.expiring")}</h2>
          <ul className="mt-2 space-y-1">
            {expiring.map((j) => <li key={j.id}><Link className="font-semibold text-navy hover:underline" href={`/jobs/${j.id}`}>{j.title}</Link> — {t("overview.expiresOn", { date: j.expiresAt!.toLocaleDateString("en-GB") })}</li>)}
          </ul>
        </section>
      )}
      {mine.length === 0 && <Empty icon="💼" title={t("mine.empty")}><Link href="/post-job" className="btn btn-primary btn-sm mt-2">{t("nav.postJob")}</Link></Empty>}
    </div>
  );
}
