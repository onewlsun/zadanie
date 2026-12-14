import assert from "node:assert/strict";
import test from "node:test";
import { MockPortalGateway } from "../src/portal-integration/portal-gateway.js";
import { OutboxService } from "../src/portal-integration/outbox-service.js";

test("outbox retains correlation id and successful message", async () => {
  let stored;
  const service = new OutboxService({
    store: {
      enqueue: async (message) => { stored = message; },
      findPending: async () => [stored],
      update: async (message) => { stored = message; },
    },
    gateway: new MockPortalGateway(),
  });
  const message = await service.enqueue({
    organizationId: "org-1",
    payloadRef: "object://conclusion",
  });
  await service.processPending();
  assert.equal(stored.correlationId, message.correlationId);
  assert.equal(stored.status, "SENT");
});

test("outbox keeps failed message and retries after recovery", async () => {
  let stored;
  const store = {
    enqueue: async (message) => { stored = message; },
    findPending: async () => [stored],
    update: async (message) => { stored = message; },
  };
  const failing = new OutboxService({ store, gateway: new MockPortalGateway({ fail: true }), maxAttempts: 3 });
  await failing.enqueue({ organizationId: "org-1", payloadRef: "object://conclusion" });
  await failing.processPending();
  assert.equal(stored.status, "RETRY");
  assert.equal(stored.attempts, 1);

  const recovered = new OutboxService({ store, gateway: new MockPortalGateway(), maxAttempts: 3 });
  await recovered.processPending();
  assert.equal(stored.status, "SENT");
});

test("outbox marks message failed after maximum attempts", async () => {
  let stored;
  const store = {
    enqueue: async (message) => { stored = message; },
    findPending: async () => [stored],
    update: async (message) => { stored = message; },
  };
  const service = new OutboxService({ store, gateway: new MockPortalGateway({ fail: true }), maxAttempts: 1 });
  await service.enqueue({ organizationId: "org-1", payloadRef: "object://conclusion" });
  await service.processPending();
  assert.equal(stored.status, "FAILED");
});
