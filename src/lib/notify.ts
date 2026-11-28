import { db } from "@/db";
import { notifications } from "@/db/schema";

export type NotifType =
  | "job_match"
  | "app_received"
  | "app_viewed"
  | "app_shortlisted"
  | "app_contacted"
  | "app_hired"
  | "app_rejected"
  | "new_message"
  | "job_filled"
  | "review_received"
  | "new_application"
  | "job_expiring"
  | "job_published"
  | "job_flagged"
  | "gig_completed"
  | "job_suspended"
  | "verification"
  | "worker_done";

/** Create an in-app notification. Text is rendered at read time in the reader's language (notif.<type>). */
export async function notify(
  userId: number,
  type: NotifType,
  params: Record<string, string | number> = {},
  link?: string,
) {
  await db.insert(notifications).values({ userId, type, params, link: link ?? null });
  // Email / SMS delivery hooks live here once a provider is configured.
  // Required env vars: EMAIL_API_KEY (email) and SMS_API_KEY (SMS, e.g. Africa's Talking).
}

export function integrationStatus() {
  return {
    email: Boolean(process.env.EMAIL_API_KEY),
    sms: Boolean(process.env.SMS_API_KEY),
    mtnMomo: Boolean(process.env.MTN_MOMO_API_KEY),
    airtel: Boolean(process.env.AIRTEL_MONEY_API_KEY),
  };
}
