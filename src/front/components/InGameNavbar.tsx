import { Link } from 'react-router-dom'
import { AstaSwordManaziaLogo } from './AstaSwordManaziaLogo'
import { GuestProfile } from './GuestProfile'

type PreparationNavbarProps = {
  variant: 'preparation'
  phaseLabel: string
  isExit: boolean
  backLabel: string
  onBack: () => void
  profileName?: string
}

type DuelNavbarProps = {
  variant: 'duel'
  onExit: () => void
  profileName?: string
}

type InGameNavbarProps = PreparationNavbarProps | DuelNavbarProps

export function InGameNavbar(props: InGameNavbarProps) {
  if (props.variant === 'duel') {
    return (
      <header className="duel-header relative z-[2] grid h-[66px] grid-cols-[1fr_auto_1fr] items-center">
        <button className="duel-exit" type="button" onClick={props.onExit}><span className="duel-exit-icon" aria-hidden="true">×</span>Salir de la partida</button>
        <span className="duel-title"><AstaSwordManaziaLogo /></span>
        <div className="duel-navbar-account">
          <GuestProfile name={props.profileName} />
        </div>
      </header>
    )
  }

  return (
    <header className="opening-header mx-auto grid h-[76px] w-full max-w-[1320px] grid-cols-[1fr_auto_1fr] items-center">
      <button
        type="button"
        onClick={props.onBack}
        className={`opening-back opening-back-button${props.isExit ? ' opening-exit-button' : ''}`}
      >{props.isExit ? <><span aria-hidden="true">×</span> Salir de la partida</> : <>← {props.backLabel}</>}</button>
      <Link to="/" className="opening-brand"><AstaSwordManaziaLogo /></Link>
      <div className="opening-navbar-account">
        <span className="opening-phase-label">{props.phaseLabel}</span>
        <GuestProfile name={props.profileName} />
      </div>
    </header>
  )
}
