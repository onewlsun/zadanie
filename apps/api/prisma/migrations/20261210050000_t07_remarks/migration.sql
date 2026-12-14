CREATE TYPE "RemarkStatus" AS ENUM (
  'DRAFTED','SENT','ANSWERED','ACCEPTED','REJECTED','CLOSED'
);

CREATE TABLE "remarks" (
  "id" TEXT PRIMARY KEY,
  "organization_id" TEXT NOT NULL,
  "case_id" TEXT NOT NULL,
  "section" TEXT,
  "document_version_id" TEXT,
  "location_ref" JSONB,
  "text" TEXT NOT NULL,
  "norm_basis" TEXT,
  "category" TEXT,
  "due_date" TIMESTAMPTZ,
  "status" "RemarkStatus" NOT NULL DEFAULT 'DRAFTED',
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "remark_messages" (
  "id" TEXT PRIMARY KEY,
  "organization_id" TEXT NOT NULL,
  "remark_id" TEXT NOT NULL,
  "author_id" TEXT NOT NULL,
  "text" TEXT NOT NULL,
  "attachments" JSONB NOT NULL DEFAULT '[]',
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "remarks_org_case_status_idx" ON "remarks" ("organization_id", "case_id", "status");
CREATE INDEX "remark_messages_org_remark_idx" ON "remark_messages" ("organization_id", "remark_id");

ALTER TABLE "remarks" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "remark_messages" ENABLE ROW LEVEL SECURITY;

CREATE POLICY remarks_org_isolation ON "remarks"
  USING ("organization_id" = current_setting('app.current_org', true))
  WITH CHECK ("organization_id" = current_setting('app.current_org', true));
CREATE POLICY remark_messages_org_isolation ON "remark_messages"
  USING ("organization_id" = current_setting('app.current_org', true))
  WITH CHECK ("organization_id" = current_setting('app.current_org', true));

REVOKE UPDATE, DELETE, TRUNCATE ON "remark_messages" FROM PUBLIC;
