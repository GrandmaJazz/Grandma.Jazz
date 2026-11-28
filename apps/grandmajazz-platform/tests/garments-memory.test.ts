import { describe, expect, it } from "vitest";
import { readerPixelRatio, zoomTextureEdge } from "../client/src/garments/readerMemory";

describe("reader allocation budgets", () => {
  it.each([[390,844,3,true],[1024,1366,3,true],[1440,1050,3,false],[4096,2160,3,false]] as const)("bounds the drawing buffer at %sx%s", (width,height,ratio,touch) => {
    const dpr=readerPixelRatio(ratio,width,height,touch);
    expect(width*height*dpr*dpr).toBeLessThanOrEqual((touch||width<900?3_000_000:6_000_000)+1);
    expect(dpr).toBeLessThanOrEqual(ratio);
  });
  it("bounds touch zoom on tablets too, independently of orientation", () => {
    expect(zoomTextureEdge(true,false,8192)).toBe(2048);
    expect(zoomTextureEdge(false,true,8192)).toBe(2048);
    expect(zoomTextureEdge(false,false,8192)).toBe(3072);
    expect(zoomTextureEdge(true,false,1024)).toBe(1024);
  });
});
