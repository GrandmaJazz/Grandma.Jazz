/** Isolate the playback clock from the whole site's React context. */
export function createPlaybackClock() {
  let position = 0;
  const listeners = new Set<() => void>();
  return {
    getSnapshot: () => position,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    set(next: number) {
      if (!Number.isFinite(next)) return;
      const value = Math.max(0, Math.floor(next));
      if (value === position) return;
      position = value;
      listeners.forEach(listener => listener());
    },
  };
}
