ALTER TABLE "User"
ADD COLUMN "emailVerifiedAt" TIMESTAMP(3);

-- Existing Google identities were authenticated with Google's verified-email claim.
UPDATE "User"
SET "emailVerifiedAt" = "createdAt"
WHERE "googleSubject" IS NOT NULL;