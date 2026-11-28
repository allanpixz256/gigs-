"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n/client";
import { applyToJobAction } from "@/app/actions/jobs";
import { Alert } from "./ui";

export default function ApplyBox({
  jobId,
  loggedIn,
  profileSkills,
  jobSkills,
  isOwner,
}: {
  jobId: number;
  loggedIn: boolean;
  profileSkills: string[];
  jobSkills: string[];
  isOwner: boolean;
}) {
  const t = useT();
  const router = useRouter();
  const [message, setMessage] = useState(t("apply.defaultMessage"));
  const [skills, setSkills] = useState<string[]>(profileSkills.filter((s) => jobSkills.includes(s)));
  const [experience, setExperience] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();

  if (isOwner) return null;
  if (!loggedIn) {
    return (
      <div id="apply" className="card scroll-mt-24 p-5">
        <h2 className="text-xl font-extrabold text-navy">{t("apply.title")}</h2>
        <p className="mt-1 text-slate-600">{t("apply.loginFirst")}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href={`/login?next=/jobs/${jobId}`} className="btn btn-primary">{t("nav.login")}</Link>
          <Link href={`/signup?next=/jobs/${jobId}`} className="btn btn-outline">{t("nav.signUp")}</Link>
        </div>
        <p className="mt-4 rounded-2xl bg-amber-50 p-3 text-sm font-medium text-amber-900">⚠️ {t("warn.noPay")}</p>
      </div>
    );
  }
  if (done) {
    return (
      <div id="apply" className="card scroll-mt-24 p-5">
        <Alert kind="success">✅ {t("apply.success")}</Alert>
        <div className="mt-3 flex gap-2">
          <Link href="/dashboard/seeker/applications" className="btn btn-outline btn-sm">{t("dash.applications")}</Link>
        </div>
      </div>
    );
  }
  const pool = Array.from(new Set([...profileSkills, ...jobSkills]));
  return (
    <form
      id="apply"
      className="card scroll-mt-24 space-y-4 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        setError("");
        start(async () => {
          const r = await applyToJobAction({ jobId, message, skills, experience });
          if (r.ok) {
            setDone(true);
            router.refresh();
          } else setError(r.error);
        });
      }}
    >
      <h2 className="text-xl font-extrabold text-navy">{t("apply.title")}</h2>
      <p className="text-sm text-slate-600">{t("apply.simple")}</p>
      <div>
        <label htmlFor="msg" className="label">{t("apply.intro")}</label>
        <textarea id="msg" required rows={3} value={message} onChange={(e) => setMessage(e.target.value)} className="input" maxLength={1000} />
      </div>
      {pool.length > 0 && (
        <div>
          <p className="label">{t("apply.skills")}</p>
          <div className="flex flex-wrap gap-2">
            {pool.map((s) => {
              const on = skills.includes(s);
              return (
                <button type="button" key={s} aria-pressed={on} onClick={() => setSkills((l) => (on ? l.filter((x) => x !== s) : [...l, s]))} className={`chip ${on ? "chip-on" : ""}`}>
                  {on ? "✔ " : ""}{s}
                </button>
              );
            })}
          </div>
        </div>
      )}
      <div>
        <label htmlFor="exp" className="label">{t("apply.experience")} <span className="font-normal text-slate-500">({t("common.optional")})</span></label>
        <textarea id="exp" rows={2} value={experience} onChange={(e) => setExperience(e.target.value)} className="input" placeholder={t("apply.experiencePlaceholder")} maxLength={1000} />
      </div>
      <p className="rounded-2xl bg-amber-50 p-3 text-sm font-medium text-amber-900">⚠️ {t("warn.noPay")}</p>
      {error && <Alert kind="error">{t(error)}</Alert>}
      <button type="submit" disabled={pending} className="btn btn-primary w-full text-lg">
        {pending ? t("common.sending") : t("apply.submit")}
      </button>
      <p className="text-center text-xs text-slate-500">{t("apply.noCv")}</p>
    </form>
  );
}
