import test from 'node:test'
import assert from 'node:assert/strict'
import { registrationVerificationErrorResponse } from './registration-errors.js'

test('registration verification maps expired and raced records to 410', () => {
  for (const code of ['REGISTRATION_EXPIRED', 'P2025']) {
    const response = registrationVerificationErrorResponse({ code })
    assert.equal(response.status, 410)
    assert.equal(response.body.error.code, 'REGISTRATION_EXPIRED')
  }
})

test('registration verification gives username conflicts a field-specific conflict response', () => {
  const response = registrationVerificationErrorResponse({ code: 'P2002' })
  assert.equal(response.status, 409)
  assert.equal(response.body.error.code, 'USERNAME_IN_USE')
})

test('registration verification distinguishes already-verified email', () => {
  const response = registrationVerificationErrorResponse({
    code: 'EMAIL_ALREADY_VERIFIED',
  })
  assert.equal(response.status, 409)
  assert.equal(response.body.error.code, 'EMAIL_ALREADY_VERIFIED')
})

test('registration verification reports unexpected server failures as 500', () => {
  const response = registrationVerificationErrorResponse(new Error('database offline'))
  assert.equal(response.status, 500)
  assert.equal(response.body.error.code, 'INTERNAL_ERROR')
})
