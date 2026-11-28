import { redirect } from "next/navigation";
import { getView, requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function DashboardRedirect() {
  const user = await requireUser("/dashboard");
  redirect((await getView(user)) === "employer" ? "/dashboard/employer" : "/dashboard/seeker");
}
