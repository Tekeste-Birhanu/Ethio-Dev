import { prisma } from "../src/lib/prisma.js";
import { hashPassword } from "../src/lib/password.js";

function assertDevelopmentDatabase() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("This verification script cannot run in production.");
  }

  let databaseUrl;
  try {
    databaseUrl = new URL(process.env.DATABASE_URL ?? "");
  } catch {
    throw new Error("Set DATABASE_URL to the local ethio_dev database first.");
  }

  const localHosts = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);
  const databaseName = decodeURIComponent(databaseUrl.pathname.replace(/^\/+/, ""));
  if (
    !["postgres:", "postgresql:"].includes(databaseUrl.protocol) ||
    !localHosts.has(databaseUrl.hostname) ||
    databaseName !== "ethio_dev"
  ) {
    throw new Error("This verification script is restricted to the local ethio_dev database.");
  }
}

assertDevelopmentDatabase();

const verificationAccounts = [
  ["panelverify.a@example.test", "panelvera", "Panel Vera"],
  ["panelverify.b@example.test", "panelverb", "Panel Verb"],
  ["panelverify.c@example.test", "panelverc", "Panel Verc"],
];
const existingAccounts = await prisma.user.findMany({
  where: { email: { in: verificationAccounts.map(([email]) => email) } },
  select: { email: true },
});
if (existingAccounts.length > 0 && process.env.PANEL_VERIFY_ALLOW_RESET !== "1") {
  await prisma.$disconnect();
  throw new Error(
    "Verification accounts already exist. Set PANEL_VERIFY_ALLOW_RESET=1 only if resetting these local demo accounts is intended.",
  );
}

const passwordHash = await hashPassword("VerifyPanel9!");

async function upsertUser(email, username, name) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    await prisma.user.update({
      where: { email },
      data: { passwordHash, username, name, profileDetailsPromptPending: false },
    });
    return existing.id;
  }
  const user = await prisma.user.create({
    data: {
      email,
      username,
      name,
      passwordHash,
      profileDetailsPromptPending: false,
    },
  });
  return user.id;
}

const [a, b, extra] = await Promise.all(
  verificationAccounts.map(([email, username, name]) =>
    upsertUser(email, username, name),
  ),
);

const existing = await prisma.conversation.findMany({
  where: { type: "PRIVATE", participants: { some: { userId: a } } },
  include: { participants: true },
});

async function ensureConv(other) {
  const found = existing.find(
    (c) =>
      c.participants.some((p) => p.userId === other) &&
      c.participants.length === 2,
  );
  if (found) return found.id;
  const conv = await prisma.conversation.create({
    data: {
      type: "PRIVATE",
      participants: { create: [{ userId: a }, { userId: other }] },
    },
  });
  return conv.id;
}

const c1 = await ensureConv(b);
const c2 = await ensureConv(extra);
console.log(JSON.stringify({ ok: true, conversations: [c1, c2] }));
await prisma.$disconnect();
