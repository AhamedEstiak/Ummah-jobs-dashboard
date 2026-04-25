-- Multi-role mobile accounts: replace single user_type with roles[]

-- Drop composite index that references user_type
DROP INDEX IF EXISTS "user_status_user_type_idx";

-- Add roles array column
ALTER TABLE "user" ADD COLUMN "roles" "UserType"[] NOT NULL DEFAULT ARRAY['seeker']::"UserType"[];

-- Backfill from legacy user_type
UPDATE "user" SET "roles" = ARRAY["user_type"]::"UserType"[];

ALTER TABLE "user" DROP COLUMN "user_type";

CREATE INDEX "user_status_idx" ON "user"("status");
