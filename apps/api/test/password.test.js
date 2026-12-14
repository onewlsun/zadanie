import assert from "node:assert/strict";
import test from "node:test";
import { hashPassword, verifyPassword } from "../src/auth/password.js";

test("password policy rejects short passwords", async () => {
  await assert.rejects(() => hashPassword("short"), (error) => error.statusCode === 400);
});

test("password hash validates matching password", async () => {
  const hash = await hashPassword("Strong-Password-123");
  assert.equal(await verifyPassword("Strong-Password-123", hash), true);
  assert.equal(await verifyPassword("wrong-password", hash), false);
});
