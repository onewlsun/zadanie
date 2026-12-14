import crypto from "node:crypto";
import { RemarkStatus, transitionRemark } from "./remark-state-machine.js";

export class RemarkService {
  constructor(store) {
    this.store = store;
  }

  async create(input) {
    if (!input.organizationId) throw Object.assign(new Error("organization_id is required"), { statusCode: 400 });
    const remark = {
      id: crypto.randomUUID(),
      organizationId: input.organizationId,
      caseId: input.caseId,
      section: input.section,
      documentVersionId: input.documentVersionId,
      locationRef: input.locationRef,
      text: input.text,
      normBasis: input.normBasis,
      category: input.category,
      dueDate: input.dueDate,
      status: RemarkStatus.DRAFTED,
      documentVersionNumber: input.documentVersionNumber,
    };
    await this.store.createRemark(remark);
    return remark;
  }

  async transition(remarkId, nextStatus) {
    const remark = await this.store.findRemarkById(remarkId);
    if (!remark) throw Object.assign(new Error("Remark not found"), { statusCode: 404 });
    const updated = transitionRemark(remark, nextStatus);
    await this.store.updateRemark(updated);
    return updated;
  }

  async addMessage(input) {
    if (!input.text) throw Object.assign(new Error("Message text is required"), { statusCode: 400 });
    const message = {
      id: crypto.randomUUID(),
      remarkId: input.remarkId,
      organizationId: input.organizationId,
      authorId: input.authorId,
      text: input.text,
      attachments: input.attachments ?? [],
      createdAt: new Date().toISOString(),
    };
    await this.store.appendMessage(message);
    return message;
  }
}
