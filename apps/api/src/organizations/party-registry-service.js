import crypto from "node:crypto";

export const PartyKind = Object.freeze({
  CUSTOMER: "CUSTOMER",
  EXECUTOR: "EXECUTOR",
});

export class PartyRegistryService {
  constructor(store) {
    this.store = store;
  }

  async upsert(input) {
    if (!input.organizationId) throw Object.assign(new Error("organization_id is required"), { statusCode: 400 });
    if (!Object.values(PartyKind).includes(input.kind)) {
      throw Object.assign(new Error("Unsupported party kind"), { statusCode: 400 });
    }
    if (!input.subjectType || !input.subjectId) {
      throw Object.assign(new Error("Party identity is required"), { statusCode: 400 });
    }
    const party = {
      id: input.id ?? crypto.randomUUID(),
      organizationId: input.organizationId,
      kind: input.kind,
      subjectType: input.subjectType,
      subjectId: input.subjectId,
      displayName: input.displayName,
      requisites: input.requisites ?? {},
      status: "ACTIVE",
    };
    await this.store.upsert(party);
    return party;
  }
}
