import type { ReactNode } from "react";
import { initials } from "@/lib/format";

export function Avatar({ name, src, size = 40 }: { name: string; src?: string | null; size?: number }) {
  const style = { width: size, height: size, fontSize: Math.max(12, size * 0.38) };
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={name} style={style} className="shrink-0 rounded-full bg-slate-200 object-cover" loading="lazy" />;
  }
  return (
    <span
      style={style}
      aria-label={name}
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-navy font-bold text-white"
    >
      {initials(name) || "?"}
    </span>
  );
}

export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  const full = Math.round(value);
  return (
    <span aria-label={`${value.toFixed(1)} / 5`} className="inline-flex" style={{ fontSize: size }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={i <= full ? "text-amber-400" : "text-slate-300"}>
          ★
        </span>
      ))}
    </span>
  );
}

export function Alert({ kind = "info", children }: { kind?: "info" | "success" | "error" | "warn"; children: ReactNode }) {
  const c = {
    info: "bg-blue-50 text-blue-900 border-blue-200",
    success: "bg-leaf-soft text-leaf-dark border-leaf/30",
    error: "bg-red-50 text-red-800 border-red-200",
    warn: "bg-amber-50 text-amber-900 border-amber-200",
  }[kind];
  return (
    <div role={kind === "error" ? "alert" : "status"} className={`rounded-2xl border px-4 py-3 text-sm font-medium ${c}`}>
      {children}
    </div>
  );
}

export function Empty({ icon = "📭", title, children }: { icon?: string; title: string; children?: ReactNode }) {
  return (
    <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-mist/60 px-6 py-12 text-center">
      <div className="text-4xl" aria-hidden>
        {icon}
      </div>
      <p className="mt-3 text-lg font-bold text-navy">{title}</p>
      {children && <div className="mt-2 text-slate-600">{children}</div>}
    </div>
  );
}

export function Spinner() {
  return <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-leaf border-t-transparent" role="status" aria-label="Loading" />;
}

export function VerifiedBadge({ label }: { label: string }) {
  return (
    <span className="badge bg-leaf-soft text-leaf-dark" title={label}>
      ✔ {label}
    </span>
  );
}
