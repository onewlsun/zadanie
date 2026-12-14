import crypto from "node:crypto";

export const ProjectStatus = Object.freeze({
  DRAFT: "DRAFT",
  SUBMITTED: "SUBMITTED",
  INCOMPLETE: "INCOMPLETE",
  ACCEPTED: "ACCEPTED",
  IN_EXPERTISE: "IN_EXPERTISE",
  CONCLUDED: "CONCLUDED",
  SENT_TO_PORTAL: "SENT_TO_PORTAL",
});

export class ProjectService {
  constructor(store) {
    this.store = store;
  }

  async create(input) {
    if (!input.organizationId) throw Object.assign(new Error("organization_id is required"), { statusCode: 400 });
    const project = {
      id: input.id ?? crypto.randomUUID(),
      organizationId: input.organizationId,
      systemId: input.systemId,
      objectInfo: input.objectInfo,
      customer: input.customer,
      designer: input.designer,
      location: input.location,
      stage: input.stage,
      expertiseType: input.expertiseType,
      status: ProjectStatus.DRAFT,
    };
    await this.store.create(project);
    return project;
  }

  async submit(projectId, requiredDocumentKinds, projectDocuments) {
    const project = await this.store.findById(projectId);
    if (!project) throw Object.assign(new Error("Project not found"), { statusCode: 404 });
    if (project.status !== ProjectStatus.DRAFT) {
      throw Object.assign(new Error("Invalid project status transition"), { statusCode: 409 });
    }
    const present = new Set(projectDocuments.map((document) => document.kind));
    const missing = requiredDocumentKinds.filter((kind) => !present.has(kind));
    project.completenessResult = missing.length ? { complete: false, missing } : { complete: true, missing: [] };
    project.status = missing.length ? ProjectStatus.INCOMPLETE : ProjectStatus.SUBMITTED;
    project.submittedAt = new Date().toISOString();
    await this.store.update(project);
    return project;
  }
}
