"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useT } from "@/lib/i18n/client";

export default function Gallery({ photos, title }: { photos: string[]; title: string }) {
  const t = useT();
  const [open, setOpen] = useState<number | null>(null);
  const touch = useRef<number | null>(null);

  const go = useCallback(
    (d: number) => setOpen((i) => (i === null ? i : (i + d + photos.length) % photos.length)),
    [photos.length],
  );

  useEffect(() => {
    if (open === null) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", key);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", key);
      document.body.style.overflow = "";
    };
  }, [open, go]);

  if (!photos.length) return null;
  return (
    <section aria-label={t("job.photos")}>
      <div className="no-scrollbar scroll-snap-x -mx-4 flex gap-3 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {photos.map((p, i) => (
          <button
            key={p + i}
            type="button"
            onClick={() => setOpen(i)}
            className="relative shrink-0 basis-[85%] overflow-hidden rounded-3xl sm:basis-[48%] lg:basis-[32%]"
            aria-label={`${t("job.enlarge")} ${i + 1}/${photos.length}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p} alt={`${title} ${i + 1}`} loading={i === 0 ? "eager" : "lazy"} className="aspect-[4/3] w-full object-cover" />
            <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold text-white">🔍 {i + 1}/{photos.length}</span>
          </button>
        ))}
      </div>
      {open !== null && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-3"
          role="dialog"
          aria-modal="true"
          onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touch.current === null) return;
            const dx = e.changedTouches[0].clientX - touch.current;
            if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
            touch.current = null;
          }}
        >
          <button onClick={() => setOpen(null)} aria-label="Close" className="absolute right-3 top-3 flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-2xl text-white">
            ✕
          </button>
          {photos.length > 1 && (
            <>
              <button onClick={() => go(-1)} aria-label="Previous" className="absolute left-2 flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-2xl text-white">‹</button>
              <button onClick={() => go(1)} aria-label="Next" className="absolute right-2 flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-2xl text-white">›</button>
            </>
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photos[open]} alt={`${title} ${open + 1}`} className="max-h-[88vh] max-w-full rounded-2xl object-contain" />
          <p className="absolute bottom-4 text-sm text-white/80">{open + 1} / {photos.length}</p>
        </div>
      )}
    </section>
  );
}
