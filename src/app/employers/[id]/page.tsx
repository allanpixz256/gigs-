import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { employers, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { savedJobIds, searchJobs } from "@/lib/queries";
import ChatButton from "@/components/ChatButton";
import ContactCard from "@/components/ContactCard";
import JobCard from "@/components/JobCard";
import ReportButton from "@/components/ReportButton";
import { Avatar, Empty } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function EmployerPublicPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [u] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!u || u.status !== "active") notFound();
  const [e] = await db.select().from(employers).where(eq(employers.userId, id)).limit(1);
  const viewer = await getCurrentUser();
  const t = await getT();
  const name = e?.businessName || u.name;
  const { rows } = await searchJobs({ employerId: id, limit: 12 });
  const saved = await savedJobIds(viewer?.id);
  const self = viewer?.id === id;
  return (
    <div className="container-x max-w-5xl space-y-6 py-6 sm:py-8">
      <section className="card flex flex-col gap-5 p-5 sm:flex-row sm:p-7">
        <Avatar name={name} src={u.avatarUrl} size={96} />
        <div className="min-w-0 flex-1 space-y-2">
          <h1 className="text-2xl font-black text-navy sm:text-3xl">{name}</h1>
          {e?.businessLocation && <p className="text-lg text-slate-700">📍 {e.businessLocation}</p>}
          <div className="flex flex-wrap gap-2">
            {u.phoneVerified && <span className="badge bg-blue-50 text-blue-800">📱 {t("trust.phoneVerified")}</span>}
            {u.identityVerified && <span className="badge bg-blue-50 text-blue-800">🪪 {t("trust.identityVerified")}</span>}
            {u.businessVerified && <span className="badge bg-blue-50 text-blue-800">🏢 {t("trust.businessVerified")}</span>}
          </div>
          {e?.description && <p className="text-slate-800">{e.description}</p>}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {self ? <Link href="/profile/employer" className="btn btn-primary btn-sm">✏️ {t("profile.edit")}</Link> : <ChatButton otherId={id} next={`/employers/${id}`} />}
            {!self && viewer && <ReportButton targetType="user" targetId={id} label={t("report.employer")} />}
          </div>
        </div>
        <div className="sm:w-72"><ContactCard employer={e ?? null} /></div>
      </section>
      <section>
        <h2 className="h2">{t("employer.openJobs")}</h2>
        {rows.length === 0 ? <div className="mt-3"><Empty icon="💼" title={t("employer.noJobs")} /></div> : (
          <div className="mt-4 grid gap-4 md:grid-cols-2">{rows.map((j) => <JobCard key={j.id} job={j} saved={saved.has(j.id)} loggedIn={Boolean(viewer)} />)}</div>
        )}
      </section>
    </div>
  );
}
