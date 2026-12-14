import assert from "node:assert/strict";
import test from "node:test";
import {
  ChatAttachmentKind,
  ChatParticipantRole,
  ChatService,
  ChatThreadKind,
} from "../src/chat/chat-service.js";

function createHarness() {
  const threads = [];
  const messages = [];
  const audit = [];
  const store = {
    createThread: async (thread) => threads.push(thread),
    findThread: async (organizationId, threadId) =>
      threads.find((thread) => thread.organizationId === organizationId && thread.id === threadId),
    createMessage: async (message) => messages.push(message),
  };
  const auditService = {
    append: async (record) => audit.push(record),
  };
  return { service: new ChatService(store, auditService), threads, messages, audit };
}

test("customer and executor exchange messages in a project chat", async () => {
  const harness = createHarness();
  const thread = await harness.service.createThread({
    organizationId: "org-1",
    kind: ChatThreadKind.PROJECT,
    projectId: "project-1",
    customerId: "customer-1",
    executorId: "executor-1",
    actorId: "customer-1",
  });
  await harness.service.sendMessage({
    organizationId: "org-1",
    threadId: thread.id,
    senderId: "customer-1",
    senderRole: ChatParticipantRole.APPLICANT,
    body: "Please clarify the section.",
  });
  await harness.service.sendMessage({
    organizationId: "org-1",
    threadId: thread.id,
    senderId: "executor-1",
    senderRole: ChatParticipantRole.EXPERT,
    body: "The section is clarified.",
  });

  assert.equal(harness.messages.length, 2);
  assert.deepEqual(harness.messages.map((message) => message.senderRole), ["APPLICANT", "EXPERT"]);
  assert.equal(harness.audit.length, 3);
});

test("support chat has a separate support account", async () => {
  const harness = createHarness();
  const thread = await harness.service.createThread({
    organizationId: "org-1",
    kind: ChatThreadKind.SUPPORT,
    requesterId: "customer-1",
    supportAccountId: "support-1",
    actorId: "customer-1",
  });

  const message = await harness.service.sendMessage({
    organizationId: "org-1",
    threadId: thread.id,
    senderId: "support-1",
    senderRole: ChatParticipantRole.SUPPORT,
    body: "How can I help?",
  });

  assert.equal(message.senderRole, "SUPPORT");
  assert.equal(harness.threads[0].supportAccountId, "support-1");
});

test("support chat accepts photo, video and file attachments", async () => {
  const harness = createHarness();
  const thread = await harness.service.createThread({
    organizationId: "org-1",
    kind: ChatThreadKind.SUPPORT,
    requesterId: "customer-1",
    supportAccountId: "support-1",
  });
  const message = await harness.service.sendMessage({
    organizationId: "org-1",
    threadId: thread.id,
    senderId: "customer-1",
    senderRole: ChatParticipantRole.APPLICANT,
    attachments: [
      { kind: ChatAttachmentKind.IMAGE, name: "screen.png", mimeType: "image/png", size: 12, storageRef: "ref-image" },
      { kind: ChatAttachmentKind.VIDEO, name: "error.mp4", mimeType: "video/mp4", size: 20, storageRef: "ref-video" },
      { kind: ChatAttachmentKind.FILE, name: "log.txt", mimeType: "text/plain", size: 30, storageRef: "ref-file" },
    ],
  });

  assert.equal(message.body, "");
  assert.deepEqual(message.attachments.map((attachment) => attachment.kind),
    ["IMAGE", "VIDEO", "FILE"]);
  assert.equal(harness.audit.filter((record) => record.action === "chat.attachment.upload").length, 3);
});

test("project chat rejects support attachments", async () => {
  const harness = createHarness();
  const thread = await harness.service.createThread({
    organizationId: "org-1",
    kind: ChatThreadKind.PROJECT,
    projectId: "project-1",
    customerId: "customer-1",
    executorId: "executor-1",
  });

  await assert.rejects(() => harness.service.sendMessage({
    organizationId: "org-1",
    threadId: thread.id,
    senderId: "customer-1",
    senderRole: ChatParticipantRole.APPLICANT,
    attachments: [
      { kind: ChatAttachmentKind.FILE, name: "log.txt", mimeType: "text/plain", size: 30, storageRef: "ref" },
    ],
  }), (error) => error.statusCode === 400);
});

test("chat rejects a sender outside the thread participants", async () => {
  const harness = createHarness();
  const thread = await harness.service.createThread({
    organizationId: "org-1",
    kind: ChatThreadKind.PROJECT,
    projectId: "project-1",
    customerId: "customer-1",
    executorId: "executor-1",
  });

  await assert.rejects(() => harness.service.sendMessage({
    organizationId: "org-1",
    threadId: thread.id,
    senderId: "other-user",
    senderRole: ChatParticipantRole.APPLICANT,
    body: "Forbidden",
  }), (error) => error.statusCode === 403);
});
