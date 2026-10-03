-- AlterTable
ALTER TABLE "users" ADD COLUMN     "showTips" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "tip_progress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tipId" TEXT NOT NULL,
    "dismissedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tip_progress_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tip_progress_userId_tipId_key" ON "tip_progress"("userId", "tipId");

-- AddForeignKey
ALTER TABLE "tip_progress" ADD CONSTRAINT "tip_progress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

