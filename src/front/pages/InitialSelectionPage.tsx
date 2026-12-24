import { Fragment, useContext, useEffect, useReducer, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { InGameNavbar } from '../components/InGameNavbar'
import { AttackFistIcon, HealthHeartIcon, ManaFlameIcon } from '../components/CardStatIcons'
import { NavbarProfileContext } from '../components/NavbarProfileContext'
import { getCardArtwork } from '../utils/cardArtwork'
import { shuffle } from '../utils/shuffle'
import type { AIDifficulty } from '../types/AIDifficulty'
import '../styles/InitialSelectionPage.css'

type CardKind = 'asta' | 'mimosa' | 'yuno' | 'noelle' | 'noelle-valkyrie' | 'yuno-boreas' | 'yami' | 'vangeance' | 'luck' | 'magna' | 'charmy' | 'finral' | 'gauche' | 'gordon' | 'grey' | 'henry' | 'nacht' | 'secre' | 'vanessa' | 'zora' | 'asta-adult' | 'asta-devil-union' | 'yuno-adult' | 'charlotte' | 'dante-base' | 'dante-100' | 'dorothy' | 'fana' | 'mars' | 'fuegoleon' | 'jack' | 'julius' | 'kaiser' | 'klaus' | 'langris' | 'licht' | 'lilith-naamah' | 'megicula' | 'nozel' | 'patry' | 'rhya' | 'rill' | 'vanica-base' | 'vanica-100' | 'vetto' | 'zagred' | 'zenon-base' | 'zenon-100' | 'rill-decoy' | 'mereoleona' | 'sekke' | 'ursula' | 'lucifero'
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
  poisonTurns?: number
  rootedTurns?: number
  burnTurns?: number
  frozenTurns?: number
  langrisBoostTurns?: number
  jackBonusAvailable?: boolean
  maxAttacksPerTurn?: number
  attacksUsed?: number
  immuneTurns?: number
  cursedByUrsulaId?: string
  marsFanaBonusApplied?: boolean
  fanaMarsBonusApplied?: boolean
  silenced?: boolean
  reviveAvailable?: boolean
  revived?: boolean
  banishedTurns?: number
  zoraWard?: boolean
  chainedTargetId?: string
}
export type InitialPlayer = { name: string; deck: InitialCard[]; hand: InitialCard[] }
type Card = InitialCard
type Player = InitialPlayer
type SelectionState = {
  players: [Player, Player]
  currentPlayer: 0 | 1
  phase: 'deck-selection' | 'deck-handoff' | 'selection' | 'handoff' | 'mulligan-handoff' | 'complete'
  timer: number
  selectedCardId: string | null
  selectedDeckIds: string[]
  aiDifficulty?: AIDifficulty
  guestDeckOnly?: boolean
  guestReturnTo?: string
  guestBackTo?: string
  guestSlotIndex?: number
  guestDifficulty?: AIDifficulty
  pvpDeckBuilderOnly?: boolean
  pvpEditPlayerIndex?: 0 | 1
  quickStartAI?: boolean
}
type Action =
  | { type: 'SELECT_DECK_CARD'; cardId: string }
  | { type: 'RANDOMIZE_DECK' }
  | { type: 'CONFIRM_DECK' }
  | { type: 'PASS_DECK_DEVICE' }
  | { type: 'SELECT_CARD'; cardId: string }
  | { type: 'CONFIRM' }
  | { type: 'PASS_DEVICE' }
  | { type: 'PASS_MULLIGAN_DEVICE' }
  | { type: 'TICK' }

export const GUEST_DECKS_STORAGE_KEY = 'manazia-guest-decks'

