import { useEffect, useReducer } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getCardArtwork } from '../components/cardArtwork'
import '../styles/InitialSelectionPage.css'

type CardKind = 'asta' | 'mimosa' | 'yuno' | 'noelle' | 'yami' | 'vangeance' | 'luck'
export type InitialCard = {
  id: string
  displayId: string
  kind: CardKind
  name: string
  attack: number
  health: number
  mana: number
  ability: string
  armor?: number
  taunt?: boolean
}
export type InitialPlayer = { name: string; deck: InitialCard[]; hand: InitialCard[] }
type Card = InitialCard
type Player = InitialPlayer
type SelectionState = {
  players: [Player, Player]
  currentPlayer: 0 | 1
  phase: 'selection' | 'handoff' | 'complete'
  timer: number
  selectedCardId: string | null
}
type Action =
  | { type: 'SELECT_CARD'; cardId: string }
  | { type: 'CONFIRM' }
  | { type: 'PASS_DEVICE' }
  | { type: 'TICK' }

const CARD_TEMPLATES: Omit<Card, 'id' | 'displayId'>[] = [
  { kind: 'asta', name: 'Asta (Versión niño)', attack: 1, health: 3, mana: 1, ability: 'Inmune a efectos secundarios.' },
  { kind: 'yuno', name: 'Yuno (Versión niño)', attack: 3, health: 3, mana: 2, ability: 'Al entrar, hace 1 de daño a una carta rival.' },
  { kind: 'noelle', name: 'Noelle', attack: 4, health: 3, mana: 4, ability: 'Al entrar, añade 2 de armadura al aliado más cercano.' },
  { kind: 'mimosa', name: 'Mimosa', attack: 1, health: 5, mana: 5, ability: 'Al entrar, cura 3 puntos de vida a todos los aliados.' },
  { kind: 'luck', name: 'Luck Voltia', attack: 5, health: 4, mana: 5, ability: 'Tiene un 30% de probabilidades de hacer fallar el ataque rival contra él.' },
  { kind: 'vangeance', name: 'William Vangeance', attack: 6, health: 9, mana: 8, ability: 'Al entrar, fortalece a todos tus aliados con +3 de ataque.' },
  { kind: 'yami', name: 'Yami Sukehiro', attack: 8, health: 8, mana: 8, ability: 'Sus ataques ignoran la armadura de las unidades rivales.' },
]

function shuffle<T,>(items: T[]): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

function makePlayer(name: string, playerIndex: number, matchId: string): Player {
  const playerTag = playerIndex === 0 ? 'A' : 'B'
  const cardsPerType = Math.floor(30 / CARD_TEMPLATES.length)
  const extraCopies = 30 % CARD_TEMPLATES.length
  const deck = shuffle(CARD_TEMPLATES.flatMap((template, templateIndex) =>
    Array.from({ length: cardsPerType + (templateIndex < extraCopies ? 1 : 0) }, (_, copyIndex) => ({
      ...template,
      id: `${matchId}-${playerTag}-${String(templateIndex * 30 + copyIndex + 1).padStart(3, '0')}`,
      displayId: `${playerTag}-${String(templateIndex * 30 + copyIndex + 1).padStart(3, '0')}`,
    })),
  ))
  return { name, hand: deck.splice(0, 3), deck }
}

function createInitialState(names: [string, string]): SelectionState {
  const matchId = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
  return {
    players: [makePlayer(names[0], 0, matchId), makePlayer(names[1], 1, matchId)],
    currentPlayer: 0,
    phase: 'selection',
    timer: 30,
    selectedCardId: null,
  }
}

function confirmSelection(state: SelectionState): SelectionState {
  const players = [...state.players] as [Player, Player]
  const player = { ...players[state.currentPlayer], hand: [...players[state.currentPlayer].hand], deck: [...players[state.currentPlayer].deck] }

  if (state.selectedCardId) {
    const cardIndex = player.hand.findIndex((card) => card.id === state.selectedCardId)
    if (cardIndex !== -1) {
      const [discarded] = player.hand.splice(cardIndex, 1)
      player.deck = shuffle([...player.deck, discarded])
      const replacement = player.deck.pop()
      if (replacement) player.hand.push(replacement)
    }
  }

  players[state.currentPlayer] = player
  if (state.currentPlayer === 0) {
    return { ...state, players, currentPlayer: 1, phase: 'handoff', timer: 30, selectedCardId: null }
  }
  return { ...state, players, phase: 'complete', selectedCardId: null }
}

function reducer(state: SelectionState, action: Action): SelectionState {
  if (action.type === 'SELECT_CARD' && state.phase === 'selection') {
    return { ...state, selectedCardId: state.selectedCardId === action.cardId ? null : action.cardId }
  }
  if (action.type === 'CONFIRM' && state.phase === 'selection') return confirmSelection(state)
  if (action.type === 'PASS_DEVICE' && state.phase === 'handoff') return { ...state, phase: 'selection', timer: 30 }
  if (action.type === 'TICK' && state.phase === 'selection') {
    if (state.timer > 1) return { ...state, timer: state.timer - 1 }
    return confirmSelection({ ...state, timer: 0 })
  }
  return state
}

