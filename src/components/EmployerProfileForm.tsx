"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n/client";
import type { EmployerInput } from "@/lib/types";
import { saveEmployerProfileAction } from "@/app/actions/profile";
import { AvatarUploader } from "./uploads";
import { Alert } from "./ui";

export default function EmployerProfileForm({ initial, avatarUrl }: { initial: EmployerInput; avatarUrl: string | null }) {
  const t = useT();
  const router = useRouter();
  const [f, setF] = useState(initial);
  const [msg, setMsg] = useState<{ k: "success" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof EmployerInput>(k: K, v: EmployerInput[K]) => setF((s) => ({ ...s, [k]: v }));
  const text = (k: keyof EmployerInput, label: string, ph = "", type = "text") => (
    <div>
      <label htmlFor={`e-${k}`} className="label">{label}</label>
      <input id={`e-${k}`} type={type} className="input" value={String(f[k] ?? "")} onChange={(e) => set(k, e.target.value as never)} placeholder={ph} />
    </div>
  );
  const vis = (k: string, label: string) => (
    <label key={k} className={`chip ${f.visibility[k] ? "chip-on" : ""}`}>
      <input type="checkbox" className="h-4 w-4 accent-[#14b866]" checked={!!f.visibility[k]} onChange={(e) => set("visibility", { ...f.visibility, [k]: e.target.checked })} /> {f.visibility[k] ? "👁" : "🙈"} {label}
    </label>
  );
  return (
    <div className="space-y-5">
      {msg && <div aria-live="polite"><Alert kind={msg.k}>{msg.k === "success" ? "✅ " : ""}{msg.text}</Alert></div>}
      <section className="card space-y-3 p-5"><h2 className="text-lg font-extrabold text-navy">{t("profile.logo")}</h2><AvatarUploader name={f.businessName || f.name} current={avatarUrl} /></section>
      <section className="card space-y-4 p-5">
        <h2 className="text-lg font-extrabold text-navy">{t("emp.business")}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {text("name", t("emp.contactPerson"))}
          {text("businessName", t("emp.businessName"))}
          {text("businessLocation", t("emp.businessLocation"), "Ntinda, Kampala")}
        </div>
        <div><label htmlFor="e-desc" className="label">{t("emp.about")}</label><textarea id="e-desc" rows={3} className="input" value={f.description} onChange={(e) => set("description", e.target.value)} maxLength={800} /></div>
      </section>
      <section className="card space-y-4 p-5">
        <h2 className="text-lg font-extrabold text-navy">{t("profile.contact")}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {text("phone", t("contact.phoneNumber"), "0772 123 456", "tel")}
          {text("whatsapp", t("contact.whatsappNumber"), "0772 123 456", "tel")}
          {text("email", t("emp.email"), "name@business.com", "email")}
          {text("tiktok", t("social.tiktok"), "@username")}
          {text("instagram", t("social.instagram"), "@username")}
          {text("facebook", t("social.facebook"), "page name or link")}
          {text("linkedin", t("social.linkedin"), "link")}
          {text("other", t("social.other"), "link")}
        </div>
        <div>
          <p className="label">{t("emp.publicInfo")}</p>
          <div className="flex flex-wrap gap-2">{vis("phone", t("contact.phoneNumber"))}{vis("whatsapp", "WhatsApp")}{vis("email", t("emp.email"))}{vis("socials", t("emp.socials"))}</div>
          <p className="mt-1 text-xs text-slate-500">{t("emp.publicHint")}</p>
        </div>
      </section>
      <div className="sticky bottom-20 z-20 flex justify-end md:bottom-4">
        <button disabled={pending} className="btn btn-primary text-lg shadow-xl" onClick={() => { setMsg(null); start(async () => { const r = await saveEmployerProfileAction(f); setMsg(r.ok ? { k: "success", text: t("profile.saved") } : { k: "error", text: t(r.error) }); if (r.ok) router.refresh(); window.scrollTo({ top: 0, behavior: "smooth" }); }); }}>💾 {pending ? t("common.sending") : t("act.saveChanges")}</button>
      </div>
    </div>
  );
}
