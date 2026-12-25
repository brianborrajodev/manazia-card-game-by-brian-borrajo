import { useNavigate } from 'react-router-dom'
import { CopyrightFooter } from '../components/CopyrightFooter'
import tutorialArtwork from '../assets/images/backgrounds/background-tutorial.jpg'
import tutorialBackgroundVideo from '../assets/videos/backgrounds/background-tutorial.mp4'

export function GuestTutorialChoicePage() {
  const navigate = useNavigate()

  return (
    <main
      className="setup-screen mobile-fixed-entry relative box-border grid min-h-svh place-items-center overflow-hidden bg-cover bg-center py-6"
      style={{ backgroundImage: `url(${tutorialArtwork})` }}
    >
      <video className="guest-tutorial-choice-video" src={tutorialBackgroundVideo} poster={tutorialArtwork} preload="metadata" autoPlay loop muted playsInline aria-hidden="true" tabIndex={-1} />
      <div className="setup-shade" />
      <section className="setup-card guest-entry-card guest-tutorial-choice-card" aria-labelledby="guest-tutorial-choice-title">
        <p className="eyebrow">Partida como invitado</p>
        <h1 id="guest-tutorial-choice-title">¿Es tu primera vez jugando?</h1>
        <p className="intro">Si es tu primera vez, puedes hacer el tutorial antes de preparar tu partida.</p>
        <div className="guest-entry-actions">
          <button className="action-button action-secondary" type="button" onClick={() => navigate('/guest')}>Ya sé jugar</button>
          <button className="action-button action-primary" type="button" onClick={() => navigate('/tutorial', { state: { source: 'guest-entry' } })}>Hacer el tutorial</button>
        </div>
      </section>
      <CopyrightFooter />
    </main>
  )
}
