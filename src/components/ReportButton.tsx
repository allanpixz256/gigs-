"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n/client";
import { REPORT_REASONS } from "@/lib/constants";
import { submitReportAction } from "@/app/actions/social";
import { Alert } from "./ui";

export default function ReportButton({
  targetType,
  targetId,
  label,
  className = "text-sm font-semibold text-slate-500 underline hover:text-red-700",
}: {
  targetType: "job" | "user" | "review" | "conversation";
  targetId: number;
  label?: string;
  className?: string;
}) {
  const t = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("scam");
  const [details, setDetails] = useState("");
  const [msg, setMsg] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <>
      <button type="button" className={className} onClick={() => { setOpen(true); setMsg(null); }}>
        🚩 {label ?? t("report.button")}
      </button>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-navy/60 p-3 sm:items-center" role="dialog" aria-modal="true">
          <form
            className="w-full max-w-md space-y-4 rounded-3xl bg-white p-5 shadow-2xl"
            onSubmit={(e) => {
              e.preventDefault();
              start(async () => {
                const r = await submitReportAction({ targetType, targetId, reason, details });
                if (r.ok) setMsg({ kind: "success", text: t("report.thanks") });
                else if (r.error === "err.login") router.push("/login");
                else setMsg({ kind: "error", text: t(r.error) });
              });
            }}
          >
            <h2 className="text-xl font-extrabold text-navy">🚩 {t("report.title")}</h2>
            <div className="grid gap-2">
              {REPORT_REASONS.map((r) => (
                <label key={r} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 ${reason === r ? "border-leaf bg-leaf-soft" : "border-slate-200"}`}>
                  <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} className="h-5 w-5 accent-[#14b866]" />
                  {t("report.reason." + r)}
                </label>
              ))}
            </div>
            <textarea value={details} onChange={(e) => setDetails(e.target.value)} rows={3} className="input" placeholder={t("report.details")} maxLength={1000} />
            {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
            <div className="flex justify-end gap-2">
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setOpen(false)}>{msg?.kind === "success" ? t("common.close") : t("act.cancel")}</button>
              {msg?.kind !== "success" && (
                <button type="submit" disabled={pending} className="btn btn-danger btn-sm">{t("report.submit")}</button>
              )}
            </div>
          </form>
        </div>
      )}
    </>
  );
}
