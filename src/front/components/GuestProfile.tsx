import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import astaPortrait from '../assets/images/cards/asta.jpg'
import guestLogo from '../assets/images/ui/guest-logo.png'
import playerAIcon from '../assets/images/ui/player-a.svg'
import playerBIcon from '../assets/images/ui/player-b.svg'
import { SwordBrandishIcon } from './SwordBrandishIcon'
import { Link, useLocation } from 'react-router-dom'
import { createPortal } from 'react-dom'
import { readSoundSettings, saveSoundSettings } from '../utils/soundSettings'

function SettingsVolumeRow({ label, volume, muted, onVolumeChange, onToggleMute }: {
  label: string
  volume: number
  muted: boolean
  onVolumeChange: (volume: number) => void
  onToggleMute: () => void
}) {
  return (
    <div className="settings-volume-row">
      <div className="settings-volume-heading"><label htmlFor={`settings-volume-${label}`}>{label}</label></div>
      <div className="settings-volume-track">
        <input id={`settings-volume-${label}`} type="range" min="0" max="100" step="1" value={volume} style={{ '--volume-progress': `${volume}%` } as CSSProperties} aria-label={`Volumen de ${label}`} onChange={(event) => onVolumeChange(Number(event.target.value))} />
        <output className="settings-volume-value" htmlFor={`settings-volume-${label}`}>{muted ? 'SILENCIADO' : `${volume}%`}</output>
      </div>
      <button type="button" className={`settings-mute-button${muted ? ' is-muted' : ''}`} aria-label={`${muted ? 'Activar' : 'Silenciar'} ${label.toLocaleLowerCase('es')}`} title={`${muted ? 'Activar' : 'Silenciar'} ${label.toLocaleLowerCase('es')}`} aria-pressed={muted} onClick={onToggleMute}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 9v6h4l5 4V5L7 9H3Z" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
          {muted
            ? <path d="m16 9 5 6m0-6-5 6" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
            : <><path d="M16 9a5 5 0 0 1 0 6" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" /><path d="M18.5 6a9 9 0 0 1 0 12" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" /></>}
        </svg>
      </button>
    </div>
  )
}

