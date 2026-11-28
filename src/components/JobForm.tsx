"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n/client";
import { payText, tx } from "@/lib/format";
import { ACADEMIC_REQ, APPLY_METHODS, EXPERIENCE, JOB_QUAL_LEVELS, JOB_TYPES, PAY_FREQS, PAY_METHODS, SKILLS } from "@/lib/constants";
import type { JobInput } from "@/lib/types";
import { saveJobAction } from "@/app/actions/jobs";
import { PhotoUploader } from "./uploads";
import { AcademicBadge } from "./JobCard";
import { Alert } from "./ui";

export const EMPTY_JOB: JobInput = {
  title: "", categorySlug: "", description: "", workersNeeded: 1, location: "", exactLocation: "", jobType: "part_time",
  startDate: "", startTime: "", immediateStart: false, duration: "", workingHours: "", payMin: null, payMax: null,
  payFrequency: "day", paymentMethod: "cash", negotiable: false, academicRequirement: "none", qualificationLevel: "certificate",
  studyField: "", requiredCerts: "", requiredDocs: "", experienceLevel: "none", skills: [], languages: "", otherRequirements: "",
  responsibilities: "", benefits: "", safetyInfo: "", deadline: "", applyMethod: "gigs", allowChat: true, contactPhone: "",
  contactWhatsapp: "", urgent: false, isQuickGig: false, photos: [],
};

