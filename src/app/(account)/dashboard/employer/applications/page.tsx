import Link from "next/link";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { applications, jobs, profiles, reviews, users } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { APP_STATUSES } from "@/lib/constants";
import { timeAgo, whatsappUrl } from "@/lib/format";
import ChatButton from "@/components/ChatButton";
import { ApplicantControls } from "@/components/ApplicationClient";
import { Avatar, Empty, Stars } from "@/components/ui";

export const dynamic = "force-dynamic";
type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || "";

export default async function ApplicantsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const user = await requireUser("/dashboard/employer/applications");
  const t = await getT();
  const jobId = Number(one(sp.job)) || 0;
  const status = (APP_STATUSES as readonly string[]).includes(one(sp.status)) ? one(sp.status) : "";
  const myJobs = await db.select({ id: jobs.id, title: jobs.title }).from(jobs).where(eq(jobs.employerId, user.id)).orderBy(desc(jobs.createdAt));
  const rows = await db
    .select({
      app: applications,
      job: { id: jobs.id, title: jobs.title },
      name: users.name,
      avatar: users.avatarUrl,
      phone: users.phone,
      verified: users.phoneVerified,
      location: profiles.location,
      showPhone: profiles.showPhone,
      wa: profiles.whatsapp,
      skills: profiles.skills,
      rating: sql<number>`coalesce((select avg(r.rating) from reviews r where r.worker_id = ${applications.applicantId} and not r.hidden), 0)::float`,
      reviewCount: sql<number>`(select count(*)::int from reviews r where r.worker_id = ${applications.applicantId} and not r.hidden)`,
      reviewed: sql<boolean>`exists(select 1 from reviews r where r.application_id = ${applications.id})`,
    })
    .from(applications)
    .innerJoin(jobs, eq(jobs.id, applications.jobId))
    .innerJoin(users, eq(users.id, applications.applicantId))
    .leftJoin(profiles, eq(profiles.userId, applications.applicantId))
    .where(and(eq(jobs.employerId, user.id), jobId ? eq(jobs.id, jobId) : undefined, status ? eq(applications.status, status) : undefined))
    .orderBy(desc(applications.createdAt));
  void reviews;
  const href = (o: Record<string, string>) => {
    const p = new URLSearchParams({ ...(jobId ? { job: String(jobId) } : {}), ...(status ? { status } : {}), ...o });
    for (const [k, v] of [...p]) if (!v) p.delete(k);
    return `/dashboard/employer/applications?${p}`;
  };
  return (
    <div>
      <h1 className="h2">👥 {t("dash.applicants")}</h1>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <form method="get" className="flex items-center gap-2">
          {status && <input type="hidden" name="status" value={status} />}
          <label htmlFor="jobsel" className="sr-only">{t("applicants.filterJob")}</label>
          <select id="jobsel" name="job" defaultValue={jobId || ""} className="input w-auto min-w-52">
            <option value="">{t("applicants.allJobs")}</option>
            {myJobs.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
          </select>
          <button className="btn btn-outline btn-sm">{t("applicants.filter")}</button>
        </form>
      </div>
      <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
        <Link href={href({ status: "" })} className={`chip shrink-0 ${!status ? "chip-on" : ""}`}>{t("acad.filter.all")}</Link>
        {APP_STATUSES.map((s) => <Link key={s} href={href({ status: s })} className={`chip shrink-0 ${status === s ? "chip-on" : ""}`}>{t("appstatus.emp." + s)}</Link>)}
      </div>
      {rows.length === 0 ? (
        <div className="mt-4"><Empty icon="👥" title={t("applicants.empty")} /></div>
      ) : (
        <ul className="mt-4 space-y-3">
          {rows.map((r) => {
            const wa = r.showPhone ? whatsappUrl(r.wa || r.phone, `Hello ${r.name}, I saw your application for "${r.job.title}" on GIGS.`) : null;
            return (
              <li key={r.app.id} className="card space-y-3 p-4">
                <div className="flex items-start gap-3">
                  <Avatar name={r.name} src={r.avatar} size={52} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/workers/${r.app.applicantId}`} className="text-lg font-extrabold text-navy hover:underline">{r.name}</Link>
                    <p className="text-sm text-slate-600">
                      {r.location ? `📍 ${r.location} · ` : ""}
                      {r.reviewCount > 0 ? <><Stars value={r.rating} /> {r.rating.toFixed(1)} ({r.reviewCount})</> : t("worker.newWorker")}
                    </p>
                    <p className="text-sm text-slate-500">{t("applicants.for")} <Link className="font-semibold underline" href={`/jobs/${r.job.id}`}>{r.job.title}</Link> · {timeAgo(r.app.createdAt, t)}</p>
                  </div>
                </div>
                {r.app.message && <p className="rounded-2xl bg-mist p-3 text-slate-800">&ldquo;{r.app.message}&rdquo;</p>}
                {(r.app.skills.length > 0 || (r.skills ?? []).length > 0) && <div className="flex flex-wrap gap-1.5">{(r.app.skills.length ? r.app.skills : r.skills ?? []).slice(0, 8).map((s) => <span key={s} className="badge bg-white text-slate-700 ring-1 ring-slate-200">{s}</span>)}</div>}
                {r.app.experience && <p className="text-sm text-slate-700">🧰 {r.app.experience}</p>}
                <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                  <ApplicantControls appId={r.app.id} status={r.app.status} completed={r.app.completed} hasReview={r.reviewed} />
                  <span className="ml-auto flex flex-wrap gap-2">
                    <Link href={`/workers/${r.app.applicantId}`} className="btn btn-outline btn-sm">👤 {t("applicants.profile")}</Link>
                    <ChatButton otherId={r.app.applicantId} jobId={r.job.id} className="btn btn-navy btn-sm" />
                    {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-sm bg-[#25D366] text-white">WhatsApp</a>}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
