import assert from "node:assert/strict";
import test from "node:test";
import { MockEdsProvider, EdsSubjectType } from "../src/auth/eds-auth.js";

test("mock EDS accepts individual certificate", async () => {
  const result = await new MockEdsProvider().verify({
    certificate: {
      subjectId: "900101300123",
      subjectType: EdsSubjectType.INDIVIDUAL,
      fullName: "Test User",
    },
    signedChallenge: "challenge-signature",
  });
  assert.equal(result.verified, true);
  assert.equal(result.subjectType, "INDIVIDUAL");
});

test("mock EDS accepts legal entity certificate", async () => {
  const result = await new MockEdsProvider().verify({
    certificate: {
      subjectId: "BIN-123",
      subjectType: EdsSubjectType.LEGAL_ENTITY,
      organizationName: "Test LLP",
    },
    signedChallenge: "challenge-signature",
  });
  assert.equal(result.subjectType, "LEGAL_ENTITY");
});

test("mock EDS rejects missing signed challenge", async () => {
  await assert.rejects(() => new MockEdsProvider().verify({
    certificate: { subjectId: "1", subjectType: EdsSubjectType.INDIVIDUAL },
  }), (error) => error.statusCode === 401);
});