const CARD_TEMPLATES: Omit<Card, 'id' | 'displayId'>[] = [
  { kind: 'asta', name: 'Asta (Versión niño)', attack: 1, health: 3, mana: 1, ability: 'Inmune a efectos secundarios.' },
  { kind: 'yuno', name: 'Yuno (Versión niño)', attack: 3, health: 2, mana: 2, ability: 'Al entrar, hace 1 de daño a una carta rival.' },
  { kind: 'sekke', name: 'Sekke Bronzazza', attack: 1, health: 2, mana: 2, armor: 1, ability: 'Tiene 1 de armadura.' },
  { kind: 'grey', name: 'Grey', attack: 1, health: 2, mana: 3, ability: 'Al entrar, silencia a un enemigo aleatorio y anula su pasiva.' },
  { kind: 'gordon', name: 'Gordon Agrippa', attack: 2, health: 4, mana: 4, ability: 'Al entrar, envenena a un enemigo aleatorio durante 2 turnos: pierde 1 de vida al inicio de cada turno.' },
  { kind: 'gauche', name: 'Gauche Adlai', attack: 2, health: 4, mana: 4, ability: 'Al entrar, clona al aliado más cercano.' },
  { kind: 'finral', name: 'Finral Roulacase', attack: 1, health: 4, mana: 4, ability: 'Al entrar, destierra a un rival seleccionado durante 2 turnos.' },
  { kind: 'fana', name: 'Fana', attack: 3, health: 2, mana: 4, ability: 'Si Mars está en tu campo, Fana obtiene +2 de ataque y +2 de vida.' },
  { kind: 'mars', name: 'Mars', attack: 3, health: 4, mana: 4, ability: 'Si Fana está en tu campo, obtiene +3 de ataque y +3 de vida al entrar.' },
  { kind: 'klaus', name: 'Klaus Lunettes', attack: 2, health: 3, mana: 4, armor: 2, taunt: true, ability: 'Al entrar, obtiene 2 de armadura y Provocar.' },
  { kind: 'henry', name: 'Henry Legolant', attack: 1, health: 1, mana: 4, ability: 'Al entrar, reduce a un enemigo aleatorio a 1 de ataque y 1 de vida.' },
  { kind: 'noelle', name: 'Noelle', attack: 4, health: 3, mana: 4, ability: 'Al entrar, añade 2 de armadura al aliado más cercano.' },
  { kind: 'secre', name: 'Secre Swallowtail', attack: 3, health: 3, mana: 4, ability: 'Al entrar, otorga +2 de ataque y +1 de vida a un aliado aleatorio.' },
  { kind: 'vanessa', name: 'Vanessa Enoteca', attack: 2, health: 3, mana: 4, ability: 'Al entrar, concede una resurrección a un aliado aleatorio.' },
  { kind: 'zora', name: 'Zora Ideale', attack: 3, health: 3, mana: 4, ability: 'El primer ataque que recibe es anulado.' },
  { kind: 'mimosa', name: 'Mimosa', attack: 1, health: 5, mana: 5, ability: 'Al entrar, cura 3 puntos de vida a todos los aliados.' },
  { kind: 'luck', name: 'Luck Voltia', attack: 5, health: 4, mana: 5, ability: 'Tiene un 30% de probabilidades de hacer fallar el ataque rival contra él.' },
  { kind: 'asta-adult', name: 'Asta', attack: 5, health: 5, mana: 5, ability: 'Inmune a efectos secundarios.' },
  { kind: 'magna', name: 'Magna Swing', attack: 1, health: 1, mana: 5, ability: 'Al entrar, elige un rival: se enlaza con una cadena azul y copia su ataque y vida.' },
  { kind: 'yuno-adult', name: 'Yuno', attack: 6, health: 4, mana: 5, ability: 'Al entrar, hace 2 de daño a un rival seleccionado.' },
  { kind: 'langris', name: 'Langris Vaude', attack: 4, health: 4, mana: 5, ability: 'Al comienzo de sus próximos 3 turnos, obtiene +1 de ataque.' },
  { kind: 'rhya', name: 'Rhya', attack: 3, health: 4, mana: 5, ability: 'Al entrar, copia el ataque del aliado más fuerte.' },
  { kind: 'ursula', name: 'Ursula', attack: 3, health: 2, mana: 5, ability: 'Al entrar, maldice a un enemigo aleatorio: pierde 1 de vida al inicio de cada turno mientras Ursula siga viva.' },
  { kind: 'vetto', name: 'Vetto', attack: 4, health: 6, mana: 5, taunt: true, ability: 'Provocar: los enemigos deben atacarlo primero.' },
  { kind: 'charmy', name: 'Charmy Pappitson', attack: 5, health: 4, mana: 6, ability: 'Al entrar, otorga +1 de ataque a todos tus aliados.' },
  { kind: 'nacht', name: 'Nacht Faust', attack: 5, health: 4, mana: 6, ability: 'La unidad que lo mate también muere.' },
  { kind: 'vanica-base', name: 'Vanica (Base)', attack: 4, health: 4, mana: 6, ability: 'Al atacar a un enemigo, absorbe 1 de vida.' },
  { kind: 'charlotte', name: 'Charlotte Roselei', attack: 3, health: 6, mana: 7, ability: 'Enraíza a 2 enemigos aleatorios durante 2 turnos; no podrán atacar.' },
  { kind: 'dante-base', name: 'Dante (Base)', attack: 2, health: 9, mana: 7, taunt: true, ability: 'Provocar: los enemigos deben atacarlo primero.' },
  { kind: 'dorothy', name: 'Dorothy Unsworth', attack: 1, health: 5, mana: 7, ability: 'Destruye a un enemigo aleatorio al entrar.' },
  { kind: 'fuegoleon', name: 'Fuegoleon Vermillion', attack: 7, health: 4, mana: 7, ability: 'Quema a un enemigo aleatorio durante 3 turnos; pierde 1 de vida al inicio de cada turno.' },
  { kind: 'jack', name: 'Jack the Ripper', attack: 8, health: 4, mana: 7, ability: 'En su primer turno listo para atacar, puede atacar 2 veces.' },
  { kind: 'mereoleona', name: 'Mereoleona Vermillion', attack: 5, health: 5, mana: 7, ability: 'Al comienzo de cada turno, obtiene +1 de ataque hasta un máximo de 10.' },
  { kind: 'kaiser', name: 'Kaiser Granvorka', attack: 3, health: 10, mana: 7, taunt: true, ability: 'Provocar: los enemigos deben atacarlo primero.' },
  { kind: 'nozel', name: 'Nozel Silva', attack: 5, health: 7, mana: 7, armor: 3, ability: 'Al entrar, obtiene 3 de armadura.' },
  { kind: 'patry', name: 'Patry', attack: 7, health: 5, mana: 7, ability: 'Tiene un 10% de probabilidades de esquivar los ataques recibidos.' },
  { kind: 'rill', name: 'Rill Boismortier', attack: 7, health: 4, mana: 7, ability: 'Al entrar, crea 2 señuelos con Provocar, 1 de vida y 0 de ataque.' },
  { kind: 'zenon-base', name: 'Zenon (Base)', attack: 5, health: 7, mana: 7, armor: 2, ability: 'Al entrar, obtiene 2 de armadura.' },
  { kind: 'vanica-100', name: 'Vanica (100%)', attack: 6, health: 5, mana: 8, ability: 'Al atacar a un enemigo, absorbe 2 de vida.' },
  { kind: 'vangeance', name: 'William Vangeance', attack: 6, health: 9, mana: 8, ability: 'Al entrar, fortalece a todos tus aliados con +3 de ataque.' },
  { kind: 'yami', name: 'Yami Sukehiro', attack: 8, health: 8, mana: 8, ability: 'Sus ataques ignoran la armadura de las unidades rivales.' },
  { kind: 'zagred', name: 'Zagred', attack: 5, health: 6, mana: 8, ability: 'Es inmune durante su primer turno en el campo.' },
  { kind: 'licht', name: 'Licht', attack: 7, health: 8, mana: 9, ability: 'Cuando un enemigo lo daña, recibe 2 de daño de Licht.' },
  { kind: 'noelle-valkyrie', name: 'Noelle (Valkiria)', attack: 6, health: 4, mana: 9, ability: 'Al entrar, otorga 3 de armadura a todos tus aliados.' },
  { kind: 'zenon-100', name: 'Zenon (100%)', attack: 6, health: 8, mana: 10, armor: 4, ability: 'Al entrar, obtiene 4 de armadura.' },
  { kind: 'yuno-boreas', name: 'Yuno (Espíritu de Boreas)', attack: 7, health: 7, mana: 10, ability: 'Al entrar, hace 2 de daño a un enemigo aleatorio. Tiene un 10% de probabilidades de esquivar ataques recibidos.' },
  { kind: 'dante-100', name: 'Dante (100%)', attack: 4, health: 10, mana: 11, taunt: true, ability: 'Resta 2 de ataque y 2 de vida a 2 enemigos aleatorios. Provocar: los enemigos deben atacarlo primero.' },
  { kind: 'julius', name: 'Julius Novachrono', attack: 5, health: 10, mana: 11, ability: 'Congela a todos los enemigos durante 1 turno; no podrán atacar.' },
  { kind: 'asta-devil-union', name: 'Asta (Unión Demoníaca)', attack: 6, health: 8, mana: 11, ability: 'Ignora efectos secundarios. Al entrar, golpea a 2 enemigos aleatorios.' },
  { kind: 'lilith-naamah', name: 'Lilith y Naamah', attack: 5, health: 9, mana: 11, ability: 'Al entrar, se duplica e invoca una segunda copia.' },
  { kind: 'megicula', name: 'Megicula', attack: 4, health: 10, mana: 11, ability: 'Al atacar a un enemigo, hace 1 de daño a sus aliados adyacentes.' },
  { kind: 'lucifero', name: 'Lucifero', attack: 6, health: 12, mana: 12, ability: 'Inmune a efectos secundarios. Al entrar, reduce en 2 el ataque y la vida de todos los enemigos.' },
]

