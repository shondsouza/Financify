import { describe, expect, it } from 'vitest'
import { authErrorMessage } from '@/lib/auth'

describe('friendly auth errors', () => {
  const cases = [
    ['Invalid login credentials', 'Incorrect email or password.'],
    ['Email not confirmed', 'Please confirm your email address first (check your inbox).'],
    ['User already registered', 'An account with this email already exists. Log in instead.'],
    ['Password should be at least 6 characters', 'Password must be at least 6 characters.'],
    ['email rate limit exceeded', 'Too many attempts. Please wait a minute and try again.'],
    ['Token has expired or is invalid', 'That code is wrong or has expired. Check the newest email, or tap Resend code.'],
    ['For security purposes, you can only request this after 42 seconds.', 'Please wait 42 seconds before asking for another code.'],
  ]
  it.each(cases)('%s', (raw, friendly) => {
    expect(authErrorMessage({ message: raw })).toBe(friendly)
  })
  it('strips database exception prefixes', () => {
    expect(authErrorMessage({ message: 'P0001: exception: This invite has expired.' })).toBe('This invite has expired.')
  })
  it('has a fallback', () => {
    expect(authErrorMessage(null)).toBe('Something went wrong. Please try again.')
  })
})
