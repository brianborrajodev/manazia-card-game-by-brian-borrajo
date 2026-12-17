import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { AstaSwordManaziaLogo } from './AstaSwordManaziaLogo'
import { GuestProfile } from './GuestProfile'
import { GameSoundToggle } from './GameSoundToggle'
import { ArrowBackIcon } from './ArrowBackIcon'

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
  onExit: () => void
  profileName?: string
  playerIndex?: 0 | 1
}

type InGameNavbarProps = PreparationNavbarProps | DuelNavbarProps

export function InGameNavbar(props: InGameNavbarProps) {
  const [surrenderConfirmOpen, setSurrenderConfirmOpen] = useState(false)

  function renderExitConfirmation(onConfirm: () => void, intent: 'surrender' | 'leave') {
    if (!surrenderConfirmOpen) return null
    const isSurrender = intent === 'surrender'
    return createPortal(
      <div className="duel-surrender-backdrop" onClick={(event) => { event.stopPropagation(); setSurrenderConfirmOpen(false) }}>
        <section className="duel-surrender-dialog" role="dialog" aria-modal="true" aria-labelledby="duel-surrender-title" aria-describedby="duel-surrender-description" onClick={(event) => event.stopPropagation()}>
          <p className="duel-surrender-eyebrow">{isSurrender ? 'Abandonar partida' : 'Salir de la partida'}</p>
          <h2 id="duel-surrender-title">{isSurrender ? '¿Deseas rendirte?' : '¿Deseas salir de la partida?'}</h2>
          <p id="duel-surrender-description">Si confirmas, abandonarás la partida y no podrás reanudarla. Esta decisión es irreversible.</p>
          <div className="duel-surrender-actions">
            <button className="duel-surrender-cancel" type="button" autoFocus onClick={() => setSurrenderConfirmOpen(false)}>Seguir jugando</button>
            <button className="duel-surrender-confirm" type="button" onClick={onConfirm}>{isSurrender ? 'Rendirme' : 'Salir de la partida'}</button>
          </div>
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
          <GameSoundToggle />
        </div>
        <span className="duel-title"><AstaSwordManaziaLogo /></span>
        <div className="duel-navbar-account">
          <GuestProfile name={props.profileName} playerIndex={props.playerIndex} />
        </div>
        {renderExitConfirmation(props.onExit, 'surrender')}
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
