-- AlterTable
ALTER TABLE "category" ADD COLUMN "archived_at" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "category_archived_at_idx" ON "category"("archived_at");
