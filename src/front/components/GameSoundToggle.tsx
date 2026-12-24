import { useEffect, useState } from 'react'
import { readSoundSettings, saveSoundSettings } from '../utils/soundSettings'

export function GameSoundToggle() {
  const [settings, setSettings] = useState(readSoundSettings)
  const [showTooltip, setShowTooltip] = useState(() => typeof window === 'undefined' || !window.matchMedia('(pointer: coarse), (max-width: 810px)').matches)
  const isMuted = settings.musicMuted && settings.effectsMuted

  useEffect(() => saveSoundSettings(settings), [settings])

  useEffect(() => {
    const media = window.matchMedia('(pointer: coarse), (max-width: 810px)')
    const update = () => setShowTooltip(!media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  function toggleMute() {
    const muteNext = !isMuted
    setSettings((current) => ({ ...current, musicMuted: muteNext, effectsMuted: muteNext }))
  }

  return (
    <span className="duel-sound-toggle-wrap">
      <button
      className={`duel-sound-toggle${isMuted ? ' is-muted' : ''}`}
      type="button"
      aria-label={isMuted ? 'Activar sonido' : 'Silenciar sonido'}
      aria-describedby={showTooltip ? 'duel-sound-tooltip' : undefined}
      aria-pressed={isMuted}
      onClick={toggleMute}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 9v6h4l5 4V5L7 9H3Z" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
          {isMuted
            ? <path d="m16 9 5 6m0-6-5 6" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
            : <><path d="M16 9a5 5 0 0 1 0 6" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" /><path d="M18.5 6a9 9 0 0 1 0 12" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" /></>}
        </svg>
      </button>
      {showTooltip && <span id="duel-sound-tooltip" className="duel-sound-tooltip duel-tooltip-cloud" role="tooltip">Activa o silencia la música y los efectos del juego.</span>}
    </span>
  )
}
