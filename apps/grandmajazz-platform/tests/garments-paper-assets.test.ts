import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { isBrandedPaperAsset, paperForIssue, readerPaperGrain } from "../client/src/garments/brandPaper";

describe("delivered paper artwork", () => {
  it("textures artwork and blank pages without double-coating baked faces or changing shelf thumbs", () => {
    const blank = { id: "closing", title: "Blank page", alt: "Blank page", blank: true };
    const issue = { blankColor: "paper" as const };
    expect(readerPaperGrain(blank, issue)).toBe(.15);
    expect(readerPaperGrain(blank, { blankColor: "black" })).toBe(.32);
    expect(readerPaperGrain({ ...blank, blankColor: "black" }, issue)).toBe(.32);
    expect(readerPaperGrain({ ...blank, image: "/artwork.webp" }, issue)).toBe(.15);
    expect(readerPaperGrain({ ...blank, image: paperForIssue("005").reverseImage }, issue)).toBe(0);
    expect(readerPaperGrain({ ...blank, image: paperForIssue("013").reverseImage }, issue)).toBe(0);
    expect(readerPaperGrain({ ...blank, image: "/cover.webp" }, issue, false)).toBe(0);
  });

  it.each(Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(3, "0")))
    ("retains visible natural fibres in issue %s at phone and desktop sizes", async issue => {
      const paper = paperForIssue(issue);
      for (const [face, image] of [["reverse", paper.reverseImage], ["closing", paper.closingImage]] as const) {
        expect(image).toContain(`${face}-${issue}-v4.webp`);
        expect(isBrandedPaperAsset(image!)).toBe(true);
        const file = new URL(`../client/src/garments/paper-v4/${face}-${issue}-v4.webp`, import.meta.url);
        for (const width of [390, 820]) {
          const height = Math.round(width * 4 / 3);
          const patch = await sharp(file.pathname).resize(width, height)
            .extract({ left: Math.round(width * .1), top: Math.round(height * .1), width: Math.round(width * .8), height: Math.round(height * .25) }).png().toBuffer();
          const sample = await sharp(patch).stats();
          // This unprinted patch was almost uniform (stdev < .3) when the SVG
          // decoder discarded its embedded WebP background during export.
          expect(sample.channels[0].stdev, `${image} at ${width}px`).toBeGreaterThan(1.2);
          expect(sample.channels[0].mean).toBeGreaterThan(230);
        }
      }
    });
});
