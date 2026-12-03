-- CreateTable
CREATE TABLE "Investigation" (
    "id" TEXT NOT NULL,
    "incidentId" TEXT NOT NULL,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "windowStart" TIMESTAMP(3) NOT NULL,
    "windowEnd" TIMESTAMP(3) NOT NULL,
    "eventsExamined" INTEGER NOT NULL,
    "failedPayments" INTEGER NOT NULL,
    "successfulPayments" INTEGER NOT NULL,
    "evidence" JSONB NOT NULL,
    "recurringErrors" JSONB NOT NULL,
    "suspectedCauses" JSONB NOT NULL,
    "recommendations" JSONB NOT NULL,
    "confidence" TEXT NOT NULL,
    "algorithmVersion" TEXT,

    CONSTRAINT "Investigation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Investigation_incidentId_generatedAt_idx"
ON "Investigation"("incidentId", "generatedAt");

-- AddForeignKey
ALTER TABLE "Investigation"
ADD CONSTRAINT "Investigation_incidentId_fkey"
FOREIGN KEY ("incidentId") REFERENCES "Incident"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
