-- Institution / employer profile (ADMIN_DASHBOARD_PLAN.md §5.1 employer_profile subset)

CREATE TYPE "InstitutionType" AS ENUM ('madrasa', 'mosque', 'school');

CREATE TYPE "EmployerVerificationStatus" AS ENUM ('unverified', 'pending', 'verified', 'rejected');

CREATE TABLE "employer_profile" (
    "user_id" TEXT NOT NULL,
    "institution_name_bn" TEXT,
    "institution_name_en" TEXT,
    "institution_type" "InstitutionType",
    "district_id" TEXT,
    "upazila_id" TEXT,
    "address" TEXT,
    "contact_phone" TEXT,
    "website" TEXT,
    "founded_year" INTEGER,
    "logo_url" TEXT,
    "about" TEXT,
    "verified_at" TIMESTAMP(3),
    "trusted_badge" BOOLEAN NOT NULL DEFAULT false,
    "verification_status" "EmployerVerificationStatus" NOT NULL DEFAULT 'unverified',
    "verification_submitted_at" TIMESTAMP(3),
    "verification_decision_reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "employer_profile_pkey" PRIMARY KEY ("user_id")
);

CREATE INDEX "employer_profile_verification_status_idx" ON "employer_profile"("verification_status");

ALTER TABLE "employer_profile" ADD CONSTRAINT "employer_profile_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "employer_profile" ADD CONSTRAINT "employer_profile_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "district"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "employer_profile" ADD CONSTRAINT "employer_profile_upazila_id_fkey" FOREIGN KEY ("upazila_id") REFERENCES "upazila"("id") ON DELETE SET NULL ON UPDATE CASCADE;
