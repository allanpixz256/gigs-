import Link from "next/link";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getT } from "@/lib/i18n/server";
import { fmtDate, prettyPhone } from "@/lib/format";
import { UserActions } from "@/components/AdminActions";
import { Avatar, Empty } from "@/components/ui";

export const dynamic = "force-dynamic";
type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || "";

export default async function AdminUsers({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const t = await getT();
  const q = one(sp.q), mode = one(sp.mode), status = one(sp.status);
  const rows = await db
    .select()
    .from(users)
    .where(and(q ? or(ilike(users.name, `%${q}%`), ilike(users.email, `%${q}%`), ilike(users.phone, `%${q}%`)) : undefined, mode ? eq(users.mode, mode) : undefined, status ? eq(users.status, status) : undefined))
    .orderBy(desc(users.createdAt))
    .limit(100);
  return (
    <div>
      <h1 className="h2">👥 {t("admin.users")}</h1>
      <form className="card mt-3 grid gap-3 p-4 sm:grid-cols-[1fr_auto_auto_auto]">
        <input name="q" defaultValue={q} className="input" placeholder={t("admin.searchUsers")} aria-label={t("admin.searchUsers")} />
        <select name="mode" defaultValue={mode} className="input" aria-label="Type"><option value="">{t("acad.filter.all")}</option><option value="seeker">{t("admin.jobSeekers")}</option><option value="employer">{t("admin.employers")}</option><option value="both">{t("auth.both")}</option></select>
        <select name="status" defaultValue={status} className="input" aria-label="Status"><option value="">{t("acad.filter.all")}</option><option value="active">{t("admin.status.active")}</option><option value="suspended">{t("admin.status.suspended")}</option></select>
        <button className="btn btn-primary">🔍</button>
      </form>
      {rows.length === 0 ? <div className="mt-4"><Empty title={t("admin.none")} /></div> : (
        <ul className="mt-4 space-y-3">
          {rows.map((u) => (
            <li key={u.id} className="card space-y-2 p-4">
              <div className="flex flex-wrap items-center gap-3">
                <Avatar name={u.name} src={u.avatarUrl} size={44} />
                <div className="min-w-0 flex-1">
                  <Link href={`/workers/${u.id}`} className="font-extrabold text-navy hover:underline">{u.name}</Link>
                  <p className="text-sm text-slate-600">{[u.email, prettyPhone(u.phone)].filter(Boolean).join(" · ")} · {fmtDate(u.createdAt)}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <span className="badge bg-mist text-slate-700">{u.role === "admin" ? "admin" : u.mode}</span>
                  <span className={`badge ${u.status === "active" ? "bg-leaf-soft text-leaf-dark" : "bg-red-50 text-red-700"}`}>{t("admin.status." + u.status)}</span>
                  {u.phoneVerified && <span className="badge bg-blue-50 text-blue-800">📱</span>}
                  {u.identityVerified && <span className="badge bg-blue-50 text-blue-800">🪪</span>}
                  {u.businessVerified && <span className="badge bg-blue-50 text-blue-800">🏢</span>}
                </div>
              </div>
              <UserActions id={u.id} status={u.status} role={u.role} phoneVerified={u.phoneVerified} identityVerified={u.identityVerified} businessVerified={u.businessVerified} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
