import { Router } from "express";
import { createHash, createHmac, randomInt, timingSafeEqual } from "node:crypto";
import {
  DUMMY_PASSWORD_HASH,
  hashPassword,
  verifyPassword,
} from "../lib/password.js";
import {
  clearLoginFailures,
  getLoginRetryAfter,
  recordFailedLogin,
} from "../lib/login-throttle.js";
import { prisma } from "../lib/prisma.js";
import { parseProfileInput, syncUserSkills } from "../lib/profile-input.js";
import {
  clearSessionCookie,
  createSession,
  deleteSession,
  findSession,
  readSessionId,
  setSessionCookie,
} from "../lib/session.js";
import { authenticate } from "../middleware/authenticate.js";
import { requireSameOrigin } from "../middleware/require-same-origin.js";
import {
  createPasswordResetToken,
  hashPasswordResetToken,
  isPasswordResetEmailConfigured,
  isValidPasswordResetToken,
  PASSWORD_RESET_DURATION_MS,
  sendPasswordChangedEmail,
  sendPasswordResetEmail,
  sendRegistrationVerificationEmail,
} from "../lib/password-reset.js";
import { canRequestPasswordReset } from "../lib/password-reset-throttle.js";
import { registrationVerificationErrorResponse } from "../lib/registration-errors.js";
import { closeSessionSockets, closeUserSockets } from "../lib/chat-websocket.js";
import googleAuthRouter from "./google-auth.routes.js";

const router = Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const usernamePattern = /^[a-z0-9_]{4,20}$/;
const passwordResetResponse = {
  message:
    "If an account with that email can sign in with a password, we'll send a reset link shortly.",
};
const registrationCodeDurationMs = 10 * 60 * 1000;
const registrationResendCooldownMs = 60 * 1000;
const registrationCodePattern = /^\d{6}$/;

function hashRegistrationCode(email, code) {
  return createHmac("sha256", process.env.BREVO_API_KEY)
    .update(`${email}:${code}`)
    .digest("hex");
}

