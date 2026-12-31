"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

const QUIET_KEY = "gj-journal-manual-scroll-v1";
const IDLE_DELAY = 4500;
const ENTRY_DELAY = 2200;

/** Magazine browsing and article reading use the same gentle native reader.
 * Every real gesture takes priority; a quiet pause persists between pages. */
export default function JournalAutoScroll() {
  const path = usePathname();
  return <JournalReaderControl key={path} pace={/^\/blogs\/?$/.test(path) ? 18 : 13} />;
}

function JournalReaderControl({ pace }: { pace: number }) {
  const [enabled, setEnabled] = useState(true);
  const [inView, setInView] = useState(true);
  const root = useRef<HTMLDivElement>(null);

  const toggle = () => {
    const next = !enabled;
    try {
      if (next) window.sessionStorage.removeItem(QUIET_KEY);
      else window.sessionStorage.setItem(QUIET_KEY, "paused");
    } catch { /* Storage-disabled browsers still work in this page. */ }
    setEnabled(next);
  };

  useEffect(() => {
    if (!enabled) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    try {
      if (reduceMotion.matches || window.sessionStorage?.getItem(QUIET_KEY) === "paused") {
        setEnabled(false);
        return;
      }
    } catch {
      if (reduceMotion.matches) { setEnabled(false); return; }
    }
    let frame = 0;
    let previous = 0;
    let position = window.scrollY;
    let velocity = 0;
    let resumeAt = performance.now() + ENTRY_DELAY;
    let disposed = false;
    let touchActive = false;
    const pointers = new Set<number>();
    const yieldToVisitor = () => {
      resumeAt = performance.now() + IDLE_DELAY;
      previous = 0;
      velocity = 0;
      position = window.scrollY;
    };
    const isReaderButton = (event: Event) => Boolean(root.current?.contains(event.target as Node));
    const pointerDown = (event: PointerEvent) => {
      if (isReaderButton(event)) return;
      pointers.add(event.pointerId);
      yieldToVisitor();
    };
    const pointerUp = (event: PointerEvent) => {
      if (pointers.delete(event.pointerId)) yieldToVisitor();
    };
    const touchStart = (event: TouchEvent) => {
      if (isReaderButton(event)) return;
      touchActive = true;
      yieldToVisitor();
    };
    const touchEnd = (event: TouchEvent) => {
      if (!touchActive) return;
      touchActive = Boolean(event.touches?.length);
      yieldToVisitor();
    };
    const key = (event: KeyboardEvent) => {
      if (isReaderButton(event) && (event.key === " " || event.key === "Enter")) return;
      if (["ArrowUp","ArrowDown","PageUp","PageDown","Home","End"," ","Tab"].includes(event.key)) yieldToVisitor();
    };
    const stopForReducedMotion = () => { if (reduceMotion.matches) setEnabled(false); };
    const tick = (now: number) => {
      if (disposed) return;
      const dt = previous ? Math.min((now - previous) / 1000, 0.05) : 0;
      previous = now;
      // Touch inertia, native scrolling, trackpad movement and layout shifts
      // always rebase before we write. The idle clock restarts on every native
      // movement, so auto-scroll cannot race an iPhone's momentum.
      if (Math.abs(window.scrollY - position) > 1) yieldToVisitor();
      const content = root.current?.closest("[data-journal-reader]");
      const bottom = content ? content.getBoundingClientRect().bottom + window.scrollY : document.documentElement.scrollHeight;
      const end = Math.max(0, bottom - window.innerHeight);
      if (window.scrollY >= end - 1) { setEnabled(false); return; }
      const focused = document.activeElement;
      const occupied = touchActive || pointers.size > 0 || document.hidden ||
        Boolean(focused?.matches("input, textarea, select, iframe, audio, video, [contenteditable=true]")) ||
        Boolean(document.querySelector('[aria-modal="true"]')) ||
        [document.body, document.documentElement].some(el => getComputedStyle(el).overflowY === "hidden") ||
        (window.visualViewport?.scale ?? 1) > 1.01 || Boolean(window.getSelection()?.toString());
      if (occupied) {
        resumeAt = now + IDLE_DELAY;
        position = window.scrollY;
        velocity = 0;
      } else if (now < resumeAt) {
        position = window.scrollY;
        velocity = 0;
      } else {
        // Fractional position and time-based easing avoid low-refresh jitter.
        velocity += (pace - velocity) * (1 - Math.exp(-dt / 0.6));
        position = Math.min(position + velocity * dt, end);
        window.scrollTo({ top: position, behavior: "instant" as ScrollBehavior });
      }
      frame = requestAnimationFrame(tick);
    };
    window.addEventListener("wheel", yieldToVisitor, { passive: true });
    window.addEventListener("pointerdown", pointerDown, { passive: true });
    window.addEventListener("pointerup", pointerUp, { passive: true });
    window.addEventListener("pointercancel", pointerUp, { passive: true });
    window.addEventListener("touchstart", touchStart, { passive: true });
    window.addEventListener("touchend", touchEnd, { passive: true });
    window.addEventListener("touchcancel", touchEnd, { passive: true });
    window.addEventListener("keydown", key);
    document.addEventListener("visibilitychange", yieldToVisitor);
    reduceMotion.addEventListener("change", stopForReducedMotion);
    frame = requestAnimationFrame(tick);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("wheel", yieldToVisitor);
      window.removeEventListener("pointerdown", pointerDown);
      window.removeEventListener("pointerup", pointerUp);
      window.removeEventListener("pointercancel", pointerUp);
      window.removeEventListener("touchstart", touchStart);
      window.removeEventListener("touchend", touchEnd);
      window.removeEventListener("touchcancel", touchEnd);
      window.removeEventListener("keydown", key);
      document.removeEventListener("visibilitychange", yieldToVisitor);
      reduceMotion.removeEventListener("change", stopForReducedMotion);
    };
  }, [enabled, pace]);

  useEffect(() => {
    const element = root.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(entries => setInView(entries.some(e => e.isIntersecting)), { threshold: 0.1 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return <div ref={root} className="journal-autoscroll-control" data-running={enabled}>
    <button type="button" className="gj-cta gj-cta--quiet gj-cta--compact"
      aria-label={enabled ? "Pause automatic scrolling" : "Start automatic scrolling"}
      aria-pressed={enabled} onClick={toggle}>
      {enabled ? "Pause scroll" : "Auto-scroll"}
    </button>
    {enabled && !inView && (
      <button type="button" aria-label="Pause automatic scrolling" title="Pause automatic scrolling"
        className="gj-journal-pause-float" onClick={toggle}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor"><rect x="7" y="5" width="3" height="14" rx="1"/><rect x="14" y="5" width="3" height="14" rx="1"/></svg>
      </button>
    )}
  </div>;
}
