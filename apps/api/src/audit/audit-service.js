import crypto from "node:crypto";

export function auditHash(previousHash, record) {
  return crypto
    .createHash("sha256")
    .update(previousHash)
    .update(JSON.stringify(record))
    .digest("hex");
}

export class AuditService {
  constructor(store) {
    this.store = store;
  }

  async append(input) {
    const previous = await this.store.findLatest(input.organizationId);
    const record = {
      id: input.id ?? crypto.randomUUID(),
      organizationId: input.organizationId,
      actorId: input.actorId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      ip: input.ip ?? null,
      userAgent: input.userAgent ?? null,
      at: input.at ?? new Date().toISOString(),
      prevHash: previous?.hash ?? "0".repeat(64),
    };
    record.hash = auditHash(record.prevHash, record);
    await this.store.append(record);
    return record;
  }

  async verify(organizationId) {
    const records = await this.store.findAll(organizationId);
    let expectedPrevious = "0".repeat(64);

    for (const record of records) {
      if (record.prevHash !== expectedPrevious) {
        return { valid: false, invalidRecordId: record.id };
      }
      const copy = { ...record };
      const storedHash = copy.hash;
      delete copy.hash;
      if (auditHash(copy.prevHash, copy) !== storedHash) {
        return { valid: false, invalidRecordId: record.id };
      }
      expectedPrevious = storedHash;
    }

    return { valid: true };
  }
}

export function Audited({ action, entityType }) {
  return function decorate(target, key, descriptor) {
    const original = descriptor.value;
    descriptor.value = async function auditedMethod(...args) {
      const result = await original.apply(this, args);
      if (this.auditService) {
        await this.auditService.append({
          organizationId: args[0]?.organizationId,
          actorId: args[0]?.actorId,
          action,
          entityType,
          entityId: result?.id ?? args[0]?.id,
          ip: args[0]?.ip,
          userAgent: args[0]?.userAgent,
        });
      }
      return result;
    };
    return descriptor;
  };
}
