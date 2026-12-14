ALTER TABLE "memberships" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "memberships" FORCE ROW LEVEL SECURITY;

ALTER TABLE "user_organizations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "user_organizations" FORCE ROW LEVEL SECURITY;

CREATE POLICY memberships_org_isolation ON "memberships"
  USING ("organization_id"::text = current_setting('app.current_org', true))
  WITH CHECK ("organization_id"::text = current_setting('app.current_org', true));

CREATE POLICY user_organizations_org_isolation ON "user_organizations"
  USING ("organization_id"::text = current_setting('app.current_org', true))
  WITH CHECK ("organization_id"::text = current_setting('app.current_org', true));
