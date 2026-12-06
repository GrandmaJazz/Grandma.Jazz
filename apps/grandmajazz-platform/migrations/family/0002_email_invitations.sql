BEGIN;
CREATE TABLE IF NOT EXISTS family_email_invitations (
  member_id varchar PRIMARY KEY REFERENCES family_members(id),
  token_hash text UNIQUE NOT NULL,
  expires_at timestamptz NOT NULL,
  confirmed_at timestamptz,
  previous_permission jsonb
);
COMMIT;
