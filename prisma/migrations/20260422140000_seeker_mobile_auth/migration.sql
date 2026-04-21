-- Mobile seeker auth: profiles, saved jobs, refresh tokens, push tokens, in-app notifications (ADMIN_DASHBOARD_PLAN §3.1, §3.14)

CREATE TYPE "MobileDevicePlatform" AS ENUM ('android', 'ios', 'web');

CREATE TABLE "seeker_profile" (
    "user_id" TEXT NOT NULL,
    "full_name_bn" TEXT,
    "full_name_en" TEXT,
    "district_id" TEXT,
    "upazila_id" TEXT,
    "bio" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "seeker_profile_pkey" PRIMARY KEY ("user_id")
);

ALTER TABLE "seeker_profile" ADD CONSTRAINT "seeker_profile_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "seeker_profile" ADD CONSTRAINT "seeker_profile_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "district"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "seeker_profile" ADD CONSTRAINT "seeker_profile_upazila_id_fkey" FOREIGN KEY ("upazila_id") REFERENCES "upazila"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "saved_job" (
    "id" TEXT NOT NULL,
    "seeker_id" TEXT NOT NULL,
    "job_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saved_job_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "saved_job_seeker_id_job_id_key" ON "saved_job"("seeker_id", "job_id");

CREATE INDEX "saved_job_seeker_id_created_at_idx" ON "saved_job"("seeker_id", "created_at" DESC);

ALTER TABLE "saved_job" ADD CONSTRAINT "saved_job_seeker_id_fkey" FOREIGN KEY ("seeker_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "saved_job" ADD CONSTRAINT "saved_job_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "job"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "mobile_refresh_token" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "revoked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mobile_refresh_token_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "mobile_refresh_token_token_hash_key" ON "mobile_refresh_token"("token_hash");

CREATE INDEX "mobile_refresh_token_user_id_idx" ON "mobile_refresh_token"("user_id");

ALTER TABLE "mobile_refresh_token" ADD CONSTRAINT "mobile_refresh_token_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "push_device_token" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "platform" "MobileDevicePlatform" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "push_device_token_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "push_device_token_user_id_token_key" ON "push_device_token"("user_id", "token");

CREATE INDEX "push_device_token_user_id_idx" ON "push_device_token"("user_id");

ALTER TABLE "push_device_token" ADD CONSTRAINT "push_device_token_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "in_app_notification" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "data" JSONB,
    "read_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "in_app_notification_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "in_app_notification_user_id_created_at_idx" ON "in_app_notification"("user_id", "created_at" DESC);

ALTER TABLE "in_app_notification" ADD CONSTRAINT "in_app_notification_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
