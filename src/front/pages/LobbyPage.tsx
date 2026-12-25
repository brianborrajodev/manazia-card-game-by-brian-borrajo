import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { PaypalDonationButton } from '../components/PaypalDonationButton'
import { CopyrightFooter } from '../components/CopyrightFooter'
import modeSelectorBackgroundVideo from '../assets/videos/backgrounds/mode-selector-bg.mp4'
import modeSelectorPoster from '../assets/images/backgrounds/mode-selector-bg.jpg'
import tutorialModeVideo from '../assets/videos/backgrounds/background-tutorial.mp4'
import tutorialModePoster from '../assets/images/backgrounds/background-tutorial.jpg'
import aiModeVideo from '../assets/videos/backgrounds/jugador-vs-ia.mp4'
import aiModePoster from '../assets/images/backgrounds/jugador-vs-ia.jpg'
import localModeVideo from '../assets/videos/backgrounds/jugador-vs-jugador-page.mp4'
import localModePoster from '../assets/images/backgrounds/jugador-vs-jugador-page.jpg'

const MOBILE_FOCUS_MEDIA = '(pointer: coarse), (max-width: 810px)'

function isMobileViewport() {
  return typeof window !== 'undefined' && window.matchMedia(MOBILE_FOCUS_MEDIA).matches
}

