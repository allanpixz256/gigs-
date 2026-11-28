import { sql } from "drizzle-orm";
import { db } from "@/db";
import { getT } from "@/lib/i18n/server";
import { tx } from "@/lib/format";

export const dynamic = "force-dynamic";

function Bars({ title, data, color = "bg-leaf" }: { title: string; data: { label: string; value: number }[]; color?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <section className="card p-5">
      <h2 className="text-lg font-extrabold text-navy">{title}</h2>
      <div className="mt-4 flex h-40 items-end gap-1" role="img" aria-label={title}>
        {data.map((d) => (
          <div key={d.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${d.label}: ${d.value}`}>
            <span className="text-[10px] font-bold text-slate-600">{d.value || ""}</span>
            <div className={`w-full rounded-t-md ${color}`} style={{ height: `${(d.value / max) * 100}%`, minHeight: d.value ? 4 : 1 }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-1">{data.map((d, i) => <span key={d.label} className="flex-1 truncate text-center text-[9px] text-slate-500">{i % 2 === 0 ? d.label : ""}</span>)}</div>
    </section>
  );
}

function HBars({ title, data }: { title: string; data: { label: string; value: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <section className="card p-5">
      <h2 className="text-lg font-extrabold text-navy">{title}</h2>
      <ul className="mt-3 space-y-2">
        {data.map((d) => (
          <li key={d.label} className="text-sm"><div className="flex justify-between font-semibold text-navy"><span>{d.label}</span><span>{d.value}</span></div><div className="mt-0.5 h-2.5 rounded-full bg-slate-200"><div className="h-full rounded-full bg-navy" style={{ width: `${(d.value / max) * 100}%` }} /></div></li>
        ))}
      </ul>
    </section>
  );
}

async function series(table: string, col = "created_at", extra = "") {
  const r = await db.execute(sql.raw(`select to_char(d, 'DD Mon') as label, (select count(*)::int from ${table} x where x.${col}::date = d::date ${extra}) as value from generate_series(current_date - 13, current_date, interval '1 day') d order by d`));
  return r.rows as { label: string; value: number }[];
}

export default async function AdminStats() {
  const t = await getT();
  const [jobsS, appsS, usersS, filledS] = await Promise.all([series("jobs"), series("applications"), series("users", "created_at", "and x.role <> 'admin'"), series("jobs", "filled_at", "and x.status = 'filled'")]);
  const cats = (await db.execute(sql`select c.slug, c.name, count(j.id)::int as value from categories c left join jobs j on j.category_id = c.id group by c.id order by value desc limit 8`)).rows as { slug: string; name: string; value: number }[];
  const locs = (await db.execute(sql`select split_part(location, ',', 1) as label, count(*)::int as value from jobs group by 1 order by value desc limit 8`)).rows as { label: string; value: number }[];
  return (
    <div className="space-y-5">
      <h1 className="h2">📈 {t("admin.stats")}</h1>
      <div className="grid gap-5 lg:grid-cols-2">
        <Bars title={t("admin.chart.jobs")} data={jobsS} />
        <Bars title={t("admin.chart.apps")} data={appsS} color="bg-navy" />
        <Bars title={t("admin.chart.users")} data={usersS} color="bg-amber-400" />
        <Bars title={t("admin.chart.filled")} data={filledS} color="bg-leaf-dark" />
        <HBars title={t("admin.chart.categories")} data={cats.map((c) => ({ label: tx(t, "cat." + c.slug, c.name), value: c.value }))} />
        <HBars title={t("admin.chart.locations")} data={locs} />
      </div>
    </div>
  );
}
