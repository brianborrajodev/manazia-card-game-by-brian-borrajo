import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { AstaSwordManaziaLogo } from './AstaSwordManaziaLogo'
import { GuestProfile } from './GuestProfile'
import { readSoundSettings, saveSoundSettings } from '../utils/soundSettings'
import { ArrowBackIcon } from './ArrowBackIcon'
import { WhiteFlagIcon } from './WhiteFlagIcon'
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

function DuelSoundSettings() {
  const [settings, setSettings] = useState(readSoundSettings)

  function toggleSound(kind: 'musicMuted' | 'effectsMuted') {
    const next = { ...settings, [kind]: !settings[kind] }
    saveSoundSettings(next)
    setSettings(next)
  }

  return <>
    {([
      { label: 'Música', kind: 'musicMuted' },
      { label: 'Efectos', kind: 'effectsMuted' },
    ] as const).map(({ label, kind }) => (
      <div className="duel-settings-sound-row" key={kind}>
        <div><strong>{label}</strong><span>{settings[kind] ? 'Silenciado' : 'Activado'}</span></div>
        <button
          type="button"
          className={`settings-mute-button${settings[kind] ? ' is-muted' : ''}`}
          aria-label={`${settings[kind] ? 'Activar' : 'Silenciar'} ${label.toLocaleLowerCase('es')}`}
          aria-pressed={settings[kind]}
          onClick={() => toggleSound(kind)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8">
            <path d="M3 9v6h4l5 4V5L7 9H3Z" />
            {settings[kind] ? <path d="m16 9 5 6m0-6-5 6" /> : <path d="M16 9a5 5 0 0 1 0 6m2.5-9a9 9 0 0 1 0 12" />}
          </svg>
        </button>
      </div>
    ))}
  </>
}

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
          <DuelSoundSettings />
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
    const settingsIcon = (
      <svg className="h-[19px] w-[19px] max-[600px]:h-[16px] max-[600px]:w-[16px]" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Zm0-6v2m0 15v2m9.5-9.5h-2m-15 0h-2m16.22-6.72-1.42 1.42M6.7 17.3l-1.42 1.42m13.44 0-1.42-1.42M6.7 6.7 5.28 5.28" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    )

    return (
      <>
        <header className="duel-header relative z-[2] grid h-[66px] grid-cols-[1fr_auto_1fr] items-center max-[600px]:hidden">
          <div className="duel-exit-controls">
            <button className="duel-exit" type="button" onClick={() => setSurrenderConfirmOpen(true)}><WhiteFlagIcon />Rendirse</button>
            <button className="duel-settings-button" type="button" onClick={() => setSettingsOpen(true)} aria-label="Abrir ajustes" title="Ajustes">
              {settingsIcon}
            </button>
          </div>
          <span className="duel-title"><AstaSwordManaziaLogo /></span>
          <div className="duel-navbar-account">
            <GuestProfile name={props.profileName} playerIndex={props.playerIndex} disableMenu={props.disableProfileMenu} />
          </div>
        </header>
        <nav className="-mx-[10px] hidden w-[calc(100%+20px)] max-[600px]:block" aria-label="Navegación principal">
          <div className="mx-auto grid h-[68px] w-[calc(100%-32px)] max-w-[1312px] grid-cols-[minmax(0,1fr)_38px] items-center box-border">
            <button
              type="button"
              onClick={() => setSurrenderConfirmOpen(true)}
              aria-label="Rendirse"
              className="duel-mobile-surrender pointer-events-auto flex h-[36px] w-max max-w-full cursor-pointer appearance-none box-border items-center justify-self-start overflow-hidden rounded-[3px] border border-[rgb(210_90_90_/_72%)] bg-[linear-gradient(180deg,rgb(140_38_38_/_58%),rgb(45_16_16_/_88%))] px-[13px] text-left font-[Cinzel,Georgia,serif] text-[11px] leading-none tracking-[.04em] text-[#f0c8c8] shadow-[inset_0_1px_rgb(255_231_184_/_9%),0_3px_10px_rgb(0_0_0_/_24%)] transition-[color,border-color,background,transform] duration-[180ms] whitespace-nowrap hover:-translate-y-px hover:border-[#e06b6b] hover:bg-[linear-gradient(180deg,rgb(170_48_48_/_72%),rgb(60_20_20_/_94%))] hover:text-[#ffd6d6] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#e06b6b]"
            ><WhiteFlagIcon /><span style={{ marginRight: '2px' }}>Rendirse</span></button>
            <Link to="/" className="site-navbar-brand pointer-events-auto justify-self-center no-underline" aria-label="Manazia, inicio"><AstaSwordManaziaLogo /></Link>
            <div className="pointer-events-auto flex items-center justify-self-end gap-[6px]">
              <button
                className="inline-grid h-[28px] w-[28px] cursor-pointer place-items-center rounded-[3px] border border-[rgb(120_129_132_/_70%)] bg-[linear-gradient(180deg,rgb(74_82_84_/_88%),rgb(31_36_38_/_96%))] p-0 text-[#d6dcde] transition-[color,background,border-color,transform] duration-[180ms] hover:-translate-y-px hover:border-[#aab4b7] hover:bg-[linear-gradient(180deg,#626d70,#373f41)] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#e5bd73]"
                type="button"
                onClick={() => setSettingsOpen(true)}
                aria-label="Abrir ajustes"
                title="Ajustes"
              >
                {settingsIcon}
              </button>
              <GuestProfile name={props.profileName} playerIndex={props.playerIndex} disableMenu={props.disableProfileMenu} />
            </div>
          </div>
          <div className="relative mx-auto h-px w-[calc(100%-32px)] bg-[linear-gradient(90deg,#67502d,#312b22_22%,#6a5a3a_36%,#f3973d_50%,#6a5a3a_64%,#312b22_78%,#67502d)]" aria-hidden="true">
            <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-[#f49332]" />
          </div>
        </nav>
        {renderSettings()}
        {renderExitConfirmation(props.onSurrender, 'surrender')}
      </>
    )
  }

  return (
    <nav className="fixed max-[600px]:absolute pointer-events-none inset-x-0 top-0 z-[1000] w-full" aria-label="Navegación principal">
      <div className="mx-auto grid h-[78px] w-[calc(100%-64px)] max-w-[1312px] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center box-border max-[600px]:h-[68px] max-[600px]:w-[calc(100%-32px)]">
        <button
          type="button"
          onClick={() => props.isExit ? setSurrenderConfirmOpen(true) : props.onBack()}
          className={`pointer-events-auto flex h-[36px] w-max max-w-[calc((100%-120px)/2)] cursor-pointer appearance-none box-border items-center justify-self-start gap-[7px] overflow-hidden rounded-[3px] border px-[13px] text-left font-[Cinzel,Georgia,serif] text-[11px] leading-none tracking-[.04em] shadow-[inset_0_1px_rgb(255_231_184_/_9%),0_3px_10px_rgb(0_0_0_/_24%)] transition-[color,border-color,background,transform] duration-[180ms] whitespace-nowrap hover:-translate-y-px focus-visible:outline-2 focus-visible:outline-offset-[3px] max-[600px]:h-[32px] max-[600px]:px-[5px] max-[600px]:text-[8px] ${props.isExit ? 'border-[rgb(210_90_90_/_72%)] bg-[linear-gradient(180deg,rgb(140_38_38_/_58%),rgb(45_16_16_/_88%))] text-[#f0c8c8] hover:border-[#e06b6b] hover:bg-[linear-gradient(180deg,rgb(170_48_48_/_72%),rgb(60_20_20_/_94%))] hover:text-[#ffd6d6] focus-visible:outline-[#e06b6b]' : 'border-[rgb(188_150_91_/_66%)] bg-[linear-gradient(180deg,rgb(91_69_37_/_48%),rgb(27_24_20_/_82%))] text-[#e2d1b1] hover:border-[#e0b86f] hover:bg-[linear-gradient(180deg,rgb(126_91_39_/_62%),rgb(43_33_22_/_92%))] hover:text-[#ffe0a0] focus-visible:outline-[#e5bd73]'}`}
        >{props.isExit ? <>Salir de la partida</> : <><ArrowBackIcon /><span className="back-label-full">{props.backLabel}</span><span className="back-label-mobile">Volver</span></>}</button>
        <Link to="/" className="site-navbar-brand pointer-events-auto justify-self-center no-underline" aria-label="Manazia, inicio"><AstaSwordManaziaLogo /></Link>
        <div className="pointer-events-auto justify-self-end flex items-center gap-[14px] max-[600px]:gap-[6px]">
          <span className="opening-phase-label">{(() => {
            const parts = props.phaseLabel.split(' VS ')
            if (parts.length !== 2) return props.phaseLabel
            const left = parts[0].trim()
            const rightRaw = parts[1].trim()
            const right = rightRaw.startsWith('IA') ? 'IA' : (rightRaw.split('—')[0].trim() || rightRaw)
            return <><span className="opening-phase-side">{left}</span><span className="opening-phase-vs">VS</span><span className="opening-phase-side">{right}</span></>
          })()}</span>
          <GuestProfile name={props.profileName} playerIndex={props.playerIndex} />
        </div>
      </div>
      <div className="relative mx-auto h-px w-[calc(100%-64px)] max-w-[1312px] bg-[linear-gradient(90deg,#67502d,#312b22_22%,#6a5a3a_36%,#f3973d_50%,#6a5a3a_64%,#312b22_78%,#67502d)] max-[600px]:w-[calc(100%-32px)]" aria-hidden="true">
        <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-[#f49332]" />
      </div>
      {props.isExit && renderExitConfirmation(props.onBack, 'leave')}
    </nav>
  )
}




