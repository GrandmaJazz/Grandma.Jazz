import type { PoolClient } from "pg";
import { pool } from "./db";
import { ensureFamilyModeration } from "./familyModeration";
import { assertFamilyDisplayNameAvailable, FamilyDisplayNameTakenError } from "./familyDisplayNameUniqueness";
import { storage } from "./storage";
import type { FamilyAccessRepository, FamilyBrickIdentity, FamilyTitleOutcome } from "./familyMemberAccess";

let initialized: Promise<void> | undefined;
function init(): Promise<void> {
  if (!initialized) initialized = ensureFamilyModeration().then(async () => {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS family_brick_links (
        member_id varchar PRIMARY KEY REFERENCES family_members(id) ON DELETE CASCADE,
        token_hash text UNIQUE NOT NULL,
        issued_at timestamptz NOT NULL DEFAULT now(),
        expires_at timestamptz NOT NULL
      );
      CREATE TABLE IF NOT EXISTS family_brick_sessions (
        session_hash text PRIMARY KEY,
        member_id varchar NOT NULL REFERENCES family_members(id) ON DELETE CASCADE,
        expires_at timestamptz NOT NULL
      );
      CREATE INDEX IF NOT EXISTS family_brick_sessions_expiry ON family_brick_sessions(expires_at);
    `);
  }).catch(error => { initialized = undefined; throw error; });
  return initialized;
}

async function transaction<T>(work: (connection: PoolClient) => Promise<T>): Promise<T> {
  await init();
  const connection = await pool.connect();
  try {
    await connection.query("BEGIN ISOLATION LEVEL READ COMMITTED");
    await connection.query("SET LOCAL lock_timeout = '5s'");
    await connection.query("SET LOCAL statement_timeout = '10s'");
    const result = await work(connection);
    await connection.query("COMMIT");
    return result;
  } catch (error) {
    await connection.query("ROLLBACK");
    throw error;
  } finally { connection.release(); }
}

export const familyMemberAccessStore: FamilyAccessRepository = {
  async issue(email, tokenHash, expiryMinutes) {
    await init();
    // Historical records may store plain text or base64. Limit to two matches
    // and fail closed if an address cannot uniquely identify one durable row.
    const matches = await pool.query<{ id: string }>(`
      SELECT m.id FROM family_members m
      WHERE (
        lower(btrim(m.email)) = $1 OR m.email = $2 OR
        CASE WHEN m.email ~ '^[A-Za-z0-9+/]+={0,2}$' AND length(m.email) % 4 = 0
          THEN lower(btrim(encode(decode(m.email, 'base64'), 'escape'))) = $1
          ELSE false END
      )
      AND NOT EXISTS (SELECT 1 FROM family_member_moderation x WHERE x.member_id=m.id)
      LIMIT 2
    `, [email, Buffer.from(email).toString("base64")]);
    if (matches.rows.length !== 1) return false;
    const saved = await pool.query(`
      INSERT INTO family_brick_links(member_id, token_hash, expires_at)
      VALUES ($1, $2, now()+make_interval(mins=>$3))
      ON CONFLICT (member_id) DO UPDATE SET token_hash=EXCLUDED.token_hash,
        expires_at=EXCLUDED.expires_at, issued_at=now()
      WHERE family_brick_links.issued_at<now()-interval '60 seconds'
    `, [matches.rows[0].id, tokenHash, expiryMinutes]);
    return saved.rowCount === 1;
  },

  exchange(tokenHash, sessionHash, expiryMinutes) {
    return transaction(async connection => {
      // Row deletion is the atomic replay gate. No GET can consume a link.
      const used = await connection.query<{ member_id: string }>(`
        DELETE FROM family_brick_links WHERE token_hash=$1 AND expires_at>now() RETURNING member_id
      `, [tokenHash]);
      if (!used.rows[0]) return null;
      const found = await connection.query<FamilyBrickIdentity>(`
        SELECT m.id, m.title, m.name FROM family_members m WHERE id=$1
        AND NOT EXISTS (SELECT 1 FROM family_member_moderation x WHERE x.member_id=m.id)
      `, [used.rows[0].member_id]);
      if (!found.rows[0]) return null;
      await connection.query("DELETE FROM family_brick_sessions WHERE expires_at<=now()");
      await connection.query(`
        INSERT INTO family_brick_sessions(session_hash, member_id, expires_at)
        VALUES ($1, $2, now()+make_interval(mins=>$3))
      `, [sessionHash, found.rows[0].id, expiryMinutes]);
      return found.rows[0];
    });
  },

  async current(sessionHash) {
    await init();
    const found = await pool.query<FamilyBrickIdentity>(`
      SELECT m.id, m.title, m.name
      FROM family_brick_sessions s JOIN family_members m ON m.id=s.member_id
      WHERE s.session_hash=$1 AND s.expires_at>now()
      AND NOT EXISTS (SELECT 1 FROM family_member_moderation x WHERE x.member_id=m.id)
    `, [sessionHash]);
    return found.rows[0] ?? null;
  },

  async changeTitle(sessionHash, title, expectedTitle) {
    try {
      const changed = await transaction<FamilyTitleOutcome>(async connection => {
        // A simultaneous save must compare the current verified title, and no
        // arbitrary member id from a client is trusted anywhere in this query.
        const found = await connection.query<FamilyBrickIdentity>(`
          SELECT m.id, m.title, m.name
          FROM family_brick_sessions s JOIN family_members m ON m.id=s.member_id
          WHERE s.session_hash=$1 AND s.expires_at>now()
          AND NOT EXISTS (SELECT 1 FROM family_member_moderation x WHERE x.member_id=m.id)
          FOR UPDATE OF m, s
        `, [sessionHash]);
        const member = found.rows[0];
        if (!member) return { kind: "expired" };
        if (member.title !== expectedTitle) return { kind: "changed" };
        if (member.title === title) return { kind: "saved", member };
        await assertFamilyDisplayNameAvailable(connection, { title, name: member.name }, member.id);
        const updated = await connection.query<FamilyBrickIdentity>(`
          UPDATE family_members m SET title=$2 WHERE m.id=$1
          AND NOT EXISTS (SELECT 1 FROM family_member_moderation x WHERE x.member_id=m.id)
          RETURNING m.id, m.title, m.name
        `, [member.id, title]);
        return updated.rows[0] ? { kind: "saved", member: updated.rows[0] } : { kind: "expired" };
      });
      if (changed.kind === "saved") void storage.getAllMembers().catch(() => {});
      return changed;
    } catch (error) {
      if (error instanceof FamilyDisplayNameTakenError) return { kind: "taken" };
      throw error;
    }
  },

  async signOut(sessionHash) {
    await init();
    await pool.query("DELETE FROM family_brick_sessions WHERE session_hash=$1", [sessionHash]);
  },
};
