import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TERMS_ACCEPTANCE_STORAGE_KEY, acceptTerms, hasAcceptedTerms } from '../utils/termsAcceptance'

function createStorage() {
  const values = new Map<string, string>()
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value) },
    removeItem: (key: string) => { values.delete(key) },
  }
}

describe('terms acceptance', () => {
  beforeEach(() => {
    vi.stubGlobal('sessionStorage', createStorage())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('is pending on a new session and stored after accepting', () => {
    expect(hasAcceptedTerms()).toBe(false)
    acceptTerms()
    expect(sessionStorage.getItem(TERMS_ACCEPTANCE_STORAGE_KEY)).toBe('accepted')
    expect(hasAcceptedTerms()).toBe(true)
  })

  it('ignores unexpected stored values', () => {
    sessionStorage.setItem(TERMS_ACCEPTANCE_STORAGE_KEY, 'other')
    expect(hasAcceptedTerms()).toBe(false)
  })
})
