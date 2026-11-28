import type { TFn } from "./i18n";

export const NOTIF_ICON: Record<string, string> = {
  job_match: "🎯",
  app_received: "📨",
  app_viewed: "👀",
  app_shortlisted: "⭐",
  app_contacted: "📞",
  app_hired: "🎉",
  app_rejected: "📋",
  new_message: "💬",
  job_filled: "✅",
  review_received: "🌟",
  new_application: "🙋",
  job_expiring: "⏰",
  job_published: "🚀",
  job_flagged: "🚩",
  gig_completed: "🏁",
  worker_done: "🏁",
  job_suspended: "⛔",
  verification: "🛡️",
};

export type NotifItem = {
  id: number;
  type: string;
  params: Record<string, string | number>;
  link: string | null;
  read: boolean;
  createdAt: string;
};

export function notifText(t: TFn, n: NotifItem): string {
  const params = { ...n.params };
  if (typeof params.what === "string") params.what = t("verify." + params.what);
  return t("notif." + n.type, params);
}
