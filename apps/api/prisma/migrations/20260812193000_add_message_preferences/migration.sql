CREATE TABLE "MessagePreference" (
  "userId" TEXT NOT NULL,
  "interactions" BOOLEAN NOT NULL DEFAULT true,
  "contacts" BOOLEAN NOT NULL DEFAULT true,
  "opportunities" BOOLEAN NOT NULL DEFAULT true,
  "system" BOOLEAN NOT NULL DEFAULT true,
  CONSTRAINT "MessagePreference_pkey" PRIMARY KEY ("userId")
);

ALTER TABLE "MessagePreference" ADD CONSTRAINT "MessagePreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
