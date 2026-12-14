ALTER TYPE "MembershipRole" ADD VALUE 'SUPPORT';

CREATE TYPE "ChatThreadKind" AS ENUM ('PROJECT', 'SUPPORT');
CREATE TYPE "ChatThreadStatus" AS ENUM ('ACTIVE', 'CLOSED');

CREATE TABLE "chat_threads" (
  "id" TEXT PRIMARY KEY,
  "organization_id" TEXT NOT NULL,
  "kind" "ChatThreadKind" NOT NULL,
  "project_id" TEXT,
  "customer_id" TEXT,
  "executor_id" TEXT,
  "support_account_id" TEXT,
  "requester_id" TEXT,
  "status" "ChatThreadStatus" NOT NULL DEFAULT 'ACTIVE',
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "chat_threads_participants_check" CHECK (
    ("kind" = 'PROJECT'
      AND "project_id" IS NOT NULL
      AND "customer_id" IS NOT NULL
      AND "executor_id" IS NOT NULL
      AND "support_account_id" IS NULL
      AND "requester_id" IS NULL)
    OR
    ("kind" = 'SUPPORT'
      AND "support_account_id" IS NOT NULL
      AND "requester_id" IS NOT NULL
      AND "project_id" IS NULL
      AND "customer_id" IS NULL
      AND "executor_id" IS NULL)
  )
);

CREATE TABLE "chat_messages" (
  "id" TEXT PRIMARY KEY,
  "organization_id" TEXT NOT NULL,
  "thread_id" TEXT NOT NULL REFERENCES "chat_threads"("id"),
  "sender_id" TEXT NOT NULL,
  "sender_role" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "chat_messages_sender_role_check"
    CHECK ("sender_role" IN ('APPLICANT', 'EXPERT', 'SUPPORT'))
);

CREATE INDEX "chat_threads_org_kind_idx"
  ON "chat_threads" ("organization_id", "kind", "status");
CREATE INDEX "chat_messages_org_thread_idx"
  ON "chat_messages" ("organization_id", "thread_id", "created_at");

ALTER TABLE "chat_threads" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "chat_messages" ENABLE ROW LEVEL SECURITY;

CREATE POLICY chat_threads_org_isolation ON "chat_threads"
  USING ("organization_id" = current_setting('app.current_org', true))
  WITH CHECK ("organization_id" = current_setting('app.current_org', true));
CREATE POLICY chat_messages_org_isolation ON "chat_messages"
  USING ("organization_id" = current_setting('app.current_org', true))
  WITH CHECK ("organization_id" = current_setting('app.current_org', true));

CREATE TYPE "ChatAttachmentKind" AS ENUM ('IMAGE', 'VIDEO', 'FILE');

CREATE TABLE "chat_attachments" (
  "id" TEXT PRIMARY KEY,
  "organization_id" TEXT NOT NULL,
  "message_id" TEXT NOT NOT NULL REFERENCES "chat_messages"("id"),
  "kind" "ChatAttachmentKind" NOT NULL,
  "file_name" TEXT NOT NULL,
  "mime_type" TEXT NOT NULL,
  "size_bytes" INTEGER NOT NULL CHECK ("size_bytes" > 0 AND "size_bytes" <= 10485760),
  "storage_ref" TEXT NOT NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "chat_attachments_org_message_idx"
  ON "chat_attachments" ("organization_id", "message_id");

ALTER TABLE "chat_attachments" ENABLE ROW LEVEL SECURITY;

CREATE POLICY chat_attachments_org_isolation ON "chat_attachments"
  USING ("organization_id" = current_setting('app.current_org', true))
  WITH CHECK ("organization_id" = current_setting('app.current_org', true));
