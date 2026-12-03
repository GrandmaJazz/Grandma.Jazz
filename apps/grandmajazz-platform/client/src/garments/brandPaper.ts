import type { GarmentsIssue, GarmentsPageAsset } from "./issues";

// Vite emits these into the asset directory the platform deployment publishes.
const v4Paper = import.meta.glob<string>("./paper-v4/*.webp", { eager: true, import: "default", query: "?url" });
const v4PaperURLs = new Set(Object.values(v4Paper));
export const isBrandedPaperAsset = (url: string) => url.startsWith("/garments/paper/") || v4PaperURLs.has(url);

export function readerPaperGrain(page: GarmentsPageAsset, issue: Pick<GarmentsIssue, "blankColor">, enabled = true) {
  if (!enabled || page.fixture || (page.image ? isBrandedPaperAsset(page.image) : !page.blank)) return 0;
  // Clear fibres against black stock without replacing its underlying color.
  return !page.image && (page.blankColor || issue.blankColor) === "black" ? .32 : .15;
}

// Paper copy is taken from the approved Garments Canva master and public brand bio.
const snippets: Record<string, { reverse: string; closing: string }> = {
  "001": { reverse: "Pieces with history. Given new life.", closing: "Your story is waiting. Discover your piece of the past." },
  "002": { reverse: "Not factory new. Human new.", closing: "Somebody else will wear it again." },
  "003": { reverse: "Still catching eyes. Still got somewhere to go.", closing: "One piece only. Come find it." },
  "004": { reverse: "Not everything old needs replacing.", closing: "Real clothes look lived in." },
  "005": { reverse: "Still wearable. Still wanted.", closing: "Wear what exists. Still wearable. Still wanted." },
  "006": { reverse: "Old is the point. Not the problem.", closing: "Your next favourite might already exist." },
  "007": { reverse: "Playing it safe is overrated. Always has been.", closing: "Boring never becomes vintage. Worth remembering." },
  "008": { reverse: "No noise. No rush. No problem.", closing: "Classic never needs reinventing. Worth holding onto." },
  "009": { reverse: "It wasn’t made to match. That was never the point.", closing: "Some things you can’t fake. This is one of them." },
  "010": { reverse: "No rules. No repeats. No regrets.", closing: "Built for the life you actually live." },
  "011": { reverse: "Oversized, not overthought.", closing: "More jacket. Less effort. For coffee runs, long days, late nights." },
  "012": { reverse: "No trend. No season. No expiry date.", closing: "It already had one life. This one is yours." },
};

export function paperForIssue(issueNumber: string) {
  const number = String(Number(issueNumber)).padStart(3, "0");
  const copy = snippets[number];
  // An edition without custom paper must not borrow another edition’s words.
  if (!copy) return { key: "neutral", reverseImage: "/garments/paper/natural-paper-v2.webp", reverse: "Textured beige paper" };
  return { key: number, reverseImage: v4Paper[`./paper-v4/reverse-${number}-v4.webp`] ?? `/garments/paper/reverse-${number}-v3.webp`,
    closingImage: v4Paper[`./paper-v4/closing-${number}-v4.webp`] ?? `/garments/paper/closing-${number}-v3.webp`, ...copy };
}

const edition013Closing = "The clothes can look serious. You don’t have to.";

export function withBrandPaper(issue: GarmentsIssue): GarmentsIssue {
  if (issue.isDevelopmentFixture) return issue;
  // Complete the published 013 without replacing a closing later supplied
  // through the editorial manifest, or touching its cover or inside pages.
  if (issue.slug === "edition-141715bd" && issue.backCover.blank && !issue.backCover.image) {
    const image = v4Paper["./paper-v4/closing-013-v4.webp"];
    if (image) return { ...issue, backCover: { ...issue.backCover, title: "Closing page", blank: false,
      image, thumbnail: image, alt: `${edition013Closing} With love, Grandma Jazz. Garments embossed monogram.`, text: edition013Closing } };
  }
  const paper = paperForIssue(issue.issueNumber);
  if (!("closingImage" in paper)) return issue;
  return { ...issue, backCover: { ...issue.backCover, image: paper.closingImage, thumbnail: paper.closingImage, alt: `${paper.closing} With love, Grandma Jazz. Garments embossed monogram.`, text: paper.closing } };
}
