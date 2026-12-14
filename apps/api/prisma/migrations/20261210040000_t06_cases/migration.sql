CREATE TABLE "expert_cases" (
  "id" TEXT PRIMARY KEY,
  "organization_id" TEXT NOT NULL,
  "project_id" TEXT NOT NULL,
  "lead_id" TEXT,
  "status" TEXT NOT NULL,
  "deadline" TIMESTAMPTZ,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "case_assignments" (
  "id" TEXT PRIMARY KEY,
  "organization_id" TEXT NOT NULL,
  "case_id" TEXT NOT NULL,
  "expert_id" TEXT NOT NULL,
  "section" TEXT NOT NULL,
  "basis" TEXT NOT NULL,
  "replaced_by" TEXT,
  "active_from" TIMESTAMPTZ NOT NULL,
  "active_to" TIMESTAMPTZ
);

CREATE TABLE "conflicts_of_interest" (
  "id" TEXT PRIMARY KEY,
  "organization_id" TEXT NOT NULL,
  "expert_id" TEXT NOT NULL,
  "project_id" TEXT,
  "party" TEXT,
  "reason" TEXT NOT NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "expert_cases_org_status_idx" ON "expert_cases" ("organization_id", "status");
CREATE INDEX "case_assignments_org_case_idx" ON "case_assignments" ("organization_id", "case_id");
CREATE INDEX "conflicts_org_expert_idx" ON "conflicts_of_interest" ("organization_id", "expert_id");

ALTER TABLE "expert_cases" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "case_assignments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "conflicts_of_interest" ENABLE ROW LEVEL SECURITY;

CREATE POLICY expert_cases_org_isolation ON "expert_cases"
  USING ("organization_id" = current_setting('app.current_org', true))
  WITH CHECK ("organization_id" = current_setting('app.current_org', true));
CREATE POLICY case_assignments_org_isolation ON "case_assignments"
  USING ("organization_id" = current_setting('app.current_org', true))
  WITH CHECK ("organization_id" = current_setting('app.current_org', true));
CREATE POLICY conflicts_org_isolation ON "conflicts_of_interest"
  USING ("organization_id" = current_setting('app.current_org', true))
  WITH CHECK ("organization_id" = current_setting('app.current_org', true));