function codeMatches(email, code, storedHash) {
  const actual = Buffer.from(hashRegistrationCode(email, code), "hex");
  const expected = Buffer.from(storedHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function registrationThrottleKeys(email, ip) {
  const normalizedIp = ip || "unknown";
  return [
    createHash("sha256").update(`signup-email:${normalizedIp}:${email}`).digest("hex"),
    createHash("sha256").update(`signup-ip:${normalizedIp}`).digest("hex"),
  ];
}

function validateRegistration(body) {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const fields = {};

  if (!name || name.length > 100) fields.name = "Enter a name up to 100 characters.";
  if (email.length > 254 || !emailPattern.test(email)) fields.email = "Enter a valid email address.";
  if (!usernamePattern.test(username)) fields.username = "Use 4-20 letters, numbers, or underscores.";
  const passwordLength = Array.from(password).length;
  if (passwordLength < 8 || passwordLength > 128) fields.password = "Password must be between 8 and 128 characters.";

  return { name, email, username, password, fields };
}

function accountConflict(fields) {
  return {
    error: {
      code: "ACCOUNT_CONFLICT",
      message: "Check the highlighted fields.",
      fields,
    },
  };
}

function registrationCooldownResponse(res, retryAfterSeconds) {
  const seconds = Math.max(1, retryAfterSeconds);
  res.set("Retry-After", String(seconds));
  return res.status(429).json({
    error: {
      code: "SIGNUP_CODE_COOLDOWN",
      message: "Please wait before requesting another verification code.",
      retryAfterSeconds: seconds,
    },
  });
}

function registrationThrottleResponse(res) {
  res.set("Retry-After", "900");
  return res.status(429).json({
    error: {
      code: "SIGNUP_CODE_THROTTLED",
      message: "Too many verification emails. Try again in 15 minutes.",
      retryAfterSeconds: 900,
    },
  });
}

function getRegistrationRetryAfter(lastSentAt, now = Date.now()) {
  return Math.max(
    0,
    Math.ceil(
      (new Date(lastSentAt).getTime() + registrationResendCooldownMs - now) /
        1000,
    ),
  );
}

async function issueRegistrationCode({ email, ip, registration = null }) {
  const now = new Date();
  let pending = await prisma.pendingRegistration.findUnique({
    where: { email },
  });

  if (registration) {
    await prisma.pendingRegistration.deleteMany({
      where: { expiresAt: { lte: now } },
    });
    if (pending?.expiresAt <= now) pending = null;
  } else if (!pending || pending.expiresAt <= now) {
    return { kind: "expired" };
  }

  if (pending) {
    const retryAfterSeconds = getRegistrationRetryAfter(pending.lastSentAt);
    if (retryAfterSeconds > 0) {
      return { kind: "cooldown", retryAfterSeconds };
    }
  }

  if (!(await canRequestPasswordReset(prisma, registrationThrottleKeys(email, ip)))) {
    return { kind: "throttled" };
  }

  const name = registration?.name ?? pending.name;
  const username = registration?.username ?? pending.username;
  const passwordHash = registration
    ? registration.passwordHash ?? await hashPassword(registration.password)
    : pending.passwordHash;
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const issuedAt = new Date();
  const expiresAt = new Date(issuedAt.getTime() + registrationCodeDurationMs);
  const codeHash = hashRegistrationCode(email, code);
  const cutoff = new Date(issuedAt.getTime() - registrationResendCooldownMs);

  let saved;
  if (registration) {
    let usernameConflict = false;
    saved = await prisma.$transaction(async (transaction) => {
      // Serialize username reservations across API instances before checking
      // both permanent accounts and other pending registrations.
      await transaction.$queryRaw`SELECT pg_advisory_xact_lock(0, hashtext(${username}))`;
      const [existingUser, otherPending] = await Promise.all([
        transaction.user.findUnique({ where: { username }, select: { email: true } }),
        transaction.pendingRegistration.findFirst({
          where: { username, NOT: { email } },
          select: { email: true },
        }),
      ]);
      if (
        (existingUser && existingUser.email !== email) ||
        (!existingUser && otherPending)
      ) {
        usernameConflict = true;
        return [];
      }
      return transaction.$queryRaw`
        INSERT INTO "PendingRegistration"
          ("email", "username", "name", "passwordHash", "codeHash", "expiresAt", "attempts", "lastSentAt")
        VALUES
          (${email}, ${username}, ${name}, ${passwordHash}, ${codeHash}, ${expiresAt}, 0, ${issuedAt})
        ON CONFLICT ("email") DO UPDATE SET
          "username" = EXCLUDED."username",
          "name" = EXCLUDED."name",
          "passwordHash" = EXCLUDED."passwordHash",
          "codeHash" = EXCLUDED."codeHash",
          "expiresAt" = EXCLUDED."expiresAt",
          "attempts" = 0,
          "lastSentAt" = EXCLUDED."lastSentAt"
        WHERE "PendingRegistration"."lastSentAt" <= ${cutoff}
        RETURNING "email"
      `;
    });
    if (usernameConflict) return { kind: "username-conflict" };
  } else {
    saved = await prisma.$queryRaw`
      INSERT INTO "PendingRegistration"
        ("email", "username", "name", "passwordHash", "codeHash", "expiresAt", "attempts", "lastSentAt")
      VALUES
        (${email}, ${username}, ${name}, ${passwordHash}, ${codeHash}, ${expiresAt}, 0, ${issuedAt})
      ON CONFLICT ("email") DO UPDATE SET
        "username" = EXCLUDED."username",
        "name" = EXCLUDED."name",
        "passwordHash" = EXCLUDED."passwordHash",
        "codeHash" = EXCLUDED."codeHash",
        "expiresAt" = EXCLUDED."expiresAt",
        "attempts" = 0,
        "lastSentAt" = EXCLUDED."lastSentAt"
      WHERE "PendingRegistration"."lastSentAt" <= ${cutoff}
      RETURNING "email"
    `;
  }

  if (saved.length === 0) {
    const current = await prisma.pendingRegistration.findUnique({
      where: { email },
      select: { lastSentAt: true },
    });
    if (!current) return { kind: "expired" };
    return {
      kind: "cooldown",
      retryAfterSeconds: getRegistrationRetryAfter(current.lastSentAt),
    };
  }

  try {
    await sendRegistrationVerificationEmail({ email, name, code });
  } catch (error) {
    // Provider rejection should not consume the prior usable code or start a
    // cooldown. The conditional rollback cannot overwrite a newer send.
    try {
      if (pending) {
        await prisma.pendingRegistration.updateMany({
          where: { email, codeHash },
          data: {
            username: pending.username,
            name: pending.name,
            passwordHash: pending.passwordHash,
            codeHash: pending.codeHash,
            expiresAt: pending.expiresAt,
            attempts: pending.attempts,
            lastSentAt: pending.lastSentAt,
          },
        });
      } else {
        await prisma.pendingRegistration.deleteMany({ where: { email, codeHash } });
      }
    } catch {
      console.error("Failed to restore pending signup after email delivery failure");
    }
    throw error;
  }
  return { kind: "sent", resendAfterSeconds: 60 };
}

router.post("/password-reset/request", requireSameOrigin, async (req, res) => {
  const email =
    typeof req.body?.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";

  if (!emailPattern.test(email) || email.length > 254) {
    return res.status(400).json({
      error: { code: "INVALID_EMAIL", message: "Enter a valid email address." },
    });
  }

  if (!isPasswordResetEmailConfigured()) {
    return res.status(503).json({
      error: {
        code: "EMAIL_DELIVERY_UNAVAILABLE",
        message: "Password recovery is temporarily unavailable. Try again later.",
      },
    });
  }

  const ipKey = req.ip ?? "unknown";
  const pairKey = createHash("sha256")
    .update(`pair\0${ipKey}\0${email}`)
    .digest("hex");
  const ipThrottleKey = createHash("sha256")
    .update(`ip\0${ipKey}`)
    .digest("hex");
  let allowedForIp;
  try {
    allowedForIp = await canRequestPasswordReset(prisma, [pairKey, ipThrottleKey]);
  } catch {
    console.error("Password reset throttle could not be checked");
    return res.status(503).json({
      error: {
        code: "PASSWORD_RECOVERY_UNAVAILABLE",
        message: "Password recovery is temporarily unavailable. Try again later.",
      },
    });
  }
  if (!allowedForIp) {
    res.set("Retry-After", "900");
    return res.status(429).json({
      error: {
        code: "RESET_TEMPORARILY_THROTTLED",
        message: "Too many reset requests. Try again later.",
      },
    });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, name: true, passwordHash: true },
    });

    if (user?.passwordHash) {
      const { token, tokenHash } = createPasswordResetToken();
      const expiresAt = new Date(Date.now() + PASSWORD_RESET_DURATION_MS);
      await prisma.passwordResetToken.upsert({
        where: { userId: user.id },
        create: { userId: user.id, tokenHash, expiresAt },
        update: { tokenHash, expiresAt, createdAt: new Date() },
      });

      void sendPasswordResetEmail({
        email: user.email,
        name: user.name,
        token,
      }).catch(() => {
        console.error("Password reset email delivery failed");
      });
    }

    return res.status(202).json(passwordResetResponse);
  } catch {
    console.error("Password reset request could not be processed");
    return res.status(202).json(passwordResetResponse);
  }
});

