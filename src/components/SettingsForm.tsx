"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n/client";
import { LANGUAGES } from "@/lib/i18n";
import { changePasswordAction, requestVerificationAction, saveSettingsAction, unblockUserAction } from "@/app/actions/settings";
import { requestOtpAction, verifyOtpAction } from "@/app/actions/auth";
import { Alert } from "./ui";
import { useLogout } from "./UserMenu";

type Msg = { k: "success" | "error" | "info"; text: string } | null;

export default function SettingsForm({
  user,
  integrations,
  pending: pendingTypes,
  blocked,
}: {
  user: { mode: string; language: string; notifyEmail: boolean; notifySms: boolean; phone: string | null; phoneVerified: boolean; identityVerified: boolean; businessVerified: boolean };
  integrations: { email: boolean; sms: boolean };
  pending: string[];
  blocked: { id: number; name: string }[];
}) {
  const t = useT();
  const router = useRouter();
  const logout = useLogout();
  const [mode, setMode] = useState(user.mode);
  const [language, setLanguage] = useState(user.language);
  const [nEmail, setNEmail] = useState(user.notifyEmail);
  const [nSms, setNSms] = useState(user.notifySms);
  const [msg, setMsg] = useState<Msg>(null);
  const [cur, setCur] = useState("");
  const [nw, setNw] = useState("");
  const [pwMsg, setPwMsg] = useState<Msg>(null);
  const [otpMsg, setOtpMsg] = useState<Msg>(null);
  const [code, setCode] = useState("");
  const [pending, start] = useTransition();

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="h2">⚙️ {t("nav.settings")}</h1>

      <section className="card space-y-4 p-5">
        <h2 className="text-lg font-extrabold text-navy">{t("auth.whatBrings")}</h2>
        <div className="grid gap-2">
          {[["seeker", "auth.lookingWork"], ["employer", "auth.lookingWorkers"], ["both", "auth.both"]].map(([v, k]) => (
            <label key={v} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 font-semibold ${mode === v ? "border-leaf bg-leaf-soft text-leaf-dark" : "border-slate-200 text-navy"}`}>
              <input type="radio" name="mode" checked={mode === v} onChange={() => setMode(v)} className="h-5 w-5 accent-[#14b866]" /> {t(k)}
            </label>
          ))}
        </div>
        <div>
          <label htmlFor="s-lang" className="label">🌐 {t("profile.language")}</label>
          <select id="s-lang" className="input" value={language} onChange={(e) => setLanguage(e.target.value)}>{LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}</select>
        </div>
        <div className="space-y-2">
          <p className="label">🔔 {t("settings.notifications")}</p>
          <p className="rounded-2xl bg-mist p-3 text-sm">✔ {t("settings.inApp")}</p>
          <label className="flex items-start gap-3 rounded-2xl bg-mist p-3"><input type="checkbox" checked={nEmail} onChange={(e) => setNEmail(e.target.checked)} className="mt-1 h-5 w-5 accent-[#14b866]" /><span>{t("settings.email")}{!integrations.email && <span className="block text-xs text-amber-700">⚠️ {t("settings.needIntegration", { key: "EMAIL_API_KEY" })}</span>}</span></label>
          <label className="flex items-start gap-3 rounded-2xl bg-mist p-3"><input type="checkbox" checked={nSms} onChange={(e) => setNSms(e.target.checked)} className="mt-1 h-5 w-5 accent-[#14b866]" /><span>{t("settings.sms")}{!integrations.sms && <span className="block text-xs text-amber-700">⚠️ {t("settings.needIntegration", { key: "SMS_API_KEY" })}</span>}</span></label>
        </div>
        {msg && <Alert kind={msg.k}>{msg.text}</Alert>}
        <button disabled={pending} className="btn btn-primary" onClick={() => start(async () => { const r = await saveSettingsAction({ mode, language, notifyEmail: nEmail, notifySms: nSms }); setMsg(r.ok ? { k: "success", text: "✅ " + t("profile.saved") } : { k: "error", text: t(r.error) }); if (r.ok) router.refresh(); })}>💾 {t("act.saveChanges")}</button>
      </section>

      <section className="card space-y-3 p-5">
        <h2 className="text-lg font-extrabold text-navy">🛡️ {t("settings.verification")}</h2>
        <ul className="space-y-2">
          <li className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-mist p-3"><span>📱 {t("trust.phoneVerified")}</span>{user.phoneVerified ? <span className="badge bg-leaf-soft text-leaf-dark">✔</span> : user.phone ? (
            <span className="flex flex-wrap items-center gap-2">
              <button className="btn btn-outline btn-sm" disabled={pending} onClick={() => start(async () => { const r = await requestOtpAction(); setOtpMsg(r.ok ? { k: "info", text: r.demoCode ? t("otp.demo", { code: r.demoCode }) : t("otp.text") } : { k: "error", text: t(r.error) }); })}>{t("settings.sendCode")}</button>
              <input inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className="input w-28 min-h-10 py-1" placeholder="000000" aria-label="OTP" />
              <button className="btn btn-primary btn-sm" disabled={pending || code.length < 6} onClick={() => start(async () => { const r = await verifyOtpAction(code); if (r.ok) router.refresh(); else setOtpMsg({ k: "error", text: t(r.error) }); })}>{t("otp.verify")}</button>
            </span>) : <span className="text-sm text-slate-500">{t("err.noPhone")}</span>}</li>
          {(["identity", "business"] as const).map((k) => {
            const ok = k === "identity" ? user.identityVerified : user.businessVerified;
            const isPending = pendingTypes.includes(k);
            return (
              <li key={k} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-mist p-3">
                <span>{k === "identity" ? "🪪 " + t("trust.identityVerified") : "🏢 " + t("trust.businessVerified")}</span>
                {ok ? <span className="badge bg-leaf-soft text-leaf-dark">✔</span> : isPending ? <span className="badge bg-amber-100 text-amber-800">⏳ {t("settings.pending")}</span> : (
                  <button className="btn btn-outline btn-sm" disabled={pending} onClick={() => start(async () => { await requestVerificationAction(k); router.refresh(); })}>{t("settings.requestVerification")}</button>
                )}
              </li>
            );
          })}
        </ul>
        {otpMsg && <Alert kind={otpMsg.k}>{otpMsg.text}</Alert>}
        <p className="text-xs text-slate-500">{t("settings.verificationHint")}</p>
      </section>

      <section className="card space-y-3 p-5">
        <h2 className="text-lg font-extrabold text-navy">🔑 {t("settings.password")}</h2>
        <input type="password" autoComplete="current-password" className="input" placeholder={t("settings.currentPassword")} value={cur} onChange={(e) => setCur(e.target.value)} />
        <input type="password" autoComplete="new-password" className="input" placeholder={t("settings.newPassword")} value={nw} onChange={(e) => setNw(e.target.value)} />
        {pwMsg && <Alert kind={pwMsg.k}>{pwMsg.text}</Alert>}
        <button className="btn btn-outline" disabled={pending || !cur || !nw} onClick={() => start(async () => { const r = await changePasswordAction(cur, nw); setPwMsg(r.ok ? { k: "success", text: "✅ " + t("profile.saved") } : { k: "error", text: t(r.error) }); if (r.ok) { setCur(""); setNw(""); } })}>{t("settings.changePassword")}</button>
      </section>

      <section className="card space-y-3 p-5">
        <h2 className="text-lg font-extrabold text-navy">🚫 {t("settings.blocked")}</h2>
        {blocked.length === 0 ? <p className="text-slate-500">{t("settings.noBlocked")}</p> : (
          <ul className="space-y-2">{blocked.map((b) => <li key={b.id} className="flex items-center justify-between rounded-2xl bg-mist p-3"><span className="font-semibold">{b.name}</span><button className="btn btn-outline btn-sm" onClick={() => start(async () => { await unblockUserAction(b.id); router.refresh(); })}>{t("chat.unblock")}</button></li>)}</ul>
        )}
      </section>

      <button className="btn btn-outline w-full text-red-700" onClick={logout}>🚪 {t("nav.logout")}</button>
    </div>
  );
}