// eslint-disable-next-line react-refresh/only-export-components
export function createDeveloperTestCardCollection(): InitialCard[] {
  return CARD_TEMPLATES.map((template, index) => ({
    ...template,
    id: `developer-test-card-${index + 1}`,
    displayId: `TEST-${String(index + 1).padStart(2, '0')}`,
  }))
}

function makePlayer(name: string, playerIndex: number, matchId: string): Player {
  const playerTag = playerIndex === 0 ? 'A' : 'B'
  const collection = CARD_TEMPLATES.map((template, index) => ({
    ...template,
    id: `${matchId}-${playerTag}-${String(index + 1).padStart(2, '0')}`,
    displayId: `${playerTag}-${String(index + 1).padStart(2, '0')}`,
  }))
  return { name, hand: [], deck: collection }
}

// eslint-disable-next-line react-refresh/only-export-components
export function createDeveloperTestPlayers(): [InitialPlayer, InitialPlayer] {
  return [
    { name: 'Jugador inferior', deck: [], hand: [] },
    { name: 'Jugador superior', deck: [], hand: [] },
  ]
}

function createInitialState({ names, aiDifficulty, playerDeck, playerDecks, guestDeckOnly, pvpDeckBuilderOnly, pvpEditPlayerIndex, quickStartAI, initialDeck, guestReturnTo, guestBackTo, guestSlotIndex, guestDifficulty }: {
  names: [string, string]
  aiDifficulty?: AIDifficulty
  playerDeck?: InitialCard[]
  playerDecks?: [InitialCard[], InitialCard[]]
  guestDeckOnly?: boolean
  pvpDeckBuilderOnly?: boolean
  pvpEditPlayerIndex?: 0 | 1
  quickStartAI?: boolean
  initialDeck?: InitialCard[]
  guestReturnTo?: string
  guestBackTo?: string
  guestSlotIndex?: number
  guestDifficulty?: AIDifficulty
}): SelectionState {
  const matchId = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
  const players: [Player, Player] = [makePlayer(names[0], 0, matchId), makePlayer(names[1], 1, matchId)]
  if (pvpDeckBuilderOnly && pvpEditPlayerIndex !== undefined && playerDecks?.[0]?.length === 10 && playerDecks[1]?.length === 10) {
    const selectedKinds = playerDecks[pvpEditPlayerIndex].map((card) => card.kind)
    const otherIndex: 0 | 1 = pvpEditPlayerIndex === 0 ? 1 : 0
    players[otherIndex] = { ...players[otherIndex], deck: shuffle([...playerDecks[otherIndex]]) }
    return {
      players, currentPlayer: pvpEditPlayerIndex, phase: 'deck-selection', timer: 30,
      selectedCardId: null,
      selectedDeckIds: players[pvpEditPlayerIndex].deck.filter((card) => selectedKinds.includes(card.kind)).map((card) => card.id).slice(0, 10),
      pvpDeckBuilderOnly, pvpEditPlayerIndex,
    }
  }
  if (playerDecks?.[0]?.length === 10 && playerDecks[1]?.length === 10) {
    for (const index of [0, 1] as const) {
      players[index].deck = shuffle([...playerDecks[index]])
      players[index].hand = players[index].deck.splice(-3)
    }
    return { players, currentPlayer: 0, phase: 'handoff', timer: 30, selectedCardId: null, selectedDeckIds: [] }
  }
  if (initialDeck?.length) {
    const selectedKinds = initialDeck.map((card) => card.kind)
    return {
      players, currentPlayer: 0, phase: 'deck-selection', timer: 30, selectedCardId: null,
      selectedDeckIds: players[0].deck.filter((card) => selectedKinds.includes(card.kind)).map((card) => card.id).slice(0, 10),
      guestDeckOnly, pvpDeckBuilderOnly, guestReturnTo, guestBackTo, guestSlotIndex, aiDifficulty: guestDifficulty,
    }
  }
  if (playerDeck?.length === 10) {
    players[0].deck = shuffle([...playerDeck])
    players[0].hand = players[0].deck.splice(-3)
    if (aiDifficulty) {
      const aiId = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
      players[1] = makePlayer(names[1], 1, `${aiId}-AI`)
      players[1].deck = shuffle(players[1].deck).slice(0, 10)
      players[1].hand = players[1].deck.splice(-3)
       return { players, currentPlayer: 0, phase: 'selection', timer: 30, selectedCardId: null, selectedDeckIds: [], aiDifficulty, quickStartAI }
    }
    return { players, currentPlayer: 1, phase: 'deck-handoff', timer: 30, selectedCardId: null, selectedDeckIds: [] }
  }
  return {
    players,
    currentPlayer: 0,
    phase: 'deck-selection',
    timer: 30,
    selectedCardId: null,
    selectedDeckIds: [],
    guestDeckOnly,
    pvpDeckBuilderOnly,
    quickStartAI,
    guestReturnTo,
    guestBackTo,
    guestSlotIndex,
    aiDifficulty: guestDifficulty ?? aiDifficulty,
  }
}

