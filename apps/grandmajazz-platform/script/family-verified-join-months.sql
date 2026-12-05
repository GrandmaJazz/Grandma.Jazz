-- Optional data overlay for original signup notices; applies independently
-- from events migrations. Only month precision is public, never evidence.
CREATE TABLE IF NOT EXISTS family_member_join_months (
  member_id varchar PRIMARY KEY REFERENCES family_members(id) ON DELETE CASCADE,
  join_month varchar(7) NOT NULL
    CHECK (join_month ~ '^(2023|2024|2025)-(0[1-9]|1[0-2])$' AND join_month < '2025-04'),
  source text NOT NULL CHECK (source = 'original_signup_notice'),
  audit_batch uuid NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT now()
);
