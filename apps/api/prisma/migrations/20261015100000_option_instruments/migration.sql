-- CreateEnum
CREATE TYPE "OptionType" AS ENUM ('CALL', 'PUT');

-- AlterEnum
ALTER TYPE "InstrumentType" ADD VALUE 'OPTION';

-- AlterTable
ALTER TABLE "instruments" ADD COLUMN     "expiration" DATE,
ADD COLUMN     "multiplier" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "optionType" "OptionType",
ADD COLUMN     "strike" DECIMAL(20,8),
ADD COLUMN     "underlyingSymbol" TEXT;

-- CreateIndex
CREATE INDEX "instruments_underlyingSymbol_expiration_idx" ON "instruments"("underlyingSymbol", "expiration");

