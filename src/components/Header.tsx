import Link from "next/link";
import { getT } from "@/lib/i18n/server";
import LanguageSwitcher from "./LanguageSwitcher";
import NotificationBell from "./NotificationBell";
import UserMenu from "./UserMenu";
import MobileMenu from "./MobileMenu";
import { Avatar } from "./ui";

export type HeaderUser = { id: number; name: string; avatarUrl: string | null; role: string; mode: string } | null;

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" aria-label="GIGS home" className="flex items-center gap-2">
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-leaf text-xl font-black text-white shadow-sm">G</span>
      <span className={`text-2xl font-black tracking-tight ${light ? "text-white" : "text-navy"}`}>
        GIGS<span className="text-leaf">.</span>
      </span>
    </Link>
  );
}

export default async function Header({ user }: { user: HeaderUser }) {
  const t = await getT();
  const links = [
    { href: "/jobs", label: t("nav.findJobs") },
    { href: "/quick-gigs", label: t("nav.quickGigs") },
    { href: "/post-job", label: t("nav.postJob") },
    { href: "/#how", label: t("nav.howItWorks") },
    { href: "/categories", label: t("nav.categories") },
  ];
  const menuLabels = {
    home: t("nav.home"),
    menu: t("nav.menu"),
    login: t("nav.login"),
    signUp: t("nav.signUp"),
  };
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="container-x flex h-16 items-center gap-3">
        <Logo />
        <nav className="ml-6 hidden items-center gap-1 lg:flex" aria-label="Main">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-full px-3.5 py-2 text-[15px] font-semibold text-navy hover:bg-mist">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <LanguageSwitcher compact />
          {user && <NotificationBell />}
          {user ? (
            <div className="hidden lg:block">
              <UserMenu
                name={user.name}
                avatarUrl={user.avatarUrl}
                isAdmin={user.role === "admin"}
                mode={user.mode}
              />
            </div>
          ) : (
            <div className="hidden items-center gap-2 lg:flex">
              <Link href="/login" className="btn btn-outline btn-sm">
                {t("nav.login")}
              </Link>
              <Link href="/signup" className="btn btn-primary btn-sm">
                {t("nav.signUp")}
              </Link>
            </div>
          )}
          <MobileMenu links={links} labels={menuLabels} loggedIn={Boolean(user)}>
            {user && (
              <div className="mb-3 flex items-center gap-3 rounded-2xl bg-mist p-3">
                <Avatar name={user.name} src={user.avatarUrl} size={44} />
                <div className="min-w-0">
                  <p className="truncate font-bold text-navy">{user.name}</p>
                  <p className="text-sm text-slate-600">{user.role === "admin" ? "Admin" : t("auth." + (user.mode === "both" ? "both" : user.mode === "employer" ? "lookingWorkers" : "lookingWork"))}</p>
                </div>
              </div>
            )}
          </MobileMenu>
        </div>
      </div>
    </header>
  );
}
