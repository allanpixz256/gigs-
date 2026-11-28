import Link from "next/link";
import { getT } from "@/lib/i18n/server";
import { categoryCounts } from "@/lib/queries";
import { tx } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const t = await getT();
  const cats = (await categoryCounts()).filter((c) => c.active);
  return (
    <div className="container-x py-6 sm:py-8">
      <h1 className="h1">{t("nav.categories")}</h1>
      <p className="mt-1 text-slate-600">{t("categories.sub")}</p>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {cats.map((c) => (
          <Link key={c.id} href={`/jobs?category=${c.slug}`} className="card flex flex-col gap-1 p-5 transition hover:-translate-y-0.5 hover:border-leaf hover:shadow-md">
            <span className="text-4xl" aria-hidden>{c.icon}</span>
            <span className="text-lg font-bold leading-tight text-navy">{tx(t, "cat." + c.slug, c.name)}</span>
            <span className="font-semibold text-leaf-dark">{t("cat.count", { n: c.count })}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
