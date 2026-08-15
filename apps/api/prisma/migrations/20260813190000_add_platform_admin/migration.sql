DROP TABLE "RolePermission";

CREATE TYPE "Role_new" AS ENUM ('USER', 'ADMIN');
ALTER TABLE "UserRole" ALTER COLUMN "role" TYPE "Role_new" USING ("role"::text::"Role_new");
DROP TYPE "Role";
ALTER TYPE "Role_new" RENAME TO "Role";

CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'CLOSED');
CREATE TYPE "ContentStatus" AS ENUM ('VISIBLE', 'HIDDEN', 'ARCHIVED');
CREATE TYPE "ProjectStatus" AS ENUM ('PLANNING', 'ACTIVE', 'BLOCKED', 'COMPLETED', 'CANCELLED');
CREATE TYPE "ProjectRisk" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');
CREATE TYPE "IntegrationType" AS ENUM ('LLM', 'SMS', 'EMAIL');
CREATE TYPE "IntegrationHealth" AS ENUM ('UNCONFIGURED', 'HEALTHY', 'DEGRADED', 'ERROR');

ALTER TABLE "User" ADD COLUMN "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE';
ALTER TABLE "Dynamic" ADD COLUMN "status" "ContentStatus" NOT NULL DEFAULT 'VISIBLE', ADD COLUMN "reviewedById" TEXT, ADD COLUMN "reviewedAt" TIMESTAMP(3);
ALTER TABLE "Topic" ADD COLUMN "status" "ContentStatus" NOT NULL DEFAULT 'VISIBLE', ADD COLUMN "reviewedById" TEXT, ADD COLUMN "reviewedAt" TIMESTAMP(3);

CREATE TABLE "AdminRole" (
  "id" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "permissions" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AdminRole_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AdminRoleAssignment" (
  "userId" TEXT NOT NULL,
  "roleId" TEXT NOT NULL,
  "assignedById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AdminRoleAssignment_pkey" PRIMARY KEY ("userId", "roleId")
);

CREATE TABLE "Project" (
  "id" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "companyId" TEXT,
  "opportunityId" TEXT,
  "ownerId" TEXT,
  "status" "ProjectStatus" NOT NULL DEFAULT 'PLANNING',
  "progress" INTEGER NOT NULL DEFAULT 0,
  "budget" INTEGER,
  "risk" "ProjectRisk" NOT NULL DEFAULT 'LOW',
  "startsAt" TIMESTAMP(3),
  "endsAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "IntegrationConfig" (
  "id" TEXT NOT NULL,
  "type" "IntegrationType" NOT NULL,
  "name" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT false,
  "config" JSONB NOT NULL,
  "encryptedSecret" TEXT,
  "secretHint" TEXT,
  "health" "IntegrationHealth" NOT NULL DEFAULT 'UNCONFIGURED',
  "lastCheckedAt" TIMESTAMP(3),
  "updatedById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "IntegrationConfig_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AiModel" (
  "id" TEXT NOT NULL,
  "integrationId" TEXT NOT NULL,
  "modelKey" TEXT NOT NULL,
  "displayName" TEXT NOT NULL,
  "capabilities" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "contextWindow" INTEGER,
  "enabled" BOOLEAN NOT NULL DEFAULT true,
  "isDefault" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AiModel_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AdminRole_code_key" ON "AdminRole"("code");
CREATE INDEX "AdminRole_active_updatedAt_idx" ON "AdminRole"("active", "updatedAt");
CREATE INDEX "AdminRoleAssignment_roleId_createdAt_idx" ON "AdminRoleAssignment"("roleId", "createdAt");
CREATE UNIQUE INDEX "Project_code_key" ON "Project"("code");
CREATE INDEX "Project_status_updatedAt_idx" ON "Project"("status", "updatedAt");
CREATE INDEX "Project_ownerId_status_idx" ON "Project"("ownerId", "status");
CREATE INDEX "Project_companyId_idx" ON "Project"("companyId");
CREATE UNIQUE INDEX "IntegrationConfig_type_name_key" ON "IntegrationConfig"("type", "name");
CREATE INDEX "IntegrationConfig_type_enabled_updatedAt_idx" ON "IntegrationConfig"("type", "enabled", "updatedAt");
CREATE UNIQUE INDEX "AiModel_integrationId_modelKey_key" ON "AiModel"("integrationId", "modelKey");
CREATE INDEX "AiModel_integrationId_enabled_idx" ON "AiModel"("integrationId", "enabled");

ALTER TABLE "AdminRoleAssignment" ADD CONSTRAINT "AdminRoleAssignment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AdminRoleAssignment" ADD CONSTRAINT "AdminRoleAssignment_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "AdminRole"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AdminRoleAssignment" ADD CONSTRAINT "AdminRoleAssignment_assignedById_fkey" FOREIGN KEY ("assignedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Project" ADD CONSTRAINT "Project_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Project" ADD CONSTRAINT "Project_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Project" ADD CONSTRAINT "Project_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AiModel" ADD CONSTRAINT "AiModel_integrationId_fkey" FOREIGN KEY ("integrationId") REFERENCES "IntegrationConfig"("id") ON DELETE CASCADE ON UPDATE CASCADE;
