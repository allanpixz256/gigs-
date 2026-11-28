"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n/client";
import { loginAction, requestOtpAction, signupAction, verifyOtpAction } from "@/app/actions/auth";
import { MAIN_LOCATIONS } from "@/lib/constants";
import { Alert } from "./ui";

export default function AuthForm({ kind, next, denied }: { kind: "login" | "signup" | "admin"; next?: string; denied?: boolean }) {
  const t = useT();
  const router = useRouter();
  const [mode, setMode] = useState("seeker");
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [ident, setIdent] = useState("");
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState(denied ? "err.notAdmin" : "");
  const [step, setStep] = useState<"form" | "otp">("form");
  const [code, setCode] = useState("");
  const [demoCode, setDemoCode] = useState<string | undefined>();
  const [pending, start] = useTransition();

  const dest = next && next.startsWith("/") ? next : "/dashboard";
  const finish = (to = dest) => {
    router.push(to);
    router.refresh();
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    start(async () => {
      if (kind === "signup") {
        const r = await signupAction({ name, identifier: ident, password: pw, mode, location });
        if (!r.ok) return setError(r.error);
        if (r.hasPhone) {
          setDemoCode(r.demoCode);
          setStep("otp");
        } else finish(mode === "employer" ? "/dashboard" : next ?? "/profile");
      } else {
        const r = await loginAction({ identifier: ident, password: pw, adminOnly: kind === "admin" });
        if (!r.ok) return setError(r.error);
        finish(kind === "admin" ? "/admin" : dest);
      }
    });
  }

  if (step === "otp") {
    return (
      <form
        className="card space-y-4 p-6"
        onSubmit={(e) => {
          e.preventDefault();
          setError("");
          start(async () => {
            const r = await verifyOtpAction(code);
            if (!r.ok) return setError(r.error);
            finish(mode === "employer" ? "/dashboard" : next ?? "/profile");
          });
        }}
      >
        <h2 className="text-xl font-extrabold text-navy">📱 {t("otp.title")}</h2>
        <p className="text-slate-600">{t("otp.text")}</p>
        {demoCode && <Alert kind="info">{t("otp.demo", { code: demoCode })}</Alert>}
        <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className="input text-center text-2xl tracking-[0.5em]" placeholder="••••••" aria-label="OTP" />
        {error && <Alert kind="error">{t(error)}</Alert>}
        <button disabled={pending || code.length < 6} className="btn btn-primary w-full">{t("otp.verify")}</button>
        <button type="button" onClick={() => finish(mode === "employer" ? "/dashboard" : next ?? "/profile")} className="w-full text-center font-semibold text-slate-600 underline">{t("otp.skip")}</button>
        <button type="button" className="w-full text-center text-sm text-slate-500 underline" onClick={() => start(async () => { const r = await requestOtpAction(); if (r.ok) setDemoCode(r.demoCode); })}>{t("otp.resend")}</button>
      </form>
    );
  }

  return (
    <form onSubmit={submit} className="card space-y-4 p-6">
      {kind === "signup" && (
        <fieldset>
          <legend className="label text-base">{t("auth.whatBrings")}</legend>
          <div className="grid gap-2">
            {[["seeker", "🔍", "auth.lookingWork"], ["employer", "🧑‍🔧", "auth.lookingWorkers"], ["both", "🔁", "auth.both"]].map(([v, icon, k]) => (
              <label key={v} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 text-lg font-semibold ${mode === v ? "border-leaf bg-leaf-soft text-leaf-dark" : "border-slate-200 text-navy"}`}>
                <input type="radio" name="mode" value={v} checked={mode === v} onChange={() => setMode(v)} className="h-5 w-5 accent-[#14b866]" />
                <span aria-hidden>{icon}</span> {t(k)}
              </label>
            ))}
          </div>
          <p className="mt-1 text-xs text-slate-500">{t("auth.changeLater")}</p>
        </fieldset>
      )}
      {kind === "signup" && (
        <div>
          <label htmlFor="name" className="label">{t("auth.name")}</label>
          <input id="name" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className="input" />
        </div>
      )}
      {kind === "signup" && (
        <div>
          <label htmlFor="signup-location" className="label">{t("search.where")}</label>
          <input
            id="signup-location"
            list="signup-locations"
            autoComplete="address-level2"
            maxLength={100}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="input"
            placeholder={t("search.wherePlaceholder")}
          />
          <datalist id="signup-locations">
            {MAIN_LOCATIONS.map((place) => <option key={place} value={place} />)}
          </datalist>
        </div>
      )}
      <div>
        <label htmlFor="ident" className="label">{t("auth.phoneOrEmail")}</label>
        <input id="ident" required autoComplete="username" inputMode="email" value={ident} onChange={(e) => setIdent(e.target.value)} className="input" placeholder="0772 123 456 / name@email.com" />
      </div>
      <div>
        <label htmlFor="pw" className="label">{t("auth.password")}</label>
        <div className="relative">
          <input id="pw" required type={show ? "text" : "password"} autoComplete={kind === "signup" ? "new-password" : "current-password"} value={pw} onChange={(e) => setPw(e.target.value)} className="input pr-20" minLength={6} />
          <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-navy underline">{show ? t("auth.hide") : t("auth.show")}</button>
        </div>
      </div>
      {error && <Alert kind="error">{t(error)}</Alert>}
      <button disabled={pending} className="btn btn-primary w-full text-lg">{pending ? t("common.sending") : kind === "signup" ? t("nav.signUp") : t("nav.login")}</button>
      {kind === "signup" && <p className="text-center text-xs text-slate-500">{t("auth.noDegree")}</p>}
      {kind !== "admin" && (
        <>
          <button type="button" disabled className="btn btn-outline w-full opacity-70" title={t("auth.googleHint")}>
            <span aria-hidden>G</span> {t("auth.google")}
          </button>
          <p className="text-center text-xs text-slate-500">{t("auth.googleHint")}</p>
        </>
      )}
      <p className="text-center text-slate-600">
        {kind === "signup" ? (
          <>{t("auth.haveAccount")} <Link className="font-bold text-leaf-dark underline" href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`}>{t("nav.login")}</Link></>
        ) : kind === "login" ? (
          <>{t("auth.noAccount")} <Link className="font-bold text-leaf-dark underline" href={`/signup${next ? `?next=${encodeURIComponent(next)}` : ""}`}>{t("nav.signUp")}</Link></>
        ) : null}
      </p>
    </form>
  );
}
