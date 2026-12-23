import { readSoundSettings } from './soundSettings'

export function applyEffectVolume(audio: HTMLAudioElement) {
  const settings = readSoundSettings()
  audio.volume = settings.effectsVolume / 100
  return !settings.effectsMuted && settings.effectsVolume > 0
}

export function playEffect(audio: HTMLAudioElement) {
  if (!applyEffectVolume(audio)) return
  audio.currentTime = 0
  void audio.play().catch(() => {
    // UI sounds are optional and may be blocked before user interaction.
  })
}
