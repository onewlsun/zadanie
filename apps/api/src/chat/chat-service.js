import crypto from "node:crypto";

export const ChatThreadKind = Object.freeze({
  PROJECT: "PROJECT",
  SUPPORT: "SUPPORT",
});

export const ChatParticipantRole = Object.freeze({
  APPLICANT: "APPLICANT",
  EXPERT: "EXPERT",
  SUPPORT: "SUPPORT",
});

export const ChatAttachmentKind = Object.freeze({
  IMAGE: "IMAGE",
  VIDEO: "VIDEO",
  FILE: "FILE",
});

export const CHAT_ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024;

export class ChatService {
  constructor(store, auditService) {
    if (!auditService) {
      throw Object.assign(new Error("Audit service is required"), { statusCode: 500 });
    }
    this.store = store;
    this.auditService = auditService;
  }

  async createThread(input) {
    this.#validateOrganization(input.organizationId);
    if (!Object.values(ChatThreadKind).includes(input.kind)) {
      throw Object.assign(new Error("Unsupported chat thread kind"), { statusCode: 400 });
    }

    const thread = {
      id: input.id ?? crypto.randomUUID(),
      organizationId: input.organizationId,
      kind: input.kind,
      projectId: input.projectId ?? null,
      customerId: input.customerId ?? null,
      executorId: input.executorId ?? null,
      supportAccountId: input.supportAccountId ?? null,
      requesterId: input.requesterId ?? null,
      status: "ACTIVE",
      createdAt: input.createdAt ?? new Date().toISOString(),
    };

    if (input.kind === ChatThreadKind.PROJECT) {
      if (!thread.projectId || !thread.customerId || !thread.executorId) {
        throw Object.assign(new Error("Project chat participants are required"), { statusCode: 400 });
      }
      if (thread.supportAccountId || thread.requesterId) {
        throw Object.assign(new Error("Support participants are not allowed in project chat"), { statusCode: 400 });
      }
    } else if (!thread.supportAccountId || !thread.requesterId) {
      throw Object.assign(new Error("Support chat participants are required"), { statusCode: 400 });
    }

    await this.store.createThread(thread);
    await this.#audit(input, "chat.thread.create", "CHAT_THREAD", thread.id);
    return thread;
  }

  async sendMessage(input) {
    this.#validateOrganization(input.organizationId);
    if (input.body !== undefined && typeof input.body !== "string") {
      throw Object.assign(new Error("Chat message body is invalid"), { statusCode: 400 });
    }
    if (input.attachments !== undefined && !Array.isArray(input.attachments)) {
      throw Object.assign(new Error("Chat attachments are invalid"), { statusCode: 400 });
    }
    const body = input.body?.trim() ?? "";
    const attachments = input.attachments ?? [];
    if (!input.threadId || !input.senderId || (!body && attachments.length === 0)) {
      throw Object.assign(new Error("Chat message fields are required"), { statusCode: 400 });
    }
    if (!Object.values(ChatParticipantRole).includes(input.senderRole)) {
      throw Object.assign(new Error("Unsupported chat participant role"), { statusCode: 400 });
    }

    const thread = await this.store.findThread(input.organizationId, input.threadId);
    if (!thread || thread.status !== "ACTIVE") {
      throw Object.assign(new Error("Chat thread not found"), { statusCode: 404 });
    }
    this.#validateSender(thread, input.senderId, input.senderRole);
    if (attachments.length > 0 && thread.kind !== ChatThreadKind.SUPPORT) {
      throw Object.assign(new Error("Attachments are allowed only in support chat"), { statusCode: 400 });
    }
    const normalizedAttachments = attachments.map((attachment) =>
      this.#normalizeAttachment(input.organizationId, attachment));

    const message = {
      id: input.id ?? crypto.randomUUID(),
      organizationId: input.organizationId,
      threadId: input.threadId,
      senderId: input.senderId,
      senderRole: input.senderRole,
      body,
      attachments: normalizedAttachments,
      createdAt: input.createdAt ?? new Date().toISOString(),
    };
    await this.store.createMessage(message);
    await this.#audit(input, "chat.message.create", "CHAT_MESSAGE", message.id);
    for (const attachment of normalizedAttachments) {
      await this.#audit(input, "chat.attachment.upload", "CHAT_ATTACHMENT", attachment.id);
    }
    return message;
  }

  #normalizeAttachment(organizationId, attachment) {
    if (!attachment?.name || !attachment?.mimeType || !attachment?.storageRef) {
      throw Object.assign(new Error("Chat attachment fields are required"), { statusCode: 400 });
    }
    if (!Object.values(ChatAttachmentKind).includes(attachment.kind)) {
      throw Object.assign(new Error("Unsupported chat attachment kind"), { statusCode: 400 });
    }
    if (!Number.isInteger(attachment.size) || attachment.size <= 0
      || attachment.size > CHAT_ATTACHMENT_MAX_BYTES) {
      throw Object.assign(new Error("Chat attachment size is invalid"), { statusCode: 400 });
    }
    return {
      id: attachment.id ?? crypto.randomUUID(),
      organizationId,
      kind: attachment.kind,
      fileName: attachment.name,
      mimeType: attachment.mimeType,
      sizeBytes: attachment.size,
      storageRef: attachment.storageRef,
      createdAt: attachment.createdAt ?? new Date().toISOString(),
    };
  }

  #validateSender(thread, senderId, senderRole) {
    if (thread.kind === ChatThreadKind.PROJECT) {
      const valid =
        (senderId === thread.customerId && senderRole === ChatParticipantRole.APPLICANT)
        || (senderId === thread.executorId && senderRole === ChatParticipantRole.EXPERT);
      if (!valid) {
        throw Object.assign(new Error("Sender is not a project chat participant"), { statusCode: 403 });
      }
      return;
    }

    const valid =
      (senderId === thread.supportAccountId && senderRole === ChatParticipantRole.SUPPORT)
      || (senderId === thread.requesterId
        && [ChatParticipantRole.APPLICANT, ChatParticipantRole.EXPERT].includes(senderRole));
    if (!valid) {
      throw Object.assign(new Error("Sender is not a support chat participant"), { statusCode: 403 });
    }
  }

  #validateOrganization(organizationId) {
    if (!organizationId) {
      throw Object.assign(new Error("organization_id is required"), { statusCode: 400 });
    }
  }

  async #audit(input, action, entityType, entityId) {
    await this.auditService.append({
      organizationId: input.organizationId,
      actorId: input.actorId ?? input.senderId,
      action,
      entityType,
      entityId,
      ip: input.ip,
      userAgent: input.userAgent,
    });
  }
}
