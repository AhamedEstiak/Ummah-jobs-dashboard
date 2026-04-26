-- Seeker profile: list-style fields + resume (mobile /me + employer visibility)
-- Application: optional JSON snapshot at apply time

ALTER TABLE "seeker_profile" ADD COLUMN "education" JSONB;
ALTER TABLE "seeker_profile" ADD COLUMN "skills" JSONB;
ALTER TABLE "seeker_profile" ADD COLUMN "specializations" JSONB;
ALTER TABLE "seeker_profile" ADD COLUMN "preferred_locations" JSONB;
ALTER TABLE "seeker_profile" ADD COLUMN "salary_expectation" VARCHAR(500);
ALTER TABLE "seeker_profile" ADD COLUMN "resume_url" TEXT;
ALTER TABLE "seeker_profile" ADD COLUMN "certificate_urls" JSONB;

ALTER TABLE "application" ADD COLUMN "application_snapshot" JSONB;
