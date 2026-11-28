import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { fmtDate, payText, timeAgo, tx } from "@/lib/format";
import { getJob, hasApplied, savedJobIds } from "@/lib/queries";
import { AcademicBadge, SaveJobButton, StatusBadge } from "@/components/JobCard";
import { Alert, Avatar, VerifiedBadge } from "@/components/ui";
import Gallery from "@/components/Gallery";
import ApplyBox from "@/components/ApplyBox";
import ChatButton from "@/components/ChatButton";
import ReportButton from "@/components/ReportButton";
import ContactCard from "@/components/ContactCard";
import { JobOwnerActions, TranslateButton, ViewTracker } from "@/components/JobClient";

export const dynamic = "force-dynamic";

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const data = await getJob(id);
  if (!data) notFound();
  const t = await getT();
  const user = await getCurrentUser();
  const { job, employer, employerUser, applicantCount, photos } = data;
  const isOwner = user?.id === job.employerId;
  const isAdmin = user?.role === "admin";
  if (job.moderation !== "approved" && !isOwner && !isAdmin) notFound();

  const active = job.status === "open" || job.status === "urgent";
  const applied = user ? await hasApplied(user.id, job.id) : null;
  const saved = await savedJobIds(user?.id);
  const [prof] = user ? await db.select({ skills: profiles.skills }).from(profiles).where(eq(profiles.userId, user.id)).limit(1) : [];
  const employerName = data.employerName;
  const catName = data.categorySlug ? tx(t, "cat." + data.categorySlug, data.categoryName ?? "") : "";
  const byGigs = job.applyMethod === "gigs" || job.applyMethod === "chat";
  const facts: [string, string, string | null | undefined][] = [
    ["📂", t("job.category"), catName],
    ["🕐", t("job.type"), t("type." + job.jobType)],
    ["👥", t("job.workersNeeded"), String(job.workersNeeded)],
    ["🧰", t("job.experience"), t("exp." + job.experienceLevel)],
    ["⏰", t("job.workingHours"), job.workingHours],
    ["📅", t("job.startDate"), job.immediateStart && !job.startDate ? t("job.immediate") : `${fmtDate(job.startDate)}${job.startTime ? ", " + job.startTime : ""}`],
    ["⏱", t("job.duration"), job.duration],
    ["⌛", t("job.deadline"), job.deadline ? fmtDate(job.deadline) : null],
    ["💳", t("job.paymentMethod"), t("paymethod." + job.paymentMethod)],
    ["🗣", t("job.languages"), job.languages],
  ];

  return (
    <div className="container-x py-6 sm:py-8">
      <ViewTracker jobId={job.id} />
      <Link href="/jobs" className="text-sm font-semibold text-leaf-dark hover:underline">← {t("nav.findJobs")}</Link>

      <div className="mt-3 grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          {job.status === "filled" && <Alert kind="warn">✅ {t("job.filledBanner")}</Alert>}
          {(job.status === "closed" || job.status === "expired") && <Alert kind="warn">⛔ {t("job.closedBanner")}</Alert>}
          {job.moderation !== "approved" && (isOwner || isAdmin) && <Alert kind="error">🚩 {t("job.moderationBanner", { state: job.moderation })}</Alert>}

          <Gallery photos={photos.map((p) => p.url)} title={job.title} />

          <section className="card p-5 sm:p-7">
            <div className="flex flex-wrap items-center gap-1.5">
              <StatusBadge status={job.status} />
              {(employerUser.businessVerified || employerUser.identityVerified) && <VerifiedBadge label={t("trust.verified")} />}
              {job.isQuickGig && <span className="badge bg-amber-100 text-amber-800">⚡ {t("nav.quickGigs")}</span>}
              <span className="ml-auto text-sm text-slate-500">{timeAgo(job.createdAt, t)}</span>
            </div>
            <h1 className="mt-3 text-2xl font-black leading-tight text-navy sm:text-3xl">{job.title}</h1>
            <Link href={`/employers/${employerUser.id}`} className="mt-2 inline-flex items-center gap-2 font-semibold text-slate-700 hover:underline">
              <Avatar name={employerName} src={employerUser.avatarUrl} size={32} /> {employerName}
            </Link>
            <ul className="mt-4 space-y-1.5 text-lg">
              <li>📍 {job.location}{job.exactLocation ? ` — ${job.exactLocation}` : ""}</li>
              <li className="font-extrabold text-leaf-dark">💰 {payText(job, t)}</li>
            </ul>
            <div className="mt-4 flex flex-wrap gap-2">
              <AcademicBadge requirement={job.academicRequirement} level={job.qualificationLevel} />
              <span className="badge bg-mist text-slate-700">👥 {t("applicants", { n: applicantCount })}</span>
              {employerUser.phoneVerified && <span className="badge bg-blue-50 text-blue-800">📱 {t("trust.phoneVerified")}</span>}
              {employerUser.identityVerified && <span className="badge bg-blue-50 text-blue-800">🪪 {t("trust.identityVerified")}</span>}
              {employerUser.businessVerified && <span className="badge bg-blue-50 text-blue-800">🏢 {t("trust.businessVerified")}</span>}
            </div>
          </section>

          <section className="card p-5 sm:p-7">
            <h2 className="text-xl font-extrabold text-navy">{t("job.about")}</h2>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              {facts.filter((f) => f[2]).map(([icon, label, v]) => (
                <div key={label} className="flex gap-3 rounded-2xl bg-mist p-3">
                  <span aria-hidden className="text-xl">{icon}</span>
                  <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt><dd className="font-semibold text-navy">{v}</dd></div>
                </div>
              ))}
            </dl>
          </section>

          <section className="card p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-extrabold text-navy">{t("job.description")}</h2>
              <TranslateButton text={job.description} />
            </div>
            <p className="mt-3 whitespace-pre-line text-lg text-slate-800">{job.description}</p>
            {job.responsibilities && (<><h3 className="mt-5 font-bold text-navy">{t("job.responsibilities")}</h3><p className="mt-1 whitespace-pre-line text-slate-800">{job.responsibilities}</p></>)}
            {job.skills.length > 0 && (
              <>
                <h3 className="mt-5 font-bold text-navy">{t("job.skills")}</h3>
                <div className="mt-2 flex flex-wrap gap-2">{job.skills.map((s) => <span key={s} className="chip cursor-default">{s}</span>)}</div>
              </>
            )}
            {job.benefits && (<><h3 className="mt-5 font-bold text-navy">🎁 {t("job.benefits")}</h3><p className="mt-1 text-slate-800">{job.benefits}</p></>)}
            {job.otherRequirements && (<><h3 className="mt-5 font-bold text-navy">{t("job.otherRequirements")}</h3><p className="mt-1 text-slate-800">{job.otherRequirements}</p></>)}
            {job.safetyInfo && <div className="mt-5"><Alert kind="warn">🦺 {t("job.safety")}: {job.safetyInfo}</Alert></div>}
          </section>

          <section className="card p-5 sm:p-7">
            <h2 className="text-xl font-extrabold text-navy">🎓 {t("job.academic")}</h2>
            <div className="mt-3"><AcademicBadge requirement={job.academicRequirement} level={job.qualificationLevel} /></div>
            {job.academicRequirement === "none" && <p className="mt-2 text-slate-700">{t("job.academicNoneText")}</p>}
            {job.academicRequirement === "optional" && <p className="mt-2 text-slate-700">{t("job.academicOptionalText")}</p>}
            {job.academicRequirement === "required" && (
              <dl className="mt-3 space-y-2 text-slate-800">
                {job.qualificationLevel && <div><dt className="inline font-bold">{t("job.qualLevel")}: </dt><dd className="inline">{t("qual.level." + job.qualificationLevel)}</dd></div>}
                {job.studyField && <div><dt className="inline font-bold">{t("job.studyField")}: </dt><dd className="inline">{job.studyField}</dd></div>}
                {job.requiredCerts && <div><dt className="inline font-bold">{t("job.requiredCerts")}: </dt><dd className="inline">{job.requiredCerts}</dd></div>}
                {job.requiredDocs && <div><dt className="inline font-bold">{t("job.requiredDocs")}: </dt><dd className="inline">{job.requiredDocs}</dd></div>}
              </dl>
            )}
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          {isOwner || isAdmin ? (
            <div className="card space-y-3 p-5">
              <h2 className="text-xl font-extrabold text-navy">{t("job.ownerTools")}</h2>
              <p className="text-2xl font-black text-navy">{t("job.applicantsLabel")}: {applicantCount}</p>
              <p className="text-sm text-slate-600">👁 {t("job.views", { n: job.views })}</p>
              <Link href={`/dashboard/employer/applications?job=${job.id}`} className="btn btn-primary w-full">👥 {t("job.viewApplicants")}</Link>
              {isOwner && <JobOwnerActions jobId={job.id} status={job.status} redirectOnDelete="/dashboard/employer/jobs" />}
            </div>
          ) : (
            <>
              {applied ? (
                <div className="card space-y-2 p-5" id="apply">
                  <Alert kind="success">✅ {t("apply.already")}</Alert>
                  <p className="font-semibold text-navy">{t("apply.statusLabel")}: {t("appstatus." + applied.status)}</p>
                  <Link href="/dashboard/seeker/applications" className="btn btn-outline btn-sm">{t("dash.applications")}</Link>
                </div>
              ) : active && byGigs ? (
                <ApplyBox jobId={job.id} loggedIn={Boolean(user)} profileSkills={prof?.skills ?? []} jobSkills={job.skills} isOwner={false} />
              ) : active ? (
                <div className="card space-y-2 p-5" id="apply">
                  <h2 className="text-xl font-extrabold text-navy">{t("job.contactToApply")}</h2>
                  <p className="text-sm text-slate-600">{t("job.applyVia." + job.applyMethod)}</p>
                  <ContactCard employer={employer} jobPhone={job.contactPhone || employer?.phone} jobWhatsapp={job.contactWhatsapp || employer?.whatsapp} whatsappText={`Hello, I saw "${job.title}" on GIGS.`} />
                  <p className="rounded-2xl bg-amber-50 p-3 text-sm font-medium text-amber-900">⚠️ {t("warn.noPay")}</p>
                </div>
              ) : (
                <div className="card p-5"><Alert kind="warn">{job.status === "filled" ? t("job.filledBanner") : t("job.closedBanner")}</Alert></div>
              )}
              <div className="flex items-center gap-2">
                <SaveJobButton jobId={job.id} initial={saved.has(job.id)} loggedIn={Boolean(user)} />
                {(job.allowChat || applied) && <ChatButton otherId={job.employerId} jobId={job.id} label={t("chat.contactEmployer")} next={`/jobs/${job.id}`} className="btn btn-navy btn-sm" />}
              </div>
            </>
          )}

          <div className="card space-y-3 p-5">
            <h2 className="text-lg font-extrabold text-navy">{t("job.employer")}</h2>
            <Link href={`/employers/${employerUser.id}`} className="flex items-center gap-3">
              <Avatar name={employerName} src={employerUser.avatarUrl} size={48} />
              <div>
                <p className="font-bold text-navy">{employerName}</p>
                <p className="text-sm text-slate-500">{t("job.memberSince", { y: employerUser.createdAt.getFullYear() })}</p>
              </div>
            </Link>
            {!isOwner && (
              <ContactCard
                employer={employer}
                jobPhone={byGigs ? job.contactPhone : null}
                jobWhatsapp={byGigs ? job.contactWhatsapp : null}
                whatsappText={`Hello, I saw "${job.title}" on GIGS.`}
              />
            )}
          </div>

          <div className="card space-y-2 p-5 text-sm text-slate-600">
            <p className="font-bold text-navy">🛡️ {t("trust.safetyTitle")}</p>
            <p>{t("warn.noPay")}</p>
            {!isOwner && (
              <div className="flex flex-wrap gap-4 pt-1">
                <ReportButton targetType="job" targetId={job.id} label={t("report.job")} />
                <ReportButton targetType="user" targetId={job.employerId} label={t("report.employer")} />
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
