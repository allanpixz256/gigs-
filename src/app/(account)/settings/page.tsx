import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { blocks, users, verificationRecords } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { integrationStatus } from "@/lib/notify";
import SettingsForm from "@/components/SettingsForm";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await requireUser("/settings");
  const pend = await db.select({ type: verificationRecords.type }).from(verificationRecords).where(and(eq(verificationRecords.userId, user.id), eq(verificationRecords.status, "pending")));
  const blocked = await db.select({ id: users.id, name: users.name }).from(blocks).innerJoin(users, eq(users.id, blocks.blockedId)).where(eq(blocks.blockerId, user.id));
  const integ = integrationStatus();
  return (
    <SettingsForm
      user={{ mode: user.mode, language: user.language, notifyEmail: user.notifyEmail, notifySms: user.notifySms, phone: user.phone, phoneVerified: user.phoneVerified, identityVerified: user.identityVerified, businessVerified: user.businessVerified }}
      integrations={{ email: integ.email, sms: integ.sms }}
      pending={pend.map((p) => p.type)}
      blocked={blocked}
    />
  );
}
