CREATE TABLE "RolePermission" ("role" "Role" NOT NULL, "permission" TEXT NOT NULL, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "RolePermission_pkey" PRIMARY KEY ("role", "permission"));
CREATE TABLE "Invitation" (
  "id" TEXT NOT NULL, "code" TEXT NOT NULL, "source" TEXT NOT NULL, "createdById" TEXT NOT NULL, "maxUses" INTEGER NOT NULL,
  "uses" INTEGER NOT NULL DEFAULT 0, "expiresAt" TIMESTAMP(3) NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Invitation_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "InvitationAttribution" ("userId" TEXT NOT NULL, "invitationId" TEXT NOT NULL, "acceptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "InvitationAttribution_pkey" PRIMARY KEY ("userId"));
CREATE UNIQUE INDEX "Invitation_code_key" ON "Invitation"("code");
CREATE INDEX "Invitation_createdById_createdAt_idx" ON "Invitation"("createdById", "createdAt");
CREATE INDEX "InvitationAttribution_invitationId_acceptedAt_idx" ON "InvitationAttribution"("invitationId", "acceptedAt");
ALTER TABLE "Invitation" ADD CONSTRAINT "Invitation_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "InvitationAttribution" ADD CONSTRAINT "InvitationAttribution_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "InvitationAttribution" ADD CONSTRAINT "InvitationAttribution_invitationId_fkey" FOREIGN KEY ("invitationId") REFERENCES "Invitation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
