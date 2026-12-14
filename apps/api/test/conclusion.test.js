import assert from "node:assert/strict";
import test from "node:test";
import { MockSignatureProvider } from "../src/signing/signature-provider.js";
import { ConclusionService } from "../src/conclusions/conclusion-service.js";

test("conclusion cannot be created while remarks remain open", async () => {
  const service = new ConclusionService({
    store: { findOpenRemarks: async () => [{ id: "remark-1" }] },
    signatureProvider: new MockSignatureProvider(),
  });
  await assert.rejects(() => service.create({
    organizationId: "org-1", caseId: "case-1", contentRef: "object://conclusion",
  }), (error) => error.statusCode === 409);
});

test("mock signature creates and verifies a signed immutable conclusion", async () => {
  let conclusion = {
    id: "conclusion-1", organizationId: "org-1", caseId: "case-1",
    version: 1, status: "READY", contentRef: "object://conclusion",
  };
  const store = {
    findOpenRemarks: async () => [],
    nextVersion: async () => 1,
    createConclusion: async (value) => { conclusion = value; },
    findSignedOrLatest: async () => conclusion,
    createSignature: async () => {},
    updateConclusion: async (value) => { conclusion = value; },
  };
  const service = new ConclusionService({ store, signatureProvider: new MockSignatureProvider() });
  await service.sign({ conclusionId: conclusion.id, signerId: "signer-1" });
  assert.equal(conclusion.status, "SIGNED");
  await assert.rejects(() => service.sign({
    conclusionId: conclusion.id, signerId: "signer-1",
  }), (error) => error.statusCode === 409);
});

test("correction creates a new conclusion version", async () => {
  let current = {
    id: "conclusion-1", organizationId: "org-1", caseId: "case-1",
    version: 1, status: "SIGNED", contentRef: "object://old",
  };
  let versions = 1;
  const store = {
    findSignedOrLatest: async () => current,
    findOpenRemarks: async () => [],
    nextVersion: async () => ++versions,
    createConclusion: async (value) => { current = value; },
  };
  const service = new ConclusionService({ store, signatureProvider: new MockSignatureProvider() });
  const correction = await service.createCorrection({
    conclusionId: "conclusion-1", contentRef: "object://corrected",
  });
  assert.equal(correction.version, 2);
  assert.equal(correction.status, "DRAFT");
});
