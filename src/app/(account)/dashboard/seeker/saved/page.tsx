import Link from "next/link";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { savedJobs } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { searchJobs } from "@/lib/queries";
import JobCard from "@/components/JobCard";
import { Empty } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function SavedJobsPage() {
  const user = await requireUser("/dashboard/seeker/saved");
  const t = await getT();
  const ids = (await db.select({ id: savedJobs.jobId }).from(savedJobs).where(eq(savedJobs.userId, user.id))).map((r) => r.id);
  const { rows } = await searchJobs({ ids, limit: 60 }, { includeInactive: true });
  return (
    <div>
      <h1 className="h2">♥ {t("dash.saved")}</h1>
      {rows.length === 0 ? (
        <div className="mt-4"><Empty icon="♡" title={t("saved.empty")}><Link href="/jobs" className="btn btn-primary btn-sm mt-2">{t("nav.findJobs")}</Link></Empty></div>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">{rows.map((j) => <JobCard key={j.id} job={j} saved />)}</div>
      )}
    </div>
  );
}
