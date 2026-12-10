import type { CurlDirection } from "./curl";

export const readerTiming = { pickup: 380, opening: 460, turn: 260, focus: 220, closing: 240, returning: 380 } as const;

export const DESKTOP_PAGE_TURNS_QUERY = "(min-width: 900px) and (hover: hover) and (pointer: fine)";
export const DESKTOP_PAGE_TURN_GUTTER = 62;
export const desktopPageTurnInset = (width: number, artworkWidth: number) =>
  Math.max(8, Math.min(92, (width - artworkWidth) / 4 - 22));

type ReaderArtworkBounds = { left: number; right: number; bottom: number; top: number };
export function mousePageTurnTarget(x: number, y: number, frame: ReaderArtworkBounds, trim: number): {
  direction: CurlDirection; area: "margin" | "trim";
} | null {
  const { left, right, bottom, top } = frame;
  if (x < left) return { direction: "backward", area: "margin" };
  if (x > right) return { direction: "forward", area: "margin" };
  if (y < bottom || y > top) {
    return { direction: x < (left + right) / 2 ? "backward" : "forward", area: "margin" };
  }
  const edge = Math.min(Math.max(0, trim), (right - left) / 4);
  if (x <= left + edge) return { direction: "backward", area: "trim" };
  if (x >= right - edge) return { direction: "forward", area: "trim" };
  return null;
}

export function fitReader(width: number, height: number, pageWidth: number, pageHeight: number, turnGutter = 0) {
  const w = Math.max(1, width), h = Math.max(1, height);
  const inset = w < 700 ? 8 : 16;
  const usableWidth = Math.max(1, w - inset * 2), usableHeight = Math.max(1, h - inset * 2);
  const spreadPageWidth = Math.min(usableWidth / 2, usableHeight * pageWidth / pageHeight);
  const single = w < 900 || spreadPageWidth < 360;
  const inlineInset = Math.max(inset, turnGutter);
  const artworkWidth = Math.max(1, w - inlineInset * 2);
  const scale = Math.min(artworkWidth / (pageWidth * (single ? 1 : 2)), usableHeight / pageHeight);
  return { single, scale, pagePixels: pageWidth * scale, heightPixels: pageHeight * scale, inset, inlineInset };
}

export function releaseDuration(progress: number, complete: boolean, velocity = 0, automatic = false, single = false) {
  if (automatic) return single ? 480 : 460;
  const remaining = Math.abs((complete ? 1 : 0) - progress);
  if (single) return Math.max(220, Math.min(560, 360 + remaining * 180 - Math.min(2, Math.abs(velocity)) * 140));
  return Math.max(250, Math.min(460, 280 + remaining * 180 - Math.min(1.5, Math.abs(velocity)) * 40));
}

export function boundedPan(value: number, pageSize: number, visibleSize: number, zoom: number) {
  const limit = Math.max(0, (pageSize * zoom - visibleSize) / 2);
  return Math.max(-limit, Math.min(limit, value));
}

type PinchPoint = { x: number; y: number };
export const READER_PINCH_RETURN_MS = 180;
export const READER_PINCH_LIMIT = 2.75;

// The fixed artwork point under the initial midpoint follows the fingers'
// current midpoint, even when they move while holding the same magnification.
export function heldPinchLayout(
  first: PinchPoint, second: PinchPoint,
  initial: PinchPoint & { distance: number }, centre: PinchPoint, worldPerPixel: number,
) {
  const distance = Math.hypot(first.x - second.x, first.y - second.y);
  const zoom = Math.min(READER_PINCH_LIMIT, Math.max(1, distance / Math.max(16, initial.distance)));
  if (zoom === 1) return { zoom, panX: 0, panY: 0 };
  const x = (first.x + second.x) / 2 - centre.x;
  const y = centre.y - (first.y + second.y) / 2;
  return {
    zoom,
    panX: (x - (initial.x - centre.x) * zoom) * worldPerPixel,
    panY: (y - (centre.y - initial.y) * zoom) * worldPerPixel,
  };
}

export function tapZone(fraction: number) { return fraction < .22 ? "previous" : fraction > .78 ? "next" : "centre"; }

export function gestureDirection(deltaX: number, deltaY: number, threshold = 12) {
  if (Math.abs(deltaX) <= threshold || Math.abs(deltaX) <= Math.abs(deltaY) * 1.12) return null;
  return deltaX < 0 ? "forward" as const : "backward" as const;
}

export function phoneGestureDirection(deltaX: number, deltaY: number, edge: boolean, soft = true) {
  if (Math.abs(deltaX) <= (edge ? (soft ? 8 : 3) : (soft ? 12 : 6)) || (!edge && Math.abs(deltaX) <= Math.abs(deltaY) * .8)) return null;
  return deltaX < 0 ? "forward" as const : "backward" as const;
}

// Pointer bursts retain only their latest value until the next render frame.
export function latestFrameValue<T>() {
  let value: T | undefined;
  return { set(next: T) { value = next; }, take() { const next = value; value = undefined; return next; }, clear() { value = undefined; } };
}

// Ease only the first bit of distance off the trim. A held finger must not
// keep revealing more of the page just because an opening timer advanced.
export function mobilePeelTarget(horizontal: number, vertical: number, pagePixels: number, direction: CurlDirection, edge: boolean) {
  const width = Math.max(1, pagePixels);
  const travel = Math.max(0, horizontal);
  const unit = Math.min(1, travel / 42);
  const easing = unit * unit * (3 - 2 * unit);
  const softened = travel * (.12 + .88 * easing);
  // Forward follows the free edge, which can travel two page widths. On a
  // backward turn the visible lip rolls in from the left across one width.
  const span = direction === "forward" ? width * 2 : width;
  const lift = Math.max(-.18, Math.min(.18, -vertical / width));
  // An intentional vertical corner tug may briefly curl the trim without
  // creating a turn or adding horizontal drift to an engaged diagonal drag.
  const corner = edge ? Math.min(.015, Math.abs(lift) * .12) * (1 - unit) : 0;
  return { phase: Math.min(.94, softened / span + corner), lift };
}

export function mobilePeelStep(current: number, target: number, milliseconds: number, maxRate = .0055, age = 100) {
  const dt = Math.max(0, Math.min(34, milliseconds));
  const soft = Math.max(0, Math.min(1, age / 80));
  const response = 34 + (9 - 34) * soft;
  const delta = target - current;
  const step = Math.min(Math.abs(delta), Math.abs(delta) * (1 - Math.exp(-dt / response)), dt * maxRate * (.25 + .75 * soft), .075);
  return dt > 0 && Math.abs(delta) < .0004 ? target : current + Math.sign(delta) * step;
}

export function mobileBackPeelOpacity(phase: number) {
  // The previous sheet begins nearly edge-on, just off the left margin.
  // Reveal it as it rolls in, rather than flashing its full white reverse.
  const t = Math.max(0, Math.min(1, phase / .075));
  return t * t * (3 - 2 * t);
}

// Carry only motion toward the requested landing. The bounded Hermite
// tangent keeps a fast release continuous without oversteering or overshoot.
export function mobileReleasePhase(from: number, to: number, phaseVelocity: number, duration: number, time: number) {
  const t = Math.max(0, Math.min(1, time));
  const delta = to - from;
  const tangent = Math.sign(delta) * Math.min(3 * Math.abs(delta), Math.max(0, Math.sign(delta) * phaseVelocity) * duration);
  return from + t * t * (3 - 2 * t) * delta + t * (1 - t) * (1 - t) * tangent;
}
