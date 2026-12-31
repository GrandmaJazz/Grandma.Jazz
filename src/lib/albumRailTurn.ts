/** One rail animation owns the Swiper translate until a direct gesture takes over. */
type RailSwiper = {
  destroyed: boolean;
  activeIndex: number;
  translate: number;
  slidesGrid: number[];
  allowTouchMove: boolean;
  touchEventsData: { isTouched: boolean; startTranslate: number };
  setTransition: (duration: number) => void;
  setTranslate: (translate: number) => void;
  slideTo: (index: number, speed: number) => unknown;
};

export function createAlbumRailTurn(request = requestAnimationFrame, cancel = cancelAnimationFrame, now = () => performance.now()) {
  let current: { swiper: RailSwiper; frame: number; fromIndex: number; toIndex: number; from: number; to: number } | null = null;
  const settle = (nearest = true) => {
    const turn = current;
    if (!turn) return;
    current = null;
    cancel(turn.frame);
    const { swiper } = turn;
    if (swiper.destroyed) return;
    // Restore touch *before* returning to the browser's incoming pointerdown.
    swiper.touchEventsData.isTouched = false;
    swiper.allowTouchMove = true;
    swiper.setTransition(0);
    const to = !nearest || Math.abs(swiper.translate - turn.to) <= Math.abs(swiper.translate - turn.from);
    swiper.slideTo(to ? turn.toIndex : turn.fromIndex, 0);
  };
  function start(swiper: RailSwiper, toIndex: number, duration: number) {
    if (current || swiper.destroyed || !Number.isFinite(swiper.slidesGrid[toIndex])) return false;
    const turn = { swiper, frame: 0, fromIndex: swiper.activeIndex, toIndex, from: swiper.translate, to: -swiper.slidesGrid[toIndex] };
    current = turn;
    const started = now();
    swiper.allowTouchMove = false;
    swiper.setTransition(0);
    function tick(time: number) {
      if (current !== turn) return; // canceled frames cannot lock a later gesture
      if (swiper.destroyed) { current = null; return; }
      const t = Math.min(1, (time - started) / duration);
      if (t === 1) { settle(false); return; }
      const glide = t*t*(3-2*t);
      swiper.touchEventsData.startTranslate = turn.from;
      swiper.touchEventsData.isTouched = true;
      swiper.setTranslate(turn.from + (turn.to - turn.from)*glide);
      swiper.touchEventsData.isTouched = false;
      turn.frame = request(tick);
    }
    turn.frame = request(tick);
    return true;
  }
  return { start, settle, active: () => current !== null };
}
