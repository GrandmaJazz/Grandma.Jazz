import { blankPage, type GarmentsIssue, type GarmentsPageAsset } from "./issues";
import defaultReverse from "./paper-v4/reverse-default-v4.webp?url";
import defaultClosing from "./paper-v4/closing-default-v4.webp?url";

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
  "013": { reverse: "Just wear what feels like you.", closing: "The clothes can look serious. You don’t have to." },
  "014": { reverse: "A shirt you like is reason enough to wear it.", closing: "An ordinary day is still a day of your life." },
};

const recentEditionSlugs: Record<string, string> = { "013": "edition-141715bd", "014": "edition-ae054999" };
const standardPaper = {
  key: "standard", reverseImage: defaultReverse, closingImage: defaultClosing,
  reverse: "Garments. Vintage. Reworn. Continued.", closing: "With love, Grandma Jazz",
};

export function paperForIssue(issueNumber: string, issueSlug?: string) {
  const number = String(Number(issueNumber)).padStart(3, "0");
  const copy = snippets[number];
  const expectedSlug = recentEditionSlugs[number];
  // New editions inherit the house stock, never another edition’s line.
  if (!copy || (expectedSlug && expectedSlug !== issueSlug)) return standardPaper;
  return { key: number, reverseImage: v4Paper[`./paper-v4/reverse-${number}-v4.webp`] ?? `/garments/paper/reverse-${number}-v3.webp`,
    closingImage: v4Paper[`./paper-v4/closing-${number}-v4.webp`] ?? `/garments/paper/closing-${number}-v3.webp`, ...copy };
}

export function withBrandPaper(issue: GarmentsIssue): GarmentsIssue {
  if (issue.isDevelopmentFixture) return issue;
  const paper = paperForIssue(issue.issueNumber, issue.slug);
  // Keep the existing published 001–012 restorations. Moving forward apply
  // house stock only where there is no authored artwork.
  const legacyRestoration = Number(paper.key) >= 1 && Number(paper.key) <= 12;
  const isUnstyledBeige = (page: GarmentsPageAsset) =>
    !page.image && !!page.blank && (page.blankColor || issue.blankColor) !== "black";
  const backCover = legacyRestoration || isUnstyledBeige(issue.backCover) ? {
    ...issue.backCover, title: "Closing page", blank: false,
    image: paper.closingImage, thumbnail: paper.closingImage,
    alt: paper.key === standardPaper.key
      ? "With love, Grandma Jazz. Garments embossed monogram."
      : `${paper.closing} With love, Grandma Jazz. Garments embossed monogram.`,
    text: paper.closing,
  } : issue.backCover;

  const separator = (page: GarmentsPageAsset): GarmentsPageAsset => ({
    ...page, title: "Garments paper", blank: false,
    image: standardPaper.reverseImage, thumbnail: standardPaper.reverseImage, alt: standardPaper.reverse,
  });
  let pages = issue.pages;
  if (pages.some(isUnstyledBeige)) pages = pages.map(page => isUnstyledBeige(page) ? separator(page) : page);
  // Style the same padding face the reader would otherwise insert. Do not
  // change the original photo order, physical face count or an explicit black stock choice.
  if ((1 + pages.length) % 2 === 0 && issue.blankColor !== "black") {
    pages = [...pages, separator(blankPage)];
  }
  return backCover === issue.backCover && pages === issue.pages ? issue : { ...issue, pages, backCover };
}
