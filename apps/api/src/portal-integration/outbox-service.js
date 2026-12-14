import crypto from "node:crypto";

export class OutboxService {
  constructor({ store, gateway, maxAttempts = 5 }) {
    this.store = store;
    this.gateway = gateway;
    this.maxAttempts = maxAttempts;
  }

  async enqueue(input) {
    if (!input.organizationId) throw Object.assign(new Error("organization_id is required"), { statusCode: 400 });
    const message = {
      id: crypto.randomUUID(),
      organizationId: input.organizationId,
      direction: "OUTBOUND",
      correlationId: input.correlationId ?? crypto.randomUUID(),
      payloadRef: input.payloadRef,
      status: "PENDING",
      attempts: 0,
      lastError: null,
    };
    await this.store.enqueue(message);
    return message;
  }

  async processPending() {
    const messages = await this.store.findPending();
    for (const message of messages) {
      if (message.attempts >= this.maxAttempts) {
        message.status = "FAILED";
        await this.store.update(message);
        continue;
      }
      try {
        const result = await this.gateway.submitConclusion(message);
        message.status = "SENT";
        message.sentAt = new Date().toISOString();
        message.lastError = null;
        message.attempts += 1;
        message.receivedAt = result.status ? new Date().toISOString() : null;
        await this.store.update(message);
      } catch (error) {
        message.attempts += 1;
        message.lastError = error.message;
        message.status = message.attempts >= this.maxAttempts ? "FAILED" : "RETRY";
        await this.store.update(message);
      }
    }
  }

  async retry(messageId) {
    const message = await this.store.findById(messageId);
    if (!message) throw Object.assign(new Error("Portal message not found"), { statusCode: 404 });
    message.status = "PENDING";
    message.attempts = 0;
    message.lastError = null;
    await this.store.update(message);
  }
}
