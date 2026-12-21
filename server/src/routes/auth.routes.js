import { Router } from "express";
import { createHash } from "node:crypto";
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
} from "../lib/password-reset.js";
import { canRequestPasswordReset } from "../lib/password-reset-throttle.js";
import googleAuthRouter from "./google-auth.routes.js";

const router = Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const usernamePattern = /^[a-z0-9_]{4,20}$/;
const passwordResetResponse = {
  message:
    "If an account with that email can sign in with a password, we'll send a reset link shortly.",
};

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
        data: { passwordHash },
      });
      await transaction.session.deleteMany({ where: { userId: reset.userId } });
      await transaction.passwordResetToken.delete({ where: { id: reset.id } });
    });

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
  const body = req.body ?? {};
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const username =
    typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const errors = {};

  if (!name || name.length > 100) {
    errors.name = "Enter a name up to 100 characters.";
  }

  if (email.length > 254 || !emailPattern.test(email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!usernamePattern.test(username)) {
    errors.username = "Use 4-20 letters, numbers, or underscores.";
  }

  const passwordLength = Array.from(password).length;
  if (passwordLength < 8 || passwordLength > 128) {
    errors.password = "Password must be at least 8 characters.";
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Check the highlighted fields.",
        fields: errors,
      },
    });
  }

  try {
    const existingUser = await prisma.user.findFirst({
      where: { OR: [{ email }, { username }] },
      select: { id: true },
    });

    if (existingUser) {
      return res.status(409).json({
        error: {
          code: "ACCOUNT_CONFLICT",
          message: "Email or username is already in use.",
        },
      });
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        name,
        email,
        username,
        passwordHash,
        profileDetailsPromptPending: true,
      },
      select: { id: true, name: true, username: true },
    });

    return res.status(201).json({ user });
  } catch (error) {
    if (error?.code === "P2002") {
      return res.status(409).json({
        error: {
          code: "ACCOUNT_CONFLICT",
          message: "Email or username is already in use.",
        },
      });
    }

    console.error("Account registration failed");
    return res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "Could not create the account. Try again later.",
      },
    });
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

  const retryAfter = getLoginRetryAfter(identifier, req.ip);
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
        name: true,
        username: true,
        passwordHash: true,
        profileDetailsPromptPending: true,
      },
    });

    const passwordMatches = await verifyPassword(
      password,
      user?.passwordHash ?? DUMMY_PASSWORD_HASH,
    );

    if (!user?.passwordHash || !passwordMatches) {
      recordFailedLogin(identifier, req.ip);
      return res.status(401).json({
        error: {
          code: "INVALID_CREDENTIALS",
          message: "Email/username or password is incorrect.",
        },
      });
    }

    clearLoginFailures(identifier, req.ip);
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
