import test from 'node:test'
import assert from 'node:assert/strict'
import { parseProfileInput } from './profile-input.js'

test('profile input accepts one controlled primary role', () => {
  const result = parseProfileInput({ primaryRole: 'WEB_DEVELOPER' })

  assert.deepEqual(result.errors, {})
  assert.equal(result.profile.primaryRole, 'WEB_DEVELOPER')
  assert.equal(result.profile.customRole, null)
})

test('Other requires a trimmed custom role label', () => {
  const missing = parseProfileInput({ primaryRole: 'OTHER', customRole: '  ' })
  const valid = parseProfileInput({ primaryRole: 'OTHER', customRole: '  Product designer  ' })

  assert.equal(missing.errors.customRole, 'Enter your role.')
  assert.deepEqual(valid.errors, {})
  assert.equal(valid.profile.customRole, 'Product designer')
})

test('profile input rejects unknown roles and custom text outside Other', () => {
  const invalidRole = parseProfileInput({ primaryRole: 'FOUNDER' })
  const customWithoutOther = parseProfileInput({
    primaryRole: 'WEB_DEVELOPER',
    customRole: 'Product designer',
  })

  assert.equal(invalidRole.errors.primaryRole, 'Choose a listed role.')
  assert.equal(
    customWithoutOther.errors.customRole,
    'Custom role is only available when Other is selected.',
  )
  assert.equal(customWithoutOther.profile.customRole, null)
})

test('custom role labels are limited to 80 characters', () => {
  const result = parseProfileInput({ primaryRole: 'OTHER', customRole: 'x'.repeat(81) })

  assert.equal(result.errors.customRole, 'Your role must be 80 characters or fewer.')
})
