import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import AuthForm from "@/components/AuthForm";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const { denied } = await searchParams;
  const user = await getCurrentUser();
  if (user?.role === "admin") redirect("/admin");
  const t = await getT();
  return (
    <div className="container-x max-w-md py-10">
      <h1 className="h1">🛡️ {t("admin.login")}</h1>
      <p className="mb-5 mt-2 text-slate-600">{t("admin.loginText")}</p>
      <AuthForm kind="admin" denied={Boolean(denied)} />
    </div>
  );
}
