import assert from "node:assert/strict";
import test from "node:test";
import { OrganizationStatus } from "../src/index.js";

test("exports organization status values", () => {
  assert.equal(OrganizationStatus.ACTIVE, "ACTIVE");
});
