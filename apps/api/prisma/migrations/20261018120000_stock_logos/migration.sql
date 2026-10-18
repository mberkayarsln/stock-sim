-- CreateTable
CREATE TABLE "stock_logos" (
    "symbol" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "contentType" TEXT NOT NULL,
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_logos_pkey" PRIMARY KEY ("symbol")
);

