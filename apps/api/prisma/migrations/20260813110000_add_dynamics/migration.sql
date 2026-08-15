CREATE TYPE "DynamicType" AS ENUM ('TEXT', 'COMPANY', 'OPPORTUNITY');

CREATE TABLE "Dynamic" (
    "id" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "type" "DynamicType" NOT NULL DEFAULT 'TEXT',
    "content" TEXT NOT NULL,
    "companyId" TEXT,
    "opportunityId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Dynamic_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Dynamic_createdAt_idx" ON "Dynamic"("createdAt");
CREATE INDEX "Dynamic_type_createdAt_idx" ON "Dynamic"("type", "createdAt");
CREATE INDEX "Dynamic_authorId_createdAt_idx" ON "Dynamic"("authorId", "createdAt");

ALTER TABLE "Dynamic" ADD CONSTRAINT "Dynamic_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Dynamic" ADD CONSTRAINT "Dynamic_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Dynamic" ADD CONSTRAINT "Dynamic_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity"("id") ON DELETE SET NULL ON UPDATE CASCADE;
