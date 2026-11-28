import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { savedJobIds, searchJobs } from "@/lib/queries";
import { getProfileLocation } from "@/lib/refdata";
import JobCard from "@/components/JobCard";
import { Empty } from "@/components/ui";

export const dynamic = "force-dynamic";
type SP = Record<string, string | string[] | undefined>;

export default async function QuickGigsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const when = (Array.isArray(sp.when) ? sp.when[0] : sp.when) ?? "";
  const t = await getT();
  const user = await getCurrentUser();
  const near = await getProfileLocation(user?.id);
  const filters: { key: string; label: string }[] = [
    { key: "", label: t("quick.all") },
    { key: "today", label: t("quick.today") },
    { key: "tomorrow", label: t("quick.tomorrow") },
    { key: "weekend", label: t("quick.weekend") },
    { key: "nearby", label: t("quick.nearby") },
    { key: "pay", label: t("quick.highest") },
  ];
  const { rows } = await searchJobs({
    quick: true,
    hideFilled: false,
    when: ["today", "tomorrow", "weekend"].includes(when) ? when : undefined,
    sort: when === "nearby" ? "closest" : when === "pay" ? "pay" : "urgent",
    near: near ?? "Kampala",
    limit: 36,
  });
  const saved = await savedJobIds(user?.id);
  return (
    <div className="container-x py-6 sm:py-8">
      <div className="rounded-[2rem] bg-gradient-to-r from-navy to-navy-700 p-6 text-white sm:p-10">
        <h1 className="text-3xl font-black sm:text-4xl">⚡ {t("nav.quickGigs")}</h1>
        <p className="mt-2 max-w-2xl text-lg text-white/85">{t("quick.intro")}</p>
        <Link href="/hire-quickly" className="btn btn-primary mt-5 text-lg">⚡ {t("cta.hireQuick")}</Link>
      </div>
      <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter">
        {filters.map((f) => (
          <Link key={f.key} href={f.key ? `/quick-gigs?when=${f.key}` : "/quick-gigs"} className={`chip shrink-0 text-base ${when === f.key ? "chip-on" : ""}`} aria-current={when === f.key}>
            {f.label}
          </Link>
        ))}
      </div>
      {when === "nearby" && <p className="mt-2 text-sm text-slate-600">📍 {t("jobs.nearTo", { place: near ?? "Kampala" })}</p>}
      {rows.length === 0 ? (
        <div className="mt-6">
          <Empty icon="⚡" title={t("quick.empty")}>
            <Link href="/hire-quickly" className="btn btn-primary btn-sm mt-2">{t("cta.hireQuick")}</Link>
          </Empty>
        </div>
      ) : (
        <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {rows.map((j) => (
            <JobCard key={j.id} job={j} quick saved={saved.has(j.id)} loggedIn={Boolean(user)} />
          ))}
        </div>
      )}
    </div>
  );
}
