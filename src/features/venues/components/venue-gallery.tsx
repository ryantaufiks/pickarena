"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { photoUrl } from "@/lib/photos";
import { cn } from "@/lib/utils";

type Photo = { id: string; url: string; width: number; height: number };

/** Photo mosaic with a full-screen, swipe/keyboard-friendly viewer. */
export function VenueGallery({ photos, venueName }: { photos: Photo[]; venueName: string }) {
  const [index, setIndex] = useState<number | null>(null);
  const open = index !== null;
  const go = useCallback((d: number) => setIndex((i) => (i === null ? i : (i + d + photos.length) % photos.length)), [photos.length]);
  const [touchX, setTouchX] = useState<number | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, go]);

  const shown = photos.slice(0, 5);
  const extra = photos.length - shown.length;

  return (
    <>
      <div className={cn("grid gap-2", shown.length === 1 ? "grid-cols-1" : "grid-cols-2 sm:grid-cols-4 sm:grid-rows-2")}>
        {shown.map((p, i) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={`Open photo ${i + 1} of ${photos.length}`}
            className={cn(
              "group relative overflow-hidden rounded-2xl bg-secondary",
              shown.length === 1 ? "aspect-[16/9]" : "aspect-[4/3]",
              shown.length > 2 && i === 0 && "col-span-2 sm:row-span-2 sm:aspect-auto",
              shown.length === 2 && "sm:col-span-2",
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photoUrl(p.url, i === 0 ? 1200 : 640)}
              alt={`${venueName} photo ${i + 1}`}
              loading="lazy"
              className="absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-105"
            />
            {i === shown.length - 1 && extra > 0 && (
              <span className="absolute inset-0 grid place-items-center bg-ink/55 text-lg font-semibold text-white">+{extra} more</span>
            )}
            {i === 0 && (
              <span className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-ink/70 px-3 py-1.5 text-xs font-medium text-white backdrop-blur">
                <Expand className="size-3.5" /> {photos.length} photo{photos.length === 1 ? "" : "s"}
              </span>
            )}
          </button>
        ))}
      </div>

      <Dialog open={open} onOpenChange={(v) => !v && setIndex(null)}>
        <DialogContent showCloseButton={false} className="h-dvh max-h-none w-screen max-w-none rounded-none border-0 bg-ink p-0 sm:max-w-none">
          <DialogTitle className="sr-only">{venueName} photos</DialogTitle>
          {open && (
            <div
              className="relative flex h-full flex-col"
              onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
              onTouchEnd={(e) => {
                if (touchX === null) return;
                const dx = e.changedTouches[0].clientX - touchX;
                if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
                setTouchX(null);
              }}
            >
              <div className="flex items-center justify-between p-4 text-sm text-white/70">
                <span>{index + 1} / {photos.length}</span>
                <button type="button" aria-label="Close" onClick={() => setIndex(null)} className="grid size-10 place-items-center rounded-full text-white hover:bg-white/10">
                  <X className="size-5" />
                </button>
              </div>
              <div className="relative flex-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  key={photos[index].id}
                  src={photoUrl(photos[index].url, 2000)}
                  alt={`${venueName} photo ${index + 1}`}
                  className="absolute inset-0 m-auto max-h-full max-w-full object-contain px-2"
                />
              </div>
              {photos.length > 1 && (
                <>
                  <button type="button" aria-label="Previous photo" onClick={() => go(-1)} className="absolute left-3 top-1/2 hidden size-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:grid">
                    <ChevronLeft />
                  </button>
                  <button type="button" aria-label="Next photo" onClick={() => go(1)} className="absolute right-3 top-1/2 hidden size-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:grid">
                    <ChevronRight />
                  </button>
                  <div className="flex justify-center gap-2 overflow-x-auto p-4">
                    {photos.map((p, i) => (
                      <button key={p.id} type="button" aria-label={`Photo ${i + 1}`} onClick={() => setIndex(i)} className={cn("relative size-14 shrink-0 overflow-hidden rounded-lg opacity-50 transition", i === index && "opacity-100 ring-2 ring-brand")}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={photoUrl(p.url, 120)} alt="" className="absolute inset-0 size-full object-cover" />
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
