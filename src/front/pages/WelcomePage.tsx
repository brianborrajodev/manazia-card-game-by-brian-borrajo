import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import welcomeArtwork from '../assets/images/backgrounds/manazia-login-page.jpg'
import welcomeBackgroundVideo from '../assets/videos/backgrounds/manazia-login-page.mp4'
import { TermsAcceptanceModal } from '../components/TermsAcceptanceModal'
import { PaypalDonationButton } from '../components/PaypalDonationButton'
import { CopyrightFooter } from '../components/CopyrightFooter'
import { acceptTerms, hasAcceptedTerms } from '../utils/termsAcceptance'
import { startGuestSession } from '../utils/guestSession'

export function WelcomePage() {
  const navigate = useNavigate()
  const [accepted, setAccepted] = useState(hasAcceptedTerms)
  const [termsOpen, setTermsOpen] = useState(false)
  const showTermsModal = !accepted || termsOpen

  function handleAccept() {
    acceptTerms()
    setAccepted(true)
    setTermsOpen(false)
  }

  return (
    <>
      <main
        className="welcome-screen mobile-fixed-entry relative grid min-h-svh place-items-center overflow-hidden bg-[#090b0d] bg-cover bg-center text-[#eee8da]"
        style={{ backgroundImage: `url(${welcomeArtwork})` }}
        inert={showTermsModal || undefined}
      >
        <video className="welcome-background-video" src={welcomeBackgroundVideo} poster={welcomeArtwork} preload="metadata" autoPlay muted loop playsInline aria-hidden="true" />
        <div className="welcome-vignette" />
        <section className="welcome-content" aria-labelledby="brand-title">
          <p className="eyebrow">Un juego de cartas y destino</p>
          <h1 id="brand-title">MANAZIA</h1>
          <div className="ornament" aria-hidden="true"><span /></div>
          <p className="tagline">Tu leyenda comienza con una carta.</p>
          <p className="intro">Por ahora, Manazia está disponible solo en modo offline.</p>
          <nav className="welcome-actions" aria-label="Acceso al juego">
            <button
              className="action-button action-primary"
              type="button"
              onClick={() => {
                startGuestSession()
                navigate('/guest/start')
              }}
            >
              Jugar como invitado
            </button>
            <div className="welcome-login-wrapper">
              <Link className="action-button action-secondary" to="/login">Iniciar sesión / Registrarse</Link>
              <div className="welcome-coming-soon" role="note">Próximamente</div>
            </div>
            <PaypalDonationButton className="welcome-donation" />
          </nav>
          <button className="terms-link" type="button" onClick={() => setTermsOpen(true)}>Términos y condiciones</button>
        </section>
        <span className="screen-corner corner-left" aria-hidden="true" />
        <span className="screen-corner corner-right" aria-hidden="true" />
        <CopyrightFooter />
      </main>
      {showTermsModal && <TermsAcceptanceModal onAccept={handleAccept} />}
    </>
  )
}
