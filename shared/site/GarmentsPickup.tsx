import { editionSaleStatus } from "./garmentsEditionSaleStatus";

// Priced featured garments; never price by shelf order or conflate with shop stock.
const pieces = new Map<string, readonly [string, string, 1000 | 1500 | 2000]>([
  ["test-a8092e48", ["001", "Floral piece", 1000]],
  ["tweet-2-c862541f", ["002", "Rust sleeveless vest", 1500]],
  ["test-3-34381f47", ["003", "Yellow open-weave piece", 1000]],
  ["test-4-f97a777a", ["004", "Rust-flecked textured piece", 1500]],
  ["edition-6e5e699d", ["006", "Patterned knit jumper", 1500]],
  ["edition-16603c1b", ["008", "Blue plaid shirt", 1000]],
  ["edition-a51c41e3", ["009", "Brown patterned shirt", 1000]],
  ["edition-9ae373fc", ["010", "Olive piece", 1500]],
  ["edition-fc27c3d8", ["011", "Oversized brown coat", 2000]],
  ["edition-0d2760c0", ["012", "Blue knit vest", 1500]],
  ["edition-141715bd", ["013", "Light-blue short-sleeve shirt", 1000]],
  ["edition-dfc1741b", ["015", "Textured brown collared shirt", 1000]],
]);

// This edition is priced for enquiries only; it is not enabled for checkout.
const enquiryPieces = new Map<string, readonly [string, string, 1000 | 1500 | 2000]>([
  ["edition-ae054999", ["014", "Colour-block shirt", 1000]],
]);

export function garmentCartPiece(slug: unknown) {
  const item = typeof slug === "string" ? pieces.get(slug) : undefined;
  return item && { issue: item[0], name: `GARMENTS ${item[0]} · ${item[1]}`, price: `฿${item[2].toLocaleString("en-US")}` };
}
export const garmentCartSlugs = Array.from(pieces.keys());

export function garmentsPickup(edition: { id?: string; slug: string; issueNumber: string; isDevelopmentFixture?: boolean }) {
  const item = pieces.get(edition.slug) ?? enquiryPieces.get(edition.slug);
  if (!item || !edition.id || item[0] !== edition.issueNumber || editionSaleStatus({ ...edition, id: edition.id }) !== "not-sold") return;
  return { name: item[1], price: `฿${item[2].toLocaleString("en-US")}` };
}

export { GarmentsPickupDetails } from "./GarmentsPickupCopy";
