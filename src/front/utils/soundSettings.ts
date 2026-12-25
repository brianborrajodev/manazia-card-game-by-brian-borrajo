export type SoundSettings = {
  musicVolume: number
  effectsVolume: number
  musicMuted: boolean
  effectsMuted: boolean
}

export const SOUND_SETTINGS_STORAGE_KEY = 'manazia-sound-settings'
export const SOUND_SETTINGS_CHANGED = 'manazia-sound-settings-changed'

const OLD_DEFAULT_SOUND_SETTINGS: SoundSettings = { musicVolume: 22, effectsVolume: 12, musicMuted: false, effectsMuted: false }

export function isMobileDevice() {
  return typeof window !== 'undefined' && window.matchMedia('(pointer: coarse), (max-width: 810px)').matches
}

export function getRouteMusicLevel(pathname: string) {
  if (pathname === '/') return 0.4
  if (pathname === '/local/game' || pathname === '/tutorial') return isMobileDevice() ? 0.2 : 0.05
  return 1
}

export function getDefaultSoundSettings(): SoundSettings {
  return isMobileDevice()
    ? { musicVolume: 60, effectsVolume: 45, musicMuted: false, effectsMuted: false }
    : OLD_DEFAULT_SOUND_SETTINGS
}

export const DEFAULT_SOUND_SETTINGS: SoundSettings = OLD_DEFAULT_SOUND_SETTINGS

export function readSoundSettings(): SoundSettings {
  const defaults = getDefaultSoundSettings()
  try {
    const saved = JSON.parse(localStorage.getItem(SOUND_SETTINGS_STORAGE_KEY) ?? 'null') as Partial<SoundSettings> | null
    if (!saved) return defaults
    const settings: SoundSettings = {
      musicVolume: typeof saved.musicVolume === 'number' ? Math.max(0, Math.min(100, saved.musicVolume)) : defaults.musicVolume,
      effectsVolume: typeof saved.effectsVolume === 'number' ? Math.max(0, Math.min(100, saved.effectsVolume)) : defaults.effectsVolume,
      musicMuted: typeof saved.musicMuted === 'boolean' ? saved.musicMuted : defaults.musicMuted,
      effectsMuted: typeof saved.effectsMuted === 'boolean' ? saved.effectsMuted : defaults.effectsMuted,
    }
    if (isMobileDevice()
      && settings.musicVolume === OLD_DEFAULT_SOUND_SETTINGS.musicVolume
      && settings.effectsVolume === OLD_DEFAULT_SOUND_SETTINGS.effectsVolume
      && settings.musicMuted === OLD_DEFAULT_SOUND_SETTINGS.musicMuted
      && settings.effectsMuted === OLD_DEFAULT_SOUND_SETTINGS.effectsMuted) {
      return defaults
    }
    return settings
  } catch {
    return defaults
  }
}

export function saveSoundSettings(settings: SoundSettings) {
  try {
    localStorage.setItem(SOUND_SETTINGS_STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // Settings remain usable for the current session if storage is unavailable.
  }
  window.dispatchEvent(new CustomEvent(SOUND_SETTINGS_CHANGED, { detail: settings }))
}
