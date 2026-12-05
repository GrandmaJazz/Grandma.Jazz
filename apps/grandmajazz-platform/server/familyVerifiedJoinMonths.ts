import { pool } from "./db";
import { publicWallMember, type PublicWallMember } from "@shared/family-original/memberDates";

const historicalMonth = /^(2023|2024|2025)-(0[1-9]|1[0-2])$/;
type WallInput = Parameters<typeof publicWallMember>[0];

export async function verifiedFamilyJoinMonths(): Promise<Map<string, string>> {
  try {
    const { rows } = await pool.query<{member_id:string; join_month:string}>(`
      SELECT member_id, join_month
      FROM family_member_join_months
      WHERE source = 'original_signup_notice'
    `);
    return new Map(rows.filter(row => historicalMonth.test(row.join_month) && row.join_month < "2025-04")
      .map(row => [row.member_id, row.join_month]));
  } catch (error: unknown) {
    // Old databases may not have the optional audit table yet. Keep publishing
    // the Wall with its original data; do not expose query or evidence details.
    if (typeof error !== "object" || !error || !("code" in error) || error.code !== "42P01") {
      console.warn("[Family] Confirmed historical join months are unavailable.");
    }
    return new Map();
  }
}

export function verifiedWallRecord(member: WallInput, verified: ReadonlyMap<string,string>): PublicWallMember {
  const record = publicWallMember(member);
  const date = member.createdAt ? new Date(member.createdAt) : null;
  if (record[3] || !date || !Number.isFinite(date.getTime()) || date.toISOString().slice(0,10) !== "2025-03-28") return record;
  const month = verified.get(member.id);
  if (month && historicalMonth.test(month) && month < "2025-04") record[3] = month;
  return record;
}