export function LobbyPage() {
  const tutorialVideoRef = useRef<HTMLVideoElement>(null)
  const aiVideoRef = useRef<HTMLVideoElement>(null)
  const localVideoRef = useRef<HTMLVideoElement>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const [focusedCard, setFocusedCard] = useState<number | null>(null)
  const [isMobile, setIsMobile] = useState(isMobileViewport)

  useEffect(() => {
    const media = window.matchMedia(MOBILE_FOCUS_MEDIA)
    const onChange = () => {
      setIsMobile(media.matches)
      if (!media.matches) setFocusedCard(null)
    }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    if (!isMobile) return
    const videoRefs = [tutorialVideoRef, aiVideoRef, localVideoRef]
    videoRefs.forEach((ref, index) => {
      const video = ref.current
      if (!video) return
      if (index === focusedCard) {
        void video.play().catch(() => undefined)
      } else {
        video.pause()
        video.currentTime = 0
      }
    })
  }, [focusedCard, isMobile])

  useEffect(() => {
    if (!isMobile) return
    let frame = 0
    const updateClosestCard = () => {
      frame = 0
      const cards = Array.from(gridRef.current?.querySelectorAll<HTMLAnchorElement>('.mode-card') ?? [])
      if (cards.length === 0) return
      const center = window.innerHeight / 2
      let closestIndex = 0
      let closestDistance = Number.POSITIVE_INFINITY
      cards.forEach((card, index) => {
        const rect = card.getBoundingClientRect()
        const distance = Math.abs((rect.top + rect.bottom) / 2 - center)
        if (distance < closestDistance) {
          closestDistance = distance
          closestIndex = index
        }
      })
      setFocusedCard((current) => current === closestIndex ? current : closestIndex)
    }
    const scheduleUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(updateClosestCard)
    }
    updateClosestCard()
    window.addEventListener('scroll', scheduleUpdate, { passive: true })
    window.addEventListener('resize', scheduleUpdate)
    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', scheduleUpdate)
      window.removeEventListener('resize', scheduleUpdate)
    }
  }, [isMobile])

  function playTutorialVideo() {
    void tutorialVideoRef.current?.play().catch(() => undefined)
  }
  function stopTutorialVideo() {
    const video = tutorialVideoRef.current
    video?.pause()
    if (video) video.currentTime = 0
  }
  function playAIModeVideo() {
    void aiVideoRef.current?.play().catch(() => undefined)
  }
  function stopAIModeVideo() {
    const video = aiVideoRef.current
    video?.pause()
    if (video) video.currentTime = 0
  }
  function playLocalModeVideo() {
    void localVideoRef.current?.play().catch(() => undefined)
  }
  function stopLocalModeVideo() {
    const video = localVideoRef.current
    video?.pause()
    if (video) video.currentTime = 0
  }

  return (
    <main className="lobby-screen">
      <video className="lobby-background-video" src={modeSelectorBackgroundVideo} poster={modeSelectorPoster} preload="metadata" autoPlay loop muted playsInline aria-hidden="true" tabIndex={-1} />
      <div className="lobby-shade" />
      <section className="lobby-content" aria-labelledby="lobby-title">
        <h1 id="lobby-title">Elige tu modo</h1>
        <p className="lobby-subtitle">Escoge cómo quieres jugar o aprender a jugar.</p>
        <div className="mode-grid" ref={gridRef}>
          <Link
            className={`mode-card mode-tutorial${isMobile && focusedCard === 0 ? ' is-scroll-focused' : ''}`}
            to="/tutorial"
            aria-label="Abrir tutorial de juego"
            onPointerEnter={isMobile ? undefined : playTutorialVideo}
            onPointerLeave={isMobile ? undefined : stopTutorialVideo}
            onFocus={isMobile ? undefined : playTutorialVideo}
            onBlur={isMobile ? undefined : stopTutorialVideo}
          >
            <div className="mode-art">
              <video ref={tutorialVideoRef} className="mode-art-video" src={tutorialModeVideo} poster={tutorialModePoster} preload="none" loop muted playsInline aria-hidden="true" tabIndex={-1} />
              <span className="mode-number">01</span>
            </div>
            <div className="mode-copy">
              <p className="mode-kicker">Aprende en el campo</p>
              <h2>Tutorial</h2>
              <p>Entra al campo de batalla y aprende a invocar cartas, usar maná y atacar.</p>
              <span className="action-button action-primary">Aprender a jugar</span>
            </div>
          </Link>
          <Link
            className={`mode-card mode-ai${isMobile && focusedCard === 1 ? ' is-scroll-focused' : ''}`}
            to="/ai/difficulty"
            aria-label="Elegir modo Jugador vs IA"
            onPointerEnter={isMobile ? undefined : playAIModeVideo}
            onPointerLeave={isMobile ? undefined : stopAIModeVideo}
            onFocus={isMobile ? undefined : playAIModeVideo}
            onBlur={isMobile ? undefined : stopAIModeVideo}
          >
            <div className="mode-art">
              <video ref={aiVideoRef} className="mode-art-video" src={aiModeVideo} poster={aiModePoster} preload="none" loop muted playsInline aria-hidden="true" tabIndex={-1} />
              <span className="mode-number">02</span>
            </div>
            <div className="mode-copy">
              <p className="mode-kicker">Pon a prueba tu estrategia</p>
              <h2>Jugador vs IA</h2>
              <p>Enfréntate a la inteligencia artificial<br />y elige su nivel de dificultad.</p>
              <span className="action-button action-primary">Jugar modo</span>
            </div>
          </Link>
          <Link
            className={`mode-card mode-local${isMobile && focusedCard === 2 ? ' is-scroll-focused' : ''}`}
            to="/local/setup"
            aria-label="Elegir modo Jugador vs Jugador"
            onPointerEnter={isMobile ? undefined : playLocalModeVideo}
            onPointerLeave={isMobile ? undefined : stopLocalModeVideo}
            onFocus={isMobile ? undefined : playLocalModeVideo}
            onBlur={isMobile ? undefined : stopLocalModeVideo}
          >
            <div className="mode-art">
              <video ref={localVideoRef} className="mode-art-video" src={localModeVideo} poster={localModePoster} preload="none" loop muted playsInline aria-hidden="true" tabIndex={-1} />
              <span className="mode-number">03</span>
            </div>
            <div className="mode-copy">
              <p className="mode-kicker">Comparte el desafío</p>
              <h2>Jugador vs Jugador</h2>
              <p>Dos jugadores, un mismo dispositivo.<br />Construyan sus mazos y jueguen por turnos.</p>
              <span className="action-button action-primary">Jugar modo</span>
            </div>
          </Link>
        </div>
        <footer className="lobby-footer">Domina los elementos. Escribe tu destino.</footer>
        <PaypalDonationButton className="lobby-donation" />
      </section>
      <CopyrightFooter />
    </main>
  )
}




