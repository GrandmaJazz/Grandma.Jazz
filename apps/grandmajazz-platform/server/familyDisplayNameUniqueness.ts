import type { PoolClient } from "pg";

type QueryConnection = Pick<PoolClient, "query">;
type ChosenFamilyName = { title: string; name: string };
const NAME_LOCK_NAMESPACE = 714500497;
export const FAMILY_DISPLAY_NAME_TAKEN = "family_name_taken";
export const FAMILY_EVENT_NAME_BOOKED = "family_name_booked";

/** Fold cosmetic variants, but do not strip accents or conflate different alphabets. */
export function normalizeFamilyDisplayName(value: string): string {
  return value.normalize("NFKC")
    .replace(/[\u00ad\u200b\u200e\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff]/gu, "")
    .replace(/\s+/gu, " ").trim().toLowerCase();
}

export function familyDisplayNameKey(identity: ChosenFamilyName): string {
  return normalizeFamilyDisplayName(`${identity.title} ${identity.name}`);
}

export class FamilyDisplayNameTakenError extends Error {
  constructor() {
    super("That Family name is already on the Wall. Try another title or nickname.");
    this.name = "FamilyDisplayNameTakenError";
  }
}

/**
 * Call on the same READ COMMITTED transaction/connection that will write the
 * new identity. Keeping the lock acquisition and read in distinct statements
 * lets a waiting transaction see the winner's commit before its collision check.
 * Retain names on moderated bricks to avoid reuse on restoration.
 */
export async function assertFamilyDisplayNameAvailable(connection: QueryConnection, identity: ChosenFamilyName, excludeMemberId?: string): Promise<void> {
  const key = familyDisplayNameKey(identity);
  await connection.query("SELECT pg_advisory_xact_lock($1, hashtext($2))", [NAME_LOCK_NAMESPACE, key]);
  const { rows } = await connection.query<ChosenFamilyName & { id: string }>("SELECT id, title, name FROM family_members");
  if (rows.some(row => row.id !== excludeMemberId && familyDisplayNameKey(row) === key)) throw new FamilyDisplayNameTakenError();
}

/**
 * Caller holds the event-row lock. Preserve existing tickets while blocking a
 * second seat booked under a duplicate legacy name. The saved ticket name is
 * checked in addition to the currently linked brick.
 */
export async function familyDisplayNameBooked(connection: QueryConnection, eventId: string, identity: ChosenFamilyName, excludeRegistrationId?: string): Promise<boolean> {
  const key = familyDisplayNameKey(identity);
  const { rows } = await connection.query<{ id: string; full_name: string; title: string | null; name: string | null }>(
    `SELECT r.id, r.full_name, f.title, f.name
      FROM ev_registrations r LEFT JOIN family_members f ON f.id = r.family_member_id
      WHERE r.event_id = $1 AND r.status = 'confirmed'`,
    [eventId],
  );
  return rows.some(row => row.id !== excludeRegistrationId && (
    normalizeFamilyDisplayName(row.full_name) === key || (row.title !== null && row.name !== null && familyDisplayNameKey({title:row.title,name:row.name}) === key)
  ));
}
