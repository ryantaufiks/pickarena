"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  heading: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  /** Accessible name for the scrollable list, e.g. "Upcoming programs". */
  label: string;
};

/**
 * Horizontal snap carousel. Touch/trackpad users swipe; on desktop, arrow
 * buttons beside the heading move one card at a time and disable at the ends.
 */
export function ScrollRail({ heading, children, className, label }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const update = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    update();
    el.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [update]);

  /** Jump to the next/previous card's snap position (works with scroll-snap and at the ends). */
  function scrollByCard(direction: 1 | -1) {
    const el = trackRef.current;
    if (!el) return;
    const padding = parseFloat(getComputedStyle(el).scrollPaddingLeft) || 0;
    const origin = el.getBoundingClientRect().left;
    const max = el.scrollWidth - el.clientWidth;
    const stops = Array.from(el.children, (card) =>
      Math.min(max, Math.max(0, card.getBoundingClientRect().left - origin + el.scrollLeft - padding)),
    );
    const current = el.scrollLeft;
    const target =
      direction === 1
        ? (stops.find((x) => x > current + 2) ?? max)
        : ([...stops].reverse().find((x) => x < current - 2) ?? 0);
    // Snap points would fight the programmatic animation; pause snapping until it ends.
    el.style.scrollSnapType = "none";
    const restore = () => {
      el.style.scrollSnapType = "";
      el.removeEventListener("scrollend", restore);
    };
    el.addEventListener("scrollend", restore);
    window.setTimeout(restore, 800); // fallback for browsers without `scrollend`
    el.scrollTo({ left: target, behavior: "smooth" });
  }

  const button =
    "grid size-11 place-items-center rounded-full bg-ink text-brand transition hover:scale-105 disabled:scale-100 disabled:bg-secondary disabled:text-muted-foreground/40";

  return (
    <div className={cn("flex flex-col gap-8", className)}>
      <div className="container-page flex items-end justify-between gap-4">
        {heading}
        <div className="hidden shrink-0 gap-2 md:flex">
          <button type="button" className={button} onClick={() => scrollByCard(-1)} disabled={!canPrev} aria-label="Previous">
            <ChevronLeft className="size-5" />
          </button>
          <button type="button" className={button} onClick={() => scrollByCard(1)} disabled={!canNext} aria-label="Next">
            <ChevronRight className="size-5" />
          </button>
        </div>
      </div>
      <div
        ref={trackRef}
        role="region"
        aria-label={label}
        className="scrollbar-none container-page flex snap-x snap-proximity scroll-px-4 gap-4 overflow-x-auto pb-2 sm:scroll-px-6 lg:scroll-px-8"
      >
        {children}
      </div>
    </div>
  );
}
