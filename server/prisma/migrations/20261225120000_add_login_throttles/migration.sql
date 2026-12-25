CREATE TABLE "LoginThrottle" (
  "id" TEXT NOT NULL,
  "failures" INTEGER NOT NULL,
  "lastAttemptAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "LoginThrottle_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "LoginThrottle_lastAttemptAt_idx" ON "LoginThrottle"("lastAttemptAt");
