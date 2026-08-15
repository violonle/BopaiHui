ALTER TABLE "ClosedBetaParticipant" ADD COLUMN "consentedAt" TIMESTAMP(3), ADD COLUMN "withdrawnAt" TIMESTAMP(3);
ALTER TABLE "Connection" ADD COLUMN "opportunityId" TEXT;
CREATE INDEX "Connection_opportunityId_createdAt_idx" ON "Connection"("opportunityId", "createdAt");
ALTER TABLE "Connection" ADD CONSTRAINT "Connection_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity"("id") ON DELETE SET NULL ON UPDATE CASCADE;
