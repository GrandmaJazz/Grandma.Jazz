export const READER_PREVIEW_EDGE = 1024;
export function readerPixelRatio(ratio: number, width: number, height: number, touch: boolean) {
  const mobile = touch || width < 900;
  const pixels = Math.max(1, width * height);
  return Math.min(Math.max(1, ratio || 1), mobile ? 2 : 3, Math.sqrt((mobile ? 3_000_000 : 6_000_000) / pixels));
}
export function zoomTextureEdge(touch: boolean, narrow: boolean, maxTextureSize: number) {
  return Math.min(touch || narrow ? 2048 : 3072, maxTextureSize);
}
