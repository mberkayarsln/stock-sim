-- AlterTable
ALTER TABLE "users" ADD COLUMN     "onboardingDoneAt" TIMESTAMP(3),
ADD COLUMN     "tourDoneAt" TIMESTAMP(3);

-- Backfill users who have already used the app
UPDATE "users" u
SET "onboardingDoneAt" = CURRENT_TIMESTAMP, "tourDoneAt" = CURRENT_TIMESTAMP
WHERE EXISTS (SELECT 1 FROM "orders" o WHERE o."userId" = u."id")
   OR EXISTS (SELECT 1 FROM "lesson_progress" l WHERE l."userId" = u."id")
   OR EXISTS (SELECT 1 FROM "watchlist_items" w WHERE w."userId" = u."id");
