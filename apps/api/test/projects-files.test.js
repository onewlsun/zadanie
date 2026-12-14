import assert from "node:assert/strict";
import test from "node:test";
import { ProjectService, ProjectStatus } from "../src/projects/project-service.js";
import { FileService } from "../src/files/file-service.js";
import { MockVirusScanner } from "../src/files/virus-scanner.js";

test("project submission marks missing documents incomplete", async () => {
  let current;
  const store = {
    create: async (project) => { current = project; },
    findById: async () => current,
    update: async (project) => { current = project; },
  };
  const service = new ProjectService(store);
  const project = await service.create({ organizationId: "org-1", systemId: "SYS-1" });
  const result = await service.submit(project.id, ["DRAWINGS", "SPECIFICATION"], [{ kind: "DRAWINGS" }]);
  assert.equal(result.status, ProjectStatus.INCOMPLETE);
  assert.deepEqual(result.completenessResult.missing, ["SPECIFICATION"]);
});

test("repeated upload creates an incremented immutable version", async () => {
  let latest;
  const store = {
    findLatestVersion: async () => latest,
    createVersion: async (version) => { latest = version; },
  };
  const service = new FileService({
    store,
    virusScanner: new MockVirusScanner(),
    allowedMimeTypes: ["application/pdf"],
    maxSizeBytes: 500 * 1024 * 1024,
  });
  const first = await service.upload({
    organizationId: "org-1", documentId: "d-1", mime: "application/pdf",
    size: 10, content: Buffer.from("first"), storageKey: "s3/d1/v1", uploadedBy: "u-1",
  });
  const second = await service.upload({
    organizationId: "org-1", documentId: "d-1", mime: "application/pdf",
    size: 10, content: Buffer.from("second"), storageKey: "s3/d1/v2", uploadedBy: "u-1",
  });
  assert.equal(first.version, 1);
  assert.equal(second.version, 2);
  assert.notEqual(first.sha256, second.sha256);
});

test("unsupported file format is rejected", async () => {
  const service = new FileService({
    store: { findLatestVersion: async () => null, createVersion: async () => {} },
    virusScanner: new MockVirusScanner(),
    allowedMimeTypes: ["application/pdf"],
    maxSizeBytes: 100,
  });
  await assert.rejects(() => service.upload({
    organizationId: "org-1", documentId: "d-1", mime: "text/plain",
    size: 10, content: Buffer.from("test"), storageKey: "key", uploadedBy: "u-1",
  }), (error) => error.statusCode === 415);
});
