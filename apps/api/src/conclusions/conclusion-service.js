import crypto from "node:crypto";

export class ConclusionService {
  constructor({ store, signatureProvider }) {
    this.store = store;
    this.signatureProvider = signatureProvider;
  }

  async create(input) {
    const openRemarks = await this.store.findOpenRemarks(input.caseId);
    if (openRemarks.length) throw Object.assign(new Error("All sections must be closed"), { statusCode: 409 });
    const conclusion = {
      id: crypto.randomUUID(),
      organizationId: input.organizationId,
      caseId: input.caseId,
      version: await this.store.nextVersion(input.caseId),
      status: "DRAFT",
      contentRef: input.contentRef,
    };
    await this.store.createConclusion(conclusion);
    return conclusion;
  }

  async sign(input) {
    const conclusion = await this.store.findSignedOrLatest(input.conclusionId);
    if (conclusion?.status === "SIGNED") {
      throw Object.assign(new Error("Signed conclusion is immutable"), { statusCode: 409 });
    }
    if (!input.signerId) throw Object.assign(new Error("Signer is required"), { statusCode: 400 });
    const signature = await this.signatureProvider.sign(conclusion, input.signerId);
    const signed = {
      id: crypto.randomUUID(),
      conclusionId: conclusion.id,
      organizationId: conclusion.organizationId,
      signerId: input.signerId,
      signatureBlob: signature.signatureBlob,
      certInfo: signature.certInfo,
      signedAt: new Date().toISOString(),
      hash: signature.hash,
    };
    conclusion.status = "SIGNED";
    await this.store.createSignature(signed);
    await this.store.updateConclusion(conclusion);
    return signed;
  }

  async createCorrection(input) {
    const conclusion = await this.store.findSignedOrLatest(input.conclusionId);
    if (conclusion?.status !== "SIGNED") {
      throw Object.assign(new Error("Only signed conclusions can be corrected by a new version"), { statusCode: 409 });
    }
    return this.create({
      organizationId: conclusion.organizationId,
      caseId: conclusion.caseId,
      contentRef: input.contentRef,
    });
  }
}
