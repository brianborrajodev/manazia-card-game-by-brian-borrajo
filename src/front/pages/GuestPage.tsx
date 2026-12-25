import { useNavigate } from 'react-router-dom'
import { CopyrightFooter } from '../components/CopyrightFooter'
import guestModalBackgroundVideo from '../assets/videos/backgrounds/background-invitado-modal.mp4'
import guestModalPoster from '../assets/images/backgrounds/background-invitado-modal.jpeg'
import { GUEST_DECKS_STORAGE_KEY } from './InitialSelectionPage'

export function GuestPage() {
  const navigate = useNavigate()
  return (
    <main className="setup-screen mobile-fixed-entry relative box-border grid min-h-svh place-items-center overflow-hidden bg-cover bg-center py-6">
      <video className="guest-modal-background-video" src={guestModalBackgroundVideo} poster={guestModalPoster} preload="metadata" autoPlay loop muted playsInline aria-hidden="true" tabIndex={-1} />
      <div className="setup-shade" />
      <section className="setup-card guest-entry-card">
        <p className="eyebrow">Partida como invitado</p>
        <h1>Tu mazo inicial</h1>
        <p className="intro">Necesitarás un mazo de 10 cartas para jugar. Puedes crearlo ahora o hacerlo más tarde, al entrar en un modo.</p>
        <div className="guest-entry-actions">
          <button className="action-button action-secondary" type="button" onClick={() => { sessionStorage.removeItem(GUEST_DECKS_STORAGE_KEY); navigate('/lobby') }}>Crear después</button>
          <button className="action-button action-primary" type="button" onClick={() => navigate('/guest/deck-builder', { state: { guestDeckOnly: true, guestSlotIndex: 0, guestReturnTo: '/lobby', guestBackTo: '/guest' } })}>Crear ahora</button>
        </div>
        <p className="guest-deck-notice">Como invitado, solo podrás jugar modos locales. Tu mazo estará disponible solo durante esta sesión.</p>
      </section>
      <CopyrightFooter />
    </main>
  )
}