function CardView({ card, selected, onSelect }: { card: Card; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      className={`opening-card opening-${card.kind}${selected ? ' opening-selected' : ''}`}
      aria-pressed={selected}
      onClick={onSelect}
    >
      <span className="opening-cost">{card.mana}</span>
      <span className="opening-card-id">{card.displayId}</span>
      <img className="opening-card-artwork" src={getCardArtwork(card.kind)} alt="" />
      <strong className="opening-name">{card.name}</strong>
      <span className="opening-ability">{card.ability}</span>
      <span className="opening-stats"><b>{card.attack}<small>ATQ</small></b><b>{card.health}<small>VIDA</small></b></span>
      <span className="opening-select-label">{selected ? 'Seleccionada para cambiar' : 'Toca para cambiar'}</span>
    </button>
  )
}

export function InitialSelectionPage({ playerNames }: { playerNames: [string, string] }) {
  const [state, dispatch] = useReducer(reducer, playerNames, createInitialState)
  const navigate = useNavigate()

  useEffect(() => {
    if (state.phase !== 'selection') return
    const interval = window.setInterval(() => dispatch({ type: 'TICK' }), 1000)
    return () => window.clearInterval(interval)
  }, [state.phase])

  const current = state.players[state.currentPlayer]

  return (
    <main className="opening-screen">
      <header className="opening-header">
        <Link to="/lobby" className="opening-back">← Volver a modos</Link>
        <Link to="/" className="opening-brand">MANAZIA</Link>
        <span className="opening-phase-label">DUELO LOCAL · 1V1</span>
      </header>

      <section className="hero-lives" aria-label="Vida de los héroes">
        {state.players.map((player, index) => (
          <div className={`hero-status${state.phase !== 'complete' && state.currentPlayer === index ? ' hero-active' : ''}`} key={`hero-${index}`}>
            <span className={`hero-portrait hero-portrait-${index}`} aria-hidden="true">{player.name.slice(0, 1).toUpperCase()}</span>
            <span className="hero-player-name">{player.name}</span>
            <span className="hero-health">30 <small>VIDA</small></span>
          </div>
        ))}
      </section>
      <p className="life-rule">El héroe que llegue a 0 puntos de vida pierde la partida.</p>

      {state.phase === 'selection' && (
        <section className="opening-content">
          <p className="opening-eyebrow">Preparación de la partida · {state.currentPlayer + 1} de 2</p>
          <h1>{current.name}, elige tu mano</h1>
          <p className="opening-instructions">Recibes 3 cartas. Puedes seleccionar <strong>una</strong> para cambiarla por otra aleatoria.</p>
          <div className="opening-timer" aria-live="polite">00:{String(state.timer).padStart(2, '0')}</div>
          <div className="opening-hand">
            {current.hand.map((card) => (
              <CardView
                key={card.id}
                card={card}
                selected={state.selectedCardId === card.id}
                onSelect={() => dispatch({ type: 'SELECT_CARD', cardId: card.id })}
              />
            ))}
          </div>
          <p className="replacement-hint">{state.selectedCardId ? 'La carta seleccionada se cambiará al confirmar.' : 'Si no quieres cambiar ninguna, confirma directamente.'}</p>
          <button className="opening-confirm" type="button" onClick={() => dispatch({ type: 'CONFIRM' })}>Confirmar mano</button>
        </section>
      )}

      {state.phase === 'handoff' && (
        <section className="opening-content handoff-panel">
          <p className="opening-eyebrow">Mano de Jugador A confirmada</p>
          <h1>Turno de {state.players[1].name}</h1>
          <p className="opening-instructions">Pasa el dispositivo al segundo jugador antes de mostrar sus cartas.</p>
          <button className="opening-confirm" type="button" onClick={() => dispatch({ type: 'PASS_DEVICE' })}>Mostrar mano de {state.players[1].name}</button>
        </section>
      )}

      {state.phase === 'complete' && (
        <section className="opening-content selection-complete">
          <p className="opening-eyebrow">Preparación completada</p>
          <h1>Manos listas</h1>
          <p className="opening-instructions">{state.players[0].name} y {state.players[1].name} empiezan con 3 cartas cada uno.</p>
          <div className="opening-life-summary">
            {state.players.map((player, index) => <p key={`life-${index}`}><strong>{player.name}</strong><span>30 <small>VIDA</small></span></p>)}
          </div>
          <p className="life-rule">La partida se pierde al llegar a 0 de vida.</p>
          <div className="starting-mana">
            <span className="starting-mana-gem" aria-hidden="true">1</span>
            <div><strong>Maná inicial: 1/1</strong><small>+1 de maná por turno hasta un máximo de 10/10.</small></div>
            <span className="starting-mana-cap">10/10</span>
          </div>
          <p className="summon-rule"><strong>Invocación:</strong> una carta no puede atacar durante el turno en que entra en juego; podrá atacar desde los turnos siguientes.</p>
          <button
            className="opening-confirm opening-return"
            type="button"
            onClick={() => navigate('/local/game', { state: { players: state.players } })}
          >Empezar partida</button>
        </section>
      )}
    </main>
  )
}
