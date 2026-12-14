import crypto from "node:crypto";

export class CaseService {
  constructor(store) {
    this.store = store;
  }

  async assign(input) {
    if (!input.organizationId) throw Object.assign(new Error("organization_id is required"), { statusCode: 400 });
    const conflict = await this.store.findConflict(input.expertId, input.projectId);
    if (conflict) {
      throw Object.assign(new Error("Conflict of interest blocks assignment"), { statusCode: 409 });
    }
    if (!input.basis) {
      throw Object.assign(new Error("Assignment basis is required"), { statusCode: 400 });
    }
    const active = await this.store.findActiveAssignment(input.caseId, input.section);
    if (active) {
      throw Object.assign(new Error("Section already has an active expert"), { statusCode: 409 });
    }
    const assignment = {
      id: crypto.randomUUID(),
      organizationId: input.organizationId,
      caseId: input.caseId,
      expertId: input.expertId,
      section: input.section,
      basis: input.basis,
      activeFrom: new Date().toISOString(),
    };
    await this.store.createAssignment(assignment);
    return assignment;
  }

  async replace(input) {
    const active = await this.store.findAssignmentById(input.assignmentId);
    if (!active) throw Object.assign(new Error("Assignment not found"), { statusCode: 404 });
    const conflict = await this.store.findConflict(input.newExpertId, input.projectId);
    if (conflict) throw Object.assign(new Error("Conflict of interest blocks assignment"), { statusCode: 409 });
    active.replacedBy = input.newExpertId;
    active.activeTo = new Date().toISOString();
    await this.store.updateAssignment(active);
    return this.assign({
      organizationId: active.organizationId,
      caseId: active.caseId,
      expertId: input.newExpertId,
      section: active.section,
      basis: input.basis,
      projectId: input.projectId,
    });
  }
}
