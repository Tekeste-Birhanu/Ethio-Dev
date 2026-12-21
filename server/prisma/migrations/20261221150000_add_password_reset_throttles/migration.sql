CREATE TABLE "PasswordResetThrottle" (
    "id" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PasswordResetThrottle_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "PasswordResetThrottle_startedAt_idx" ON "PasswordResetThrottle"("startedAt");