"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

/** One reader for the index and articles; native scrolling keeps links/zoom intact. */
export default function JournalAutoScroll() {
  return <JournalReaderControl key={usePathname()} />;
}

function JournalReaderControl() {
  const [enabled, setEnabled] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!enabled) return;
    let frame = 0;
    let previous = 0;
    let position = window.scrollY;
    let velocity = 0;
    let resumeAt = performance.now() + 300;
    let disposed = false;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pause = () => {
      resumeAt = performance.now() + 3000;
      previous = 0;
      velocity = 0;
      position = window.scrollY;
    };
    // A manual gesture takes over for good; never interrupt touch momentum.
    const stop = () => {
      disposed = true;
      cancelAnimationFrame(frame);
      setEnabled(false);
    };
    const manualPointer = (event: Event) => {
      if (root.current?.contains(event.target as Node)) return;
      stop();
    };
    const key = (event: KeyboardEvent) => {
      if (root.current?.contains(event.target as Node) && (event.key === " " || event.key === "Enter")) return;
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " ", "Tab"].includes(event.key)) stop();
    };
    const stopForReducedMotion = () => { if (reduceMotion.matches) stop(); };
    const tick = (now: number) => {
      if (disposed) return;
      const dt = previous ? Math.min((now - previous) / 1000, 0.05) : 0;
      previous = now;
      const focused = document.activeElement;
      const blocked = document.hidden || now < resumeAt ||
        Boolean(focused?.matches("input, textarea, select, [contenteditable=true]")) ||
        Boolean(document.querySelector('[aria-modal="true"]')) ||
        [document.body, document.documentElement].some(el => getComputedStyle(el).overflowY === "hidden") ||
        (window.visualViewport?.scale ?? 1) > 1.01 || Boolean(window.getSelection()?.toString());
      if (blocked) {
        position = window.scrollY;
        velocity = 0;
      } else {
        // The viewport can still be moving after a touch on the control.
        // Rebase instead of writing a stale position over native momentum.
        if (Math.abs(position - window.scrollY) > 1) {
          pause();
          frame = requestAnimationFrame(tick);
          return;
        }
        // Keep fractional position; repeatedly adding to rounded scrollY jitters.
        // Exponential easing gives the same gentle pickup at any refresh rate.
        velocity += (18 - velocity) * (1 - Math.exp(-dt / 0.6));
        const content = root.current?.closest("[data-journal-reader]");
        const bottom = content ? content.getBoundingClientRect().bottom + window.scrollY : document.documentElement.scrollHeight;
        const end = Math.max(0, bottom - window.innerHeight);
        if (window.scrollY >= end - 1) {
          setEnabled(false);
          return;
        }
        position = Math.min(position + velocity * dt, end);
        window.scrollTo({ top: position, behavior: "instant" as ScrollBehavior });
      }
      frame = requestAnimationFrame(tick);
    };
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("pointerdown", manualPointer, { passive: true });
    window.addEventListener("touchstart", manualPointer, { passive: true });
    window.addEventListener("keydown", key);
    document.addEventListener("visibilitychange", pause);
    reduceMotion.addEventListener("change", stopForReducedMotion);
    frame = requestAnimationFrame(tick);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("pointerdown", manualPointer);
      window.removeEventListener("touchstart", manualPointer);
      window.removeEventListener("keydown", key);
      document.removeEventListener("visibilitychange", pause);
      reduceMotion.removeEventListener("change", stopForReducedMotion);
    };
  }, [enabled]);

  return <div ref={root} className="journal-autoscroll-control" data-running={enabled}>
    <button type="button" className="gj-cta gj-cta--quiet gj-cta--compact"
      aria-label={enabled ? "Pause automatic scrolling" : "Start automatic scrolling"}
      aria-pressed={enabled} onClick={() => setEnabled(value => !value)}>
      {enabled ? "Pause scroll" : "Auto-scroll"}
    </button>
  </div>;
}
