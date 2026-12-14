import crypto from "node:crypto";

export class DocumentAutomationService {
  constructor(store) {
    this.store = store;
  }

  async generate(input) {
    if (!input.organizationId) throw Object.assign(new Error("organization_id is required"), { statusCode: 400 });
    if (!input.templateId || !input.data) {
      throw Object.assign(new Error("Template and data are required"), { statusCode: 400 });
    }
    const template = await this.store.findTemplate(input.templateId);
    if (!template) throw Object.assign(new Error("Document template not found"), { statusCode: 404 });
    const missing = template.requiredFields.filter((field) => input.data[field] == null);
    if (missing.length) {
      throw Object.assign(new Error("Required document fields are missing"), {
        statusCode: 400,
        missing,
      });
    }
    const document = {
      id: crypto.randomUUID(),
      organizationId: input.organizationId,
      templateId: input.templateId,
      kind: template.kind,
      contentRef: input.contentRef ?? `generated://document/${crypto.randomUUID()}`,
      status: "DRAFT",
      dataHash: crypto.createHash("sha256").update(JSON.stringify(input.data)).digest("hex"),
    };
    await this.store.createDocument(document);
    return document;
  }
}
