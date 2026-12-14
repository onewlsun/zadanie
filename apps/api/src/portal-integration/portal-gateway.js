export class MockPortalGateway {
  constructor({ fail = false } = {}) {
    this.fail = fail;
  }

  async submitProject(message) {
    if (this.fail) throw new Error("Mock Portal unavailable");
    return { correlationId: message.correlationId, status: "ACCEPTED" };
  }

  async submitConclusion(message) {
    if (this.fail) throw new Error("Mock Portal unavailable");
    return { correlationId: message.correlationId, status: "RECEIVED" };
  }
}

export class RealPortalGateway {
  // TODO(spec): Implement only after the official Portal API specification is provided.
  async submitProject() {
    throw new Error("RealPortalGateway is not configured");
  }

  async submitConclusion() {
    throw new Error("RealPortalGateway is not configured");
  }

  async getStatus() {
    throw new Error("RealPortalGateway is not configured");
  }

  async fetchReceipt() {
    throw new Error("RealPortalGateway is not configured");
  }
}
