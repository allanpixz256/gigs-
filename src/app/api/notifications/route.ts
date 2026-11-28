import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { unreadMessageCount, unreadNotificationCount } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ unread: 0, unreadMessages: 0, items: [] });
  const all = new URL(req.url).searchParams.get("all") === "1";
  const items = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, user.id))
    .orderBy(desc(notifications.createdAt))
    .limit(all ? 100 : 8);
  return Response.json({
    unread: await unreadNotificationCount(user.id),
    unreadMessages: await unreadMessageCount(user.id),
    items: items.map((n) => ({ id: n.id, type: n.type, params: n.params, link: n.link, read: n.read, createdAt: n.createdAt.toISOString() })),
  });
}
