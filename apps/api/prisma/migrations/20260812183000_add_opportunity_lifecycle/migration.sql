CREATE TYPE "OpportunityVisibility" AS ENUM ('PUBLIC', 'CONNECTIONS', 'PRIVATE');

ALTER TABLE "Opportunity"
ADD COLUMN "targetRoles" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "targetCompanyTypes" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "visibility" "OpportunityVisibility" NOT NULL DEFAULT 'PUBLIC',
ADD COLUMN "budgetMin" INTEGER,
ADD COLUMN "budgetMax" INTEGER,
ADD COLUMN "expiresAt" TIMESTAMP(3),
ADD COLUMN "publishedAt" TIMESTAMP(3),
ADD COLUMN "closedAt" TIMESTAMP(3);

CREATE INDEX "Opportunity_visibility_status_expiresAt_idx"
ON "Opportunity"("visibility", "status", "expiresAt");
