-- AlterEnum
ALTER TYPE "NotificationKind" ADD VALUE 'LEADERBOARD_RESULT';

-- AlterTable
ALTER TABLE "notifications" ADD COLUMN     "leaderboardKey" TEXT,
ADD COLUMN     "leaderboardRank" INTEGER,
ADD COLUMN     "leaderboardReturn" DECIMAL(14,6);

-- CreateIndex
CREATE UNIQUE INDEX "notifications_userId_leaderboardKey_key" ON "notifications"("userId", "leaderboardKey");