export function GuestProfile({ name = 'Invitado', playerIndex, disableMenu = false }: { name?: string; playerIndex?: 0 | 1; disableMenu?: boolean }) {
  const location = useLocation()
  const isInGame = location.pathname === '/local/game'
  const showAccountOption = location.pathname === '/guest' || location.pathname === '/lobby'
  const image = playerIndex === 0 ? playerAIcon : playerIndex === 1 ? playerBIcon : name === 'Invitado' ? guestLogo : astaPortrait
  const [isOpen, setIsOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [soundSettings, setSoundSettings] = useState(readSoundSettings)
  const profileRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [menuPosition, setMenuPosition] = useState<{ top: number; right: number; bridgeWidth: number; bridgeRight: number } | null>(null)

  useEffect(() => saveSoundSettings(soundSettings), [soundSettings])

  function updateMenuPosition() {
    const rect = triggerRef.current?.getBoundingClientRect()
    if (rect) setMenuPosition({ top: rect.bottom + 8, right: window.innerWidth - rect.right, bridgeWidth: rect.width, bridgeRight: 0 })
  }

  function toggleMenu() {
    if (isOpen) {
      setIsOpen(false)
    } else {
      updateMenuPosition()
      setIsOpen(true)
    }
  }

  useEffect(() => {
    if (!isOpen) return
    function closeOnOutsideClick(event: PointerEvent) {
      if (!profileRef.current?.contains(event.target as Node)) setIsOpen(false)
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setIsOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    window.addEventListener('resize', updateMenuPosition)
    window.addEventListener('scroll', updateMenuPosition, true)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
      window.removeEventListener('resize', updateMenuPosition)
      window.removeEventListener('scroll', updateMenuPosition, true)
    }
  }, [isOpen])

  useEffect(() => {
    if (!settingsOpen) return
    function closeSettingsOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setSettingsOpen(false)
    }
    document.addEventListener('keydown', closeSettingsOnEscape)
    return () => document.removeEventListener('keydown', closeSettingsOnEscape)
  }, [settingsOpen])

  if (name !== 'Invitado' || isInGame || disableMenu) {
    return (
      <div className="guest-profile-wrap">
        <span className="guest-profile guest-profile-badge" aria-label={`Perfil: ${name}`}>
          <img src={image} alt="" aria-hidden="true" />
          <span>{name}</span>
        </span>
      </div>
    )
  }

  return (
    <div className="guest-profile-wrap" ref={profileRef}>
      <button
        ref={triggerRef}
        className="guest-profile guest-profile-trigger"
        type="button"
        aria-label="Abrir menú del perfil de invitado"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={toggleMenu}
      >
        <img src={image} alt="" aria-hidden="true" />
        <span>{name}</span>
        <svg className="guest-profile-chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" /></svg>
      </button>
      {isOpen && !isInGame && <div className="guest-profile-menu" style={menuPosition ? {
        top: menuPosition.top,
        right: menuPosition.right,
        '--guest-profile-bridge-width': `${menuPosition.bridgeWidth}px`,
        '--guest-profile-bridge-right': `${menuPosition.bridgeRight}px`,
      } as CSSProperties : undefined} role="menu" aria-label="Opciones de invitado">
        {showAccountOption && <Link to="/login" role="menuitem" onClick={() => setIsOpen(false)}>
          <SwordBrandishIcon />
          Iniciar sesión / Registrarse
        </Link>}
        <button type="button" role="menuitem" onClick={() => { setIsOpen(false); setSettingsOpen(true) }}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Zm0-6v2m0 15v2m9.5-9.5h-2m-15 0h-2m16.22-6.72-1.42 1.42M6.7 17.3l-1.42 1.42m13.44 0-1.42-1.42M6.7 6.7 5.28 5.28" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" /><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
          Ajustes
        </button>
        <button className="guest-profile-exit" type="button" role="menuitem" onClick={() => window.location.assign('https://www.google.com')}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5m4-4 5-4-5-4m5 4H9" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" /></svg>
          Salir del juego
        </button>
      </div>}
      {settingsOpen && createPortal(<div className="guest-settings-backdrop" onClick={() => setSettingsOpen(false)}>
        <section className="guest-settings-modal" role="dialog" aria-modal="true" aria-labelledby="guest-settings-title" onClick={(event) => event.stopPropagation()}>
          <button type="button" className="guest-settings-close" aria-label="Cerrar ajustes" onClick={() => setSettingsOpen(false)}>×</button>
          <h2 id="guest-settings-title">Ajustes</h2>
          <section className="guest-settings-section" aria-labelledby="guest-settings-sound-title">
            <h3 id="guest-settings-sound-title">Sonido</h3>
            <SettingsVolumeRow
              label="Música"
              volume={soundSettings.musicVolume}
              muted={soundSettings.musicMuted}
              onVolumeChange={(musicVolume) => setSoundSettings((settings) => ({ ...settings, musicVolume }))}
              onToggleMute={() => setSoundSettings((settings) => ({ ...settings, musicMuted: !settings.musicMuted }))}
            />
            <SettingsVolumeRow
              label="Efectos"
              volume={soundSettings.effectsVolume}
              muted={soundSettings.effectsMuted}
              onVolumeChange={(effectsVolume) => setSoundSettings((settings) => ({ ...settings, effectsVolume }))}
              onToggleMute={() => setSoundSettings((settings) => ({ ...settings, effectsMuted: !settings.effectsMuted }))}
            />
            <p className="guest-settings-hint">El juego todavía no reproduce música ni efectos de sonido.</p>
          </section>
          <section className="guest-settings-section guest-language-section" aria-labelledby="guest-settings-language-title">
            <h3 id="guest-settings-language-title">Idioma</h3>
            <label htmlFor="guest-settings-language">Idioma de la interfaz</label>
            <select id="guest-settings-language" value="es" disabled><option value="es">Español</option></select>
          </section>
        </section>
      </div>, document.body)}
    </div>
  )
}
