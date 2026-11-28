"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { useT } from "@/lib/i18n/client";
import { setViewAction } from "@/app/actions/settings";

export function DashTabs({ items }: { items: { href: string; label: string; exact?: boolean }[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Dashboard" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
      {items.map((i) => {
        const active = i.exact ? path === i.href : path === i.href || path.startsWith(i.href + "/");
        return (
          <Link key={i.href} href={i.href} aria-current={active ? "page" : undefined} className={`shrink-0 rounded-full px-4 py-2.5 text-[15px] font-bold transition ${active ? "bg-navy text-white" : "bg-mist text-navy hover:bg-slate-200"}`}>
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function ViewSwitch({ view }: { view: "seeker" | "employer" }) {
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  const go = (v: "seeker" | "employer") =>
    start(async () => {
      await setViewAction(v);
      router.push(v === "employer" ? "/dashboard/employer" : "/dashboard/seeker");
      router.refresh();
    });
  return (
    <div className="inline-flex rounded-full bg-mist p-1" role="group" aria-label={t("dash.switch")}>
      {(["seeker", "employer"] as const).map((v) => (
        <button key={v} disabled={pending} onClick={() => go(v)} aria-pressed={view === v} className={`rounded-full px-4 py-2 text-sm font-bold ${view === v ? "bg-leaf text-white shadow" : "text-navy"}`}>
          {v === "seeker" ? "🔍 " + t("dash.asSeeker") : "🧑‍🔧 " + t("dash.asEmployer")}
        </button>
      ))}
    </div>
  );
}
