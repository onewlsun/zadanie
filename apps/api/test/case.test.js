import assert from "node:assert/strict";
import test from "node:test";
import { CaseService } from "../src/cases/case-service.js";

test("assignment with conflict of interest is blocked", async () => {
  const service = new CaseService({
    findConflict: async () => ({ id: "conflict-1" }),
  });
  await assert.rejects(() => service.assign({
    organizationId: "org-1", caseId: "case-1", projectId: "project-1",
    expertId: "expert-1", section: "A", basis: "Certificate",
  }), (error) => error.statusCode === 409);
});

test("replacement retains old assignment history", async () => {
  let replacement;
  const old = {
    id: "assignment-1", organizationId: "org-1", caseId: "case-1",
    section: "A", expertId: "expert-1",
  };
  const service = new CaseService({
    findConflict: async () => null,
    findAssignmentById: async () => old,
    updateAssignment: async (assignment) => replacement = assignment,
    findActiveAssignment: async () => null,
    createAssignment: async () => {},
  });
  await service.replace({
    assignmentId: old.id, projectId: "project-1",
    newExpertId: "expert-2", basis: "Replacement certificate",
  });
  assert.equal(replacement.replacedBy, "expert-2");
  assert.ok(replacement.activeTo);
});
