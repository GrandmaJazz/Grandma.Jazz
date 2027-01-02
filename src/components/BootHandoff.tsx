'use client';

import { useEffect } from 'react';

// The shell can accept Skip before the album artwork is ready. Stop the
// watchdog at that point, but let the original record finish the handoff.
export default function BootHandoff() {
  useEffect(() => {
    const boot = document.getElementById('gj-boot');
    const mark = boot?.querySelector<HTMLElement>('.gj-boot-mark');
    const video = mark?.querySelector('video');
    if (!boot || !mark || !video) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let shellReady = false;
    let waiting = true;

    const stop = () => {
      video.classList.remove('gj-playing');
      if (!video.hasAttribute('src')) return;
      video.pause();
      video.removeAttribute('src');
      video.load();
    };

    // The CSS entrance runs from first paint, including time before hydration.
    // No media request until the still has completed its fade (500 + 150 ms).
    const play = () => {
      if (!waiting || motion.matches || video.hasAttribute('src') ||
          getComputedStyle(mark).opacity !== '1') return;
      video.muted = true;
      video.src = '/motion/Grandma-Jazz-Motion-v1.mp4';
      void video.play().catch(() => { /* Keep the still on autoplay refusal. */ });
    };
    const playing = () => {
      if (waiting && !motion.matches && !video.paused) video.classList.add('gj-playing');
    };
    const fallback = () => video.classList.remove('gj-playing');
    const preference = () => motion.matches ? stop() : play();

    const sync = () => {
      const picker = document.querySelector('[data-gj-picker-loading]');
      if (!waiting && picker) {
        // A replay or back-forward restoration is a fresh wait.
        stop();
        for (const animation of mark.getAnimations()) animation.currentTime = 0;
      }
      waiting = !shellReady || !!picker;
      boot.setAttribute('aria-label', picker?.getAttribute('data-gj-picker-loading') || 'Loading Grandma Jazz');
      if (picker) boot.classList.add('gj-boot--picker');
      boot.classList.toggle('gj-boot--done', !waiting);
      if (waiting) {
        play();
      } else {
        // Freeze the current frame through the exit, with no minimum dwell.
        video.pause();
        if (motion.matches || getComputedStyle(boot).visibility === 'hidden') stop();
      }
    };
    const finish = (event: TransitionEvent) => {
      if (!waiting && event.target === boot && event.propertyName === 'opacity') stop();
    };
    const ready = () => {
      shellReady = true;
      (window as typeof window & { __gjBooted?: boolean }).__gjBooted = true;
      try { window.sessionStorage.removeItem('gj-boot-retry'); } catch { /* storage disabled */ }
      sync();
    };

    mark.addEventListener('animationend', play);
    video.addEventListener('playing', playing);
    video.addEventListener('error', fallback);
    boot.addEventListener('transitionend', finish);
    motion.addEventListener('change', preference);
    window.addEventListener('gj-picker-change', sync);
    window.addEventListener('gj-home-ready', ready, { once: true });
    if (window.location.pathname !== '/' ||
        (window as typeof window & { __gjHomeReady?: boolean }).__gjHomeReady) ready();
    else sync();

    return () => {
      mark.removeEventListener('animationend', play);
      video.removeEventListener('playing', playing);
      video.removeEventListener('error', fallback);
      boot.removeEventListener('transitionend', finish);
      motion.removeEventListener('change', preference);
      window.removeEventListener('gj-picker-change', sync);
      window.removeEventListener('gj-home-ready', ready);
      stop();
    };
  }, []);

  return null;
}
