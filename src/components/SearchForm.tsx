import { JOB_TYPES } from "@/lib/constants";
import { getT } from "@/lib/i18n/server";
import { getLocations } from "@/lib/refdata";

export default async function SearchForm({ id = "hero", action = "/jobs", defaults }: { id?: string; action?: string; defaults?: { q?: string; location?: string; type?: string } }) {
  const t = await getT();
  const locs = await getLocations();
  return (
    <form action={action} method="get" className="rounded-3xl bg-white p-3 text-ink shadow-xl sm:p-4" role="search">
      <div className="grid gap-3 md:grid-cols-[1.4fr_1fr_0.8fr_auto]">
        <div>
          <label htmlFor={`${id}-q`} className="label">{t("search.what")}</label>
          <input id={`${id}-q`} name="q" defaultValue={defaults?.q} className="input" placeholder={t("search.whatPlaceholder")} />
        </div>
        <div>
          <label htmlFor={`${id}-loc`} className="label">{t("search.where")}</label>
          <input id={`${id}-loc`} name="location" list={`${id}-locs`} defaultValue={defaults?.location} className="input" placeholder={t("search.wherePlaceholder")} />
          <datalist id={`${id}-locs`}>
            {locs.map((l) => (
              <option key={l.id} value={l.name} />
            ))}
          </datalist>
        </div>
        <div>
          <label htmlFor={`${id}-type`} className="label">{t("search.type")}</label>
          <select id={`${id}-type`} name="type" defaultValue={defaults?.type ?? ""} className="input">
            <option value="">{t("search.anyType")}</option>
            {JOB_TYPES.map((j) => (
              <option key={j} value={j}>{t("type." + j)}</option>
            ))}
          </select>
        </div>
        <div className="flex items-end">
          <button type="submit" className="btn btn-primary w-full md:w-auto">🔍 {t("search.button")}</button>
        </div>
      </div>
    </form>
  );
}
