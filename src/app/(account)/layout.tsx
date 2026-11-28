import type { ReactNode } from "react";
import { getCurrentUser, getView } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import { DashTabs, ViewSwitch } from "@/components/DashTabs";

export const dynamic = "force-dynamic";

export default async function AccountLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) return <>{children}</>;
  const t = await getT();
  const view = await getView(user);
  const seeker = [
    { href: "/dashboard/seeker", label: "🎯 " + t("dash.recommended"), exact: true },
    { href: "/dashboard/employer/jobs", label: "💼 " + t("dash.postedJobs") },
    { href: "/dashboard/seeker/saved", label: "♥ " + t("dash.saved") },
    { href: "/dashboard/seeker/applications", label: "📨 " + t("dash.applications") },
    { href: "/messages", label: "💬 " + t("nav.messages") },
    { href: "/notifications", label: "🔔 " + t("nav.notifications") },
    { href: "/profile", label: "👤 " + t("nav.profile"), exact: true },
    { href: "/settings", label: "⚙️ " + t("nav.settings") },
  ];
  const employer = [
    { href: "/dashboard/employer", label: "📊 " + t("dash.overview"), exact: true },
    { href: "/dashboard/employer/jobs", label: "💼 " + t("dash.postedJobs") },
    { href: "/post-job", label: "➕ " + t("nav.postJob") },
    { href: "/dashboard/employer/applications", label: "👥 " + t("dash.applicants") },
    { href: "/messages", label: "💬 " + t("nav.messages") },
    { href: "/dashboard/employer/saved-workers", label: "⭐ " + t("dash.savedWorkers") },
    { href: "/dashboard/employer/reviews", label: "🌟 " + t("dash.reviews") },
    { href: "/profile/employer", label: "🏢 " + t("dash.employerProfile") },
    { href: "/notifications", label: "🔔 " + t("nav.notifications") },
    { href: "/settings", label: "⚙️ " + t("nav.settings") },
  ];
  return (
    <div className="container-x py-5 sm:py-7">
      {user.mode === "both" && (
        <div className="mb-3">
          <ViewSwitch view={view} />
        </div>
      )}
      <DashTabs items={view === "employer" ? employer : seeker} />
      <div className="mt-5">{children}</div>
    </div>
  );
}
