"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useT } from "@/lib/i18n/client";
import { quickHireAction } from "@/app/actions/jobs";
import { Alert } from "./ui";

export default function QuickHireForm({ locations }: { locations: string[] }) {
  const t = useT();
  const [task, setTask] = useState("");
  const [location, setLocation] = useState("");
  const [pay, setPay] = useState("");
  const [freq, setFreq] = useState("task");
  const [when, setWhen] = useState("today");
  const [people, setPeople] = useState(1);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ id: number; flagged: boolean } | null>(null);
  const [pending, start] = useTransition();

  if (done) {
    return (
      <div className="card space-y-3 p-6 text-center">
        <div className="text-5xl" aria-hidden>⚡</div>
        <h2 className="text-2xl font-black text-navy">{t("post.success")}</h2>
        {done.flagged ? <Alert kind="warn">{t("post.flagged")}</Alert> : <p className="text-slate-700">{t("quickhire.done")}</p>}
        <div className="flex flex-wrap justify-center gap-2">
          <Link href={`/jobs/${done.id}`} className="btn btn-primary">{t("mine.view")}</Link>
          <Link href={`/dashboard/employer/jobs/${done.id}/edit`} className="btn btn-outline">✏️ {t("quickhire.addDetails")}</Link>
        </div>
      </div>
    );
  }
  return (
    <form
      className="card space-y-4 p-5 sm:p-7"
      onSubmit={(e) => {
        e.preventDefault();
        setError("");
        start(async () => {
          const r = await quickHireAction({ task, location, pay: Number(pay), payFrequency: freq, when, people });
          if (!r.ok) return setError(r.error);
          setDone({ id: r.id, flagged: r.flagged });
        });
      }}
    >
      <div>
        <label htmlFor="q-task" className="label">1. {t("quickhire.q1")}</label>
        <input id="q-task" required minLength={3} className="input" value={task} onChange={(e) => setTask(e.target.value)} placeholder={t("quickhire.q1ph")} />
      </div>
      <div>
        <label htmlFor="q-loc" className="label">2. {t("quickhire.q2")}</label>
        <input id="q-loc" required list="q-locs" className="input" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Nakawa, Kampala" />
        <datalist id="q-locs">{locations.map((l) => <option key={l} value={l} />)}</datalist>
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <div>
          <label htmlFor="q-pay" className="label">3. {t("quickhire.q3")}</label>
          <div className="flex items-center gap-2">
            <span className="font-bold text-navy">UGX</span>
            <input id="q-pay" required type="number" min={1000} step={500} inputMode="numeric" className="input" value={pay} onChange={(e) => setPay(e.target.value)} placeholder="25000" />
          </div>
        </div>
        <div>
          <label htmlFor="q-freq" className="label">&nbsp;</label>
          <select id="q-freq" className="input" value={freq} onChange={(e) => setFreq(e.target.value)}>
            <option value="task">{t("quickhire.perPerson")}</option>
            <option value="day">{t("freq.day")}</option>
            <option value="hour">{t("freq.hour")}</option>
          </select>
        </div>
      </div>
      <fieldset>
        <legend className="label">4. {t("quickhire.q4")}</legend>
        <div className="flex flex-wrap gap-2">
          {["now", "today", "tomorrow", "weekend"].map((w) => (
            <label key={w} className={`chip ${when === w ? "chip-on" : ""}`}>
              <input type="radio" name="when" className="sr-only" checked={when === w} onChange={() => setWhen(w)} />
              {t("quickhire.when." + w)}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="q-people" className="label">5. {t("quickhire.q5")}</label>
        <input id="q-people" type="number" min={1} max={500} className="input max-w-32" value={people} onChange={(e) => setPeople(Number(e.target.value) || 1)} />
      </div>
      {error && <Alert kind="error">{t(error)}</Alert>}
      <button disabled={pending} className="btn btn-primary w-full text-lg">⚡ {pending ? t("common.sending") : t("cta.hireQuick")}</button>
      <p className="text-center text-xs text-slate-500">{t("quickhire.optional")}</p>
    </form>
  );
}
