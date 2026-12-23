-- Sessions issued before email verification was enforced must not become
-- usable after their accounts are verified later.
DELETE FROM "Session" AS session
USING "User" AS account
WHERE session."userId" = account."id"
  AND account."emailVerifiedAt" IS NULL;
