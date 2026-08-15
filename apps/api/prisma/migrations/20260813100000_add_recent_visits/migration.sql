CREATE TABLE "RecentVisit" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "targetType" "SavedItemType" NOT NULL,
    "targetId" TEXT NOT NULL,
    "visitedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecentVisit_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "RecentVisit_userId_targetType_targetId_key" ON "RecentVisit"("userId", "targetType", "targetId");
CREATE INDEX "RecentVisit_userId_visitedAt_idx" ON "RecentVisit"("userId", "visitedAt");

ALTER TABLE "RecentVisit" ADD CONSTRAINT "RecentVisit_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
