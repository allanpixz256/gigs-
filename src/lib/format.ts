import type { TFn } from "./i18n";

export function ugx(n: number) {
  return "UGX " + n.toLocaleString("en-US");
}

export function payText(
  j: { payMin: number | null; payMax: number | null; payFrequency: string; negotiable: boolean },
  t: TFn,
): string {
  const { payMin, payMax, payFrequency, negotiable } = j;
  if (!payMin && !payMax) return negotiable ? t("negotiable") : t("pay.unpaid");
  const freq = t("freq." + payFrequency);
  let amount: string;
  if (payMin && payMax && payMin !== payMax) amount = `${ugx(payMin)} – ${payMax.toLocaleString("en-US")}`;
  else amount = ugx((payMax || payMin) as number);
  return `${amount} ${freq}` + (negotiable ? ` · ${t("negotiable")}` : "");
}

export function timeAgo(date: Date | string, t: TFn): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const s = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
  if (s < 60) return t("time.justNow");
  const m = Math.floor(s / 60);
  if (m < 60) return t("time.minutes", { n: m });
  const h = Math.floor(m / 60);
  if (h < 24) return t("time.hours", { n: h });
  const days = Math.floor(h / 24);
  if (days < 30) return t("time.days", { n: days });
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function fmtDate(date: Date | string | null | undefined): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date + (date.length === 10 ? "T00:00:00" : "")) : date;
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

export function monthYear(date: Date | string | null | undefined): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

/** Translate with a fallback when the key is not in any dictionary (e.g. admin-added categories). */
export function tx(t: TFn, key: string, fallback: string): string {
  const r = t(key);
  return r === key ? fallback : r;
}

/* ---- Uganda phone helpers ---- */
export function normalizePhone(input: string | null | undefined): string | null {
  if (!input) return null;
  let d = input.replace(/[^\d+]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  if (d.startsWith("256") && d.length === 12) return "+" + d;
  if (d.startsWith("0") && d.length === 10) return "+256" + d.slice(1);
  if (d.length === 9 && d.startsWith("7")) return "+256" + d;
  return null;
}

export function prettyPhone(p: string | null | undefined): string {
  if (!p) return "";
  const m = p.match(/^\+256(\d{3})(\d{3})(\d{3})$/);
  return m ? `+256 ${m[1]} ${m[2]} ${m[3]}` : p;
}

export function whatsappUrl(phone: string | null | undefined, text?: string): string | null {
  const n = normalizePhone(phone);
  if (!n) return null;
  return `https://wa.me/${n.slice(1)}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function socialUrl(kind: string, value: string): string {
  const v = value.trim();
  if (/^https?:\/\//i.test(v)) return v;
  const u = v.replace(/^@/, "");
  switch (kind) {
    case "tiktok":
      return `https://www.tiktok.com/@${u}`;
    case "instagram":
      return `https://www.instagram.com/${u}`;
    case "facebook":
      return `https://www.facebook.com/${u}`;
    case "linkedin":
      return `https://www.linkedin.com/in/${u}`;
    default:
      return `https://${v}`;
  }
}

export function todayStr(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return d.toLocaleDateString("en-CA", { timeZone: "Africa/Kampala" });
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}