router.post("/password-reset/confirm", requireSameOrigin, async (req, res) => {
  const token = typeof req.body?.token === "string" ? req.body.token : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  const confirmPassword =
    typeof req.body?.confirmPassword === "string" ? req.body.confirmPassword : "";
  const passwordLength = Array.from(password).length;

  if (!isValidPasswordResetToken(token)) {
    return res.status(400).json({
      error: { code: "INVALID_RESET_LINK", message: "This reset link is invalid or expired. Request a new one." },
    });
  }

  if (passwordLength < 8 || passwordLength > 128 || password !== confirmPassword) {
    const fields = {};
    if (passwordLength < 8 || passwordLength > 128) {
      fields.password = "Password must be between 8 and 128 characters.";
    }
    if (password !== confirmPassword) fields.confirmPassword = "Passwords do not match.";
    return res.status(400).json({
      error: { code: "VALIDATION_ERROR", message: "Check the highlighted fields.", fields },
    });
  }

  const tokenHash = hashPasswordResetToken(token);
  try {
    const reset = await prisma.passwordResetToken.findFirst({
      where: { tokenHash, expiresAt: { gt: new Date() } },
      select: { id: true, userId: true },
    });
    if (!reset) {
      return res.status(400).json({
        error: { code: "INVALID_RESET_LINK", message: "This reset link is invalid or expired. Request a new one." },
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: reset.userId },
      select: { email: true, name: true },
    });
    if (!user) {
      return res.status(400).json({
        error: { code: "INVALID_RESET_LINK", message: "This reset link is invalid or expired. Request a new one." },
      });
    }

    const passwordHash = await hashPassword(password);
    await prisma.$transaction(async (transaction) => {
      const claimed = await transaction.passwordResetToken.updateMany({
        where: { id: reset.id, tokenHash, expiresAt: { gt: new Date() } },
        data: { tokenHash: `${tokenHash}:used` },
      });
      if (claimed.count !== 1) throw new Error("Password reset token already used");

      await transaction.user.update({
        where: { id: reset.userId },
        data: { passwordHash, emailVerifiedAt: new Date() },
      });
      await transaction.session.deleteMany({ where: { userId: reset.userId } });
      await transaction.passwordResetToken.delete({ where: { id: reset.id } });
    });

    await closeUserSockets(reset.userId);

    try {
      await sendPasswordChangedEmail(user);
    } catch {
      console.error("Password change notification email delivery failed");
    }

    clearSessionCookie(res);
    return res.json({ message: "Password reset. Sign in with your new password." });
  } catch {
    console.error("Password reset could not be completed");
    return res.status(400).json({
      error: { code: "INVALID_RESET_LINK", message: "This reset link is invalid or expired. Request a new one." },
    });
  }
});

