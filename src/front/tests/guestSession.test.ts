import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GUEST_SESSION_STORAGE_KEY, hasGuestSession, startGuestSession } from '../utils/guestSession'

function createStorage() {
  const values = new Map<string, string>()
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value) },
    removeItem: (key: string) => { values.delete(key) },
  }
}

describe('guest session marker', () => {
  beforeEach(() => {
    vi.stubGlobal('sessionStorage', createStorage())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('is absent in a new session and active after entering as guest', () => {
    expect(hasGuestSession()).toBe(false)
    startGuestSession()
    expect(sessionStorage.getItem(GUEST_SESSION_STORAGE_KEY)).toBe('active')
    expect(hasGuestSession()).toBe(true)
  })

  it('ignores unexpected stored values', () => {
    sessionStorage.setItem(GUEST_SESSION_STORAGE_KEY, 'other')
    expect(hasGuestSession()).toBe(false)
  })
})
