import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { getLocations } from "@/lib/refdata";
import QuickHireForm from "@/components/QuickHireForm";

export const dynamic = "force-dynamic";

export default async function HireQuicklyPage() {
  await requireUser("/hire-quickly");
  const t = await getT();
  const locs = await getLocations();
  return (
    <div className="container-x max-w-2xl py-6 sm:py-8">
      <h1 className="h1">⚡ {t("cta.hireQuick")}</h1>
      <p className="mb-5 mt-1 text-slate-600">{t("quickhire.sub")}</p>
      <QuickHireForm locations={locs.map((l) => l.name)} />
    </div>
  );
}