router.use("/google", googleAuthRouter);

router.post("/register", requireSameOrigin, async (req, res) => {
  const registration = validateRegistration(req.body ?? {});
  if (Object.keys(registration.fields).length > 0) {
    return res.status(400).json({
      error: { code: "VALIDATION_ERROR", message: "Check the highlighted fields.", fields: registration.fields },
    });
  }
  if (!isPasswordResetEmailConfigured()) {
    return res.status(503).json({
      error: { code: "EMAIL_DELIVERY_UNAVAILABLE", message: "Email verification is temporarily unavailable. Try again later." },
    });
  }

  const { name, email, username, password } = registration;
  const fields = {};
  try {
    const [existingEmail, existingUsername, pendingUsername] = await Promise.all([
      prisma.user.findUnique({ where: { email }, select: { id: true } }),
      prisma.user.findUnique({ where: { username }, select: { id: true } }),
      prisma.pendingRegistration.findFirst({ where: { username, NOT: { email } }, select: { email: true } }),
    ]);
    if (existingEmail) fields.email = "An account already uses this email.";
    if (existingUsername || pendingUsername) fields.username = "This username is already in use.";
    if (Object.keys(fields).length > 0) return res.status(409).json(accountConflict(fields));

    const result = await issueRegistrationCode({
      email,
      ip: req.ip,
      registration: { name, username, password },
    });
    if (result.kind === "cooldown") {
      return registrationCooldownResponse(res, result.retryAfterSeconds);
    }
    if (result.kind === "username-conflict") {
      return res.status(409).json(
        accountConflict({ username: "This username is already in use." }),
      );
    }
    if (result.kind === "throttled") return registrationThrottleResponse(res);
    return res.status(202).json({
      message: "Verification code sent. Check your email.",
      resendAfterSeconds: result.resendAfterSeconds,
    });
  } catch (error) {
    if (error?.code === "P2002") {
      return res.status(409).json(accountConflict({ username: "This username is already in use." }));
    }
    console.error("Registration verification email could not be sent");
    return res.status(503).json({
      error: { code: "EMAIL_DELIVERY_UNAVAILABLE", message: "We could not send the verification code. Try again later." },
    });
  }
});

