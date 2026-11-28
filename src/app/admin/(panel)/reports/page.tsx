import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { jobs, messages, reports, reviews, users } from "@/db/schema";
import { getT } from "@/lib/i18n/server";
import { timeAgo } from "@/lib/format";
import { ReportActions } from "@/components/AdminActions";
import { Empty } from "@/components/ui";

export const dynamic = "force-dynamic";
type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || "";

export default async function AdminReports({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const t = await getT();
  const status = one(sp.status) || "open";
  const type = one(sp.type);
  const rows = await db
    .select({ r: reports, reporter: users.name })
    .from(reports)
    .leftJoin(users, eq(users.id, reports.reporterId))
    .where(and(status !== "all" ? eq(reports.status, status) : undefined, type ? eq(reports.targetType, type) : undefined))
    .orderBy(desc(reports.createdAt))
    .limit(60);

  const previews = await Promise.all(
    rows.map(async ({ r }) => {
      if (r.targetType === "job") {
        const [j] = await db.select({ title: jobs.title, moderation: jobs.moderation }).from(jobs).where(eq(jobs.id, r.targetId)).limit(1);
        return j ? { href: `/jobs/${r.targetId}`, text: j.title, extra: j.moderation } : { text: "(deleted)" };
      }
      if (r.targetType === "user") {
        const [u] = await db.select({ name: users.name, status: users.status }).from(users).where(eq(users.id, r.targetId)).limit(1);
        return u ? { href: `/workers/${r.targetId}`, text: u.name, extra: u.status } : { text: "(deleted)" };
      }
      if (r.targetType === "review") {
        const [v] = await db.select({ c: reviews.comment, hidden: reviews.hidden, rating: reviews.rating }).from(reviews).where(eq(reviews.id, r.targetId)).limit(1);
        return v ? { text: `${"★".repeat(v.rating)} ${v.c ?? ""}`, extra: v.hidden ? "hidden" : "" } : { text: "(deleted)" };
      }
      const ms = await db.select({ body: messages.body, sender: messages.senderId }).from(messages).where(eq(messages.conversationId, r.targetId)).orderBy(desc(messages.id)).limit(6);
      return { text: ms.reverse().map((m) => `#${m.sender}: ${m.body}`).join("\n") || "(no messages)" };
    }),
  );
  const href = (o: Record<string, string>) => `/admin/reports?${new URLSearchParams({ status, ...(type ? { type } : {}), ...o })}`;
  return (
    <div>
      <h1 className="h2">🚩 {t("admin.reports")}</h1>
      <div className="mt-3 flex flex-wrap gap-2">
        {["open", "actioned", "dismissed", "all"].map((s) => <Link key={s} href={href({ status: s })} className={`chip ${status === s ? "chip-on" : ""}`}>{t("admin.status." + s)}</Link>)}
        <span className="mx-1 w-px bg-slate-200" />
        {["", "job", "user", "review", "conversation"].map((x) => <Link key={x} href={`/admin/reports?${new URLSearchParams({ status, ...(x ? { type: x } : {}) })}`} className={`chip ${type === x ? "chip-on" : ""}`}>{x ? t("admin.type." + x) : t("acad.filter.all")}</Link>)}
      </div>
      {rows.length === 0 ? <div className="mt-4"><Empty icon="🎉" title={t("admin.noReports")} /></div> : (
        <ul className="mt-4 space-y-3">
          {rows.map(({ r, reporter }, i) => {
            const p = previews[i] as { href?: string; text: string; extra?: string };
            return (
              <li key={r.id} className="card space-y-2 p-4">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="badge bg-red-50 text-red-700">{t("admin.type." + r.targetType)} #{r.targetId}</span>
                  <span className="badge bg-mist text-slate-700">{t("report.reason." + r.reason)}</span>
                  {p.extra && <span className="badge bg-amber-100 text-amber-800">{p.extra}</span>}
                  <span className="ml-auto text-slate-500">{reporter ?? t("admin.autoDetected")} · {timeAgo(r.createdAt, t)}</span>
                </div>
                {p.href ? <Link href={p.href} className="font-extrabold text-navy hover:underline">{p.text}</Link> : <p className="whitespace-pre-line rounded-2xl bg-mist p-3 text-sm text-slate-800">{p.text}</p>}
                {r.details && <p className="text-sm text-slate-700">“{r.details}”</p>}
                <ReportActions id={r.id} type={r.targetType} status={r.status} />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
