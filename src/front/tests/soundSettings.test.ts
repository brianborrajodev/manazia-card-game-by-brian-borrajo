import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SOUND_SETTINGS, getDefaultSoundSettings, getRouteMusicLevel, readSoundSettings, SOUND_SETTINGS_STORAGE_KEY } from '../utils/soundSettings'

function createStorage() {
  const values = new Map<string, string>()
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value) },
    removeItem: (key: string) => { values.delete(key) },
  }
}

function stubMobile(mobile: boolean) {
  vi.stubGlobal('window', {
    matchMedia: (query: string) => ({ matches: mobile && query.includes('pointer: coarse') }),
  })
}

describe('sound settings defaults', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createStorage())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('uses louder default volumes on mobile', () => {
    stubMobile(true)
    const settings = readSoundSettings()
    expect(settings.musicVolume).toBeGreaterThan(DEFAULT_SOUND_SETTINGS.musicVolume)
    expect(settings.effectsVolume).toBeGreaterThan(DEFAULT_SOUND_SETTINGS.effectsVolume)
  })

  it('upgrades previously saved old defaults on mobile', () => {
    stubMobile(true)
    localStorage.setItem(SOUND_SETTINGS_STORAGE_KEY, JSON.stringify(DEFAULT_SOUND_SETTINGS))
    expect(readSoundSettings()).toEqual(getDefaultSoundSettings())
    expect(readSoundSettings().musicVolume).toBeGreaterThan(DEFAULT_SOUND_SETTINGS.musicVolume)
  })

  it('respects custom saved volumes on mobile', () => {
    stubMobile(true)
    localStorage.setItem(SOUND_SETTINGS_STORAGE_KEY, JSON.stringify({ musicVolume: 30, effectsVolume: 8, musicMuted: false, effectsMuted: false }))
    expect(readSoundSettings()).toEqual({ musicVolume: 30, effectsVolume: 8, musicMuted: false, effectsMuted: false })
  })

  it('keeps desktop defaults and in-game music level unchanged', () => {
    stubMobile(false)
    expect(readSoundSettings()).toEqual(DEFAULT_SOUND_SETTINGS)
    expect(getRouteMusicLevel('/local/game')).toBe(0.05)
    expect(getRouteMusicLevel('/tutorial')).toBe(0.05)
  })

  it('raises in-game music level on mobile for duel and tutorial routes', () => {
    stubMobile(true)
    expect(getRouteMusicLevel('/local/game')).toBeGreaterThan(0.05)
    expect(getRouteMusicLevel('/tutorial')).toBeGreaterThan(0.05)
    expect(getRouteMusicLevel('/')).toBe(0.4)
  })
})
