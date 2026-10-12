-- CreateEnum
CREATE TYPE "LeaderboardPeriod" AS ENUM ('WEEK', 'MONTH', 'YEAR');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "leaderboardVisible" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "nickname" TEXT;

-- CreateTable
CREATE TABLE "equity_snapshots" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "currency" "Currency" NOT NULL,
    "equity" DECIMAL(20,8) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "equity_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "leaderboard_entries" (
    "id" TEXT NOT NULL,
    "period" "LeaderboardPeriod" NOT NULL,
    "periodKey" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "startEquity" DECIMAL(20,8) NOT NULL,
    "equity" DECIMAL(20,8) NOT NULL,
    "profit" DECIMAL(20,8) NOT NULL,
    "returnPct" DECIMAL(14,6) NOT NULL,
    "rank" INTEGER NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "leaderboard_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "equity_snapshots_day_idx" ON "equity_snapshots"("day");

-- CreateIndex
CREATE UNIQUE INDEX "equity_snapshots_userId_day_currency_key" ON "equity_snapshots"("userId", "day", "currency");

-- CreateIndex
CREATE INDEX "leaderboard_entries_period_periodKey_rank_idx" ON "leaderboard_entries"("period", "periodKey", "rank");

-- CreateIndex
CREATE UNIQUE INDEX "leaderboard_entries_period_periodKey_userId_key" ON "leaderboard_entries"("period", "periodKey", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "users_nickname_key" ON "users"("nickname");

-- AddForeignKey
ALTER TABLE "equity_snapshots" ADD CONSTRAINT "equity_snapshots_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leaderboard_entries" ADD CONSTRAINT "leaderboard_entries_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

