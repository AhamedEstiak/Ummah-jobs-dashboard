-- Job / khedmot (ADMIN_DASHBOARD_PLAN.md §5.1 `job`) — admin APIs C-5

CREATE TYPE "JobStatus" AS ENUM ('draft', 'pending', 'approved', 'rejected', 'closed', 'expired');

CREATE TYPE "EmploymentType" AS ENUM ('full_time', 'part_time', 'shift');

CREATE TABLE "job" (
    "id" TEXT NOT NULL,
    "employer_id" TEXT NOT NULL,
    "title_bn" TEXT NOT NULL,
    "title_en" TEXT,
    "description_bn" TEXT NOT NULL,
    "description_en" TEXT,
    "category_id" TEXT NOT NULL,
    "district_id" TEXT,
    "upazila_id" TEXT,
    "employment_type" "EmploymentType" NOT NULL,
    "is_residential" BOOLEAN NOT NULL DEFAULT false,
    "salary_min" INTEGER,
    "salary_max" INTEGER,
    "salary_currency" TEXT NOT NULL DEFAULT 'BDT',
    "experience_min_years" INTEGER,
    "gender_requirement" TEXT,
    "vacancies" INTEGER NOT NULL DEFAULT 1,
    "application_deadline" TIMESTAMP(3),
    "contact_phone" TEXT,
    "contact_email" TEXT,
    "status" "JobStatus" NOT NULL DEFAULT 'draft',
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "is_emergency" BOOLEAN NOT NULL DEFAULT false,
    "posted_at" TIMESTAMP(3),
    "approved_at" TIMESTAMP(3),
    "moderation_rejection_reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "job_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "job_status_posted_at_idx" ON "job"("status", "posted_at" DESC);

CREATE INDEX "job_district_id_upazila_id_status_idx" ON "job"("district_id", "upazila_id", "status");

CREATE INDEX "job_category_id_status_idx" ON "job"("category_id", "status");

CREATE INDEX "job_employer_id_idx" ON "job"("employer_id");

ALTER TABLE "job" ADD CONSTRAINT "job_employer_id_fkey" FOREIGN KEY ("employer_id") REFERENCES "employer_profile"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "job" ADD CONSTRAINT "job_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "job" ADD CONSTRAINT "job_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "district"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "job" ADD CONSTRAINT "job_upazila_id_fkey" FOREIGN KEY ("upazila_id") REFERENCES "upazila"("id") ON DELETE SET NULL ON UPDATE CASCADE;
