CREATE TABLE "audit_logs" (
  "id" TEXT PRIMARY KEY,
  "organization_id" TEXT NOT NULL,
  "actor_id" TEXT,
  "action" TEXT NOT NULL,
  "entity_type" TEXT NOT NULL,
  "entity_id" TEXT,
  "ip" TEXT,
  "user_agent" TEXT,
  "at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "prev_hash" TEXT NOT NULL,
  "hash" TEXT NOT NULL
);

CREATE INDEX "audit_logs_organization_id_at_idx"
  ON "audit_logs" ("organization_id", "at");

ALTER TABLE "audit_logs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "audit_logs" FORCE ROW LEVEL SECURITY;

CREATE POLICY audit_logs_org_isolation ON "audit_logs"
  USING ("organization_id"::text = current_setting('app.current_org', true))
  WITH CHECK ("organization_id"::text = current_setting('app.current_org', true));

REVOKE UPDATE, DELETE, TRUNCATE ON "audit_logs" FROM PUBLIC;
