import assert from "node:assert/strict";
import test from "node:test";
import { AuditService } from "../src/audit/audit-service.js";

function memoryStore() {
  const records = new Map();
  return {
    async findLatest(organizationId) {
      const rows = records.get(organizationId) ?? [];
      return rows.at(-1);
    },
    async append(record) {
      const rows = records.get(record.organizationId) ?? [];
      rows.push(record);
      records.set(record.organizationId, rows);
    },
    async findAll(organizationId) {
      return records.get(organizationId) ?? [];
    },
  };
}

test("audit chain links consecutive records", async () => {
  const store = memoryStore();
  const service = new AuditService(store);
  const first = await service.append({
    organizationId: "org-1",
    actorId: "u-1",
    action: "PROJECT_VIEW",
    entityType: "PROJECT",
    entityId: "p-1",
  });
  const second = await service.append({
    organizationId: "org-1",
    actorId: "u-1",
    action: "DOCUMENT_UPLOAD",
    entityType: "DOCUMENT",
    entityId: "d-1",
  });

  assert.equal(second.prevHash, first.hash);
  assert.equal((await service.verify("org-1")).valid, true);
});

test("tampering with audit record breaks chain verification", async () => {
  const store = memoryStore();
  const service = new AuditService(store);
  await service.append({
    organizationId: "org-1",
    actorId: "u-1",
    action: "PROJECT_VIEW",
    entityType: "PROJECT",
    entityId: "p-1",
  });
  const tampered = await service.append({
    organizationId: "org-1",
    actorId: "u-1",
    action: "PROJECT_VIEW",
    entityType: "PROJECT",
    entityId: "p-2",
  });
  tampered.action = "CHANGED";
  assert.equal((await service.verify("org-1")).valid, false);
});
