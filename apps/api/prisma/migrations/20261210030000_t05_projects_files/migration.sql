CREATE TYPE "ProjectStatus" AS ENUM (
  'DRAFT','SUBMITTED','INCOMPLETE','ACCEPTED','IN_EXPERTISE','CONCLUDED','SENT_TO_PORTAL'
);

CREATE TABLE "projects" (
  "id" TEXT PRIMARY KEY,
  "organization_id" TEXT NOT NULL,
  "system_id" TEXT NOT NULL UNIQUE,
  "object_info" JSONB,
  "customer" JSONB,
  "designer" JSONB,
  "location" JSONB,
  "stage" TEXT,
  "expertise_type" TEXT,
  "status" "ProjectStatus" NOT NULL DEFAULT 'DRAFT',
  "submitted_at" TIMESTAMPTZ,
  "completeness_result" JSONB,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "documents" (
  "id" TEXT PRIMARY KEY,
  "organization_id" TEXT NOT NULL,
  "project_id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "document_versions" (
  "id" TEXT PRIMARY KEY,
  "organization_id" TEXT NOT NULL,
  "document_id" TEXT NOT NULL,
  "version" INTEGER NOT NULL,
  "storage_key" TEXT NOT NULL,
  "size" INTEGER NOT NULL,
  "mime" TEXT NOT NULL,
  "sha256" TEXT NOT NULL,
  "uploaded_by" TEXT NOT NULL,
  "virus_scan_status" TEXT NOT NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("document_id", "version")
);

CREATE INDEX "projects_organization_id_status_idx" ON "projects" ("organization_id", "status");
CREATE INDEX "documents_organization_id_project_idx" ON "documents" ("organization_id", "project_id");
CREATE INDEX "document_versions_organization_id_document_idx" ON "document_versions" ("organization_id", "document_id");

ALTER TABLE "projects" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "documents" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "document_versions" ENABLE ROW LEVEL SECURITY;

CREATE POLICY projects_org_isolation ON "projects"
  USING ("organization_id" = current_setting('app.current_org', true))
  WITH CHECK ("organization_id" = current_setting('app.current_org', true));
CREATE POLICY documents_org_isolation ON "documents"
  USING ("organization_id" = current_setting('app.current_org', true))
  WITH CHECK ("organization_id" = current_setting('app.current_org', true));
CREATE POLICY document_versions_org_isolation ON "document_versions"
  USING ("organization_id" = current_setting('app.current_org', true))
  WITH CHECK ("organization_id" = current_setting('app.current_org', true));
