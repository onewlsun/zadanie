import assert from "node:assert/strict";
import test from "node:test";
import { signToken, verifyToken } from "../src/auth/token.js";

test("token round trip succeeds", () => {
  const token = signToken({ sub: "user-1" }, "test-secret");
  assert.equal(verifyToken(token, "test-secret").sub, "user-1");
});

test("token fails with wrong secret", () => {
  const token = signToken({ sub: "user-1" }, "test-secret");
  assert.equal(verifyToken(token, "wrong-secret"), null);
});
