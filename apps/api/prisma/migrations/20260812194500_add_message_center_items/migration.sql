CREATE TYPE "MessageCategory" AS ENUM ('INTERACTIONS', 'CONTACTS', 'OPPORTUNITIES', 'SYSTEM');

CREATE TABLE "MessageCenterItem" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "category" "MessageCategory" NOT NULL,
  "title" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "actionUrl" TEXT,
  "important" BOOLEAN NOT NULL DEFAULT false,
  "readAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MessageCenterItem_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "MessageCenterItem_userId_category_readAt_createdAt_idx" ON "MessageCenterItem"("userId", "category", "readAt", "createdAt");
ALTER TABLE "MessageCenterItem" ADD CONSTRAINT "MessageCenterItem_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