router.post("/register/resend", requireSameOrigin, async (req, res) => {
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  if (email.length > 254 || !emailPattern.test(email)) {
    return res.status(400).json({ error: { code: "INVALID_EMAIL", message: "Enter a valid email address." } });
  }
  if (!isPasswordResetEmailConfigured()) {
    return res.status(503).json({ error: { code: "EMAIL_DELIVERY_UNAVAILABLE", message: "Email verification is temporarily unavailable. Try again later." } });
  }
  try {
    const result = await issueRegistrationCode({ email, ip: req.ip });
    if (result.kind === "expired") {
      return res.status(410).json({
        error: {
          code: "REGISTRATION_EXPIRED",
          message: "This signup has expired. Start again to request a new code.",
        },
      });
    }
    if (result.kind === "cooldown") {
      return registrationCooldownResponse(res, result.retryAfterSeconds);
    }
    if (result.kind === "throttled") return registrationThrottleResponse(res);
    return res.json({
      message: "A new verification code was sent.",
      resendAfterSeconds: result.resendAfterSeconds,
    });
  } catch {
    console.error("Registration verification code could not be resent");
    return res.status(503).json({ error: { code: "EMAIL_DELIVERY_UNAVAILABLE", message: "We could not send the verification code. Try again later." } });
  }
});

router.post("/register/verify", requireSameOrigin, async (req, res) => {
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const code = typeof req.body?.code === "string" ? req.body.code.trim() : "";
  if (email.length > 254 || !emailPattern.test(email) || !registrationCodePattern.test(code)) {
    return res.status(400).json({ error: { code: "INVALID_VERIFICATION_CODE", message: "Enter the six-digit code from your email." } });
  }
  try {
    const pending = await prisma.pendingRegistration.findUnique({ where: { email } });
    if (!pending || pending.expiresAt <= new Date()) {
      return res.status(410).json({ error: { code: "REGISTRATION_EXPIRED", message: "This signup has expired. Start again to request a new code." } });
    }
    if (pending.attempts >= 5) {
      return res.status(429).json({ error: { code: "CODE_ATTEMPTS_EXCEEDED", message: "Too many incorrect attempts. Request a new code to continue." } });
    }
    if (!codeMatches(email, code, pending.codeHash)) {
      const failedAttempt = await prisma.$queryRaw`
        UPDATE "PendingRegistration"
        SET "attempts" = "attempts" + 1
        WHERE "email" = ${email}
          AND "codeHash" = ${pending.codeHash}
          AND "expiresAt" > ${new Date()}
          AND "attempts" < 5
        RETURNING "attempts"
      `;
      if (failedAttempt.length === 0) {
        const current = await prisma.pendingRegistration.findUnique({
          where: { email },
        });
        if (!current || current.expiresAt <= new Date()) {
          return res.status(410).json({
            error: {
              code: "REGISTRATION_EXPIRED",
              message: "This signup has expired. Start again to request a new code.",
            },
          });
        }
        if (current.attempts >= 5) {
          return res.status(429).json({
            error: {
              code: "CODE_ATTEMPTS_EXCEEDED",
              message: "Too many incorrect attempts. Request a new code to continue.",
            },
          });
        }
        return res.status(400).json({
          error: {
            code: "VERIFICATION_CODE_REPLACED",
            message: "A newer code was sent. Enter the latest code from your email.",
          },
        });
      }
      if (failedAttempt[0].attempts >= 5) {
        return res.status(429).json({
          error: {
            code: "CODE_ATTEMPTS_EXCEEDED",
            message: "Too many incorrect attempts. Request a new code to continue.",
          },
        });
      }
      return res.status(400).json({
        error: {
          code: "INVALID_VERIFICATION_CODE",
          message: "That code is incorrect. Check it and try again.",
        },
      });
    }

    const { user, sessionId } = await prisma.$transaction(async (transaction) => {
      const current = await transaction.pendingRegistration.findUnique({ where: { email } });
      if (!current || current.expiresAt <= new Date() || current.codeHash !== pending.codeHash || current.attempts >= 5) {
        throw Object.assign(new Error("Registration code is no longer valid"), {
          code: "REGISTRATION_EXPIRED",
        });
      }
      const existingUser = await transaction.user.findUnique({
        where: { email },
        select: { id: true, emailVerifiedAt: true },
      });
      let createdUser;
      if (existingUser) {
        if (existingUser.emailVerifiedAt) {
          throw Object.assign(new Error("Email is already verified"), {
            code: "EMAIL_ALREADY_VERIFIED",
          });
        }
        createdUser = await transaction.user.update({
          where: { id: existingUser.id },
          data: { emailVerifiedAt: new Date() },
          select: { id: true, name: true, username: true, profileDetailsPromptPending: true },
        });
      } else {
        createdUser = await transaction.user.create({
          data: {
            email: current.email,
            username: current.username,
            name: current.name,
            passwordHash: current.passwordHash,
            emailVerifiedAt: new Date(),
            profileDetailsPromptPending: true,
          },
          select: { id: true, name: true, username: true, profileDetailsPromptPending: true },
        });
      }
      await transaction.pendingRegistration.delete({ where: { email } });
      const session = await createSession(createdUser.id, transaction);
      return { user: createdUser, sessionId: session.sessionId };
    });
    setSessionCookie(res, sessionId);
    return res.status(201).json({ user });
  } catch (error) {
    const failure = registrationVerificationErrorResponse(error);
    if (failure.status === 500) {
      console.error("Email verification could not complete registration");
    }
    return res.status(failure.status).json(failure.body);
  }
});

