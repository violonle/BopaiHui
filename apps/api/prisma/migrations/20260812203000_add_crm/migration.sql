CREATE TYPE "CrmStage" AS ENUM ('INITIAL_CONTACT', 'NEEDS_CONFIRMED', 'SOLUTION_DISCUSSION', 'COMMERCIAL_NEGOTIATION', 'WON', 'ARCHIVED');
CREATE TYPE "CrmFollowUpType" AS ENUM ('CALL', 'MEETING', 'PROPOSAL', 'NOTE');

CREATE TABLE "CrmRecord" (
  "id" TEXT NOT NULL,
  "ownerId" TEXT NOT NULL,
  "companyId" TEXT,
  "contactId" TEXT,
  "opportunityId" TEXT,
  "title" TEXT NOT NULL,
  "stage" "CrmStage" NOT NULL DEFAULT 'INITIAL_CONTACT',
  "estimatedAmount" INTEGER,
  "priority" BOOLEAN NOT NULL DEFAULT false,
  "nextAction" TEXT,
  "nextActionAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CrmRecord_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "CrmFollowUp" (
  "id" TEXT NOT NULL,
  "recordId" TEXT NOT NULL,
  "authorId" TEXT NOT NULL,
  "type" "CrmFollowUpType" NOT NULL,
  "summary" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CrmFollowUp_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "CrmRecord_ownerId_stage_updatedAt_idx" ON "CrmRecord"("ownerId", "stage", "updatedAt");
CREATE INDEX "CrmRecord_ownerId_priority_nextActionAt_idx" ON "CrmRecord"("ownerId", "priority", "nextActionAt");
CREATE INDEX "CrmFollowUp_recordId_createdAt_idx" ON "CrmFollowUp"("recordId", "createdAt");
ALTER TABLE "CrmRecord" ADD CONSTRAINT "CrmRecord_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CrmRecord" ADD CONSTRAINT "CrmRecord_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "CrmRecord" ADD CONSTRAINT "CrmRecord_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "CrmRecord" ADD CONSTRAINT "CrmRecord_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "CrmFollowUp" ADD CONSTRAINT "CrmFollowUp_recordId_fkey" FOREIGN KEY ("recordId") REFERENCES "CrmRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CrmFollowUp" ADD CONSTRAINT "CrmFollowUp_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
