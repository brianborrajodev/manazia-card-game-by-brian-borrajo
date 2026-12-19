import { Link, useNavigate } from 'react-router-dom'
import { AstaSwordManaziaLogo } from './AstaSwordManaziaLogo'
import { GuestProfile } from './GuestProfile'
import { ArrowBackIcon } from './ArrowBackIcon'

type SiteNavbarProps = {
  backTo: string
  backLabel: string
  fixed?: boolean
  profileName?: string
  playerIndex?: 0 | 1
}

export function SiteNavbar({ backTo, backLabel, fixed = true, profileName = 'Invitado', playerIndex }: SiteNavbarProps) {
  const navigate = useNavigate()

  function goBack() {
    if (window.location.pathname === '/lobby' || window.location.pathname === '/guest' || window.location.pathname === '/guest/start') {
      navigate(backTo)
      return
    }
    const historyIndex = window.history.state?.idx
    if (typeof historyIndex === 'number' && historyIndex > 0) {
      navigate(-1)
      return
    }
    navigate(backTo)
  }

  return (
    <nav className={`${fixed ? 'fixed max-[600px]:absolute' : 'absolute'} pointer-events-none inset-x-0 top-0 z-[1000] w-full`} aria-label="Navegación principal">
      <div className="mx-auto grid h-[78px] w-[calc(100%-64px)] max-w-[1312px] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center box-border max-[600px]:h-[68px] max-[600px]:w-[calc(100%-32px)]">
        <button
          className="pointer-events-auto flex h-[36px] w-max max-w-[calc((100%-120px)/2)] cursor-pointer appearance-none box-border items-center justify-self-start overflow-hidden rounded-[3px] border border-[rgb(188_150_91_/_66%)] bg-[linear-gradient(180deg,rgb(91_69_37_/_48%),rgb(27_24_20_/_82%))] px-[13px] text-left font-[Cinzel,Georgia,serif] text-[11px] leading-none tracking-[.04em] text-[#e2d1b1] shadow-[inset_0_1px_rgb(255_231_184_/_9%),0_3px_10px_rgb(0_0_0_/_24%)] transition-[color,border-color,background,transform] duration-[180ms] whitespace-nowrap hover:-translate-y-px hover:border-[#e0b86f] hover:bg-[linear-gradient(180deg,rgb(126_91_39_/_62%),rgb(43_33_22_/_92%))] hover:text-[#ffe0a0] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#e5bd73] max-[600px]:h-[32px] max-[600px]:px-[5px] max-[600px]:text-[8px]"
          type="button"
          onClick={goBack}
        ><ArrowBackIcon /><span className="back-label-full">{backLabel}</span><span className="back-label-mobile">Volver</span></button>
        <Link className="site-navbar-brand pointer-events-auto justify-self-center no-underline" to="/" aria-label="Manazia, inicio"><AstaSwordManaziaLogo /></Link>
        <GuestProfile name={profileName} playerIndex={playerIndex} />
      </div>
      <div className="relative mx-auto h-px w-[calc(100%-64px)] max-w-[1312px] bg-[linear-gradient(90deg,#67502d,#312b22_43%,#f3973d_50%,#312b22_57%,#67502d)] max-[600px]:w-[calc(100%-32px)]" aria-hidden="true">
        <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-[#f49332]" />
      </div>
    </nav>
  )
}
