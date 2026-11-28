import { getT } from "@/lib/i18n/server";
import { prettyPhone, socialUrl, whatsappUrl } from "@/lib/format";
import { SOCIAL_FIELDS } from "@/lib/constants";

type EmployerRow = {
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  tiktok: string | null;
  instagram: string | null;
  facebook: string | null;
  linkedin: string | null;
  other: string | null;
  visibility: Record<string, boolean>;
} | null;

const ICON: Record<string, string> = { tiktok: "🎵", instagram: "📸", facebook: "📘", linkedin: "💼", other: "🔗" };

/** Shows only the contact details the employer chose to make public. */
export default async function ContactCard({
  employer,
  jobPhone,
  jobWhatsapp,
  whatsappText,
}: {
  employer: EmployerRow;
  jobPhone?: string | null;
  jobWhatsapp?: string | null;
  whatsappText?: string;
}) {
  const t = await getT();
  const vis = employer?.visibility ?? {};
  const phone = jobPhone || (vis.phone ? employer?.phone : null);
  const wa = jobWhatsapp || (vis.whatsapp ? employer?.whatsapp : null);
  const email = vis.email ? employer?.email : null;
  const socials = vis.socials
    ? SOCIAL_FIELDS.map((k) => [k, employer?.[k] as string | null] as const).filter(([, v]) => v)
    : [];
  const waLink = whatsappUrl(wa, whatsappText);
  if (!phone && !waLink && !email && !socials.length) return <p className="text-sm text-slate-500">{t("contact.none")}</p>;
  return (
    <div className="space-y-2">
      {waLink && (
        <a href={waLink} target="_blank" rel="noopener noreferrer" className="btn w-full bg-[#25D366] text-white hover:bg-[#1ebe5a]">
          💬 {t("contact.whatsapp")}
          <span className="text-sm font-normal opacity-90">{prettyPhone(wa)}</span>
        </a>
      )}
      {phone && (
        <a href={`tel:${phone}`} className="btn btn-outline w-full">
          📞 {t("contact.call")} <span className="text-sm font-normal text-slate-600">{prettyPhone(phone)}</span>
        </a>
      )}
      {email && (
        <a href={`mailto:${email}`} className="btn btn-outline w-full">✉️ {email}</a>
      )}
      {socials.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          {socials.map(([k, v]) => (
            <a key={k} href={socialUrl(k, v!)} target="_blank" rel="noopener noreferrer nofollow" className="chip">
              {ICON[k]} {t("social." + k)}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
