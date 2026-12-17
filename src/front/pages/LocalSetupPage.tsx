import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import localPvpBackgroundVideo from '../assets/images/backgrounds/jugador-vs-jugador-page.mp4'
import localPvpPoster from '../assets/images/backgrounds/jugador-vs-jugador-page.jpg'
import playerAIcon from '../assets/images/ui/player-a.svg'
import playerBIcon from '../assets/images/ui/player-b.svg'

export function LocalSetupPage() {
  const navigate = useNavigate()
  const [playerA, setPlayerA] = useState('Jugador A')
  const [playerB, setPlayerB] = useState('Jugador B')
  const [error, setError] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nameA = playerA.trim().slice(0, 9)
    const nameB = playerB.trim().slice(0, 9)
    if (!nameA || !nameB) {
      setError('Escribe un nombre para ambos jugadores.')
      return
    }
    navigate('/local/deck-builder', { state: { playerNames: [nameA, nameB] } })
  }

  return (
    <main className="setup-screen relative box-border grid min-h-svh place-items-center overflow-hidden bg-cover bg-center py-6">
      <video className="setup-background-video" src={localPvpBackgroundVideo} poster={localPvpPoster} preload="metadata" autoPlay loop muted playsInline aria-hidden="true" tabIndex={-1} />
      <div className="setup-shade" />
      <section className="setup-card">
        <p className="eyebrow">Duelo local · 1 contra 1</p>
        <h1>Prepara el duelo</h1>
        <p className="intro">Define los nombres de los dos participantes.</p>
        <form className="player-form" onSubmit={handleSubmit}>
          <label className="setup-player-label" htmlFor="player-a"><img src={playerAIcon} alt="" />Jugador A</label>
          <input id="player-a" name="playerA" value={playerA} onChange={(event) => { setPlayerA(event.target.value); setError('') }} placeholder="Nombre del jugador A" maxLength={9} required />
          <label className="setup-player-label" htmlFor="player-b"><img src={playerBIcon} alt="" />Jugador B</label>
          <input id="player-b" name="playerB" value={playerB} onChange={(event) => { setPlayerB(event.target.value); setError('') }} placeholder="Nombre del jugador B" maxLength={9} required />
          <button className="action-button action-primary" type="submit">Continuar</button>
        </form>
        {error && <p className="setup-error" role="alert">{error}</p>}
      </section>
    </main>
  )
}