function confirmDeck(state: SelectionState): SelectionState {
  if (state.selectedDeckIds.length !== 10) return state
  const players = [...state.players] as [Player, Player]
  const player: Player = { ...players[state.currentPlayer], deck: [...players[state.currentPlayer].deck], hand: [] }
  player.deck = shuffle(player.deck.filter((card) => state.selectedDeckIds.includes(card.id)))
  if (!state.guestDeckOnly && !state.pvpDeckBuilderOnly) player.hand = player.deck.splice(-3)
  players[state.currentPlayer] = player
  if (state.guestDeckOnly && state.currentPlayer === 0) {
    return { ...state, players, phase: 'complete', selectedDeckIds: [], selectedCardId: null }
  }
  if (state.pvpDeckBuilderOnly) {
    if (state.pvpEditPlayerIndex !== undefined) {
      return { ...state, players, phase: 'complete', selectedDeckIds: [], selectedCardId: null }
    }
    return state.currentPlayer === 0
      ? { ...state, players, currentPlayer: 1, phase: 'deck-handoff', selectedDeckIds: [], selectedCardId: null }
      : { ...state, players, phase: 'complete', selectedDeckIds: [], selectedCardId: null }
  }
  if (state.aiDifficulty && state.currentPlayer === 0) {
    const aiMatchId = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
    const ai = makePlayer(state.players[1].name, 1, `${aiMatchId}-AI`)
    ai.deck = shuffle(ai.deck).slice(0, 10)
    ai.hand = ai.deck.splice(-3)
    players[1] = ai
    return { ...state, players, currentPlayer: 0, phase: 'selection', timer: 30, selectedDeckIds: [], selectedCardId: null }
  }
  if (state.currentPlayer === 0) {
    return { ...state, players, currentPlayer: 1, phase: 'deck-handoff', selectedDeckIds: [], selectedCardId: null }
  }
    return { ...state, players, currentPlayer: 0, phase: 'handoff', timer: 30, selectedDeckIds: [], selectedCardId: null }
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
  if (state.aiDifficulty) return { ...state, players, phase: 'complete', selectedCardId: null }
  if (state.currentPlayer === 0) {
    return { ...state, players, currentPlayer: 1, phase: 'mulligan-handoff', timer: 30, selectedCardId: null }
  }
  return { ...state, players, phase: 'complete', selectedCardId: null }
}

function reducer(state: SelectionState, action: Action): SelectionState {
  if (action.type === 'SELECT_DECK_CARD' && state.phase === 'deck-selection') {
    const selected = state.selectedDeckIds.includes(action.cardId)
      ? state.selectedDeckIds.filter((id) => id !== action.cardId)
      : state.selectedDeckIds.length < 10 ? [...state.selectedDeckIds, action.cardId] : state.selectedDeckIds
    return { ...state, selectedDeckIds: selected }
  }
  if (action.type === 'RANDOMIZE_DECK' && state.phase === 'deck-selection') {
    const player = state.players[state.currentPlayer]
    return { ...state, selectedDeckIds: shuffle(player.deck).slice(0, 10).map((card) => card.id) }
  }
  if (action.type === 'CONFIRM_DECK' && state.phase === 'deck-selection') return confirmDeck(state)
  if (action.type === 'PASS_DECK_DEVICE' && state.phase === 'deck-handoff') return { ...state, phase: 'deck-selection' }
  if (action.type === 'SELECT_CARD' && state.phase === 'selection') {
    return { ...state, selectedCardId: state.selectedCardId === action.cardId ? null : action.cardId }
  }
  if (action.type === 'CONFIRM' && state.phase === 'selection') return confirmSelection(state)
  if (action.type === 'PASS_DEVICE' && state.phase === 'handoff') return { ...state, phase: 'selection', currentPlayer: 0, timer: 30 }
  if (action.type === 'PASS_MULLIGAN_DEVICE' && state.phase === 'mulligan-handoff') return { ...state, phase: 'selection', timer: 30 }
  if (action.type === 'TICK' && state.phase === 'selection') {
    if (state.timer > 1) return { ...state, timer: state.timer - 1 }
    return confirmSelection({ ...state, timer: 0 })
  }
  return state
}

