import assert from "node:assert/strict";
import test from "node:test";
import { getOrganizationContext, setOrganizationContext } from "../src/tenant/organization-context.js";
import { OrganizationScopedRepository } from "../src/tenant/organization-repository.js";

test("organization context accepts matching request and membership", () => {
  const organizationId = getOrganizationContext({
    headers: { "x-organization-id": "org-1" },
    auth: { membershipOrganizationId: "org-1" },
  });
  assert.equal(organizationId, "org-1");
});

test("organization context rejects mismatched request", () => {
  assert.throws(
    () => getOrganizationContext({
      headers: { "x-organization-id": "org-2" },
      auth: { membershipOrganizationId: "org-1" },
    }),
    (error) => error.statusCode === 403,
  );
});

test("organization context rejects missing context", () => {
  assert.throws(
    () => getOrganizationContext({ headers: {} }),
    (error) => error.statusCode === 400,
  );
});

test("transaction sets PostgreSQL organization context", async () => {
  const calls = [];
  await setOrganizationContext({
    query: async (sql, parameters) => calls.push({ sql, parameters }),
  }, "org-1");
  assert.equal(calls[0].parameters[0], "org-1");
});

test("cross-organization repository query includes organization predicate", async () => {
  let sql;
  const repository = new OrganizationScopedRepository({
    query: async (query) => {
      sql = query;
      return { rows: [] };
    },
  });
  await repository.findMany("projects", "org-1");
  assert.match(sql, /"organization_id" = \$1/);
});
