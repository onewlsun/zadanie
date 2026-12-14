CREATE TYPE "OrganizationStatus" AS ENUM ('ACTIVE', 'SUSPENDED');
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'BLOCKED', 'DISABLED');
CREATE TYPE "MembershipRole" AS ENUM (
  'SYSTEM_ADMIN', 'ORG_ADMIN', 'GROUP_LEAD', 'EXPERT',
  'SIGNER', 'APPLICANT', 'AUDITOR'
);

CREATE TABLE "organizations" (
  "id" TEXT PRIMARY KEY,
  "name" TEXT NOT NULL,
  "bin" TEXT NOT NULL UNIQUE,
  "status" "OrganizationStatus" NOT NULL DEFAULT 'ACTIVE',
  "requisites" JSONB,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "users" (
  "id" TEXT PRIMARY KEY,
  "email" TEXT NOT NULL UNIQUE,
  "full_name" TEXT NOT NULL,
  "password_hash" TEXT NOT NULL,
  "mfa_secret" TEXT,
  "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
  "failed_attempts" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "memberships" (
  "id" TEXT PRIMARY KEY,
  "organization_id" TEXT NOT NULL REFERENCES "organizations"("id"),
  "user_id" TEXT NOT NULL REFERENCES "users"("id"),
  "role" "MembershipRole" NOT NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("organization_id", "user_id", "role")
);

CREATE TABLE "user_organizations" (
  "user_id" TEXT NOT NOT NULL REFERENCES "users"("id"),
  "organization_id" TEXT NOT NULL REFERENCES "organizations"("id"),
  PRIMARY KEY ("user_id", "organization_id")
);

CREATE INDEX "memberships_organization_id_idx" ON "memberships"("organization_id");
CREATE INDEX "user_organizations_organization_id_idx" ON "user_organizations"("organization_id");
