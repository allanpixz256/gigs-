import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { getActiveCategories, getLocations } from "@/lib/refdata";
import JobForm from "@/components/JobForm";

export const dynamic = "force-dynamic";

export default async function PostJobPage() {
  await requireUser("/post-job");
  const t = await getT();
  const [cats, locs] = await Promise.all([getActiveCategories(), getLocations()]);
  return (
    <div className="container-x max-w-3xl py-6 sm:py-8">
      <h1 className="h1">{t("nav.postJob")}</h1>
      <p className="mb-2 mt-1 text-slate-600">{t("post.sub")}</p>
      <Link href="/hire-quickly" className="mb-5 inline-flex items-center gap-2 rounded-full bg-amber-100 px-4 py-2 font-bold text-amber-900 hover:bg-amber-200">⚡ {t("post.tryQuick")}</Link>
      <JobForm categories={cats.map((c) => ({ slug: c.slug, name: c.name }))} locations={locs.map((l) => l.name)} />
    </div>
  );
}
