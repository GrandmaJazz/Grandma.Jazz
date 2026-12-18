'use client';

import { useEffect, type RefObject } from 'react';

const directory = '/images/bamboo-close-v1';
const width = 128;
const height = 586;
const closedBottom = 486;
const lastFrame = 87;
const cells = 16;

const within = (n: number, max: number) => Math.min(max, Math.max(0, n));
const rangeStart = (element: HTMLElement) => {
  let top = 0;
  for (let node: HTMLElement | null = element; node; node = node.offsetParent as HTMLElement | null) {
    top += node.offsetTop;
  }
  return top;
};

export function useBambooClose(
  trackRef: RefObject<HTMLDivElement>,
  screenRef: RefObject<HTMLDivElement>,
  spacerRef: RefObject<HTMLDivElement>,
  canvasRef: RefObject<HTMLCanvasElement>,
) {
  useEffect(() => {
    const track = trackRef.current;
    const screen = screenRef.current;
    const spacer = spacerRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!track || !screen || !spacer || !canvas || !context) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const originals: HTMLImageElement[] = [];
    let turns: HTMLImageElement[] | undefined;
    let opening: HTMLImageElement | undefined;
    let hover: HTMLImageElement | undefined;
    let loadStarted = false;
    let disposed = false;
    let active = false;
    let frameRequest = 0;
    let previousFrame = -2;
    let previousLift = -1;
    let start = 0;
    let close = 1;
    let exit = 1;
    let screenHeight = 0;
    let previousProgress = -1;

    function draw(now: number) {
      frameRequest = 0;
      if (!active || !turns || !canvas || !context) return;
      const distance = window.scrollY - start;
      const progress = within(distance / close, 1);
      const lift = within(distance - close, exit);
      const turn = Math.round(progress * lastFrame);
      const breathe = progress < .003 && !!hover && !!opening && document.visibilityState === 'visible'
        && distance > -screenHeight;
      const breathing = breathe ? Math.round((Math.sin(now / 710) * .5 + .5) * 16) : -1;
      const frame = breathing === -1 ? turn : lastFrame + 1 + breathing;
      if (frame !== previousFrame) {
        context.clearRect(0, 0, width, height);
        if (breathing !== -1 && opening && hover) {
          context.drawImage(opening, 0, 0);
          context.drawImage(hover, breathing % 4 * width, Math.floor(breathing / 4) * 176, width, 176, 0, 0, width, 176);
        } else {
          const image = turns[Math.floor(turn / cells)];
          const slot = turn % cells;
          context.drawImage(image, slot % 4 * width, Math.floor(slot / 4) * height, width, height, 0, 0, width, height);
        }
        previousFrame = frame;
      }
      if (progress !== previousProgress) {
        track?.style.setProperty('--gj-bamboo-caption', String(within((progress - .94) / .06, 1)));
        previousProgress = progress;
      }
      if (lift !== previousLift) {
        // The closed object has one transform, travelling one pixel per scroll pixel.
        canvas.style.transform = `translate3d(-50%, ${-lift}px, 0)`;
        canvas.style.visibility = lift >= exit ? 'hidden' : 'visible';
        previousLift = lift;
      }
      if (breathe) requestFrame();
    }
    function requestFrame() {
      if (!frameRequest && !disposed) frameRequest = requestAnimationFrame(draw);
    }
    function reset() {
      active = false;
      track?.removeAttribute('data-bamboo-close');
      if (track) track.style.height = '';
      previousFrame = -2;
      previousProgress = -1;
      previousLift = -1;
    }
    function measure() {
      if (disposed || !track || !screen || !canvas || !spacer) return;
      if (reduce.matches || !turns) {
        reset();
        return;
      }
      start = rangeStart(track);
      // Don't insert a long pinned track beneath a restored scroll position.
      if (!active && window.scrollY > start + 64) return;
      close = Math.max(260, Math.min(470, Math.round(window.innerHeight * .58)));
      const seat = spacer.getBoundingClientRect().top - screen.getBoundingClientRect().top;
      exit = Math.max(1, Math.ceil(seat + canvas.offsetTop + canvas.offsetHeight * closedBottom / height + 12));
      screenHeight = screen.offsetHeight;
      track.style.height = `${Math.ceil(screenHeight + close + exit)}px`;
      active = true;
      if (frameRequest) cancelAnimationFrame(frameRequest);
      draw(performance.now());
      track.setAttribute('data-bamboo-close', '');
    }
    function takeImage(name: string): Promise<HTMLImageElement> {
      const img = new window.Image();
      originals.push(img);
      return new Promise((resolve, reject) => {
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = `${directory}/${name}.webp`;
      });
    }
    function load() {
      if (reduce.matches || loadStarted) return;
      loadStarted = true;
      Promise.all(Array.from({ length: 6 }, (_, i) => takeImage(`turn-${i}`)))
        .then((images) => { if (!disposed) { turns = images; measure(); } })
        .catch(() => { if (!disposed) reset(); });
      Promise.all([takeImage('open'), takeImage('hover')])
        .then(([still, breath]) => { if (!disposed) { opening = still; hover = breath; requestFrame(); } })
        .catch(() => { /* A missing optional hover still leaves the scroll motion available. */ });
    }
    function onScroll() {
      if (active) requestFrame();
      else if (turns && !reduce.matches && track && window.scrollY <= rangeStart(track) + 64) measure();
    }
    function motionChanged() { load(); measure(); }
    const observer = new ResizeObserver(measure);
    observer.observe(screen);
    observer.observe(spacer);
    window.addEventListener('resize', measure, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', requestFrame);
    reduce.addEventListener('change', motionChanged);
    document.fonts?.ready.then(measure).catch(() => {});
    load();
    return () => {
      disposed = true;
      observer.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', requestFrame);
      reduce.removeEventListener('change', motionChanged);
      if (frameRequest) cancelAnimationFrame(frameRequest);
      for (const img of originals) { img.onload = null; img.onerror = null; }
      reset();
    };
  }, [trackRef, screenRef, spacerRef, canvasRef]);
}
