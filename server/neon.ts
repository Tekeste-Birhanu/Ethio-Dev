import { defineConfig } from '@neon/config/v1'

export default defineConfig({
  functions: {
    ethioapi: {
      name: 'EthioDev API',
      source: './src/neon-function.js',
      env: {
        NODE_ENV: { value: 'production', required: true, type: 'config' },
        CLIENT_ORIGIN: {
          value: process.env.CLIENT_ORIGIN,
          required: true,
          type: 'config',
        },
        GOOGLE_CLIENT_ID: {
          value: process.env.GOOGLE_CLIENT_ID,
          required: true,
        },
        GOOGLE_CLIENT_SECRET: {
          value: process.env.GOOGLE_CLIENT_SECRET,
          required: true,
        },
        GOOGLE_CALLBACK_URL: {
          value: process.env.GOOGLE_CALLBACK_URL,
          required: true,
          type: 'config',
        },
        BREVO_API_KEY: { value: process.env.BREVO_API_KEY, required: true },
        BREVO_SENDER_EMAIL: {
          value: process.env.BREVO_SENDER_EMAIL,
          required: true,
          type: 'config',
        },
        BREVO_SENDER_NAME: {
          value: process.env.BREVO_SENDER_NAME,
          required: false,
          type: 'config',
        },
      },
    },
  },
  triggers: {
    cleanupPendingRegistrations: {
      type: 'schedule',
      function: 'ethioapi',
      cron: '*/15 * * * *',
      functionPath: '/internal/cleanup-pending-registrations',
      enabled: true,
    },
  },
})
