CREATE TYPE "VerificationType" AS ENUM ('CORPORATE_EMAIL', 'BADGE_CARD', 'PEER_INVITATION');
CREATE TYPE "VerificationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

CREATE TABLE "ProfessionalVerification" (
    "id" TEXT NOT NULL,
    "applicantId" TEXT NOT NULL,
    "type" "VerificationType" NOT NULL,
    "statement" TEXT NOT NULL,
    "corporateEmail" TEXT,
    "peerInviterId" TEXT,
    "status" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "rejectionReason" TEXT,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ProfessionalVerification_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "VerificationMaterial" (
    "id" TEXT NOT NULL,
    "verificationId" TEXT NOT NULL,
    "objectKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "VerificationMaterial_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "resource" TEXT NOT NULL,
    "resourceId" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "VerificationMaterial_objectKey_key" ON "VerificationMaterial"("objectKey");
CREATE INDEX "ProfessionalVerification_applicantId_createdAt_idx" ON "ProfessionalVerification"("applicantId", "createdAt");
CREATE INDEX "ProfessionalVerification_status_createdAt_idx" ON "ProfessionalVerification"("status", "createdAt");
CREATE INDEX "AuditLog_resource_resourceId_createdAt_idx" ON "AuditLog"("resource", "resourceId", "createdAt");
CREATE INDEX "AuditLog_actorId_createdAt_idx" ON "AuditLog"("actorId", "createdAt");
ALTER TABLE "ProfessionalVerification" ADD CONSTRAINT "ProfessionalVerification_applicantId_fkey" FOREIGN KEY ("applicantId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProfessionalVerification" ADD CONSTRAINT "ProfessionalVerification_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "VerificationMaterial" ADD CONSTRAINT "VerificationMaterial_verificationId_fkey" FOREIGN KEY ("verificationId") REFERENCES "ProfessionalVerification"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
