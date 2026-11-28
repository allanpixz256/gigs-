import { and, asc, desc, eq, gt, ne, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { blocks, conversations, employers, jobs, messages, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Single polling endpoint: conversation list (+ new messages for the open thread). */
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  const sp = new URL(req.url).searchParams;
  const open = Number(sp.get("c")) || 0;
  const after = Number(sp.get("after")) || 0;

  const rows = await db
    .select({
      id: conversations.id,
      jobId: conversations.jobId,
      jobTitle: jobs.title,
      userA: conversations.userA,
      userB: conversations.userB,
      lastMessageAt: conversations.lastMessageAt,
      lastBody: sql<string | null>`(select m.body from messages m where m.conversation_id = ${conversations.id} order by m.id desc limit 1)`,
      unread: sql<number>`(select count(*)::int from messages m where m.conversation_id = ${conversations.id} and m.read_at is null and m.sender_id <> ${user.id})`,
    })
    .from(conversations)
    .leftJoin(jobs, eq(jobs.id, conversations.jobId))
    .where(or(eq(conversations.userA, user.id), eq(conversations.userB, user.id)))
    .orderBy(desc(conversations.lastMessageAt))
    .limit(100);

  const otherIds = rows.map((r) => (r.userA === user.id ? r.userB : r.userA));
  const others = otherIds.length
    ? await db
        .select({ id: users.id, name: users.name, avatarUrl: users.avatarUrl, business: employers.businessName })
        .from(users)
        .leftJoin(employers, eq(employers.userId, users.id))
        .where(sql`${users.id} in (${sql.join(otherIds.map((i) => sql`${i}`), sql`, `)})`)
    : [];
  const blocked = await db.select().from(blocks).where(or(eq(blocks.blockerId, user.id), eq(blocks.blockedId, user.id)));

  const list = rows.map((r) => {
    const oid = r.userA === user.id ? r.userB : r.userA;
    const o = others.find((x) => x.id === oid);
    return {
      id: r.id,
      jobId: r.jobId,
      jobTitle: r.jobTitle,
      otherId: oid,
      otherName: o?.business && o.business !== o.name ? `${o.business}` : o?.name ?? "User",
      otherAvatar: o?.avatarUrl ?? null,
      lastBody: r.lastBody,
      lastAt: r.lastMessageAt.toISOString(),
      unread: r.unread,
      blockedByMe: blocked.some((b) => b.blockerId === user.id && b.blockedId === oid),
      blockedMe: blocked.some((b) => b.blockerId === oid && b.blockedId === user.id),
    };
  });

  let thread: { id: number; senderId: number; body: string; createdAt: string; readAt: string | null }[] = [];
  if (open && rows.some((r) => r.id === open)) {
    const msgs = await db
      .select()
      .from(messages)
      .where(and(eq(messages.conversationId, open), gt(messages.id, after)))
      .orderBy(asc(messages.id))
      .limit(200);
    thread = msgs.map((m) => ({ id: m.id, senderId: m.senderId, body: m.body, createdAt: m.createdAt.toISOString(), readAt: m.readAt?.toISOString() ?? null }));
    await db
      .update(messages)
      .set({ readAt: new Date() })
      .where(and(eq(messages.conversationId, open), ne(messages.senderId, user.id), sql`${messages.readAt} is null`));
  }
  return Response.json({ me: user.id, conversations: list, messages: thread });
}
