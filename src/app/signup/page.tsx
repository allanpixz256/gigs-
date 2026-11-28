import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import AuthForm from "@/components/AuthForm";

export const dynamic = "force-dynamic";

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (await getCurrentUser()) redirect(next?.startsWith("/") ? next : "/dashboard");
  const t = await getT();
  return (
    <div className="container-x max-w-xl py-8 md:py-12">
      <h1 className="h1">{t("auth.signupTitle")}</h1>
      <p className="mb-5 mt-2 text-lg text-slate-600">{t("auth.signupText")}</p>
      <AuthForm kind="signup" next={next} />
    </div>
  );
}