router.post(
  "/profile-details",
  requireSameOrigin,
  authenticate,
  async (req, res) => {
    const { errors, profile } = parseProfileInput(req.body ?? {});
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Check the highlighted fields.",
          fields: errors,
        },
      });
    }

    if (!req.auth.user.profileDetailsPromptPending) {
      return res.status(409).json({
        error: {
          code: "PROFILE_SETUP_NOT_PENDING",
          message: "Profile setup is already complete.",
        },
      });
    }

    try {
      const user = await prisma.$transaction(async (transaction) => {
        const updatedUser = await transaction.user.update({
          where: { id: req.auth.user.id },
          data: {
            primaryRole: profile.primaryRole,
            customRole: profile.customRole,
            city: profile.city,
            experience: profile.experience,
            description: profile.description,
            profileDetailsPromptPending: false,
          },
          select: {
            id: true,
            name: true,
            username: true,
            profileDetailsPromptPending: true,
          },
        });
        await syncUserSkills(transaction, updatedUser.id, profile.skills);
        return updatedUser;
      });
      return res.json({ user });
    } catch {
      console.error("Optional profile details could not be saved");
      return res.status(500).json({
        error: {
          code: "INTERNAL_ERROR",
          message: "Could not save your profile. Try again.",
        },
      });
    }
  },
);

