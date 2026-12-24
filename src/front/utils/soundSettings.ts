export type SoundSettings = {
  musicVolume: number
  effectsVolume: number
  musicMuted: boolean
  effectsMuted: boolean
}

export const SOUND_SETTINGS_STORAGE_KEY = 'manazia-sound-settings'
export const SOUND_SETTINGS_CHANGED = 'manazia-sound-settings-changed'
export const DEFAULT_SOUND_SETTINGS: SoundSettings = { musicVolume: 22, effectsVolume: 12, musicMuted: false, effectsMuted: false }

export function readSoundSettings(): SoundSettings {
  try {
    const saved = JSON.parse(localStorage.getItem(SOUND_SETTINGS_STORAGE_KEY) ?? 'null') as Partial<SoundSettings> | null
    if (!saved) return DEFAULT_SOUND_SETTINGS
    return {
      musicVolume: typeof saved.musicVolume === 'number' ? Math.max(0, Math.min(100, saved.musicVolume)) : DEFAULT_SOUND_SETTINGS.musicVolume,
      effectsVolume: typeof saved.effectsVolume === 'number' ? Math.max(0, Math.min(100, saved.effectsVolume)) : DEFAULT_SOUND_SETTINGS.effectsVolume,
      musicMuted: typeof saved.musicMuted === 'boolean' ? saved.musicMuted : DEFAULT_SOUND_SETTINGS.musicMuted,
      effectsMuted: typeof saved.effectsMuted === 'boolean' ? saved.effectsMuted : DEFAULT_SOUND_SETTINGS.effectsMuted,
    }
  } catch {
    return DEFAULT_SOUND_SETTINGS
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
