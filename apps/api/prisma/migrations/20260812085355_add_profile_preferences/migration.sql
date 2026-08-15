-- CreateEnum
CREATE TYPE "PreferenceKind" AS ENUM ('SUPPLY', 'DEMAND', 'INTEREST');

-- AlterTable
ALTER TABLE "Profile" ADD COLUMN     "preferencesSkippedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "ProfilePreference" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" "PreferenceKind" NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT,
    "isCustom" BOOLEAN NOT NULL DEFAULT false,
    "position" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProfilePreference_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ProfilePreference_userId_kind_position_idx" ON "ProfilePreference"("userId", "kind", "position");

-- CreateIndex
CREATE UNIQUE INDEX "ProfilePreference_userId_kind_key_key" ON "ProfilePreference"("userId", "kind", "key");

-- AddForeignKey
ALTER TABLE "ProfilePreference" ADD CONSTRAINT "ProfilePreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
