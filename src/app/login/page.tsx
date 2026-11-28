import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import AuthForm from "@/components/AuthForm";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (await getCurrentUser()) redirect(next?.startsWith("/") ? next : "/dashboard");
  const t = await getT();
  return (
    <div className="container-x grid max-w-5xl gap-8 py-8 md:grid-cols-[1fr_440px] md:py-14">
      <div className="hidden md:block">
        <h1 className="h1">{t("auth.loginTitle")}</h1>
        <p className="mt-3 text-lg text-slate-600">{t("auth.loginText")}</p>
      </div>
      <div>
        <h1 className="h1 mb-4 md:hidden">{t("nav.login")}</h1>
        <AuthForm kind="login" next={next} />
      </div>
    </div>
  );
}
