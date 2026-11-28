import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles, savedWorkers, users } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";
import ChatButton from "@/components/ChatButton";
import { SaveWorkerButton } from "@/components/ApplicationClient";
import { Avatar, Empty } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function SavedWorkersPage() {
  const user = await requireUser("/dashboard/employer/saved-workers");
  const t = await getT();
  const rows = await db
    .select({ id: users.id, name: users.name, avatar: users.avatarUrl, location: profiles.location, skills: profiles.skills })
    .from(savedWorkers)
    .innerJoin(users, eq(users.id, savedWorkers.workerId))
    .leftJoin(profiles, eq(profiles.userId, users.id))
    .where(eq(savedWorkers.employerId, user.id))
    .orderBy(desc(savedWorkers.createdAt));
  return (
    <div>
      <h1 className="h2">⭐ {t("dash.savedWorkers")}</h1>
      {rows.length === 0 ? <div className="mt-4"><Empty icon="⭐" title={t("worker.noSaved")}>{t("worker.noSavedHint")}</Empty></div> : (
        <ul className="mt-4 grid gap-3 md:grid-cols-2">
          {rows.map((w) => (
            <li key={w.id} className="card flex items-center gap-3 p-4">
              <Avatar name={w.name} src={w.avatar} size={52} />
              <div className="min-w-0 flex-1">
                <Link href={`/workers/${w.id}`} className="font-extrabold text-navy hover:underline">{w.name}</Link>
                <p className="truncate text-sm text-slate-600">{w.location ? `📍 ${w.location} · ` : ""}{(w.skills ?? []).slice(0, 3).join(", ")}</p>
              </div>
              <div className="flex flex-col gap-2"><ChatButton otherId={w.id} /><SaveWorkerButton workerId={w.id} initial /></div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
