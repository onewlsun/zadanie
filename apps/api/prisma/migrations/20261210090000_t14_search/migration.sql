CREATE EXTENSION IF NOT EXISTS pg_trgm;

ALTER TABLE "projects" ADD COLUMN IF NOT EXISTS "search_vector" tsvector;
ALTER TABLE "expert_cases" ADD COLUMN IF NOT EXISTS "search_vector" tsvector;
ALTER TABLE "remarks" ADD COLUMN IF NOT EXISTS "search_vector" tsvector;
ALTER TABLE "conclusions" ADD COLUMN IF NOT EXISTS "search_vector" tsvector;
ALTER TABLE "party_registry" ADD COLUMN IF NOT EXISTS "search_vector" tsvector;

UPDATE "projects"
SET "search_vector" =
  to_tsvector('simple', coalesce("system_id", '') || ' ' || coalesce("expertise_type", ''));

UPDATE "expert_cases"
SET "search_vector" =
  to_tsvector('simple', coalesce("status", '') || ' ' || coalesce("id", ''));

UPDATE "remarks"
SET "search_vector" =
  to_tsvector('simple', coalesce("text", '') || ' ' || coalesce("norm_basis", '') || ' ' || coalesce("category", ''));

UPDATE "conclusions"
SET "search_vector" =
  to_tsvector('simple', coalesce("content_ref", '') || ' ' || coalesce("status", ''));

UPDATE "party_registry"
SET "search_vector" =
  to_tsvector('simple', coalesce("display_name", '') || ' ' || coalesce("subject_id", ''));

CREATE INDEX IF NOT EXISTS "projects_search_vector_idx" ON "projects" USING GIN ("search_vector");
CREATE INDEX IF NOT EXISTS "expert_cases_search_vector_idx" ON "expert_cases" USING GIN ("search_vector");
CREATE INDEX IF NOT EXISTS "remarks_search_vector_idx" ON "remarks" USING GIN ("search_vector");
CREATE INDEX IF NOT EXISTS "conclusions_search_vector_idx" ON "conclusions" USING GIN ("search_vector");
CREATE INDEX IF NOT EXISTS "party_registry_search_vector_idx" ON "party_registry" USING GIN ("search_vector");

CREATE INDEX IF NOT EXISTS "projects_search_trgm_idx" ON "projects" USING GIN ("system_id" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "party_registry_search_trgm_idx" ON "party_registry" USING GIN ("display_name" gin_trgm_ops);
