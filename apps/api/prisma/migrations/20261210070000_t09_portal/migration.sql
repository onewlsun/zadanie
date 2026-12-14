CREATE TABLE "portal_messages" (
  "id" TEXT PRIMARY KEY,
  "organization_id" TEXT NOT NULL,
  "direction" TEXT NOT NULL,
  "correlation_id" TEXT NOT NULL,
  "payload_ref" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "last_error" TEXT,
  "sent_at" TIMESTAMPTZ,
  "received_at" TIMESTAMPTZ,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX "portal_messages_correlation_idx" ON "portal_messages" ("correlation_id");
CREATE INDEX "portal_messages_org_status_idx" ON "portal_messages" ("organization_id", "status");

ALTER TABLE "portal_messages" ENABLE ROW LEVEL SECURITY;

CREATE POLICY portal_messages_org_isolation ON "portal_messages"
  USING ("organization_id" = current_setting('app.current_org', true))
  WITH CHECK ("organization_id" = current_setting('app.current_org', true));
