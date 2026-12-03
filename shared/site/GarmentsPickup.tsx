import { GARMENTS_INSTAGRAM_PROFILE } from "./GarmentsFitSizingNote";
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
]);

export function garmentsPickup(edition: { id?: string; slug: string; issueNumber: string; isDevelopmentFixture?: boolean }) {
  const item = pieces.get(edition.slug);
  if (!item || !edition.id || item[0] !== edition.issueNumber || editionSaleStatus({ ...edition, id: edition.id }) !== "not-sold") return;
  return { name: item[1], price: `฿${item[2].toLocaleString("en-US")}` };
}

export function GarmentsPickupDetails({ name, price, issueNumber }: { name: string; price: string; issueNumber: string }) {
  return <>
    <p className="garments-pickup-price">{price}</p>
    <p><strong>{name}</strong> · Edition {issueNumber}<br />Café pickup · Kamala</p>
    <p>One of a kind. Pre-loved, with small repairs by local aunties where needed. See how it fits on Joy in the edition.</p>
    <p><strong className="garments-pickup-accent">25% of proceeds</strong> go to the Phuket Social Welfare Development Centre for Older Persons, supporting local grandparents.</p>
    <a className="gj-cta gj-cta--compact" href="https://ig.me/m/garments_grandmajazz" target="_blank" rel="noopener noreferrer">Ask Joy about pickup</a>
    <a className="garments-pickup-profile" href={GARMENTS_INSTAGRAM_PROFILE} target="_blank" rel="noopener noreferrer">Open the GARMENTS profile instead</a>
  </>;
}
