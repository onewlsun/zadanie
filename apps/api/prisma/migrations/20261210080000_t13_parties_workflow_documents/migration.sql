CREATE TYPE "PartyKind" AS ENUM ('CUSTOMER', 'EXECUTOR');
CREATE TYPE "PartySubjectType" AS ENUM (
  'INDIVIDUAL','INDIVIDUAL_ENTREPRENEUR','LEGAL_ENTITY'
);
CREATE TYPE "ServiceWorkflowStatus" AS ENUM (
  'APPLICATION','CONTRACT_SIGNING','IN_PROGRESS','ACT_SIGNING','COMPLETED','CANCELLED'
);

CREATE TABLE "party_registry" (
  "id" TEXT PRIMARY KEY,
  "organization_id" TEXT NOT NULL,
  "kind" "PartyKind" NOT NULL,
  "subject_type" "PartySubjectType" NOT NULL,
  "subject_id" TEXT NOT NULL,
  "display_name" TEXT NOT NULL,
  "requisites" JSONB NOT NULL DEFAULT '{}',
  "status" TEXT NOT NULL DEFAULT 'ACTIVE',
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("organization_id", "kind", "subject_id")
);

CREATE TABLE "service_workflows" (
  "id" TEXT PRIMARY KEY,
  "organization_id" TEXT NOT NULL,
  "application_id" TEXT NOT NULL,
  "customer_id" TEXT NOT NULL,
  "executor_id" TEXT NOT NULL,
  "contract_id" TEXT,
  "act_id" TEXT,
  "status" "ServiceWorkflowStatus" NOT NULL DEFAULT 'APPLICATION',
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "document_templates" (
  "id" TEXT PRIMARY KEY,
  "organization_id" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "required_fields" JSONB NOT NULL,
  "template_ref" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'ACTIVE'
);

CREATE TABLE "generated_documents" (
  "id" TEXT PRIMARY KEY,
  "organization_id" TEXT NOT NULL,
  "template_id" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "content_ref" TEXT NOT NULL,
  "data_hash" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'DRAFT',
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "party_registry_org_kind_idx" ON "party_registry" ("organization_id", "kind");
CREATE INDEX "service_workflows_org_status_idx" ON "service_workflows" ("organization_id", "status");
CREATE INDEX "document_templates_org_kind_idx" ON "document_templates" ("organization_id", "kind");
CREATE INDEX "generated_documents_org_template_idx" ON "generated_documents" ("organization_id", "template_id");

ALTER TABLE "party_registry" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "service_workflows" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "document_templates" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "generated_documents" ENABLE ROW LEVEL SECURITY;

CREATE POLICY party_registry_org_isolation ON "party_registry"
  USING ("organization_id" = current_setting('app.current_org', true))
  WITH CHECK ("organization_id" = current_setting('app.current_org', true));
CREATE POLICY service_workflows_org_isolation ON "service_workflows"
  USING ("organization_id" = current_setting('app.current_org', true))
  WITH CHECK ("organization_id" = current_setting('app.current_org', true));
CREATE POLICY document_templates_org_isolation ON "document_templates"
  USING ("organization_id" = current_setting('app.current_org', true))
  WITH CHECK ("organization_id" = current_setting('app.current_org', true));
CREATE POLICY generated_documents_org_isolation ON "generated_documents"
  USING ("organization_id" = current_setting('app.current_org', true))
  WITH CHECK ("organization_id" = current_setting('app.current_org', true));
