CREATE TYPE "ClosedBetaPhase" AS ENUM ('PILOT', 'EXPANDED');
CREATE TYPE "ClosedBetaCohortStatus" AS ENUM ('DRAFT', 'ACTIVE', 'COMPLETED');
CREATE TYPE "UsabilityTaskType" AS ENUM ('FIND_PERSON', 'PUBLISH_NEED', 'SELECT_CONTACT');
CREATE TYPE "UsabilityTaskStatus" AS ENUM ('ASSIGNED', 'STARTED', 'COMPLETED', 'ABANDONED');

CREATE TABLE "ClosedBetaCohort" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "phase" "ClosedBetaPhase" NOT NULL,
  "status" "ClosedBetaCohortStatus" NOT NULL DEFAULT 'DRAFT',
  "targetSize" INTEGER NOT NULL,
  "startsAt" TIMESTAMP(3) NOT NULL,
  "endsAt" TIMESTAMP(3) NOT NULL,
  "createdById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ClosedBetaCohort_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ClosedBetaParticipant" (
  "cohortId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ClosedBetaParticipant_pkey" PRIMARY KEY ("cohortId", "userId")
);

CREATE TABLE "UsabilityTaskAssignment" (
  "id" TEXT NOT NULL,
  "cohortId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "type" "UsabilityTaskType" NOT NULL,
  "status" "UsabilityTaskStatus" NOT NULL DEFAULT 'ASSIGNED',
  "startedAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  "durationSeconds" INTEGER,
  "searchTerms" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "explanationRating" INTEGER,
  "resultObjectId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "UsabilityTaskAssignment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ClosedBetaCohort_status_startsAt_idx" ON "ClosedBetaCohort"("status", "startsAt");
CREATE INDEX "ClosedBetaParticipant_userId_joinedAt_idx" ON "ClosedBetaParticipant"("userId", "joinedAt");
CREATE UNIQUE INDEX "UsabilityTaskAssignment_cohortId_userId_type_key" ON "UsabilityTaskAssignment"("cohortId", "userId", "type");
CREATE INDEX "UsabilityTaskAssignment_cohortId_status_type_idx" ON "UsabilityTaskAssignment"("cohortId", "status", "type");
CREATE INDEX "UsabilityTaskAssignment_userId_status_idx" ON "UsabilityTaskAssignment"("userId", "status");

ALTER TABLE "ClosedBetaCohort" ADD CONSTRAINT "ClosedBetaCohort_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ClosedBetaParticipant" ADD CONSTRAINT "ClosedBetaParticipant_cohortId_fkey" FOREIGN KEY ("cohortId") REFERENCES "ClosedBetaCohort"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ClosedBetaParticipant" ADD CONSTRAINT "ClosedBetaParticipant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UsabilityTaskAssignment" ADD CONSTRAINT "UsabilityTaskAssignment_cohortId_userId_fkey" FOREIGN KEY ("cohortId", "userId") REFERENCES "ClosedBetaParticipant"("cohortId", "userId") ON DELETE CASCADE ON UPDATE CASCADE;
