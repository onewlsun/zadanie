import assert from "node:assert/strict";
import test from "node:test";
import { hasPermission, requireRoleMembership, Roles } from "../src/auth/roles.js";

test("SYSTEM_ADMIN cannot change expert content", () => {
  assert.equal(hasPermission(Roles.SYSTEM_ADMIN, "conclusion.edit"), false);
  assert.equal(hasPermission(Roles.SYSTEM_ADMIN, "organization.settings.update"), true);
});

test("EXPERT can work only in assigned-section permissions", () => {
  assert.equal(hasPermission(Roles.EXPERT, "remark.create"), true);
  assert.equal(hasPermission(Roles.EXPERT, "conclusion.sign"), false);
});

test("SIGNER is forbidden from expert content editing", () => {
  assert.equal(hasPermission(Roles.SIGNER, "conclusion.edit"), false);
  assert.equal(hasPermission(Roles.SIGNER, "conclusion.sign"), true);
});

test("forbidden role throws 403", () => {
  assert.throws(
    () => requireRoleMembership(Roles.AUDITOR, [Roles.ORG_ADMIN]),
    (error) => error.statusCode === 403,
  );
});

test("SUPPORT has a separate technical support permission set", () => {
  assert.equal(hasPermission(Roles.SUPPORT, "support.chat.answer"), true);
  assert.equal(hasPermission(Roles.SUPPORT, "project.create"), false);
});
