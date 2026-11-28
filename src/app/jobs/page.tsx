import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { EXPERIENCE, JOB_TYPES, SALARY_BUCKETS, SORTS } from "@/lib/constants";
import { savedJobIds, searchJobs } from "@/lib/queries";
import { getActiveCategories, getLocations, getProfileLocation } from "@/lib/refdata";
import { tx } from "@/lib/format";
import JobCard from "@/components/JobCard";
import { Empty } from "@/components/ui";

export const dynamic = "force-dynamic";
type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || "";

export default async function JobsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const t = await getT();
  const user = await getCurrentUser();
  const [cats, locs, profileLoc] = await Promise.all([getActiveCategories(), getLocations(), getProfileLocation(user?.id)]);
  const academic = ["none", "required"].includes(one(sp.academic)) ? one(sp.academic) : "all";
  const sort = (SORTS as readonly string[]).includes(one(sp.sort)) ? one(sp.sort) : "recent";
  const page = Math.max(1, Number(one(sp.page)) || 1);
  const f = {
    q: one(sp.q),
    location: one(sp.location),
    type: one(sp.type),
    category: one(sp.category),
    salary: one(sp.salary),
    exp: one(sp.exp),
    urgent: one(sp.urgent) === "1",
    verified: one(sp.verified) === "1",
    today: one(sp.today) === "1",
    immediate: one(sp.immediate) === "1",
    hideFilled: one(sp.hideFilled) === "1",
    academic,
    sort,
    near: one(sp.location) || profileLoc || undefined,
    page,
  };
  const [{ rows, hasMore }, saved] = await Promise.all([searchJobs(f), savedJobIds(user?.id)]);

  const qs = (over: Record<string, string>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...Object.fromEntries(Object.entries(sp).map(([k, v]) => [k, one(v)])), ...over })) if (v) p.set(k, v);
    return `/jobs?${p.toString()}`;
  };
  const activeCat = cats.find((c) => c.slug === f.category);
  const moreOpen = f.urgent || f.verified || f.today || f.immediate || f.hideFilled || f.exp || f.salary;

  return (
    <div className="container-x py-6 sm:py-8">
      <h1 className="h1">{activeCat ? `${activeCat.icon} ${tx(t, "cat." + activeCat.slug, activeCat.name)}` : t("nav.findJobs")}</h1>
      <p className="mt-1 text-slate-600">{t("jobs.sub")}</p>

      {/* Academic filter — prominent */}
      <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label={t("acad.filter.title")}>
        {[
          ["all", t("acad.filter.all"), "🗂️"],
          ["none", t("acad.filter.none"), "✅"],
          ["required", t("acad.filter.required"), "🎓"],
        ].map(([v, label, icon]) => (
          <Link key={v} href={qs({ academic: v === "all" ? "" : v, page: "" })} aria-current={academic === v} className={`chip min-h-11 text-base ${academic === v ? "chip-on" : ""}`}>
            <span aria-hidden>{icon}</span> {label}
          </Link>
        ))}
      </div>

      <form method="get" className="card mt-4 space-y-3 p-4">
        {academic !== "all" && <input type="hidden" name="academic" value={academic} />}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <label htmlFor="f-q" className="label">{t("search.what")}</label>
            <input id="f-q" name="q" defaultValue={f.q} placeholder={t("search.whatPlaceholder")} className="input" />
          </div>
          <div>
            <label htmlFor="f-loc" className="label">{t("search.where")}</label>
            <input id="f-loc" name="location" list="f-locs" defaultValue={f.location} placeholder={t("search.wherePlaceholder")} className="input" />
            <datalist id="f-locs">{locs.map((l) => <option key={l.id} value={l.name} />)}</datalist>
          </div>
          <div>
            <label htmlFor="f-type" className="label">{t("search.type")}</label>
            <select id="f-type" name="type" defaultValue={f.type} className="input">
              <option value="">{t("search.anyType")}</option>
              {JOB_TYPES.map((j) => <option key={j} value={j}>{t("type." + j)}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="f-cat" className="label">{t("nav.categories")}</label>
            <select id="f-cat" name="category" defaultValue={f.category} className="input">
              <option value="">{t("filter.allCategories")}</option>
              {cats.map((c) => <option key={c.id} value={c.slug}>{tx(t, "cat." + c.slug, c.name)}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="f-sort" className="label">{t("filter.sort")}</label>
            <select id="f-sort" name="sort" defaultValue={sort} className="input">
              {SORTS.map((s) => <option key={s} value={s}>{t("sort." + s)}</option>)}
            </select>
          </div>
        </div>
        <details open={Boolean(moreOpen)} className="group">
          <summary className="cursor-pointer select-none py-1 font-bold text-navy">⚙️ {t("filter.more")}</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="f-sal" className="label">{t("filter.salary")}</label>
              <select id="f-sal" name="salary" defaultValue={f.salary} className="input">
                <option value="">{t("filter.any")}</option>
                {SALARY_BUCKETS.map((s) => <option key={s} value={s}>{t("salary." + s)}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="f-exp" className="label">{t("filter.experience")}</label>
              <select id="f-exp" name="exp" defaultValue={f.exp} className="input">
                <option value="">{t("filter.any")}</option>
                {EXPERIENCE.map((s) => <option key={s} value={s}>{t("exp." + s)}</option>)}
              </select>
            </div>
            <fieldset className="flex flex-wrap gap-2 sm:col-span-2">
              <legend className="label">{t("filter.other")}</legend>
              {[["urgent", "⚡ " + t("filter.urgent")], ["verified", "✔ " + t("filter.verified")], ["today", "🕐 " + t("filter.today")], ["immediate", "🚀 " + t("filter.immediate")], ["hideFilled", "🙈 " + t("filter.hideFilled")]].map(([k, label]) => (
                <label key={k} className="chip has-[:checked]:chip-on">
                  <input type="checkbox" name={k} value="1" defaultChecked={Boolean((f as Record<string, unknown>)[k])} className="h-4 w-4 accent-[#14b866]" />
                  {label}
                </label>
              ))}
            </fieldset>
          </div>
        </details>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-primary">🔍 {t("search.button")}</button>
          <Link href="/jobs" className="btn btn-outline">{t("filter.clear")}</Link>
        </div>
      </form>

      <p className="mt-5 font-semibold text-slate-600" aria-live="polite">
        {t("jobs.results", { n: rows.length + (hasMore ? 1 : 0) + (page - 1) * 24 })}{hasMore ? "+" : ""}
        {sort === "closest" && f.near && <span className="ml-2 text-sm font-normal">📍 {t("jobs.nearTo", { place: f.near })}</span>}
      </p>

      {rows.length === 0 ? (
        <div className="mt-4">
          <Empty icon="🔎" title={t("jobs.empty")}>
            <p>{t("jobs.emptyHint")}</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <Link href="/jobs" className="btn btn-outline btn-sm">{t("filter.clear")}</Link>
              <Link href="/post-job" className="btn btn-primary btn-sm">{t("cta.postJob")}</Link>
            </div>
          </Empty>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {rows.map((j) => (
            <JobCard key={j.id} job={j} saved={saved.has(j.id)} loggedIn={Boolean(user)} />
          ))}
        </div>
      )}

      {(page > 1 || hasMore) && (
        <div className="mt-8 flex justify-center gap-3">
          {page > 1 && <Link href={qs({ page: String(page - 1) })} className="btn btn-outline">← {t("common.prev")}</Link>}
          {hasMore && <Link href={qs({ page: String(page + 1) })} className="btn btn-primary">{t("common.next")} →</Link>}
        </div>
      )}
    </div>
  );
}
