import { asc } from "drizzle-orm";
import { db } from "@/db";
import { categories, locations } from "@/db/schema";
import { getT } from "@/lib/i18n/server";
import { integrationStatus } from "@/lib/notify";
import { CategoryManager, LocationManager } from "@/components/AdminActions";

export const dynamic = "force-dynamic";

export default async function AdminSettings() {
  const t = await getT();
  const cats = await db.select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.id));
  const locs = await db.select().from(locations).orderBy(asc(locations.kind), asc(locations.name));
  const i = integrationStatus();
  const rows: [string, string, boolean][] = [
    ["Email notifications", "EMAIL_API_KEY", i.email],
    ["SMS / OTP (e.g. Africa's Talking)", "SMS_API_KEY", i.sms],
    ["MTN Mobile Money", "MTN_MOMO_API_KEY", i.mtnMomo],
    ["Airtel Money", "AIRTEL_MONEY_API_KEY", i.airtel],
  ];
  return (
    <div className="space-y-6">
      <h1 className="h2">⚙️ {t("nav.settings")}</h1>
      <section className="card space-y-3 p-5">
        <h2 className="text-lg font-extrabold text-navy">{t("admin.manageCategories")}</h2>
        <CategoryManager items={cats.map((c) => ({ id: c.id, name: c.name, icon: c.icon, active: c.active }))} />
      </section>
      <section className="card space-y-3 p-5">
        <h2 className="text-lg font-extrabold text-navy">{t("admin.manageLocations")}</h2>
        <LocationManager items={locs.map((l) => ({ id: l.id, name: l.name, kind: l.kind, active: l.active }))} />
      </section>
      <section className="card space-y-3 p-5">
        <h2 className="text-lg font-extrabold text-navy">🔌 {t("admin.integrations")}</h2>
        <p className="text-sm text-slate-600">{t("admin.integrationsHint")}</p>
        <ul className="space-y-2">{rows.map(([name, key, on]) => <li key={key} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-mist p-3"><span className="font-semibold">{name}</span><span><code className="rounded bg-white px-1.5 text-xs">{key}</code> <span className={`badge ${on ? "bg-leaf-soft text-leaf-dark" : "bg-amber-100 text-amber-800"}`}>{on ? t("admin.configured") : t("admin.notConfigured")}</span></span></li>)}</ul>
      </section>
    </div>
  );
}
