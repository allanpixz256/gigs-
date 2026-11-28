import { and, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { applications, files, jobs, profiles } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response("Not found", { status: 404 });
  const [f] = await db.select().from(files).where(eq(files.id, id)).limit(1);
  if (!f) return new Response("Not found", { status: 404 });

  if (f.isPrivate) {
    const user = await getCurrentUser();
    let ok = false;
    if (user && (user.id === f.ownerId || user.role === "admin")) ok = true;
    if (user && !ok && f.ownerId) {
      // An employer may open documents of an applicant who applied to their job, if the applicant shows education.
      const [p] = await db.select({ v: profiles.educationVisible }).from(profiles).where(eq(profiles.userId, f.ownerId)).limit(1);
      if (p?.v) {
        const rel = await db
          .select({ id: applications.id })
          .from(applications)
          .innerJoin(jobs, eq(jobs.id, applications.jobId))
          .where(and(eq(applications.applicantId, f.ownerId), or(eq(jobs.employerId, user.id))))
          .limit(1);
        ok = rel.length > 0;
      }
    }
    if (!ok) return new Response("Forbidden", { status: 403 });
  }

  return new Response(new Uint8Array(f.data), {
    headers: {
      "Content-Type": f.mime,
      "Content-Length": String(f.data.length),
      "Cache-Control": f.isPrivate ? "private, no-store" : "public, max-age=86400",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": `inline; filename="${f.name.replace(/[^\w.-]/g, "_")}"`,
    },
  });
}
