CREATE TYPE "AccommodationType" AS ENUM ('provided', 'not_provided', 'negotiable');

ALTER TABLE "job"
ADD COLUMN "accommodation_type" "AccommodationType";
