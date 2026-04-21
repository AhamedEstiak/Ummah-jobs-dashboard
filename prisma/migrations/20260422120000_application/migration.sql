-- Job applications (ADMIN_DASHBOARD_PLAN.md §3.5 Application admin)

CREATE TYPE "ApplicationStatus" AS ENUM (
    'applied',
    'under_review',
    'shortlisted',
    'selected',
    'rejected'
);

CREATE TABLE "application" (
    "id" TEXT NOT NULL,
    "job_id" TEXT NOT NULL,
    "seeker_id" TEXT NOT NULL,
    "status" "ApplicationStatus" NOT NULL DEFAULT 'applied',
    "cover_letter" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "application_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "application_job_id_seeker_id_key" ON "application"("job_id", "seeker_id");

CREATE INDEX "application_status_created_at_idx" ON "application"("status", "created_at" DESC);

CREATE INDEX "application_job_id_idx" ON "application"("job_id");

CREATE INDEX "application_seeker_id_idx" ON "application"("seeker_id");

ALTER TABLE "application" ADD CONSTRAINT "application_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "job"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "application" ADD CONSTRAINT "application_seeker_id_fkey" FOREIGN KEY ("seeker_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
