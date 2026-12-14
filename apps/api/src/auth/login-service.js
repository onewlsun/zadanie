import { verifyPassword } from "./password.js";
import { verifyTotp } from "./mfa.js";
import { signToken } from "./token.js";

export class LoginService {
  constructor({ secret, userStore }) {
    if (!secret) {
      throw new Error("JWT secret is required");
    }
    this.secret = secret;
    this.userStore = userStore;
  }

  async authenticate({ email, password, totpToken }) {
    const user = await this.userStore.findByEmail(email);
    if (!user || user.status !== "ACTIVE") {
      const error = new Error("Invalid credentials");
      error.statusCode = 401;
      throw error;
    }

    if (!(await verifyPassword(password, user.passwordHash))) {
      await this.userStore.recordFailedAttempt(user.id);
      const error = new Error("Invalid credentials");
      error.statusCode = 401;
      throw error;
    }

    const privileged = user.memberships?.some((membership) =>
      ["SYSTEM_ADMIN", "ORG_ADMIN", "SIGNER"].includes(membership.role),
    );
    if (privileged && (!user.mfaSecret || !verifyTotp(user.mfaSecret, totpToken))) {
      const error = new Error("MFA required");
      error.statusCode = 401;
      throw error;
    }

    await this.userStore.resetFailedAttempts(user.id);
    return signToken({
      sub: user.id,
      email: user.email,
      memberships: user.memberships,
    }, this.secret);
  }
}
