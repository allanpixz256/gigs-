"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n/client";
import { LANGUAGES } from "@/lib/i18n";
import { AVAILABILITY, EDU_LEVELS, MAIN_LOCATIONS, SKILLS, SOCIAL_FIELDS } from "@/lib/constants";
import { tx } from "@/lib/format";
import type { ProfileInput } from "@/lib/types";
import { saveProfileAction } from "@/app/actions/profile";
import { AvatarUploader, DocumentManager } from "./uploads";
import { Alert } from "./ui";

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={`chip ${on ? "chip-on" : ""}`}>
      {on ? "✔ " : ""}{children}
    </button>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="card space-y-4 p-5 sm:p-6">
      <div><h2 className="text-lg font-extrabold text-navy">{title}</h2>{hint && <p className="text-sm text-slate-600">{hint}</p>}</div>
      {children}
    </section>
  );
}

function Toggle({ on, onChange, label, hint }: { on: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-mist p-3">
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} className="mt-1 h-5 w-5 accent-[#14b866]" />
      <span><span className="font-semibold text-navy">{label}</span>{hint && <span className="block text-sm text-slate-600">{hint}</span>}</span>
    </label>
  );
}

export default function ProfileForm({
  initial,
  avatarUrl,
  docs,
  categories,
}: {
  initial: ProfileInput;
  avatarUrl: string | null;
  docs: { id: number; title: string; kind: string; fileId: string }[];
  categories: { slug: string; name: string }[];
}) {
  const t = useT();
  const router = useRouter();
  const [f, setF] = useState<ProfileInput>(initial);
  const [msg, setMsg] = useState<{ k: "success" | "error"; text: string } | null>(null);
  const [custom, setCustom] = useState("");
  const [customLoc, setCustomLoc] = useState("");
  const [pending, start] = useTransition();
  const set = <K extends keyof ProfileInput>(k: K, v: ProfileInput[K]) => setF((s) => ({ ...s, [k]: v }));
  const toggle = (k: "availability" | "skills" | "preferredCategories" | "preferredLocations", v: string) =>
    set(k, f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v]);

  function save() {
    setMsg(null);
    start(async () => {
      const r = await saveProfileAction(f);
      if (r.ok) { setMsg({ k: "success", text: t("profile.saved") }); router.refresh(); }
      else setMsg({ k: "error", text: t(r.error) });
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  return (
    <div className="space-y-5">
      {msg && <div aria-live="polite"><Alert kind={msg.k}>{msg.k === "success" ? "✅ " : ""}{msg.text}</Alert></div>}

      <Section title={t("profile.photo")}><AvatarUploader name={f.name} current={avatarUrl} /></Section>

      <Section title={t("profile.basic")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label htmlFor="p-name" className="label">{t("auth.name")}</label><input id="p-name" className="input" value={f.name} onChange={(e) => set("name", e.target.value)} /></div>
          <div><label htmlFor="p-phone" className="label">{t("profile.phone")}</label><input id="p-phone" inputMode="tel" className="input" value={f.phone} onChange={(e) => set("phone", e.target.value)} placeholder="0772 123 456" /></div>
          <div><label htmlFor="p-loc" className="label">{t("search.where")}</label><input id="p-loc" list="p-locs" className="input" value={f.location} onChange={(e) => set("location", e.target.value)} placeholder="Ntinda, Kampala" /><datalist id="p-locs">{MAIN_LOCATIONS.map((l) => <option key={l} value={l} />)}</datalist></div>
          <div><label htmlFor="p-lang" className="label">🌐 {t("profile.language")}</label>
            <select id="p-lang" className="input" value={f.language} onChange={(e) => set("language", e.target.value)}>{LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}</select></div>
        </div>
        <div><label htmlFor="p-bio" className="label">{t("profile.bio")}</label><textarea id="p-bio" rows={3} className="input" value={f.bio} onChange={(e) => set("bio", e.target.value)} placeholder={t("profile.bioPlaceholder")} maxLength={600} /></div>
      </Section>

      <Section title={t("profile.skills")} hint={t("profile.skillsHint")}>
        <div className="flex flex-wrap gap-2">
          {Array.from(new Set([...SKILLS, ...f.skills])).map((s) => <Chip key={s} on={f.skills.includes(s)} onClick={() => toggle("skills", s)}>{s}</Chip>)}
        </div>
        <div className="flex gap-2">
          <input className="input" value={custom} onChange={(e) => setCustom(e.target.value)} placeholder={t("profile.addSkill")} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (custom.trim()) { toggle("skills", custom.trim()); setCustom(""); } } }} />
          <button type="button" className="btn btn-outline" onClick={() => { if (custom.trim() && !f.skills.includes(custom.trim())) { toggle("skills", custom.trim()); setCustom(""); } }}>+ {t("profile.add")}</button>
        </div>
      </Section>

      <Section title={t("profile.availability")}>
        <div className="flex flex-wrap gap-2">{AVAILABILITY.map((a) => <Chip key={a} on={f.availability.includes(a)} onClick={() => toggle("availability", a)}>{t("avail." + a)}</Chip>)}</div>
      </Section>

      <Section title={t("profile.preferences")} hint={t("profile.preferencesHint")}>
        <div><p className="label">{t("profile.preferredCategories")}</p>
          <div className="flex flex-wrap gap-2">{categories.map((c) => <Chip key={c.slug} on={f.preferredCategories.includes(c.slug)} onClick={() => toggle("preferredCategories", c.slug)}>{tx(t, "cat." + c.slug, c.name)}</Chip>)}</div></div>
        <div><p className="label">{t("profile.preferredLocations")}</p>
          <div className="flex flex-wrap gap-2">{Array.from(new Set([...MAIN_LOCATIONS, ...f.preferredLocations])).map((l) => <Chip key={l} on={f.preferredLocations.includes(l)} onClick={() => toggle("preferredLocations", l)}>{l}</Chip>)}</div>
          <div className="mt-2 flex gap-2"><input className="input" value={customLoc} onChange={(e) => setCustomLoc(e.target.value)} placeholder={t("profile.addLocation")} /><button type="button" className="btn btn-outline" onClick={() => { if (customLoc.trim()) { toggle("preferredLocations", customLoc.trim()); setCustomLoc(""); } }}>+</button></div></div>
      </Section>

      <Section title={"🎓 " + t("profile.education")} hint={t("profile.educationHint")}>
        <div><label htmlFor="p-edu" className="label">{t("profile.educationLevel")}</label>
          <select id="p-edu" className="input" value={f.educationLevel} onChange={(e) => set("educationLevel", e.target.value)}>
            <option value="">{t("profile.skipEducation")}</option>
            {EDU_LEVELS.map((l) => <option key={l} value={l}>{t("edu." + l)}</option>)}
          </select></div>
        <Toggle on={f.educationVisible} onChange={(v) => set("educationVisible", v)} label={t("profile.showEducation")} hint={t("profile.showEducationHint")} />
        {f.education.map((e, i) => (
          <div key={i} className="grid gap-3 rounded-2xl border border-slate-200 p-3 sm:grid-cols-2">
            <select className="input" aria-label={t("profile.educationLevel")} value={e.level} onChange={(ev) => set("education", f.education.map((x, j) => (j === i ? { ...x, level: ev.target.value } : x)))}>
              {EDU_LEVELS.filter((l) => l !== "none").map((l) => <option key={l} value={l}>{t("edu." + l)}</option>)}
            </select>
            <input className="input" placeholder={t("profile.institution")} value={e.institution} onChange={(ev) => set("education", f.education.map((x, j) => (j === i ? { ...x, institution: ev.target.value } : x)))} />
            <input className="input" placeholder={t("profile.qualification")} value={e.qualification} onChange={(ev) => set("education", f.education.map((x, j) => (j === i ? { ...x, qualification: ev.target.value } : x)))} />
            <input className="input" placeholder={t("profile.field")} value={e.field} onChange={(ev) => set("education", f.education.map((x, j) => (j === i ? { ...x, field: ev.target.value } : x)))} />
            <input className="input" inputMode="numeric" maxLength={4} placeholder={t("profile.year")} value={e.yearCompleted} onChange={(ev) => set("education", f.education.map((x, j) => (j === i ? { ...x, yearCompleted: ev.target.value.replace(/\D/g, "") } : x)))} />
            <button type="button" className="btn btn-outline btn-sm text-red-700" onClick={() => set("education", f.education.filter((_, j) => j !== i))}>🗑 {t("mine.delete")}</button>
          </div>
        ))}
        <button type="button" className="btn btn-outline btn-sm" onClick={() => set("education", [...f.education, { level: "certificate", institution: "", qualification: "", field: "", yearCompleted: "" }])}>+ {t("profile.addEducation")}</button>
        <div>
          <h3 className="font-bold text-navy">📄 {t("profile.documents")}</h3>
          <p className="mb-2 text-sm text-slate-600">{t("profile.documentsHint")}</p>
          <DocumentManager docs={docs} />
        </div>
      </Section>

      <Section title={t("profile.experience")} hint={t("profile.experienceHint")}>
        {f.experiences.map((e, i) => (
          <div key={i} className="grid gap-3 rounded-2xl border border-slate-200 p-3 sm:grid-cols-2">
            <input className="input" placeholder={t("profile.expTitle")} value={e.title} onChange={(ev) => set("experiences", f.experiences.map((x, j) => (j === i ? { ...x, title: ev.target.value } : x)))} />
            <input className="input" placeholder={t("profile.expEmployer")} value={e.employerName} onChange={(ev) => set("experiences", f.experiences.map((x, j) => (j === i ? { ...x, employerName: ev.target.value } : x)))} />
            <input className="input" placeholder={t("search.where")} value={e.location} onChange={(ev) => set("experiences", f.experiences.map((x, j) => (j === i ? { ...x, location: ev.target.value } : x)))} />
            <input className="input" placeholder={t("profile.expPeriod")} value={e.period} onChange={(ev) => set("experiences", f.experiences.map((x, j) => (j === i ? { ...x, period: ev.target.value } : x)))} />
            <textarea className="input sm:col-span-2" rows={2} placeholder={t("profile.expDesc")} value={e.description} onChange={(ev) => set("experiences", f.experiences.map((x, j) => (j === i ? { ...x, description: ev.target.value } : x)))} />
            <button type="button" className="btn btn-outline btn-sm text-red-700" onClick={() => set("experiences", f.experiences.filter((_, j) => j !== i))}>🗑 {t("mine.delete")}</button>
          </div>
        ))}
        <button type="button" className="btn btn-outline btn-sm" onClick={() => set("experiences", [...f.experiences, { title: "", employerName: "", location: "", period: "", description: "" }])}>+ {t("profile.addExperience")}</button>
      </Section>

      <Section title={t("profile.contact")} hint={t("profile.contactHint")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label htmlFor="p-wa" className="label">{t("contact.whatsappNumber")}</label><input id="p-wa" inputMode="tel" className="input" value={f.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} placeholder="0772 123 456" /></div>
          {SOCIAL_FIELDS.map((k) => (
            <div key={k}><label htmlFor={`p-${k}`} className="label">{t("social." + k)}</label><input id={`p-${k}`} className="input" value={f.socials[k] ?? ""} onChange={(e) => set("socials", { ...f.socials, [k]: e.target.value })} placeholder="@username" /></div>
          ))}
        </div>
        <Toggle on={f.showPhone} onChange={(v) => set("showPhone", v)} label={t("profile.showPhone")} hint={t("profile.showPhoneHint")} />
      </Section>

      <Section title={"👁 " + t("profile.visibility")}>
        <Toggle on={f.discoverable} onChange={(v) => set("discoverable", v)} label={t("profile.discoverable")} hint={t("profile.discoverableHint")} />
      </Section>

      <div className="sticky bottom-20 z-20 flex justify-end md:bottom-4">
        <button type="button" disabled={pending} onClick={save} className="btn btn-primary text-lg shadow-xl">💾 {pending ? t("common.sending") : t("act.saveChanges")}</button>
      </div>
    </div>
  );
}
