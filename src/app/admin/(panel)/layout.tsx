import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { DashTabs } from "@/components/DashTabs";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  const t = await getT();
  const items = [
    { href: "/admin", label: "📊 " + t("admin.overview"), exact: true },
    { href: "/admin/users", label: "👥 " + t("admin.users") },
    { href: "/admin/jobs", label: "💼 " + t("admin.jobs") },
    { href: "/admin/applications", label: "📨 " + t("admin.applications") },
    { href: "/admin/reports", label: "🚩 " + t("admin.reports") },
    { href: "/admin/stats", label: "📈 " + t("admin.stats") },
    { href: "/admin/settings", label: "⚙️ " + t("nav.settings") },
  ];
  return (
    <div className="container-x py-5 sm:py-7">
      <p className="mb-2 text-sm font-bold uppercase tracking-wide text-leaf-dark">🛡️ {t("nav.admin")}</p>
      <DashTabs items={items} />
      <div className="mt-5">{children}</div>
    </div>
  );
}
