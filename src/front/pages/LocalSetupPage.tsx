import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import localPvpBackground from '../assets/images/backgrounds/jugador-vs-jugador-page.jpg'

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
    <main className="setup-screen relative box-border grid min-h-svh place-items-center bg-cover bg-center py-6" style={{ backgroundImage: `url(${localPvpBackground})` }}>
      <div className="setup-shade" />
      <section className="setup-card">
        <p className="eyebrow">Duelo local · 1 contra 1</p>
        <h1>Prepara el duelo</h1>
        <p className="intro">Define los nombres de los dos participantes.</p>
        <form className="player-form" onSubmit={handleSubmit}>
          <label htmlFor="player-a">Jugador A</label>
          <input id="player-a" name="playerA" value={playerA} onChange={(event) => { setPlayerA(event.target.value); setError('') }} placeholder="Nombre del jugador A" maxLength={9} required />
          <label htmlFor="player-b">Jugador B</label>
          <input id="player-b" name="playerB" value={playerB} onChange={(event) => { setPlayerB(event.target.value); setError('') }} placeholder="Nombre del jugador B" maxLength={9} required />
          <button className="action-button action-primary" type="submit">Continuar</button>
        </form>
        {error && <p className="setup-error" role="alert">{error}</p>}
      </section>
    </main>
  )
}