function Field({
  id,
  label,
  optional,
  children,
  hint,
}: {
  id: string;
  label: string;
  optional?: boolean;
  children: React.ReactNode;
  hint?: string;
}) {
  const t = useT();
  return (
    <div>
      <label htmlFor={id} className="label">{label}{optional && <span className="font-normal text-slate-500"> ({t("common.optional")})</span>}</label>
      {children}
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export default function JobForm({
  initial = EMPTY_JOB,
  editId,
  categories,
  locations,
}: {
  initial?: JobInput;
  editId?: number;
  categories: { slug: string; name: string }[];
  locations: string[];
}) {
  const t = useT();
  const router = useRouter();
  const [f, setF] = useState<JobInput>(initial);
  const [step, setStep] = useState(1);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ id: number; flagged: boolean } | null>(null);
  const [customSkill, setCustomSkill] = useState("");
  const [pending, start] = useTransition();
  const set = <K extends keyof JobInput>(k: K, v: JobInput[K]) => setF((s) => ({ ...s, [k]: v }));
  const steps = ["post.step1", "post.step2", "post.step3", "post.step4", "post.step5"];

  function next() {
    setError("");
    if (step === 1) {
      if (f.title.trim().length < 3) return setError("err.titleShort");
      if (!f.categorySlug) return setError("err.categoryRequired");
      if (f.description.trim().length < 10) return setError("err.descShort");
      if (!f.location.trim()) return setError("err.locationRequired");
    }
    setStep((s) => Math.min(5, s + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function publish() {
    setError("");
    start(async () => {
      const r = await saveJobAction(f, editId);
      if (!r.ok) return setError(r.error);
      setResult({ id: r.id, flagged: r.flagged });
      router.refresh();
      window.scrollTo({ top: 0 });
    });
  }

  if (result) {
    return (
      <div className="card space-y-4 p-6 text-center sm:p-10">
        <div className="text-6xl" aria-hidden>🎉</div>
        <h2 className="text-2xl font-black text-navy">{editId ? t("post.updated") : t("post.success")}</h2>
        {!editId && !result.flagged && <p className="text-lg text-slate-700">{t("post.successText")}</p>}
        {result.flagged && <Alert kind="warn">{t("post.flagged")}</Alert>}
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link href={`/jobs/${result.id}`} className="btn btn-primary">{t("mine.view")}</Link>
          <Link href="/dashboard/employer/jobs" className="btn btn-outline">{t("dash.myJobs")}</Link>
          {!editId && <Link href="/post-job" onClick={() => { setF(EMPTY_JOB); setResult(null); setStep(1); }} className="btn btn-outline">{t("post.another")}</Link>}
        </div>
      </div>
    );
  }

  const toggleSkill = (s: string) => set("skills", f.skills.includes(s) ? f.skills.filter((x) => x !== s) : [...f.skills, s]);

  return (
    <div className="space-y-5">
      <ol className="flex items-center gap-1.5" aria-label="Progress">
        {steps.map((s, i) => (
          <li key={s} className="flex-1">
            <div className={`h-2 rounded-full ${i + 1 <= step ? "bg-leaf" : "bg-slate-200"}`} />
            <p className={`mt-1 hidden text-xs font-semibold sm:block ${i + 1 === step ? "text-navy" : "text-slate-400"}`}>{i + 1}. {t(s)}</p>
          </li>
        ))}
      </ol>
      <p className="text-sm font-bold text-leaf-dark sm:hidden">{t("post.stepOf", { n: step, total: 5 })} — {t(steps[step - 1])}</p>

      <div className="card space-y-5 p-5 sm:p-7">
        {step === 1 && (
          <>
            <h2 className="text-xl font-extrabold text-navy">{t("post.step1")}</h2>
            <Field id="title" label={t("post.title")}><input id="title" className="input" value={f.title} onChange={(e) => set("title", e.target.value)} placeholder={t("post.titlePlaceholder")} maxLength={120} /></Field>
            <Field id="cat" label={t("job.category")}>
              <select id="cat" className="input" value={f.categorySlug} onChange={(e) => set("categorySlug", e.target.value)}>
                <option value="">{t("post.chooseCategory")}</option>
                {categories.map((c) => <option key={c.slug} value={c.slug}>{tx(t, "cat." + c.slug, c.name)}</option>)}
              </select>
            </Field>
            <Field id="desc" label={t("job.description")}><textarea id="desc" rows={4} className="input" value={f.description} onChange={(e) => set("description", e.target.value)} placeholder={t("post.descPlaceholder")} maxLength={4000} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="workers" label={t("job.workersNeeded")}><input id="workers" type="number" min={1} className="input" value={f.workersNeeded} onChange={(e) => set("workersNeeded", Number(e.target.value) || 1)} /></Field>
              <Field id="type" label={t("job.type")}>
                <select id="type" className="input" value={f.jobType} onChange={(e) => set("jobType", e.target.value)}>
                  {JOB_TYPES.map((j) => <option key={j} value={j}>{t("type." + j)}</option>)}
                </select>
              </Field>
              <Field id="loc" label={t("search.where")}>
                <input id="loc" list="job-locs" className="input" value={f.location} onChange={(e) => set("location", e.target.value)} placeholder={t("search.wherePlaceholder")} />
                <datalist id="job-locs">{locations.map((l) => <option key={l} value={l} />)}</datalist>
              </Field>
              <Field id="exact" label={t("post.exactLocation")} optional><input id="exact" className="input" value={f.exactLocation} onChange={(e) => set("exactLocation", e.target.value)} placeholder={t("post.exactPlaceholder")} /></Field>
              <Field id="start" label={t("job.startDate")} optional><input id="start" type="date" className="input" value={f.startDate} onChange={(e) => set("startDate", e.target.value)} /></Field>
              <Field id="time" label={t("post.startTime")} optional><input id="time" className="input" value={f.startTime} onChange={(e) => set("startTime", e.target.value)} placeholder="8:00 AM" /></Field>
              <Field id="dur" label={t("job.duration")} optional><input id="dur" className="input" value={f.duration} onChange={(e) => set("duration", e.target.value)} placeholder={t("post.durationPlaceholder")} /></Field>
              <Field id="hours" label={t("job.workingHours")} optional><input id="hours" className="input" value={f.workingHours} onChange={(e) => set("workingHours", e.target.value)} placeholder="9am – 5pm" /></Field>
            </div>
            <div className="flex flex-wrap gap-2">
              {([["immediateStart", "post.immediate"], ["urgent", "post.urgent"], ["isQuickGig", "post.quickGig"]] as const).map(([k, label]) => (
                <label key={k} className={`chip ${f[k] ? "chip-on" : ""}`}><input type="checkbox" className="h-4 w-4 accent-[#14b866]" checked={f[k]} onChange={(e) => set(k, e.target.checked)} /> {t(label)}</label>
              ))}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h2 className="text-xl font-extrabold text-navy">{t("post.step2")}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="pmin" label={t("post.salaryAmount")} hint={t("post.salaryHint")}><input id="pmin" type="number" min={0} inputMode="numeric" className="input" value={f.payMin ?? ""} onChange={(e) => set("payMin", e.target.value === "" ? null : Number(e.target.value))} placeholder="25000" /></Field>
              <Field id="pmax" label={t("post.salaryMax")} optional><input id="pmax" type="number" min={0} inputMode="numeric" className="input" value={f.payMax ?? ""} onChange={(e) => set("payMax", e.target.value === "" ? null : Number(e.target.value))} placeholder="35000" /></Field>
              <Field id="freq" label={t("post.frequency")}>
                <select id="freq" className="input" value={f.payFrequency} onChange={(e) => set("payFrequency", e.target.value)}>
                  {PAY_FREQS.map((p) => <option key={p} value={p}>{t("freq." + p)}</option>)}
                </select>
              </Field>
              <Field id="method" label={t("job.paymentMethod")}>
                <select id="method" className="input" value={f.paymentMethod} onChange={(e) => set("paymentMethod", e.target.value)}>
                  {PAY_METHODS.map((p) => <option key={p} value={p}>{t("paymethod." + p)}</option>)}
                </select>
              </Field>
            </div>
            <label className={`chip ${f.negotiable ? "chip-on" : ""}`}><input type="checkbox" className="h-4 w-4 accent-[#14b866]" checked={f.negotiable} onChange={(e) => set("negotiable", e.target.checked)} /> {t("negotiable")}</label>
            <Alert kind="info">💡 {t("post.momoNote")}</Alert>
          </>
        )}

        {step === 3 && (
          <>
            <h2 className="text-xl font-extrabold text-navy">{t("post.step3")}</h2>
            <fieldset>
              <legend className="label text-base">🎓 {t("post.academicQuestion")}</legend>
              <div className="grid gap-2">
                {ACADEMIC_REQ.map((a) => (
                  <label key={a} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 font-semibold ${f.academicRequirement === a ? "border-leaf bg-leaf-soft text-leaf-dark" : "border-slate-200 text-navy"}`}>
                    <input type="radio" name="acad" className="h-5 w-5 accent-[#14b866]" checked={f.academicRequirement === a} onChange={() => set("academicRequirement", a)} />
                    {t("post.acad." + a)}
                  </label>
                ))}
              </div>
              <p className="mt-1 text-xs text-slate-500">{t("post.academicHint")}</p>
            </fieldset>
            {f.academicRequirement !== "none" && (
              <div className="grid gap-4 rounded-2xl bg-mist p-4 sm:grid-cols-2">
                <Field id="qlevel" label={f.academicRequirement === "required" ? t("job.qualLevel") : t("post.preferredLevel")}>
                  <select id="qlevel" className="input" value={f.qualificationLevel} onChange={(e) => set("qualificationLevel", e.target.value)}>
                    {JOB_QUAL_LEVELS.map((q) => <option key={q} value={q}>{t("qual.level." + q)}</option>)}
                  </select>
                </Field>
                {f.academicRequirement === "required" && (
                  <>
                    <Field id="field" label={t("job.studyField")} optional><input id="field" className="input" value={f.studyField} onChange={(e) => set("studyField", e.target.value)} placeholder="Accounting, Nursing…" /></Field>
                    <Field id="certs" label={t("job.requiredCerts")} optional><input id="certs" className="input" value={f.requiredCerts} onChange={(e) => set("requiredCerts", e.target.value)} /></Field>
                    <Field id="docs" label={t("job.requiredDocs")} optional><input id="docs" className="input" value={f.requiredDocs} onChange={(e) => set("requiredDocs", e.target.value)} placeholder={t("post.docsPlaceholder")} /></Field>
                  </>
                )}
              </div>
            )}
            <Field id="exp" label={t("job.experience")}>
              <select id="exp" className="input" value={f.experienceLevel} onChange={(e) => set("experienceLevel", e.target.value)}>
                {EXPERIENCE.map((x) => <option key={x} value={x}>{t("exp." + x)}</option>)}
              </select>
            </Field>
            <div>
              <p className="label">{t("job.skills")} <span className="font-normal text-slate-500">({t("common.optional")})</span></p>
              <div className="flex flex-wrap gap-2">
                {Array.from(new Set([...SKILLS, ...f.skills])).map((s) => (
                  <button key={s} type="button" aria-pressed={f.skills.includes(s)} onClick={() => toggleSkill(s)} className={`chip ${f.skills.includes(s) ? "chip-on" : ""}`}>{f.skills.includes(s) ? "✔ " : ""}{s}</button>
                ))}
              </div>
              <div className="mt-2 flex gap-2">
                <input className="input" value={customSkill} onChange={(e) => setCustomSkill(e.target.value)} placeholder={t("profile.addSkill")} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (customSkill.trim()) { toggleSkill(customSkill.trim()); setCustomSkill(""); } } }} />
                <button type="button" className="btn btn-outline" onClick={() => { if (customSkill.trim()) { toggleSkill(customSkill.trim()); setCustomSkill(""); } }}>+</button>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="lang" label={t("job.languages")} optional><input id="lang" className="input" value={f.languages} onChange={(e) => set("languages", e.target.value)} placeholder="English, Luganda" /></Field>
              <Field id="deadline" label={t("job.deadline")} optional><input id="deadline" type="date" className="input" value={f.deadline} onChange={(e) => set("deadline", e.target.value)} /></Field>
            </div>
            <Field id="resp" label={t("job.responsibilities")} optional><textarea id="resp" rows={2} className="input" value={f.responsibilities} onChange={(e) => set("responsibilities", e.target.value)} /></Field>
            <Field id="other" label={t("job.otherRequirements")} optional hint={t("post.ageHint")}><textarea id="other" rows={2} className="input" value={f.otherRequirements} onChange={(e) => set("otherRequirements", e.target.value)} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="ben" label={t("job.benefits")} optional><input id="ben" className="input" value={f.benefits} onChange={(e) => set("benefits", e.target.value)} /></Field>
              <Field id="safe" label={t("job.safety")} optional><input id="safe" className="input" value={f.safetyInfo} onChange={(e) => set("safetyInfo", e.target.value)} /></Field>
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-navy">📷 {t("post.photosTitle")} <span className="text-sm font-normal text-slate-500">({t("common.optional")})</span></h3>
              <p className="mb-3 text-sm text-slate-600">{t("post.photosText")}</p>
              <PhotoUploader urls={f.photos} onChange={(u) => set("photos", u)} />
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <h2 className="text-xl font-extrabold text-navy">{t("post.step4")}</h2>
            <fieldset>
              <legend className="label text-base">{t("post.howApply")}</legend>
              <div className="grid gap-2">
                {APPLY_METHODS.map((m) => (
                  <label key={m} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 font-semibold ${f.applyMethod === m ? "border-leaf bg-leaf-soft text-leaf-dark" : "border-slate-200 text-navy"}`}>
                    <input type="radio" name="apply" className="h-5 w-5 accent-[#14b866]" checked={f.applyMethod === m} onChange={() => set("applyMethod", m)} />
                    {t("appmethod." + m)}
                  </label>
                ))}
              </div>
            </fieldset>
            {(f.applyMethod === "phone" || f.applyMethod === "whatsapp") && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="cphone" label={t("contact.phoneNumber")}><input id="cphone" inputMode="tel" className="input" value={f.contactPhone} onChange={(e) => set("contactPhone", e.target.value)} placeholder="0772 123 456" /></Field>
                <Field id="cwa" label={t("contact.whatsappNumber")}><input id="cwa" inputMode="tel" className="input" value={f.contactWhatsapp} onChange={(e) => set("contactWhatsapp", e.target.value)} placeholder="0772 123 456" /></Field>
              </div>
            )}
            <label className={`chip ${f.allowChat ? "chip-on" : ""}`}><input type="checkbox" className="h-4 w-4 accent-[#14b866]" checked={f.allowChat} onChange={(e) => set("allowChat", e.target.checked)} /> 💬 {t("post.allowChat")}</label>
            <Alert kind="warn">🛡️ {t("post.scamNote")}</Alert>
          </>
        )}

        {step === 5 && (
          <>
            <h2 className="text-xl font-extrabold text-navy">{t("post.step5")}</h2>
            <article className="rounded-3xl border-2 border-leaf/40 bg-leaf-soft/40 p-5">
              <p className="text-xs font-bold uppercase text-leaf-dark">{t("post.preview")}</p>
              <h3 className="mt-1 text-xl font-black text-navy">{f.title || "—"}</h3>
              <ul className="mt-2 space-y-1">
                <li>📍 {f.location}{f.exactLocation ? ` — ${f.exactLocation}` : ""}</li>
                <li className="font-bold text-leaf-dark">💰 {payText({ payMin: f.payMin ?? f.payMax, payMax: f.payMax, payFrequency: f.payFrequency, negotiable: f.negotiable }, t)}</li>
                <li>🕐 {t("type." + f.jobType)}{f.duration ? ` | ${f.duration}` : ""} | 👥 {f.workersNeeded}</li>
              </ul>
              <p className="mt-2 line-clamp-3 text-slate-700">&ldquo;{f.description}&rdquo;</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <AcademicBadge requirement={f.academicRequirement} level={f.qualificationLevel} />
                {f.urgent && <span className="badge bg-orange-100 text-orange-700">⚡ {t("status.urgent")}</span>}
                {f.skills.slice(0, 5).map((s) => <span key={s} className="badge bg-white text-slate-700">{s}</span>)}
              </div>
              {f.photos.length > 0 && (
                <div className="mt-3 flex gap-2 overflow-x-auto">
                  {f.photos.map((p) => /* eslint-disable-next-line @next/next/no-img-element */ <img key={p} src={p} alt="" className="h-20 w-20 rounded-xl object-cover" />)}
                </div>
              )}
              <p className="mt-3 text-sm text-slate-600">{t("appmethod." + f.applyMethod)}</p>
            </article>
          </>
        )}

        {error && <Alert kind="error">{t(error)}</Alert>}
        <div className="flex items-center justify-between gap-3 pt-2">
          {step > 1 ? <button type="button" className="btn btn-outline" onClick={() => setStep(step - 1)}>← {t("common.back")}</button> : <span />}
          {step < 5 ? (
            <button type="button" className="btn btn-primary" onClick={next}>{t("common.next")} →</button>
          ) : (
            <button type="button" disabled={pending} className="btn btn-primary text-lg" onClick={publish}>{pending ? t("common.sending") : editId ? t("act.saveChanges") : t("post.publish")}</button>
          )}
        </div>
      </div>
    </div>
  );
}
