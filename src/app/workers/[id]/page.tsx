import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { applications, documents, educationRecords, employers, jobs, profiles, reviews, savedWorkers, users, workExperience } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { monthYear, prettyPhone, socialUrl, timeAgo, whatsappUrl } from "@/lib/format";
import { notify } from "@/lib/notify";
import { ratingSummary } from "@/lib/queries";
import { SOCIAL_FIELDS } from "@/lib/constants";
import ChatButton from "@/components/ChatButton";
import ReportButton from "@/components/ReportButton";
import { SaveWorkerButton } from "@/components/ApplicationClient";
import { Alert, Avatar, Stars } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function WorkerProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [u] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!u || u.status !== "active") notFound();
  const viewer = await getCurrentUser();
  const t = await getT();
  const isSelf = viewer?.id === id;
  const isAdmin = viewer?.role === "admin";
  if (u.mode === "employer" && !isSelf) redirect(`/employers/${id}`);

  const [p] = await db.select().from(profiles).where(eq(profiles.userId, id)).limit(1);
  const relApps = viewer && !isSelf
    ? await db.select({ id: applications.id, status: applications.status }).from(applications).innerJoin(jobs, eq(jobs.id, applications.jobId)).where(and(eq(applications.applicantId, id), eq(jobs.employerId, viewer.id)))
    : [];
  const related = relApps.length > 0;
  const allowed = isSelf || isAdmin || related || p?.discoverable !== false;

  if (!allowed) {
    return (
      <div className="container-x max-w-xl py-12"><Alert kind="info">🔒 {t("worker.private")}</Alert></div>
    );
  }

  // Employer opening an applicant's profile marks new applications as "viewed".
  const fresh = relApps.filter((a) => a.status === "submitted");
  if (fresh.length) {
    await db.update(applications).set({ status: "viewed" }).where(inArray(applications.id, fresh.map((a) => a.id)));
    for (const a of fresh) {
      const [j] = await db.select({ title: jobs.title }).from(applications).innerJoin(jobs, eq(jobs.id, applications.jobId)).where(eq(applications.id, a.id)).limit(1);
      await notify(id, "app_viewed", { job: j?.title ?? "" }, "/dashboard/seeker/applications");
    }
  }

  const rating = await ratingSummary(id);
  const work = await db
    .select({
      app: applications,
      job: jobs,
      employerName: sql<string>`coalesce(${employers.businessName}, ${users.name})`,
      verified: sql<boolean>`(${users.businessVerified} or ${users.identityVerified})`,
      rating: reviews.rating,
      comment: reviews.comment,
    })
    .from(applications)
    .innerJoin(jobs, eq(jobs.id, applications.jobId))
    .innerJoin(users, eq(users.id, jobs.employerId))
    .leftJoin(employers, eq(employers.userId, jobs.employerId))
    .leftJoin(reviews, and(eq(reviews.applicationId, applications.id), eq(reviews.hidden, false)))
    .where(and(eq(applications.applicantId, id), eq(applications.completed, true)))
    .orderBy(desc(applications.completedAt))
    .limit(10);
  const revs = await db
    .select({ r: reviews, name: sql<string>`coalesce(${employers.businessName}, ${users.name})`, avatar: users.avatarUrl, jobTitle: jobs.title })
    .from(reviews)
    .innerJoin(users, eq(users.id, reviews.employerId))
    .leftJoin(employers, eq(employers.userId, reviews.employerId))
    .leftJoin(jobs, eq(jobs.id, reviews.jobId))
    .where(and(eq(reviews.workerId, id), eq(reviews.hidden, false)))
    .orderBy(desc(reviews.createdAt))
    .limit(8);
  const manual = await db.select().from(workExperience).where(eq(workExperience.userId, id));
  const showEdu = isSelf || isAdmin || p?.educationVisible !== false;
  const edu = showEdu ? await db.select().from(educationRecords).where(eq(educationRecords.userId, id)) : [];
  const docs = showEdu && (isSelf || isAdmin || related) ? await db.select().from(documents).where(eq(documents.userId, id)) : [];
  const isEmployerViewer = viewer && ["employer", "both"].includes(viewer.mode);
  const saved = viewer && isEmployerViewer && !isSelf ? (await db.select({ id: savedWorkers.id }).from(savedWorkers).where(and(eq(savedWorkers.employerId, viewer.id), eq(savedWorkers.workerId, id))).limit(1)).length > 0 : false;
  const showPhone = isSelf || isAdmin || p?.showPhone;
  const wa = showPhone ? whatsappUrl(p?.whatsapp || u.phone, `Hello ${u.name}, I found your profile on GIGS.`) : null;
  const socials = SOCIAL_FIELDS.map((k) => [k, p?.socials?.[k]] as const).filter(([, v]) => v);

  return (
    <div className="container-x max-w-4xl space-y-5 py-6 sm:py-8">
      <section className="card flex flex-col gap-5 p-5 sm:flex-row sm:p-7">
        <Avatar name={u.name} src={u.avatarUrl} size={112} />
        <div className="min-w-0 flex-1 space-y-2">
          <h1 className="text-2xl font-black text-navy sm:text-3xl">{u.name}</h1>
          {p?.location && <p className="text-lg text-slate-700">📍 {p.location}</p>}
          <div className="flex flex-wrap gap-2">
            {u.phoneVerified && <span className="badge bg-blue-50 text-blue-800">📱 {t("trust.phoneVerified")}</span>}
            {u.identityVerified && <span className="badge bg-blue-50 text-blue-800">🪪 {t("trust.identityVerified")}</span>}
            {(p?.availability ?? []).map((a) => <span key={a} className="badge bg-leaf-soft text-leaf-dark">{t("avail." + a)}</span>)}
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {rating.count > 0 ? (
              <p className="flex items-center gap-2"><span className="text-3xl font-black text-navy">{rating.avg.toFixed(1)}<span className="text-lg text-slate-500">/5</span></span><span><Stars value={rating.avg} size={22} /><span className="block text-sm text-slate-600">{t("worker.basedOn", { n: rating.count })}</span></span></p>
            ) : <p className="text-sm font-semibold text-slate-600">🌱 {t("worker.newWorker")}</p>}
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            {isSelf ? <Link href="/profile" className="btn btn-primary btn-sm">✏️ {t("profile.edit")}</Link> : (
              <>
                <ChatButton otherId={id} next={`/workers/${id}`} />
                {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-sm bg-[#25D366] text-white">💬 {t("contact.whatsapp")}</a>}
                {showPhone && u.phone && <a href={`tel:${u.phone}`} className="btn btn-outline btn-sm">📞 {prettyPhone(u.phone)}</a>}
                {isEmployerViewer && <SaveWorkerButton workerId={id} initial={saved} />}
              </>
            )}
          </div>
        </div>
      </section>

      {p?.bio && <section className="card p-5 sm:p-6"><h2 className="text-lg font-extrabold text-navy">{t("profile.bio")}</h2><p className="mt-2 whitespace-pre-line text-lg text-slate-800">{p.bio}</p></section>}

      {(p?.skills?.length ?? 0) > 0 && (
        <section className="card p-5 sm:p-6"><h2 className="text-lg font-extrabold text-navy">{t("profile.skills")}</h2>
          <div className="mt-3 flex flex-wrap gap-2">{p!.skills.map((s) => <span key={s} className="chip cursor-default chip-on">{s}</span>)}</div></section>
      )}

      <section className="card p-5 sm:p-6">
        <h2 className="text-lg font-extrabold text-navy">🏁 {t("worker.recentWork")}</h2>
        {work.length === 0 ? <p className="mt-2 rounded-2xl bg-mist p-4 text-slate-700">🌱 {t("worker.noWork")}</p> : (
          <ul className="mt-3 space-y-3">
            {work.map((w) => (
              <li key={w.app.id} className="rounded-2xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center gap-2"><h3 className="font-extrabold text-navy">{w.job.title}</h3><span className="badge bg-leaf-soft text-leaf-dark">✔ {t("worker.verifiedGig")}</span></div>
                <p className="text-sm text-slate-700">{t("worker.employer")}: {w.verified ? w.employerName : w.employerName}</p>
                <p className="text-sm text-slate-700">📍 {w.job.location} · {t("worker.completed")}: {monthYear(w.app.completedAt)}{w.job.duration ? ` · ⏱ ${w.job.duration}` : ""}</p>
                {w.rating && <p className="mt-1"><Stars value={w.rating} size={18} /></p>}
                {w.comment && <p className="mt-1 text-sm italic text-slate-600">&ldquo;{w.comment}&rdquo;</p>}
              </li>
            ))}
          </ul>
        )}
        {manual.length > 0 && (
          <>
            <h3 className="mt-5 font-bold text-navy">📝 {t("worker.addedExperience")}</h3>
            <p className="text-xs text-slate-500">{t("worker.notVerified")}</p>
            <ul className="mt-2 space-y-2">
              {manual.map((m) => (
                <li key={m.id} className="rounded-2xl bg-mist p-3"><p className="font-bold text-navy">{m.title}{m.employerName ? ` — ${m.employerName}` : ""}</p><p className="text-sm text-slate-600">{[m.location, m.period].filter(Boolean).join(" · ")}</p>{m.description && <p className="text-sm text-slate-700">{m.description}</p>}</li>
              ))}
            </ul>
          </>
        )}
      </section>

      {rating.count > 0 && (
        <section className="card p-5 sm:p-6">
          <h2 className="text-lg font-extrabold text-navy">⭐ {t("worker.ratings")}</h2>
          <div className="mt-3 grid gap-5 sm:grid-cols-2">
            <ul className="space-y-1.5">
              {[5, 4, 3, 2, 1].map((s) => (
                <li key={s} className="flex items-center gap-2 text-sm"><span className="w-6 font-semibold">{s}★</span><span className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200"><span className="block h-full bg-amber-400" style={{ width: `${rating.count ? (rating.breakdown[s] / rating.count) * 100 : 0}%` }} /></span><span className="w-6 text-right text-slate-600">{rating.breakdown[s]}</span></li>
              ))}
            </ul>
            <ul className="space-y-1.5 text-sm">
              {(["reliability", "punctuality", "quality", "communication"] as const).map((k) => (
                <li key={k} className="flex items-center justify-between"><span className="font-semibold text-navy">{t("review." + k)}</span><span><Stars value={rating[k]} /> <span className="text-slate-600">{rating[k].toFixed(1)}</span></span></li>
              ))}
            </ul>
          </div>
          <h3 className="mt-5 font-bold text-navy">{t("worker.feedback")}</h3>
          <ul className="mt-2 space-y-3">
            {revs.map(({ r, name, avatar, jobTitle }) => (
              <li key={r.id} className="rounded-2xl border border-slate-200 p-4">
                <div className="flex items-center gap-3"><Avatar name={name} src={avatar} size={36} /><div className="flex-1"><p className="font-bold text-navy">{name}</p><p className="text-xs text-slate-500">{jobTitle} · {timeAgo(r.createdAt, t)}</p></div><Stars value={r.rating} size={18} /></div>
                {r.comment && <p className="mt-2 text-slate-800">&ldquo;{r.comment}&rdquo;</p>}
                {viewer && !isSelf && <div className="mt-2"><ReportButton targetType="review" targetId={r.id} label={t("report.review")} /></div>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {showEdu && (p?.educationLevel || edu.length > 0 || docs.length > 0) && (
        <section className="card p-5 sm:p-6">
          <h2 className="text-lg font-extrabold text-navy">🎓 {t("profile.education")}</h2>
          {p?.educationLevel && <p className="mt-2 font-semibold text-slate-800">{t("edu." + p.educationLevel)}</p>}
          {!p?.educationVisible && (isSelf || isAdmin) && <p className="text-xs text-amber-700">🙈 {t("worker.educationHidden")}</p>}
          <ul className="mt-2 space-y-2">
            {edu.map((e) => <li key={e.id} className="rounded-2xl bg-mist p-3"><p className="font-bold text-navy">{t("edu." + e.level)}{e.qualification ? ` — ${e.qualification}` : ""}</p><p className="text-sm text-slate-600">{[e.institution, e.field, e.yearCompleted].filter(Boolean).join(" · ")}</p></li>)}
          </ul>
          {docs.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{docs.map((d) => <a key={d.id} className="chip" href={`/api/files/${d.fileId}`} target="_blank" rel="noopener noreferrer">📄 {d.title}</a>)}</div>}
        </section>
      )}

      {(socials.length > 0 && showPhone) && (
        <section className="card p-5 sm:p-6"><div className="flex flex-wrap gap-2">{socials.map(([k, v]) => <a key={k} href={socialUrl(k, v!)} className="chip" target="_blank" rel="noopener noreferrer nofollow">{t("social." + k)}</a>)}</div></section>
      )}

      {!isSelf && viewer && <div className="flex justify-center"><ReportButton targetType="user" targetId={id} label={t("report.applicant")} /></div>}
    </div>
  );
}
