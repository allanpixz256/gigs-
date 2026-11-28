"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n/client";
import { DOC_KINDS } from "@/lib/constants";
import { deleteDocumentAction, setAvatarAction } from "@/app/actions/profile";
import { Alert, Avatar } from "./ui";

/** Shrinks big phone photos before upload (saves data on slow connections). */
async function compress(file: File, maxDim = 1400, quality = 0.82): Promise<Blob> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 300 * 1024) return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, maxDim / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob: Blob | null = await new Promise((r) => canvas.toBlob(r, "image/jpeg", quality));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}

async function upload(file: File, kind: string, extra: Record<string, string> = {}): Promise<{ url: string; id: string } | { error: string }> {
  const body = new FormData();
  const blob = kind === "document" ? file : await compress(file);
  body.append("file", blob, file.name);
  body.append("kind", kind);
  for (const [k, v] of Object.entries(extra)) body.append(k, v);
  try {
    const r = await fetch("/api/upload", { method: "POST", body });
    const d = await r.json();
    return r.ok ? d : { error: d.error ?? "err.generic" };
  } catch {
    return { error: "err.generic" };
  }
}

export function AvatarUploader({ name, current }: { name: string; current: string | null }) {
  const t = useT();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ k: "success" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();

  function pick(f: File | undefined) {
    setMsg(null);
    if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return setMsg({ k: "error", text: t("err.fileType") });
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }
  function save() {
    if (!file) return;
    start(async () => {
      const r = await upload(file, "avatar");
      if ("error" in r) return setMsg({ k: "error", text: t(r.error) });
      const s = await setAvatarAction(r.url);
      if (!s.ok) return setMsg({ k: "error", text: t(s.error) });
      setFile(null);
      setPreview(null);
      setMsg({ k: "success", text: t("photo.saved") });
      router.refresh();
    });
  }
  function remove() {
    start(async () => {
      await setAvatarAction(null);
      setPreview(null);
      setFile(null);
      setMsg({ k: "success", text: t("photo.removed") });
      router.refresh();
    });
  }
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Avatar name={name} src={preview ?? current} size={96} />
      <div className="space-y-2">
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} aria-label={t("photo.choose")} />
        <div className="flex flex-wrap gap-2">
          {!file ? (
            <button type="button" className="btn btn-outline btn-sm" onClick={() => input.current?.click()}>📷 {current ? t("photo.change") : t("photo.upload")}</button>
          ) : (
            <>
              <button type="button" disabled={pending} className="btn btn-primary btn-sm" onClick={save}>{pending ? t("common.sending") : t("photo.save")}</button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => { setFile(null); setPreview(null); }}>{t("act.cancel")}</button>
            </>
          )}
          {current && !file && <button type="button" disabled={pending} className="btn btn-outline btn-sm text-red-700" onClick={remove}>🗑 {t("photo.remove")}</button>}
        </div>
        <p className="text-xs text-slate-500">{file ? t("photo.preview") : t("photo.hint")}</p>
        {msg && <Alert kind={msg.k}>{msg.text}</Alert>}
      </div>
    </div>
  );
}

export function PhotoUploader({ urls, onChange, max = 8 }: { urls: string[]; onChange: (u: string[]) => void; max?: number }) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function add(files: FileList | null) {
    if (!files) return;
    setErr("");
    setBusy(true);
    const next = [...urls];
    for (const f of Array.from(files).slice(0, max - urls.length)) {
      if (!/^image\/(jpeg|png|webp)$/.test(f.type)) {
        setErr(t("err.fileType"));
        continue;
      }
      const r = await upload(f, "job_photo");
      if ("error" in r) setErr(t(r.error));
      else next.push(r.url);
    }
    onChange(next);
    setBusy(false);
    if (input.current) input.current.value = "";
  }
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {urls.map((u, i) => (
          <div key={u} className="relative overflow-hidden rounded-2xl border border-slate-200">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={u} alt={`${t("job.photos")} ${i + 1}`} className="aspect-square w-full object-cover" />
            <button type="button" onClick={() => onChange(urls.filter((x) => x !== u))} aria-label={t("mine.delete")} className="absolute right-1.5 top-1.5 flex h-9 w-9 items-center justify-center rounded-full bg-black/65 text-white">✕</button>
          </div>
        ))}
        {urls.length < max && (
          <button type="button" onClick={() => input.current?.click()} disabled={busy} className="flex aspect-square flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-slate-300 text-slate-600 hover:border-leaf hover:text-leaf-dark">
            <span className="text-3xl" aria-hidden>📷</span>
            <span className="text-sm font-semibold">{busy ? t("common.sending") : t("photo.add")}</span>
          </button>
        )}
      </div>
      <input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => add(e.target.files)} aria-label={t("photo.add")} />
      {err && <p className="mt-2 text-sm font-medium text-red-700">{err}</p>}
    </div>
  );
}

export function DocumentManager({ docs }: { docs: { id: number; title: string; kind: string; fileId: string }[] }) {
  const t = useT();
  const router = useRouter();
  const [kind, setKind] = useState<string>("certificate");
  const [title, setTitle] = useState("");
  const [msg, setMsg] = useState<{ k: "success" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="space-y-3">
      {docs.length === 0 && <p className="text-sm text-slate-500">{t("docs.none")}</p>}
      <ul className="space-y-2">
        {docs.map((d) => (
          <li key={d.id} className="flex items-center gap-3 rounded-2xl bg-mist p-3">
            <span aria-hidden className="text-2xl">📄</span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-navy">{d.title}</p>
              <p className="text-xs text-slate-500">{t("docs.kind." + d.kind)}</p>
            </div>
            <a href={`/api/files/${d.fileId}`} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">{t("mine.view")}</a>
            <button type="button" disabled={pending} className="btn btn-outline btn-sm text-red-700" onClick={() => start(async () => { await deleteDocumentAction(d.id); router.refresh(); })}>🗑</button>
          </li>
        ))}
      </ul>
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <select value={kind} onChange={(e) => setKind(e.target.value)} className="input" aria-label={t("docs.type")}>
          {DOC_KINDS.map((k) => <option key={k} value={k}>{t("docs.kind." + k)}</option>)}
        </select>
        <input value={title} onChange={(e) => setTitle(e.target.value)} className="input" placeholder={t("docs.titlePlaceholder")} maxLength={100} />
        <input ref={input} type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="sr-only" aria-label={t("docs.upload")}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            start(async () => {
              const r = await upload(f, "document", { docKind: kind, title: title || f.name });
              if ("error" in r) setMsg({ k: "error", text: t(r.error) });
              else { setMsg({ k: "success", text: t("docs.uploaded") }); setTitle(""); router.refresh(); }
              if (input.current) input.current.value = "";
            });
          }} />
        <button type="button" disabled={pending} className="btn btn-outline" onClick={() => input.current?.click()}>⬆️ {pending ? t("common.sending") : t("docs.upload")}</button>
      </div>
      <p className="text-xs text-slate-500">🔒 {t("docs.private")}</p>
      {msg && <Alert kind={msg.k}>{msg.text}</Alert>}
    </div>
  );
}
