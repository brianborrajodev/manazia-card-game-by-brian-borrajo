import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { AstaSwordManaziaLogo } from './AstaSwordManaziaLogo'
import { GuestProfile } from './GuestProfile'
import { GameSoundToggle } from './GameSoundToggle'
import { ArrowBackIcon } from './ArrowBackIcon'
import playerAIcon from '../assets/images/ui/player-a.svg'
import playerBIcon from '../assets/images/ui/player-b.svg'

type PreparationNavbarProps = {
  variant: 'preparation'
  phaseLabel: string
  isExit: boolean
  backLabel: string
  onBack: () => void
  profileName?: string
  playerIndex?: 0 | 1
}

type DuelNavbarProps = {
  variant: 'duel'
  onSurrender: () => void
  onPause: () => void
  canPause: boolean
  disableProfileMenu?: boolean
  profileName?: string
  playerIndex?: 0 | 1
}

type InGameNavbarProps = PreparationNavbarProps | DuelNavbarProps

export function InGameNavbar(props: InGameNavbarProps) {
  const [surrenderConfirmOpen, setSurrenderConfirmOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)

  useEffect(() => {
    if (props.variant === 'duel' && props.playerIndex !== undefined) {
      setSurrenderConfirmOpen(false)
    }
  }, [props.variant, props.playerIndex])

  function renderExitConfirmation(onConfirm: () => void, intent: 'surrender' | 'leave') {
    if (!surrenderConfirmOpen) return null
    const isSurrender = intent === 'surrender'
    const surrenderingPlayer = isSurrender && props.variant === 'duel' && props.playerIndex !== undefined
      ? {
          icon: props.playerIndex === 0 ? playerAIcon : playerBIcon,
          label: props.profileName ?? '',
        }
      : null
    return createPortal(
      <div className="duel-surrender-backdrop" onClick={(event) => { event.stopPropagation(); setSurrenderConfirmOpen(false) }}>
        <section className="duel-surrender-dialog" role="dialog" aria-modal="true" aria-labelledby="duel-surrender-title" aria-describedby={surrenderingPlayer ? 'duel-surrender-player duel-surrender-description' : 'duel-surrender-description'} onClick={(event) => event.stopPropagation()}>
          {surrenderingPlayer && <div id="duel-surrender-player" className="duel-surrender-player"><img src={surrenderingPlayer.icon} alt="" /><span>{surrenderingPlayer.label}</span></div>}
          <p className="duel-surrender-eyebrow">{isSurrender ? 'Abandonar partida' : 'Salir de la partida'}</p>
          <h2 id="duel-surrender-title">{isSurrender ? '¿Deseas rendirte?' : '¿Deseas salir de la partida?'}</h2>
          <p id="duel-surrender-description">Si confirmas, abandonarás la partida y no podrás reanudarla. Esta decisión es irreversible.</p>
          <div className="duel-surrender-actions">
            <button className="duel-surrender-cancel" type="button" autoFocus onClick={() => setSurrenderConfirmOpen(false)}>Seguir jugando</button>
            <button className="duel-surrender-confirm" type="button" onClick={() => { onConfirm(); if (isSurrender) setSurrenderConfirmOpen(false) }}>{isSurrender ? 'Rendirme' : 'Salir de la partida'}</button>
          </div>
        </section>
      </div>,
      document.body,
    )
  }

  function renderSettings() {
    if (!settingsOpen || props.variant !== 'duel') return null
    return createPortal(
      <div className="duel-settings-backdrop" onClick={() => setSettingsOpen(false)}>
        <section className="duel-settings-dialog" role="dialog" aria-modal="true" aria-labelledby="duel-settings-title" onClick={(event) => event.stopPropagation()}>
          <button className="duel-settings-close" type="button" aria-label="Cerrar ajustes" onClick={() => setSettingsOpen(false)}>×</button>
          <p className="duel-surrender-eyebrow">Partida local</p>
          <h2 id="duel-settings-title">Ajustes</h2>
          <div className="duel-settings-sound-row">
            <div><strong>Sonido</strong><span>Controla la música y los efectos del juego.</span></div>
            <GameSoundToggle />
          </div>
          {props.canPause && (
            <div className="duel-settings-sound-row">
              <div><strong>Pausar partida</strong><span>Detén el reloj y la partida temporalmente.</span></div>
              <button
                className="duel-settings-pause"
                type="button"
                onClick={() => {
                  setSettingsOpen(false)
                  props.onPause()
                }}
                aria-label="Pausar partida"
                title="Pausar partida"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5.75v12.5L18 12 8 5.75Z" fill="currentColor" /></svg>
              </button>
            </div>
          )}
        </section>
      </div>,
      document.body,
    )
  }

  if (props.variant === 'duel') {
    return (
      <header className="duel-header relative z-[2] grid h-[66px] grid-cols-[1fr_auto_1fr] items-center">
        <div className="duel-exit-controls">
          <button className="duel-exit" type="button" onClick={() => setSurrenderConfirmOpen(true)}><span className="duel-exit-icon" aria-hidden="true">×</span>Rendirse</button>
          <button className="duel-settings-button" type="button" onClick={() => setSettingsOpen(true)} aria-label="Abrir ajustes" title="Ajustes">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Zm0-6v2m0 15v2m9.5-9.5h-2m-15 0h-2m16.22-6.72-1.42 1.42M6.7 17.3l-1.42 1.42m13.44 0-1.42-1.42M6.7 6.7 5.28 5.28" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
              <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </button>
        </div>
        <span className="duel-title"><AstaSwordManaziaLogo /></span>
        <div className="duel-navbar-account">
          <GuestProfile name={props.profileName} playerIndex={props.playerIndex} disableMenu={props.disableProfileMenu} />
        </div>
        {renderSettings()}
        {renderExitConfirmation(props.onSurrender, 'surrender')}
      </header>
    )
  }

  return (
    <header className="opening-header mx-auto grid h-[76px] w-full max-w-[1320px] grid-cols-[1fr_auto_1fr] items-center">
      <button
        type="button"
        onClick={() => props.isExit ? setSurrenderConfirmOpen(true) : props.onBack()}
        className={`opening-back opening-back-button${props.isExit ? ' opening-exit-button' : ''}`}
      >{props.isExit ? <><span aria-hidden="true">×</span> Salir de la partida</> : <><ArrowBackIcon />{props.backLabel}</>}</button>
      <Link to="/" className="opening-brand"><AstaSwordManaziaLogo /></Link>
      <div className="opening-navbar-account">
        <span className="opening-phase-label">{props.phaseLabel}</span>
        <GuestProfile name={props.profileName} playerIndex={props.playerIndex} />
      </div>
      {props.isExit && renderExitConfirmation(props.onBack, 'leave')}
    </header>
  )
}
