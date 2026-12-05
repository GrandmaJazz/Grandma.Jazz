import { expect, test, vi } from "vitest";
const { query } = vi.hoisted(() => ({query: vi.fn()}));
vi.mock("../server/db", () => ({pool: {query}}));
import {verifiedFamilyJoinMonths, verifiedWallRecord} from "../server/familyVerifiedJoinMonths";

test("verified months only overlay the historical import cohort with a valid month", () => {
  const aliases = new Map([["one","2024-04"],["two","2025-08"],["three","2024-12"]]);
  const row = {id:"one",title:"Sister",name:"Fixture",email:"private@example.invalid",createdAt:"2025-03-28T11:00:00Z"};
  expect(verifiedWallRecord(row, aliases)).toEqual(["one","Sister","Fixture","2024-04"]);
  expect(verifiedWallRecord({...row,id:"two"}, aliases)[3]).toBeNull();
  expect(verifiedWallRecord({...row,id:"three",createdAt:null}, aliases)[3]).toBeNull();
  expect(verifiedWallRecord({...row,createdAt:"2026-10-05T00:00:00Z"}, aliases)[3]).toBe("2026-10");
  expect(verifiedWallRecord({...row,id:"unknown"}, aliases)[3]).toBeNull();
});

test("catalog reads public-safe historical months and tolerates rollout without an audit table", async () => {
  query.mockResolvedValueOnce({rows:[{member_id:"one",join_month:"2024-04"},{member_id:"bad",join_month:"2028-04"}]});
  expect(Array.from(await verifiedFamilyJoinMonths())).toEqual([["one","2024-04"]]);
  query.mockRejectedValueOnce({code:"42P01"});
  expect((await verifiedFamilyJoinMonths()).size).toBe(0);
});
