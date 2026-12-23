import { createHash, randomBytes } from 'node:crypto'

export const PASSWORD_RESET_DURATION_MS = 30 * 60 * 1000

export function createPasswordResetToken() {
  const token = randomBytes(32).toString('base64url')
  return { token, tokenHash: hashPasswordResetToken(token) }
}

export function hashPasswordResetToken(token) {
  return createHash('sha256').update(token).digest('hex')
}

export function isValidPasswordResetToken(token) {
  return typeof token === 'string' && /^[A-Za-z0-9_-]{43}$/.test(token)
}

export function isPasswordResetEmailConfigured() {
  return Boolean(
    process.env.BREVO_API_KEY &&
      process.env.BREVO_SENDER_EMAIL,
  )
}

export async function sendPasswordResetEmail({ email, name, token }) {
  const resetUrl = new URL(
    '/reset-password',
    process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  )
  resetUrl.searchParams.set('token', token)

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'api-key': process.env.BREVO_API_KEY,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      sender: {
        email: process.env.BREVO_SENDER_EMAIL,
        name: process.env.BREVO_SENDER_NAME || 'EthioDev',
      },
      to: [{ email, name }],
      subject: 'Reset your EthioDev password',
      textContent: [
        `Hi ${name},`,
        '',
        'Use this link to choose a new EthioDev password. It expires in 30 minutes and can only be used once.',
        '',
        resetUrl.toString(),
        '',
        'If you did not request a reset, you can ignore this email.',
      ].join('\n'),
      htmlContent: `<p>Hi ${escapeHtml(name)},</p><p>Use the link below to choose a new EthioDev password. It expires in 30 minutes and can only be used once.</p><p><a href="${escapeHtml(resetUrl.toString())}">Reset your password</a></p><p>If you did not request a reset, you can ignore this email.</p>`,
    }),
  })

  if (!response.ok) throw new Error('Brevo could not send the password reset email')
}

export async function sendPasswordChangedEmail({ email, name }) {
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'api-key': process.env.BREVO_API_KEY,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      sender: {
        email: process.env.BREVO_SENDER_EMAIL,
        name: process.env.BREVO_SENDER_NAME || 'EthioDev',
      },
      to: [{ email, name }],
      subject: 'Your EthioDev password was changed',
      textContent: `Hi ${name},\n\nThe password for your EthioDev account was just changed. If you did not make this change, contact EthioDev support.`,
      htmlContent: `<p>Hi ${escapeHtml(name)},</p><p>The password for your EthioDev account was just changed. If you did not make this change, contact EthioDev support.</p>`,
    }),
  })

  if (!response.ok) throw new Error('Brevo could not send the password changed email')
}

export async function sendRegistrationVerificationEmail({ email, name, code }) {
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'api-key': process.env.BREVO_API_KEY,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      sender: {
        email: process.env.BREVO_SENDER_EMAIL,
        name: process.env.BREVO_SENDER_NAME || 'EthioDev',
      },
      to: [{ email, name }],
      subject: 'Verify your EthioDev email',
      textContent: [
        `Hi ${name},`,
        '',
        `Your EthioDev verification code is ${code}.`,
        'It expires in 10 minutes. You have five attempts to enter it.',
        '',
        'If you did not try to create an EthioDev account, you can ignore this email.',
      ].join('\n'),
      htmlContent: `<p>Hi ${escapeHtml(name)},</p><p>Your EthioDev verification code is:</p><p style="font-size:24px;font-weight:700;letter-spacing:5px">${code}</p><p>It expires in 10 minutes. You have five attempts to enter it. If you did not try to create an EthioDev account, you can ignore this email.</p>`,
    }),
  })

  if (!response.ok) throw new Error('Brevo could not send the verification email')
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character])
}
