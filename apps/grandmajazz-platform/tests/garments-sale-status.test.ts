import { describe, expect, it } from "vitest";
import { editionSaleStatus } from "../client/src/garments/editionSaleStatus";
import { garmentsPickup, garmentCartPiece, garmentCartSlugs } from "../../../shared/site/GarmentsPickup";

const edition = (id: string, issueNumber: string) => ({ id, issueNumber });
describe("owner-confirmed GARMENTS editorial status", () => {
  it.each([
    ["a8092e48-b1f2-4c68-8660-953b5e20bd3c", "001", "not-sold"],
    ["c862541f-cd46-417f-bf83-49623ce070c7", "002", "not-sold"],
    ["34381f47-12f1-42dd-9122-df96006e7672", "003", "not-sold"],
    ["f97a777a-a248-4b05-bb5d-a680ceaf6416", "004", "not-sold"],
    ["c9fa7107-bc45-4ab5-bb69-0e8518237261", "005", "sold"],
    ["6e5e699d-4a9d-42fa-bde6-de0e5c299c01", "006", "not-sold"],
    ["d56e8996-baf2-4d6b-ae1e-3fddad654466", "007", "sold"],
    ["16603c1b-f184-4f2f-b401-90c2ab98e65a", "008", "not-sold"],
    ["a51c41e3-7892-4c45-9ec3-98ecf63a1bf0", "009", "not-sold"],
    ["9ae373fc-7727-4dae-ada0-677ada553d33", "010", "sold"],
    ["fc27c3d8-9221-4f78-95ea-aa8aec62f1d5", "011", "not-sold"],
    ["0d2760c0-4ddf-4263-af8f-061e4702cc73", "012", "not-sold"],
    ["141715bd-63a1-40ef-baba-07aacc6e5f33", "013", "not-sold"],
    ["ae054999-3c46-4b60-96d8-7fb80f85997e", "014", "not-sold"],
    ["dfc1741b-6238-49f8-84a2-84d056712fa2", "015", "not-sold"],
  ])("maps the confirmed edition %s / %s to %s", (id, issueNumber, status) => {
    expect(editionSaleStatus(edition(id, issueNumber))).toBe(status);
  });
  it("shows the confirmed Edition 014 price without adding it to checkout", () => {
    const issue = { id: "ae054999-3c46-4b60-96d8-7fb80f85997e", slug: "edition-ae054999", issueNumber: "014" };
    expect(garmentsPickup(issue)).toEqual({ name: "Colour-block shirt", price: "฿1,000" });
    expect(garmentsPickup({ ...issue, id: "different-edition" })).toBeUndefined();
    expect(garmentsPickup({ ...issue, issueNumber: "015" })).toBeUndefined();
    expect(garmentCartPiece(issue.slug)).toBeUndefined();
    expect(garmentCartSlugs).not.toContain(issue.slug);
  });
  it("does not offer pickup price or enquiry for sold Edition 010", () => {
    expect(garmentsPickup({ id: "9ae373fc-7727-4dae-ada0-677ada553d33", slug: "edition-9ae373fc", issueNumber: "010" })).toBeUndefined();
  });
  it("prices only the matching Edition 015 at ฿1,000", () => {
    const issue = { id: "dfc1741b-6238-49f8-84a2-84d056712fa2", slug: "edition-dfc1741b", issueNumber: "015" };
    expect(garmentsPickup(issue)).toEqual({ name: "Textured brown collared shirt", price: "฿1,000" });
    expect(garmentsPickup({ ...issue, id: "different-edition" })).toBeUndefined();
    expect(garmentCartPiece(issue.slug)).toEqual({issue:"015",name:"GARMENTS 015 · Textured brown collared shirt",price:"฿1,000"});
  });
  it("does not guess the status of new, misnumbered, or fixture editions", () => {
    expect(editionSaleStatus(edition("another-013", "013"))).toBeUndefined();
    expect(editionSaleStatus(edition("141715bd-63a1-40ef-baba-07aacc6e5f33", "014"))).toBeUndefined();
    expect(editionSaleStatus({ ...edition("141715bd-63a1-40ef-baba-07aacc6e5f33", "013"), isDevelopmentFixture: true })).toBeUndefined();
  });
});
