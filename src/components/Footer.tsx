import Link from "next/link";
import { getT } from "@/lib/i18n/server";
import { Logo } from "./Header";

export default async function Footer() {
  const t = await getT();
  return (
    <footer className="mt-16 bg-navy text-white">
      <div className="container-x grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo light />
          <p className="mt-3 text-white/80">{t("footer.tagline")}</p>
          <p className="mt-2 text-sm text-white/60">🇺🇬 Kampala, Uganda</p>
        </div>
        <div>
          <h3 className="font-bold">{t("footer.seekers")}</h3>
          <ul className="mt-3 space-y-2 text-white/80">
            <li><Link href="/jobs" className="hover:text-white">{t("nav.findJobs")}</Link></li>
            <li><Link href="/quick-gigs" className="hover:text-white">{t("nav.quickGigs")}</Link></li>
            <li><Link href="/categories" className="hover:text-white">{t("nav.categories")}</Link></li>
            <li><Link href="/signup" className="hover:text-white">{t("nav.signUp")}</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="font-bold">{t("footer.employers")}</h3>
          <ul className="mt-3 space-y-2 text-white/80">
            <li><Link href="/post-job" className="hover:text-white">{t("nav.postJob")}</Link></li>
            <li><Link href="/hire-quickly" className="hover:text-white">{t("cta.hireQuick")}</Link></li>
            <li><Link href="/dashboard" className="hover:text-white">{t("nav.dashboard")}</Link></li>
            <li><Link href="/admin/login" className="hover:text-white">{t("footer.admin")}</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="font-bold">{t("footer.safety")}</h3>
          <p className="mt-3 rounded-2xl bg-white/10 p-3 text-sm text-white/90">⚠️ {t("warn.noPay")}</p>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-sm text-white/60">
        © {new Date().getFullYear()} GIGS — Work. Earn. Connect.
      </div>
    </footer>
  );
}
