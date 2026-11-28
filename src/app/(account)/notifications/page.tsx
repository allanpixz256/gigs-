import { requireUser } from "@/lib/auth";
import NotificationsClient from "@/components/NotificationsClient";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  await requireUser("/notifications");
  return <NotificationsClient />;
}