router.post("/login", requireSameOrigin, async (req, res) => {
  const identifier =
    typeof req.body?.identifier === "string"
      ? req.body.identifier.trim().toLowerCase()
      : "";
  const password =
    typeof req.body?.password === "string" ? req.body.password : "";

  if (
    !identifier ||
    !password ||
    identifier.length > 254 ||
    password.length > 128
  ) {
    return res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Enter your email or username and password.",
      },
    });
  }

  let retryAfter;
  try {
    retryAfter = await getLoginRetryAfter(identifier, req.ip);
  } catch {
    console.error("Sign-in rate limit check failed");
    return res.status(503).json({
      error: {
        code: "SIGN_IN_TEMPORARILY_UNAVAILABLE",
        message: "Sign-in is temporarily unavailable. Try again later.",
      },
    });
  }
  if (retryAfter > 0) {
    res.set("Retry-After", String(retryAfter));
    return res.status(429).json({
      error: {
        code: "LOGIN_TEMPORARILY_THROTTLED",
        message: "Unable to sign in right now. Try again later.",
      },
    });
  }

  try {
    const user = await prisma.user.findFirst({
      where: { OR: [{ email: identifier }, { username: identifier }] },
      select: {
        id: true,
        email: true,
        name: true,
        username: true,
        passwordHash: true,
        emailVerifiedAt: true,
        profileDetailsPromptPending: true,
      },
    });
    const pendingRegistration = user
      ? null
      : await prisma.pendingRegistration.findFirst({
          where: { OR: [{ email: identifier }, { username: identifier }] },
          select: { email: true, passwordHash: true, expiresAt: true },
        });
    const pendingPasswordMatches = await verifyPassword(
      password,
      pendingRegistration?.passwordHash ?? DUMMY_PASSWORD_HASH,
    );

    if (pendingRegistration && pendingPasswordMatches) {
      await clearLoginFailures(identifier, req.ip);
      if (pendingRegistration.expiresAt <= new Date()) {
        return res.status(410).json({
          error: {
            code: "REGISTRATION_EXPIRED",
            message: "This signup expired. Re-enter your details to request a new code.",
            email: pendingRegistration.email,
          },
        });
      }

      if (!isPasswordResetEmailConfigured()) {
        return res.status(503).json({
          error: {
            code: "EMAIL_DELIVERY_UNAVAILABLE",
            message: "Email verification is temporarily unavailable. Try again later.",
          },
        });
      }

      let result;
      try {
        result = await issueRegistrationCode({
          email: pendingRegistration.email,
          ip: req.ip,
        });
      } catch {
        console.error("Pending signup verification could not be resumed");
        return res.status(503).json({
          error: {
            code: "EMAIL_DELIVERY_UNAVAILABLE",
            message: "We could not send a verification code. Try again later.",
          },
        });
      }
      if (result.kind === "expired") {
        return res.status(410).json({
          error: {
            code: "REGISTRATION_EXPIRED",
            message: "This signup expired. Re-enter your details to request a new code.",
            email: pendingRegistration.email,
          },
        });
      }
      if (result.kind === "throttled") return registrationThrottleResponse(res);
      const retryAfterSeconds = result.kind === "cooldown"
        ? result.retryAfterSeconds
        : result.resendAfterSeconds;
      return res.status(403).json({
        error: {
          code: "EMAIL_VERIFICATION_REQUIRED",
          message: result.kind === "sent"
            ? "Verification code sent. Check your email."
            : "Verification required. Check your inbox; you can resend when the timer ends.",
          email: pendingRegistration.email,
          retryAfterSeconds,
        },
      });
    }

    const passwordMatches = await verifyPassword(
      password,
      user?.passwordHash ?? DUMMY_PASSWORD_HASH,
    );

    if (!user?.passwordHash || !passwordMatches) {
      await recordFailedLogin(identifier, req.ip);
      return res.status(401).json({
        error: {
          code: "INVALID_CREDENTIALS",
          message: "Email/username or password is incorrect.",
        },
      });
    }

    if (!user.emailVerifiedAt) {
      await clearLoginFailures(identifier, req.ip);
      if (!isPasswordResetEmailConfigured()) {
        return res.status(503).json({
          error: {
            code: "EMAIL_DELIVERY_UNAVAILABLE",
            message: "Email verification is temporarily unavailable. Try again later.",
          },
        });
      }

      let result;
      try {
        result = await issueRegistrationCode({
          email: user.email,
          ip: req.ip,
          registration: {
            name: user.name,
            username: user.username,
            passwordHash: user.passwordHash,
          },
        });
      } catch {
        console.error("Existing account verification could not be started");
        return res.status(503).json({
          error: {
            code: "EMAIL_DELIVERY_UNAVAILABLE",
            message: "We could not send a verification code. Try again later.",
          },
        });
      }
      if (result.kind === "throttled") return registrationThrottleResponse(res);
      const retryAfterSeconds = result.kind === "cooldown"
        ? result.retryAfterSeconds
        : result.resendAfterSeconds;
      return res.status(403).json({
        error: {
          code: "EMAIL_VERIFICATION_REQUIRED",
          message: result.kind === "sent"
            ? "Verification code sent. Check your email."
            : "Verification required. Check your inbox; you can resend when the timer ends.",
          email: user.email,
          retryAfterSeconds,
        },
      });
    }

    await clearLoginFailures(identifier, req.ip);
    const { sessionId } = await createSession(user.id);
    setSessionCookie(res, sessionId);
    return res.json({
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        profileDetailsPromptPending: user.profileDetailsPromptPending,
      },
    });
  } catch {
    console.error("Sign-in failed");
    return res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "Could not sign in. Try again later.",
      },
    });
  }
});

router.get("/me", async (req, res) => {
  try {
    const session = await findSession(readSessionId(req));
    if (!session) {
      clearSessionCookie(res);
      return res.status(401).json({
        error: { code: "UNAUTHENTICATED", message: "Sign in to continue." },
      });
    }

    return res.json({ user: session.user });
  } catch {
    return res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "Could not verify your session.",
      },
    });
  }
});

router.post("/logout", requireSameOrigin, authenticate, async (req, res) => {
  try {
    await deleteSession(req.auth.sessionId);
    await closeSessionSockets(req.auth.sessionId);
    clearSessionCookie(res);
    return res.json({ message: "Signed out." });
  } catch {
    return res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "Could not sign out. Try again.",
      },
    });
  }
});

export default router;
