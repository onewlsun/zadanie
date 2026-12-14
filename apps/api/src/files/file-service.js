import crypto from "node:crypto";

export const VirusScanStatus = Object.freeze({
  PENDING: "PENDING",
  CLEAN: "CLEAN",
  INFECTED: "INFECTED",
});

export class FileService {
  constructor({ store, virusScanner, allowedMimeTypes, maxSizeBytes }) {
    this.store = store;
    this.virusScanner = virusScanner;
    this.allowedMimeTypes = new Set(allowedMimeTypes);
    this.maxSizeBytes = maxSizeBytes;
  }

  async upload(input) {
    if (!input.organizationId) throw Object.assign(new Error("organization_id is required"), { statusCode: 400 });
    if (!this.allowedMimeTypes.has(input.mime)) {
      throw Object.assign(new Error("Unsupported file format"), { statusCode: 415 });
    }
    if (input.size > this.maxSizeBytes) {
      throw Object.assign(new Error("File exceeds size limit"), { statusCode: 413 });
    }

    const sha256 = crypto.createHash("sha256").update(input.content).digest("hex");
    const scan = await this.virusScanner.scan(input.content);
    if (scan.status !== "CLEAN") {
      throw Object.assign(new Error("Virus scan rejected the file"), { statusCode: 422 });
    }

    const previous = await this.store.findLatestVersion(input.documentId);
    const version = {
      id: crypto.randomUUID(),
      documentId: input.documentId,
      organizationId: input.organizationId,
      version: (previous?.version ?? 0) + 1,
      storageKey: input.storageKey,
      size: input.size,
      mime: input.mime,
      sha256,
      uploadedBy: input.uploadedBy,
      virusScanStatus: VirusScanStatus.CLEAN,
    };
    await this.store.createVersion(version);
    return version;
  }
}
