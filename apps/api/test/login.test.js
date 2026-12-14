import assert from "node:assert/strict";
import test from "node:test";
import { LoginService } from "../src/auth/login-service.js";
import { hashPassword } from "../src/auth/password.js";
import { createTotpSecret, verifyTotp } from "../src/auth/mfa.js";
import { TOTP } from "otpauth";

test("privileged login requires MFA", async () => {
  const passwordHash = await hashPassword("Strong-Password-123");
  const mfa = createTotpSecret("Admin");
  const userStore = {
    findByEmail: async () => ({
      id: "u-1",
      email: "admin@example.com",
      status: "ACTIVE",
      passwordHash,
      mfaSecret: mfa.secret,
      memberships: [{ role: "ORG_ADMIN", organizationId: "o-1" }],
    }),
    recordFailedAttempt: async () => {},
    resetFailedAttempts: async () => {},
  };
  const login = new LoginService({ secret: "test-secret", userStore });

  await assert.rejects(
    () => login.authenticate({ email: "admin@example.com", password: "Strong-Password-123" }),
    (error) => error.statusCode === 401,
  );

  const totp = new TOTP({ secret: mfa.secret, digits: 6, period: 30 });
  const token = await login.authenticate({
    email: "admin@example.com",
    password: "Strong-Password-123",
    totpToken: totp.generate(),
  });
  assert.equal(typeof token, "string");
  assert.equal(verifyTotp(mfa.secret, totp.generate()), true);
});
