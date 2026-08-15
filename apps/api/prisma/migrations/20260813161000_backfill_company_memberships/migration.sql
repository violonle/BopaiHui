INSERT INTO "CompanyMembership" ("id", "companyId", "userId", "role", "status", "approvedById", "approvedAt", "appliedAt", "createdAt", "updatedAt")
SELECT
  'legacy_' || md5(p."companyId" || ':' || p."userId"),
  p."companyId",
  p."userId",
  CASE WHEN c."createdById" = p."userId" THEN 'ADMIN'::"CompanyMembershipRole" ELSE 'MEMBER'::"CompanyMembershipRole" END,
  'ACTIVE'::"CompanyMembershipStatus",
  c."createdById",
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
FROM "Profile" p
JOIN "Company" c ON c."id" = p."companyId"
WHERE p."companyId" IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM "CompanyMembership" m
    WHERE m."companyId" = p."companyId" AND m."userId" = p."userId"
  );
