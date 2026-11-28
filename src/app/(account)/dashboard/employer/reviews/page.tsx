import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { applications, jobs, reviews, users } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { timeAgo } from "@/lib/format";
import { ReviewForm } from "@/components/ApplicationClient";
import { Avatar, Empty, Stars } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function EmployerReviewsPage({ searchParams }: { searchParams: Promise<{ app?: string }> }) {
  const { app: openApp } = await searchParams;
  const user = await requireUser("/dashboard/employer/reviews");
  const t = await getT();
  const hired = await db
    .select({
      app: applications,
      jobTitle: jobs.title,
      name: users.name,
      avatar: users.avatarUrl,
      reviewed: sql<boolean>`exists(select 1 from reviews r where r.application_id = ${applications.id})`,
    })
    .from(applications)
    .innerJoin(jobs, eq(jobs.id, applications.jobId))
    .innerJoin(users, eq(users.id, applications.applicantId))
    .where(eq(jobs.employerId, user.id))
    .orderBy(desc(applications.createdAt));
  const pending = hired.filter((h) => h.app.status === "hired" && h.app.completed && !h.reviewed);
  const awaiting = hired.filter((h) => h.app.status === "hired" && !h.app.completed);
  const given = await db
    .select({ r: reviews, name: users.name, avatar: users.avatarUrl, jobTitle: jobs.title })
    .from(reviews)
    .innerJoin(users, eq(users.id, reviews.workerId))
    .leftJoin(jobs, eq(jobs.id, reviews.jobId))
    .where(eq(reviews.employerId, user.id))
    .orderBy(desc(reviews.createdAt));
  return (
    <div className="space-y-6">
      <h1 className="h2">🌟 {t("dash.reviews")}</h1>
      <section>
        <h2 className="text-lg font-extrabold text-navy">{t("review.toWrite")}</h2>
        <p className="text-sm text-slate-600">{t("review.rule")}</p>
        {pending.length === 0 ? <div className="mt-3"><Empty icon="🌟" title={t("review.nonePending")} /></div> : (
          <ul className="mt-3 space-y-3">
            {pending.map((h) => (
              <li key={h.app.id} className="card p-4">
                <div className="flex items-center gap-3">
                  <Avatar name={h.name} src={h.avatar} size={44} />
                  <div className="flex-1"><Link href={`/workers/${h.app.applicantId}`} className="font-bold text-navy hover:underline">{h.name}</Link><p className="text-sm text-slate-600">{h.jobTitle}</p></div>
                </div>
                <ReviewForm appId={h.app.id} workerName={h.name} jobTitle={h.jobTitle} open={openApp === String(h.app.id)} />
              </li>
            ))}
          </ul>
        )}
        {awaiting.length > 0 && (
          <div className="mt-4 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">
            <p className="font-bold">⏳ {t("review.awaiting")}</p>
            <ul className="mt-1 list-disc pl-5">{awaiting.map((h) => <li key={h.app.id}>{h.name} — {h.jobTitle} (<Link className="underline" href="/dashboard/employer/applications?status=hired">{t("apps.markCompleted")}</Link>)</li>)}</ul>
          </div>
        )}
      </section>
      <section>
        <h2 className="text-lg font-extrabold text-navy">{t("review.given")}</h2>
        {given.length === 0 ? <p className="mt-2 text-slate-500">{t("review.noneGiven")}</p> : (
          <ul className="mt-3 space-y-3">
            {given.map(({ r, name, avatar, jobTitle }) => (
              <li key={r.id} className="card p-4">
                <div className="flex items-center gap-3"><Avatar name={name} src={avatar} size={40} /><div className="flex-1"><Link href={`/workers/${r.workerId}`} className="font-bold text-navy hover:underline">{name}</Link><p className="text-sm text-slate-500">{jobTitle} · {timeAgo(r.createdAt, t)}</p></div><Stars value={r.rating} size={20} /></div>
                {r.comment && <p className="mt-2 text-slate-700">&ldquo;{r.comment}&rdquo;</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
