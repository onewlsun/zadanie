CREATE TYPE "ConclusionStatus" AS ENUM ('DRAFT','READY','SIGNED','SUPERSEDED');

CREATE TABLE "conclusions" (
  "id" TEXT PRIMARY KEY,
  "organization_id" TEXT NOT NULL,
  "case_id" TEXT NOT NULL,
  "version" INTEGER NOT NULL,
  "status" "ConclusionStatus" NOT NULL DEFAULT 'DRAFT',
  "content_ref" TEXT NOT NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("case_id", "version")
);

CREATE TABLE "conclusion_signatures" (
  "id" TEXT PRIMARY KEY,
  "organization_id" TEXT NOT NULL,
  "conclusion_id" TEXT NOT NULL,
  "signer_id" TEXT NOT NULL,
  "signature_blob" TEXT NOT NULL,
  "cert_info" JSONB NOT NULL,
  "signed_at" TIMESTAMPTZ NOT NULL,
  "hash" TEXT NOT NULL
);

CREATE INDEX "conclusions_org_case_idx" ON "conclusions" ("organization_id", "case_id");
CREATE INDEX "conclusion_signatures_org_conclusion_idx" ON "conclusion_signatures" ("organization_id", "conclusion_id");

ALTER TABLE "conclusions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "conclusion_signatures" ENABLE ROW LEVEL SECURITY;

CREATE POLICY conclusions_org_isolation ON "conclusions"
  USING ("organization_id" = current_setting('app.current_org', true))
  WITH CHECK ("organization_id" = current_setting('app.current_org', true));
CREATE POLICY conclusion_signatures_org_isolation ON "conclusion_signatures"
  USING ("organization_id" = current_setting('app.current_org', true))
  WITH CHECK ("organization_id" = current_setting('app.current_org', true));

REVOKE UPDATE, DELETE, TRUNCATE ON "conclusions" FROM PUBLIC;
