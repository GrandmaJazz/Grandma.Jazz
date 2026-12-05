import type { PoolClient } from "pg";
import { expect, test, vi } from "vitest";
import { assertFamilyDisplayNameAvailable, familyDisplayNameBooked, FamilyDisplayNameTakenError, normalizeFamilyDisplayName } from "../server/familyDisplayNameUniqueness";

test("cosmetic variants match but distinct accents and scripts remain distinct", () => {
  expect(normalizeFamilyDisplayName(" Ｓｉｓｔｅｒ\u200b\u00a0Se\u0301na ")).toBe("sister séna");
  expect(normalizeFamilyDisplayName("Sister Sena")).not.toBe("sister séna");
  expect(normalizeFamilyDisplayName("พี่ แก้ว")).toBe("พี่ แก้ว");
});

test("a member may keep their own title but not claim another brick", async () => {
  const query = vi.fn(async (text: string) => ({rows: text.startsWith("SELECT id") ? [
    { id:"1", title:"Cousin",name:"Sena" }, { id:"2",title:"Sister",name:"Sena" },
  ] : []}));
  const client = {query:query as unknown as PoolClient["query"]};
  await expect(assertFamilyDisplayNameAvailable(client,{title:"COUSIN",name:"Sena"},"1")).resolves.toBeUndefined();
  await expect(assertFamilyDisplayNameAvailable(client,{title:"Sister",name:"SENA"},"1")).rejects.toBeInstanceOf(FamilyDisplayNameTakenError);
  expect(query.mock.calls.map(args=>args[0])).toEqual([
    "SELECT pg_advisory_xact_lock($1, hashtext($2))","SELECT id, title, name FROM family_members",
    "SELECT pg_advisory_xact_lock($1, hashtext($2))","SELECT id, title, name FROM family_members",
  ]);
});

test("confirmations compare the stored public alias and currently linked brick without loading contact details", async () => {
  const query=vi.fn(async () => ({rows:[
    {id:"r1",full_name:"Brother Old",title:"Cousin",name:"New"},
    {id:"r2",full_name:"Sister Legacy",title:null,name:null},
  ]}));
  const client = {query:query as unknown as PoolClient["query"]};
  expect(await familyDisplayNameBooked(client,"occasion",{title:"Ｃｏｕｓｉｎ",name:"new"})).toBe(true);
  expect(await familyDisplayNameBooked(client,"occasion",{title:"Brother",name:"Old"})).toBe(true);
  expect(await familyDisplayNameBooked(client,"occasion",{title:"Sister",name:"Legacy"})).toBe(true);
  expect(await familyDisplayNameBooked(client,"occasion",{title:"Cousin",name:"New"},"r1")).toBe(false);
  expect(query).toHaveBeenCalledWith(expect.not.stringMatching(/email|phone/i),["occasion"]);
});