function CardView({ card, selected, onSelect, deckMode = false, onPreview, revealHand = false }: { card: Card; selected: boolean; onSelect: () => void; deckMode?: boolean; onPreview?: () => void; revealHand?: boolean }) {
  const cardContents = <>
      <span className="opening-cost" aria-label={`${card.mana} de maná`}><ManaFlameIcon /><strong>{card.mana}</strong></span>
      <span className="opening-card-id">{card.displayId}</span>
      <img className="opening-card-artwork" src={getCardArtwork(card.kind)} alt="" />
      <strong className={`opening-name${deckMode && card.name.length > 20 ? ' opening-name-compact' : ''}${deckMode && card.name.length > 27 ? ' opening-name-condensed' : ''}`}>{card.name}</strong>
      <span className="opening-stats"><b className="opening-attack-stat"><AttackFistIcon /><strong>{card.attack}</strong></b><b className="opening-health-stat"><HealthHeartIcon /><strong>{card.health}</strong></b></span>
      <span className="opening-select-label">{deckMode ? (selected ? 'En tu mazo' : 'Añadir al mazo') : (selected ? 'Seleccionada para cambiar' : 'Toca para cambiar')}</span>
  </>
  return deckMode ? (
    <article className={`opening-card opening-${card.kind}${selected ? ' opening-selected' : ''} deck-card-actionable`}>
      {cardContents}
      <div className="deck-card-actions">
        <button type="button" aria-label={`Ver detalles de ${card.name}`} onClick={onPreview}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.3"/><path d="m15.5 15.5 5 5M8.2 10.8h5.2M10.8 8.2v5.2"/></svg>
          <span>Ver detalles</span>
        </button>
        <button
          className={selected ? 'deck-card-remove-action' : 'deck-card-add-action'}
          type="button"
          aria-label={`${selected ? 'Quitar' : 'Añadir'} ${card.name} ${selected ? 'del' : 'al'} mazo`}
          onClick={(event) => {
            onSelect()
            event.currentTarget.blur()
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={selected ? 'M5 12h14' : 'M12 5v14M5 12h14'}/></svg>
          <span>{selected ? 'Quitar del mazo' : 'Añadir al mazo'}</span>
        </button>
      </div>
    </article>
  ) : (
    <button type="button" className={`opening-card opening-${card.kind}${selected ? ' opening-selected' : ''}${revealHand ? ' hand-reveal-card' : ''}`} aria-pressed={selected} onClick={onSelect}>
      {cardContents}
      {revealHand && <span className="hand-reveal-back" aria-hidden="true"><span className="handoff-card-back-emblem">M</span></span>}
    </button>
  )
}

export function InitialSelectionPage({ playerNames, aiDifficulty, playerDeck, playerDecks, guestDeckOnly, pvpDeckBuilderOnly, pvpEditPlayerIndex, quickStartAI, initialDeck, guestReturnTo, guestBackTo, guestSlotIndex, guestDifficulty }: {
  playerNames: [string, string]
  aiDifficulty?: AIDifficulty
  playerDeck?: InitialCard[]
  playerDecks?: [InitialCard[], InitialCard[]]
  guestDeckOnly?: boolean
  pvpDeckBuilderOnly?: boolean
  pvpEditPlayerIndex?: 0 | 1
  quickStartAI?: boolean
  initialDeck?: InitialCard[]
  guestReturnTo?: string
  guestBackTo?: string
  guestSlotIndex?: number
  guestDifficulty?: AIDifficulty
}) {
  const { setName: setNavbarProfileName } = useContext(NavbarProfileContext)
  const [state, dispatch] = useReducer(reducer, { names: playerNames, aiDifficulty, playerDeck, playerDecks, guestDeckOnly, pvpDeckBuilderOnly, pvpEditPlayerIndex, quickStartAI, initialDeck, guestReturnTo, guestBackTo, guestSlotIndex, guestDifficulty }, createInitialState)
  const currentNavbarPlayerName = state.players[state.currentPlayer].name
  useEffect(() => {
    if (pvpDeckBuilderOnly) setNavbarProfileName(currentNavbarPlayerName)
  }, [currentNavbarPlayerName, pvpDeckBuilderOnly, setNavbarProfileName])
  const [collectionSort, setCollectionSort] = useState<'asc' | 'desc'>('asc')
  const [collectionSearch, setCollectionSearch] = useState('')
  const [previewCard, setPreviewCard] = useState<Card | null>(null)
  const navigate = useNavigate()
  const hasNavigatedToAIDeckConfirmation = useRef(false)
  const hasNavigatedToLocalDeckConfirmation = useRef(false)

  useEffect(() => {
    if (state.phase !== 'selection') return
    const interval = window.setInterval(() => dispatch({ type: 'TICK' }), 1000)
    return () => window.clearInterval(interval)
  }, [state.phase])

  useEffect(() => {
    if (hasNavigatedToLocalDeckConfirmation.current || state.phase !== 'complete' || !state.pvpDeckBuilderOnly) return
    hasNavigatedToLocalDeckConfirmation.current = true
    navigate('/local/pvp/deck-confirmed', {
      state: {
        playerNames: [state.players[0].name, state.players[1].name],
        playerDecks: [state.players[0].deck, state.players[1].deck],
      },
    })
  }, [navigate, state.phase, state.players, state.pvpDeckBuilderOnly])

  useEffect(() => {
    if (hasNavigatedToAIDeckConfirmation.current || state.phase !== 'complete' || !state.guestDeckOnly || state.guestReturnTo !== '/local/ai/deck-confirmed' || !state.aiDifficulty) return
    hasNavigatedToAIDeckConfirmation.current = true
    const deck = state.players[0].deck
    try {
      const decks = JSON.parse(sessionStorage.getItem(GUEST_DECKS_STORAGE_KEY) ?? '[]') as Array<InitialCard[] | null>
      decks[state.guestSlotIndex ?? 0] = deck
      sessionStorage.setItem(GUEST_DECKS_STORAGE_KEY, JSON.stringify(decks))
    } catch {
      const decks: Array<InitialCard[] | null> = []
      decks[state.guestSlotIndex ?? 0] = deck
      sessionStorage.setItem(GUEST_DECKS_STORAGE_KEY, JSON.stringify(decks))
    }
    navigate('/local/ai/deck-confirmed', { state: { difficulty: state.aiDifficulty, playerDeck: deck } })
  }, [navigate, state.aiDifficulty, state.guestDeckOnly, state.guestReturnTo, state.guestSlotIndex, state.phase, state.players])

  useEffect(() => {
    if (!state.quickStartAI || state.phase !== 'complete' || !state.aiDifficulty) return
    navigate('/local/game', { state: { players: state.players, aiDifficulty: state.aiDifficulty } })
  }, [navigate, state.aiDifficulty, state.phase, state.players, state.quickStartAI])

  const current = state.players[state.currentPlayer]
  const sortedCollection = [...current.deck]
    .filter((card) => card.name.toLocaleLowerCase('es').includes(collectionSearch.trim().toLocaleLowerCase('es')))
    .sort((left, right) => collectionSort === 'asc'
      ? left.mana - right.mana || left.name.localeCompare(right.name, 'es')
      : right.mana - left.mana || left.name.localeCompare(right.name, 'es'))
  const showOnlyCurrentPlayer = !state.aiDifficulty && ['selection', 'handoff', 'mulligan-handoff'].includes(state.phase)
  const usesGlobalNavbar = guestDeckOnly || pvpDeckBuilderOnly
  const isLocalSelection = !usesGlobalNavbar
  const showExitButton = state.phase === 'selection' || state.phase === 'complete' || (!state.aiDifficulty && ['handoff', 'mulligan-handoff'].includes(state.phase))
  function goBack() {
    navigate(guestDeckOnly ? state.guestBackTo ?? '/lobby' : pvpDeckBuilderOnly ? '/local/setup' : aiDifficulty ? '/ai/difficulty' : '/local/setup')
  }
  return (
    <main className={`opening-screen${usesGlobalNavbar || isLocalSelection ? ' has-global-navbar' : ''}${isLocalSelection ? ' local-selection-screen' : ''}${['selection', 'handoff', 'mulligan-handoff'].includes(state.phase) ? ' hand-review-screen' : ''}${isLocalSelection && ['selection', 'handoff', 'mulligan-handoff', 'complete'].includes(state.phase) ? ' selection-flow-centered-screen' : ''}${isLocalSelection && state.phase === 'complete' ? ' ready-to-start-screen' : ''}${pvpDeckBuilderOnly && state.phase === 'deck-handoff' ? ' deck-handoff-screen' : ''}${guestDeckOnly && state.phase === 'complete' && state.guestReturnTo === '/lobby' ? ' guest-deck-complete-screen' : ''} box-border min-h-svh px-8 pb-12 text-[#f2e8d2] max-[680px]:px-4 max-[680px]:pb-8`}>
      {!usesGlobalNavbar && <InGameNavbar
        variant="preparation"
        isExit={showExitButton}
        backLabel={guestDeckOnly ? 'Volver' : pvpDeckBuilderOnly ? 'Volver a nombres' : 'Volver a modos'}
        phaseLabel={pvpDeckBuilderOnly ? 'JUGADOR VS JUGADOR' : guestDeckOnly ? state.aiDifficulty ? 'JUGADOR VS IA' : 'MAZO INICIAL DE INVITADO' : aiDifficulty ? `JUGADOR VS IA · ${aiDifficulty.toUpperCase()}` : 'JUGADOR VS JUGADOR · LOCAL'}
        profileName={!state.aiDifficulty ? state.players[state.currentPlayer].name : undefined}
        playerIndex={!state.aiDifficulty ? state.currentPlayer : undefined}
         onBack={() => showExitButton ? navigate('/lobby', { replace: true }) : goBack()}
      />}

      {!guestDeckOnly && !pvpDeckBuilderOnly && <>
        <section className={`hero-lives${showOnlyCurrentPlayer ? ' hero-lives-single' : ''}`} aria-label="Vida de los héroes">
          {state.players.map((player, index) => (
            <Fragment key={`hero-${index}`}>
              {state.phase === 'complete' && index === 1 && <span className="hero-versus" aria-hidden="true">VS</span>}
              {showOnlyCurrentPlayer && state.currentPlayer !== index ? null : <div className={`hero-status hero-status-${index}${state.phase !== 'complete' && state.currentPlayer === index ? ' hero-active' : ''}`}>
                <span className={`hero-portrait hero-portrait-${index}`} aria-hidden="true">{player.name.slice(0, 1).toUpperCase()}</span>
                <span className="hero-player-name">{player.name}</span>
                <span className="hero-health"><span className="hero-health-vital">30<small>VIDA</small></span></span>
              </div>}
            </Fragment>
          ))}
        </section>
      </>}

      {state.phase === 'deck-selection' && (
        <section className={`opening-content deck-builder${guestDeckOnly || pvpDeckBuilderOnly ? ' guest-deck-creation-panel' : ''}`}>
          <p className="opening-eyebrow">{guestDeckOnly || pvpDeckBuilderOnly ? 'Construcción del mazo' : `Construcción del mazo · ${aiDifficulty ? 'Jugador' : `Jugador ${state.currentPlayer + 1} de 2`}`}</p>
          <h1>{pvpDeckBuilderOnly || guestDeckOnly
            ? <>Mazo de <span className="deck-builder-player-name">{guestDeckOnly ? 'invitado' : current.name}</span></>
            : `${current.name}, elige tus cartas`}</h1>
          <p className="opening-instructions">Selecciona <strong>exactamente 10 cartas distintas</strong> para formar tu mazo.</p>
          <div className="deck-count" aria-live="polite">{state.selectedDeckIds.length}<span>/10 cartas elegidas</span></div>
          <div className="deck-builder-layout">
            <div className="deck-collection">
              <div className="deck-filters">
                <label className="deck-search-control">
                  <span aria-hidden="true">⌕</span>
                  <input type="search" value={collectionSearch} onChange={(event) => setCollectionSearch(event.target.value)} placeholder="Buscar por personaje..." aria-label="Buscar cartas por nombre de personaje" />
                </label>
                <label className="deck-sort-control">
                  <span>Ordenar</span>
                  <select value={collectionSort} onChange={(event) => setCollectionSort(event.target.value as 'asc' | 'desc')} aria-label="Ordenar por coste de maná">
                    <option value="asc">Coste: menor a mayor</option>
                    <option value="desc">Coste: mayor a menor</option>
                  </select>
                </label>
              </div>
              <h2 className="deck-panel-title">Colección</h2>
              <div className="deck-selection-grid">
                {sortedCollection.map((card) => (
                  <CardView
                    key={card.id}
                    card={card}
                    deckMode
                    selected={state.selectedDeckIds.includes(card.id)}
                    onSelect={() => dispatch({ type: 'SELECT_DECK_CARD', cardId: card.id })}
                    onPreview={() => setPreviewCard(card)}
                  />
                ))}
                {!sortedCollection.length && <p className="deck-no-results">No hay cartas que coincidan con la búsqueda.</p>}
              </div>
            </div>
            <aside className="deck-sidebar" aria-label="Cartas añadidas al mazo">
              <h2 className="deck-panel-title">Tu mazo <span>{state.selectedDeckIds.length}/10</span></h2>
              <div className="deck-slots">
                {Array.from({ length: 10 }, (_, index) => {
                  const card = current.deck.find((item) => item.id === state.selectedDeckIds[index])
                  return card ? (
                    <button className="deck-slot deck-slot-filled" key={`slot-${index}`} type="button" onClick={() => dispatch({ type: 'SELECT_DECK_CARD', cardId: card.id })} aria-label={`Quitar ${card.name} del mazo`}>
                      <img src={getCardArtwork(card.kind)} alt="" />
                      <span className="deck-slot-cost">{card.mana}</span>
                      <strong>{card.name}</strong>
                      <span className="deck-slot-remove" aria-hidden="true">×</span>
                    </button>
                  ) : <div className="deck-slot deck-slot-empty" key={`slot-${index}`} aria-label={`Hueco ${index + 1} vacío`}><span>{String(index + 1).padStart(2, '0')}</span><small>Espacio vacío</small></div>
                })}
              </div>
              <button className="deck-random-button" type="button" onClick={() => dispatch({ type: 'RANDOMIZE_DECK' })}>✦ Crear mazo aleatorio</button>
              <button className="deck-save-button" type="button" disabled title="Disponible para usuarios registrados con sesión iniciada">Guardar mazo</button>
              <p className="deck-save-note">Solo disponible para usuarios registrados y con sesión iniciada.</p>
              <button className="opening-confirm deck-confirm-button" type="button" disabled={state.selectedDeckIds.length !== 10} onClick={() => dispatch({ type: 'CONFIRM_DECK' })}>
                Confirmar mazo ({state.selectedDeckIds.length}/10)
              </button>
            </aside>
          </div>
        </section>
      )}

      {state.phase === 'deck-handoff' && (
        <section className="opening-content handoff-panel">
          <p className="opening-eyebrow">Mazo de {state.players[0].name} confirmado</p>
          <h1>Turno de <span className="deck-builder-player-name">{state.players[1].name}</span></h1>
          <p className="opening-instructions">Pasa el dispositivo al segundo jugador antes de mostrar la colección.</p>
          <svg className="deck-player-progress" viewBox="0 0 360 104" role="img" aria-label={`Mazo de ${state.players[0].name} confirmado; falta elegir el mazo de ${state.players[1].name}`}>
            <path className="deck-progress-line" d="M105 38 H255" />
            <g className="deck-progress-complete">
              <rect x="35" y="10" width="140" height="56" rx="8" />
              <circle cx="105" cy="38" r="14" />
              <path d="m98 38 5 5 10-11" />
              <text x="105" y="91" textAnchor="middle">JUGADOR 1</text>
            </g>
            <g className="deck-progress-current">
              <rect x="185" y="10" width="140" height="56" rx="8" />
              <circle cx="255" cy="38" r="14" />
              <text x="255" y="91" textAnchor="middle">JUGADOR 2</text>
            </g>
          </svg>
          <button className="opening-confirm" type="button" onClick={() => dispatch({ type: 'PASS_DECK_DEVICE' })}>Elegir mazo de {state.players[1].name}</button>
        </section>
      )}

      {state.phase === 'selection' && (
        <section className={`opening-content${!aiDifficulty && isLocalSelection ? ' pvp-hand-review-panel' : ''}`}>
          <p className="opening-eyebrow">Preparación de la partida · {aiDifficulty ? `Dificultad ${aiDifficulty}` : `${state.currentPlayer + 1} de 2`}</p>
          <h1>{current.name}, elige tu mano</h1>
          <p className="opening-instructions">Recibes 3 cartas. Puedes seleccionar <strong>una</strong> para cambiarla por otra aleatoria.</p>
          <div className="opening-timer" aria-live="polite">00:{String(state.timer).padStart(2, '0')}</div>
          <div className="opening-hand">
            {current.hand.map((card) => (
              <CardView
                key={card.id}
                card={card}
                revealHand={!aiDifficulty && isLocalSelection}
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
        <section className="opening-content handoff-panel pvp-hand-review-panel">
          <p className="opening-eyebrow">Mazos confirmados</p>
          <h1>Turno de <span className="deck-builder-player-name">{state.players[0].name}</span></h1>
          <p className="opening-instructions">Pasa el dispositivo al primer jugador para revisar su mano inicial.</p>
          <div className="opening-timer handoff-timer-spacer" aria-hidden="true">00:30</div>
          <div className="opening-hand handoff-card-backs" aria-label="Tres cartas boca abajo">
            {state.players[0].hand.map((card) => <div className="opening-card handoff-card-back" key={card.id} aria-hidden="true"><span className="handoff-card-back-emblem">M</span></div>)}
          </div>
          <p className="replacement-hint handoff-hint-spacer" aria-hidden="true" />
          <button className="opening-confirm" type="button" onClick={() => dispatch({ type: 'PASS_DEVICE' })}>Mostrar mano de {state.players[0].name}</button>
        </section>
      )}

      {state.phase === 'mulligan-handoff' && (
        <section className="opening-content handoff-panel pvp-hand-review-panel">
          <p className="opening-eyebrow">Mano de {state.players[0].name} confirmada</p>
          <h1>Turno de <span className="deck-builder-player-name">{state.players[1].name}</span></h1>
          <p className="opening-instructions">Pasa el dispositivo al segundo jugador antes de mostrar su mano.</p>
          <div className="opening-timer handoff-timer-spacer" aria-hidden="true">00:30</div>
          <div className="opening-hand handoff-card-backs" aria-label="Tres cartas boca abajo">
            {state.players[1].hand.map((card) => <div className="opening-card handoff-card-back" key={card.id} aria-hidden="true"><span className="handoff-card-back-emblem">M</span></div>)}
          </div>
          <p className="replacement-hint handoff-hint-spacer" aria-hidden="true" />
          <button className="opening-confirm" type="button" onClick={() => dispatch({ type: 'PASS_MULLIGAN_DEVICE' })}>Mostrar mano de {state.players[1].name}</button>
        </section>
      )}

      {state.phase === 'complete' && (
        <section className={`opening-content selection-complete${guestDeckOnly && state.guestReturnTo === '/lobby' ? ' guest-deck-complete' : ''}`}>
          {guestDeckOnly ? <>
            <p className="opening-eyebrow">Mazo inicial creado</p>
            <h1>Tu mazo está listo</h1>
            <p className="opening-instructions">
              {state.guestReturnTo === '/lobby'
                ? 'Continúa, selecciona uno de los modos y a luchar!'
                : 'Continúa, observa tu mano inicial y modifica una de las cartas.'}
            </p>
            <button className="opening-confirm opening-return" type="button" onClick={() => {
              const deck = state.players[0].deck
              try {
                const decks = JSON.parse(sessionStorage.getItem(GUEST_DECKS_STORAGE_KEY) ?? '[]') as Array<InitialCard[] | null>
                decks[state.guestSlotIndex ?? 0] = deck
                sessionStorage.setItem(GUEST_DECKS_STORAGE_KEY, JSON.stringify(decks))
              } catch {
                const decks: Array<InitialCard[] | null> = []
                decks[state.guestSlotIndex ?? 0] = deck
                sessionStorage.setItem(GUEST_DECKS_STORAGE_KEY, JSON.stringify(decks))
              }
              const destination = state.guestReturnTo ?? '/lobby'
              const isModeSetup = destination === '/ai/difficulty' || destination === '/local/setup'
              const nextState = isModeSetup ? { playerDeck: deck } : undefined
              navigate(destination, nextState ? { state: nextState } : undefined)
            }}>{state.guestReturnTo === '/lobby' ? 'Seleccionar modos' : 'Continuar'}</button>
          </> : pvpDeckBuilderOnly ? <>
            <p className="opening-eyebrow">Mazos listos</p>
            <h1>Duelo preparado</h1>
            <p className="opening-instructions">{state.players[0].name} y {state.players[1].name} ya tienen sus mazos de 10 cartas.</p>
            <button className="opening-confirm opening-return" type="button" onClick={() => navigate('/local/selection', { state: { playerNames, playerDecks: [state.players[0].deck, state.players[1].deck] } })}>Continuar al duelo</button>
          </> : <>
            <p className="opening-eyebrow">Preparación completada</p>
            <h1>Manos listas</h1>
            <p className="opening-instructions">{state.players[0].name} y {state.players[1].name} empiezan con 3 cartas cada uno.</p>
            <p className="victory-rule"><svg className="victory-rule-icon" viewBox="0 0 48 48" aria-hidden="true"><path d="M14 7h20v8c0 9-4.1 14-10 14s-10-5-10-14V7Zm0 4H7v4c0 6 3.1 9 9 9m18-13h7v4c0 6-3.1 9-9 9M21 29v6h-7v6h20v-6h-7v-6" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3"/><path d="M17 10h14v5c0 7-2.8 11-7 11s-7-4-7-11v-5Z" fill="currentColor" opacity=".28"/></svg><span><strong>CONDICIÓN DE VICTORIA</strong><br />Gana quien reduzca la vida del cristal rival a 0 o menos.</span></p>
            <div className="starting-mana">
              <span className="starting-mana-gem" aria-hidden="true">1</span>
              <div><strong>Maná inicial: 1/1</strong><small>+1 de maná por turno hasta un máximo de 12/12.</small></div>
              <span className="starting-mana-cap">12/12</span>
            </div>
            <p className="summon-rule"><strong>Invocación:</strong> una carta no puede atacar durante el turno en que entra en juego; podrá atacar desde los turnos siguientes.</p>
            <button className="opening-confirm opening-return" type="button" onClick={() => navigate('/local/game', { state: { players: state.players, aiDifficulty } })}>Empezar partida</button>
          </>}
        </section>
      )}

      {previewCard && (
        <div className="deck-card-preview-backdrop" onClick={() => setPreviewCard(null)}>
          <section className="deck-card-preview-dialog" role="dialog" aria-modal="true" aria-labelledby="deck-card-preview-title" onClick={(event) => event.stopPropagation()}>
            <button className="deck-card-preview-close" type="button" aria-label="Cerrar detalles" onClick={() => setPreviewCard(null)}>×</button>
            <img src={getCardArtwork(previewCard.kind)} alt={`Ilustración de ${previewCard.name}`} data-card-kind={previewCard.kind} />
            <div className="deck-card-preview-info">
              <p className="opening-eyebrow">Detalles de la carta</p>
              <h2 id="deck-card-preview-title">{previewCard.name}</h2>
              <p>{previewCard.ability}</p>
              <div className="deck-card-preview-stats">
                <span aria-label={`${previewCard.mana} de maná`}><ManaFlameIcon /><b>{previewCard.mana}</b><small>MANÁ</small></span>
                <span aria-label={`${previewCard.attack} de ataque`}><AttackFistIcon /><b>{previewCard.attack}</b><small>ATQ</small></span>
                <span aria-label={`${previewCard.health} de vida`}><HealthHeartIcon /><b>{previewCard.health}</b><small>VIDA</small></span>
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}
