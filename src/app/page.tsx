import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { categoryCounts, savedJobIds, searchJobs } from "@/lib/queries";
import { getProfileLocation } from "@/lib/refdata";
import { tx } from "@/lib/format";
import JobCard from "@/components/JobCard";
import SearchForm from "@/components/SearchForm";
import { Empty } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const t = await getT();
  const user = await getCurrentUser();
  const near = await getProfileLocation(user?.id);
  const [popular, quick, cats, saved] = await Promise.all([
    searchJobs({ limit: 6, sort: near ? "closest" : "recent", near: near ?? undefined, hideFilled: true }),
    searchJobs({ limit: 3, quick: true, sort: "urgent", hideFilled: true }),
    categoryCounts(),
    savedJobIds(user?.id),
  ]);

  const seekerSteps = ["how.s1", "how.s2", "how.s3", "how.s4"];
  const employerSteps = ["how.e1", "how.e2", "how.e3", "how.e4"];
  const why = [
    ["🎓", "why.1"], ["🔍", "why.2"], ["📍", "why.3"], ["🆓", "why.4"],
    ["🧰", "why.5"], ["✅", "why.6"], ["⚡", "why.7"], ["📱", "why.8"],
  ];
  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-br from-navy via-navy-800 to-navy-700 text-white">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-leaf/20 blur-3xl" />
        <div className="container-x relative grid items-center gap-8 py-10 sm:py-14 lg:grid-cols-[1.05fr_0.95fr] lg:py-16">
          <div>
            <p className="inline-block rounded-full bg-white/10 px-4 py-1.5 text-sm font-semibold text-leaf">🇺🇬 Work. Earn. Connect.</p>
            <h1 className="mt-4 text-4xl font-black leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">{t("hero.title")}</h1>
            <p className="mt-4 max-w-xl text-lg text-white/85">{t("hero.subtitle")}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/jobs" className="btn btn-primary text-lg">🔍 {t("cta.findJob")}</Link>
              <Link href="/post-job" className="btn bg-white text-lg text-navy hover:bg-mist">📝 {t("cta.postJob")}</Link>
            </div>
            <Link href="/hire-quickly" className="mt-4 inline-flex items-center gap-2 rounded-full border-2 border-white/30 px-5 py-2.5 font-semibold hover:bg-white/10">
              ⚡ {t("cta.hireQuick")}
            </Link>
          </div>
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/hero-workers.png" alt="Ugandan workers: chef, builder, rider, cleaner and shop attendant" className="aspect-[4/3] w-full rounded-[2rem] border-4 border-white/20 object-cover shadow-2xl" fetchPriority="high" />
            <div className="absolute -bottom-4 left-4 rounded-2xl bg-white px-4 py-2.5 text-navy shadow-xl">
              <p className="text-xs font-semibold text-slate-500">{t("hero.badge")}</p>
              <p className="text-lg font-black">{popular.rows.length ? `${cats.reduce((a, c) => a + c.count, 0)}+ ${t("hero.jobsOpen")}` : t("hero.jobsOpen")}</p>
            </div>
          </div>
        </div>
        <div className="container-x relative pb-10">
          <SearchForm id="hero" />
        </div>
      </section>

      {/* QUALIFICATIONS MESSAGE */}
      <section className="container-x mt-12">
        <div className="grid gap-6 rounded-[2rem] bg-leaf-soft p-6 sm:p-10 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <div>
            <h2 className="h2">{t("qual.title")}</h2>
            <p className="mt-3 text-lg text-slate-700">{t("qual.text")}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/jobs?academic=none" className="btn btn-primary">✅ {t("acad.filter.none")}</Link>
              <Link href="/jobs?academic=required" className="btn btn-navy">🎓 {t("acad.filter.required")}</Link>
            </div>
          </div>
          <ul className="grid grid-cols-2 gap-3 text-center font-bold text-navy">
            {[["🎓", "qual.chip.degree"], ["📜", "qual.chip.cert"], ["🛠️", "qual.chip.skills"], ["🌱", "qual.chip.none"]].map(([i, k]) => (
              <li key={k} className="rounded-2xl bg-white p-4 shadow-sm">
                <span className="text-3xl" aria-hidden>{i}</span>
                <p className="mt-1 text-sm">{t(k)}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* POPULAR JOBS */}
      <section className="container-x mt-14">
        <div className="mb-5 flex items-end justify-between gap-3">
          <div>
            <h2 className="h2">{near ? `${t("sec.popular")} in ${near}` : t("sec.popular")}</h2>
            {near && (
              <Link href="/profile" className="mt-1 inline-block text-sm font-semibold text-leaf-dark hover:underline">
                {t("common.changeLocation")}
              </Link>
            )}
          </div>
          <Link href="/jobs" className="shrink-0 font-bold text-leaf-dark hover:underline">{t("common.seeAll")} →</Link>
        </div>
        {popular.rows.length === 0 ? (
          <div className="mt-4">
            <Empty icon="🔎" title={t("home.noJobs")}>
              <Link href="/post-job" className="btn btn-primary btn-sm mt-2">{t("cta.postJob")}</Link>
            </Empty>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {popular.rows.map((j) => (
              <JobCard key={j.id} job={j} saved={saved.has(j.id)} loggedIn={Boolean(user)} />
            ))}
          </div>
        )}
      </section>

      {/* QUICK GIGS */}
      <section className="mt-14 bg-navy py-12 text-white">
        <div className="container-x">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-extrabold sm:text-3xl">⚡ {t("sec.quick")}</h2>
              <p className="mt-1 text-white/80">{t("quick.sub")}</p>
            </div>
            <div className="flex gap-2">
              <Link href="/hire-quickly" className="btn btn-primary btn-sm">{t("cta.hireQuick")}</Link>
              <Link href="/quick-gigs" className="btn btn-sm border-2 border-white/30 text-white hover:bg-white/10">{t("common.seeAll")} →</Link>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {quick.rows.map((j) => (
              <JobCard key={j.id} job={j} quick saved={saved.has(j.id)} loggedIn={Boolean(user)} />
            ))}
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="container-x mt-14">
        <div className="mb-5 flex items-end justify-between">
          <h2 className="h2">{t("sec.browse")}</h2>
          <Link href="/categories" className="font-bold text-leaf-dark hover:underline">{t("common.seeAll")} →</Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {cats.filter((c) => c.active).map((c) => (
            <Link key={c.id} href={`/jobs?category=${c.slug}`} className="card flex flex-col gap-1 p-4 transition hover:-translate-y-0.5 hover:border-leaf hover:shadow-md">
              <span className="text-3xl" aria-hidden>{c.icon}</span>
              <span className="font-bold leading-tight text-navy">{tx(t, "cat." + c.slug, c.name)}</span>
              <span className="text-sm font-semibold text-leaf-dark">{t("cat.count", { n: c.count })}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="container-x mt-14 scroll-mt-20">
        <h2 className="h2 text-center">{t("sec.how")}</h2>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {[
            { title: t("how.seekers"), steps: seekerSteps, cta: { href: "/signup", label: t("cta.findWork") }, bg: "bg-mist" },
            { title: t("how.employers"), steps: employerSteps, cta: { href: "/post-job", label: t("cta.postJob") }, bg: "bg-leaf-soft" },
          ].map((col) => (
            <div key={col.title} className={`rounded-[2rem] p-6 sm:p-8 ${col.bg}`}>
              <h3 className="text-xl font-extrabold text-navy">{col.title}</h3>
              <ol className="mt-4 space-y-4">
                {col.steps.map((s, i) => (
                  <li key={s} className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy font-black text-white">{i + 1}</span>
                    <span className="pt-1 text-lg font-semibold text-ink">{t(s)}</span>
                  </li>
                ))}
              </ol>
              <Link href={col.cta.href} className="btn btn-navy mt-6">{col.cta.label}</Link>
            </div>
          ))}
        </div>
      </section>

      {/* WHY */}
      <section className="container-x mt-14">
        <h2 className="h2 text-center">{t("sec.why")}</h2>
        <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {why.map(([icon, k]) => (
            <li key={k} className="card p-4 text-center">
              <span className="text-3xl" aria-hidden>{icon}</span>
              <p className="mt-2 font-bold text-navy">{t(k)}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* FINAL CTA */}
      <section className="container-x mt-14">
        <div className="rounded-[2rem] bg-gradient-to-r from-navy to-navy-700 p-8 text-center text-white sm:p-12">
          <h2 className="text-3xl font-black sm:text-4xl">{t("cta.final.title")}</h2>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/jobs" className="btn btn-primary text-lg">{t("cta.findWork")}</Link>
            <Link href="/post-job" className="btn bg-white text-lg text-navy hover:bg-mist">{t("cta.hireSomeone")}</Link>
          </div>
        </div>
      </section>
    </>
  );
}
