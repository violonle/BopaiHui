CREATE TYPE "DataVisibility" AS ENUM ('PUBLIC', 'REGISTERED', 'CONNECTIONS', 'SELF');
CREATE TYPE "ReportTargetType" AS ENUM ('USER', 'COMPANY', 'OPPORTUNITY');
CREATE TYPE "ReportStatus" AS ENUM ('PENDING', 'REVIEWING', 'RESOLVED', 'DISMISSED');
CREATE TYPE "ModerationAction" AS ENUM ('NONE', 'WARNING', 'CONTENT_REMOVED', 'USER_SUSPENDED');
CREATE TABLE "PrivacySetting" (
  "userId" TEXT NOT NULL, "profileVisibility" "DataVisibility" NOT NULL DEFAULT 'PUBLIC', "careerVisibility" "DataVisibility" NOT NULL DEFAULT 'REGISTERED',
  "contactVisibility" "DataVisibility" NOT NULL DEFAULT 'CONNECTIONS', "currentCompanyVisibility" "DataVisibility" NOT NULL DEFAULT 'PUBLIC',
  "historyCompanyVisibility" "DataVisibility" NOT NULL DEFAULT 'REGISTERED', "jobSeekingVisibility" "DataVisibility" NOT NULL DEFAULT 'SELF',
  "opportunityVisibility" "DataVisibility" NOT NULL DEFAULT 'CONNECTIONS', "visitHistoryVisibility" "DataVisibility" NOT NULL DEFAULT 'SELF',
  "hideOnlineStatus" BOOLEAN NOT NULL DEFAULT false, "hideVisitHistory" BOOLEAN NOT NULL DEFAULT true, "searchable" BOOLEAN NOT NULL DEFAULT true,
  "allowDataExport" BOOLEAN NOT NULL DEFAULT true, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "PrivacySetting_pkey" PRIMARY KEY ("userId")
);
CREATE TABLE "UserBlock" ("blockerId" TEXT NOT NULL, "blockedId" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "UserBlock_pkey" PRIMARY KEY ("blockerId", "blockedId"));
CREATE TABLE "Report" (
  "id" TEXT NOT NULL, "reporterId" TEXT NOT NULL, "targetType" "ReportTargetType" NOT NULL, "targetId" TEXT NOT NULL, "reason" TEXT NOT NULL,
  "description" TEXT, "status" "ReportStatus" NOT NULL DEFAULT 'PENDING', "action" "ModerationAction" NOT NULL DEFAULT 'NONE', "resolutionNote" TEXT,
  "reviewedById" TEXT, "reviewedAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Report_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "Opportunity" ADD COLUMN "removedAt" TIMESTAMP(3);
CREATE INDEX "UserBlock_blockedId_idx" ON "UserBlock"("blockedId");
CREATE INDEX "Report_status_createdAt_idx" ON "Report"("status", "createdAt");
CREATE INDEX "Report_targetType_targetId_idx" ON "Report"("targetType", "targetId");
ALTER TABLE "PrivacySetting" ADD CONSTRAINT "PrivacySetting_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserBlock" ADD CONSTRAINT "UserBlock_blockerId_fkey" FOREIGN KEY ("blockerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserBlock" ADD CONSTRAINT "UserBlock_blockedId_fkey" FOREIGN KEY ("blockedId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Report" ADD CONSTRAINT "Report_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Report" ADD CONSTRAINT "Report_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
