import { Fragment, useEffect, useReducer, useRef, useState } from 'react'
import type { CSSProperties, DragEvent, PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import type { InitialCard, InitialPlayer } from './InitialSelectionPage'
import { getCardArtwork } from '../components/cardArtwork'
import '../styles/LocalDuelPage.css'

type Unit = InitialCard & { currentHealth: number; summoningSick: boolean; attackedThisTurn: boolean }
type CardPreview = InitialCard & { currentHealth?: number }
type DuelPlayer = InitialPlayer & { life: number; board: Unit[]; mana: number; maxMana: number; fatigue: number }
type Point = { x: number; y: number }
type AttackOrder = { attackerId: string; attacker: Unit; targetId: string | null; target: Unit | null; deaths: Unit[]; luckRoll: number; missed: boolean; from: Point; to: Point }
type DuelState = {
  players: [DuelPlayer, DuelPlayer]
  phase: 'turn' | 'resolving' | 'finished'
  currentPlayer: 0 | 1
  turn: number
  timer: number
  attacks: AttackOrder[]
  resolutionIndex: number
  selectedAttackerId: string | null
  selectedFrom: Point | null
  pendingYuno: boolean
  pendingYunoUnitId: string | null
  winner: 0 | 1 | null
  message: string
}

type Action =
  | { type: 'TICK' }
  | { type: 'PLAY_CARD'; cardId: string; boardIndex?: number }
  | { type: 'SELECT_ATTACKER'; unitId: string; from: Point }
  | { type: 'CHOOSE_TARGET'; targetId: string | null; to: Point; luckRoll: number }
  | { type: 'YUNO_TARGET'; targetId: string }
  | { type: 'CANCEL_SELECTION' }
  | { type: 'END_TURN' }
  | { type: 'RESOLVE_ATTACK' }

function canAttack(unit: Unit): boolean {
  return !unit.summoningSick && !unit.attackedThisTurn
}

function receiveDamage(defender: Unit, attacker: Unit, damage: number): { currentHealth: number; armor: number } {
  const armor = defender.armor ?? 0
  if (attacker.kind === 'yami' || armor <= 0) {
    return { currentHealth: defender.currentHealth - damage, armor }
  }
  const absorbed = Math.min(armor, damage)
  return {
    currentHealth: defender.currentHealth - (damage - absorbed),
    armor: armor - absorbed,
  }
}

function draw(player: DuelPlayer): DuelPlayer {
  if (player.deck.length === 0) {
    const fatigue = player.fatigue + 1
    return { ...player, fatigue, life: Math.max(0, player.life - fatigue) }
  }
  const deck = [...player.deck]
  const card = deck.pop()!
  return { ...player, deck, hand: [...player.hand, card] }
}

function startTurn(players: [DuelPlayer, DuelPlayer], playerIndex: 0 | 1): [DuelPlayer, DuelPlayer] {
  const next = [...players] as [DuelPlayer, DuelPlayer]
  const player = next[playerIndex]
  const maxMana = Math.min(10, player.maxMana + 1)
  const board = player.board.map((unit) => ({
    ...unit,
    summoningSick: false,
    attackedThisTurn: false,
  }))

  next[playerIndex] = draw({
    ...player,
    maxMana,
    mana: maxMana,
    board,
  })
  return next
}

function nextTurn(state: DuelState, players: [DuelPlayer, DuelPlayer]): DuelState {
  const nextPlayer = (1 - state.currentPlayer) as 0 | 1
  const nextPlayers = startTurn(players, nextPlayer)
  if (nextPlayers[nextPlayer].life <= 0) {
    return { ...state, players: nextPlayers, phase: 'finished', winner: state.currentPlayer, attacks: [], selectedAttackerId: null, message: `${nextPlayers[nextPlayer].name} perdió al quedarse sin vida.` }
  }
  return {
    ...state, players: nextPlayers, currentPlayer: nextPlayer, turn: state.turn + 1,
    timer: 60, phase: 'turn', attacks: [], resolutionIndex: 0,
    selectedAttackerId: null, selectedFrom: null, pendingYuno: false, pendingYunoUnitId: null,
    message: `Turno de ${nextPlayers[nextPlayer].name}. Roba una carta y prepara tus acciones.`,
  }
}

function createState(initialPlayers: [InitialPlayer, InitialPlayer]): DuelState {
  const makePlayer = (player: InitialPlayer): DuelPlayer => ({
    ...player, deck: [...player.deck], hand: [...player.hand], life: 30,
    board: [], mana: 0, maxMana: 0, fatigue: 0,
  })
  const players: [DuelPlayer, DuelPlayer] = [makePlayer(initialPlayers[0]), makePlayer(initialPlayers[1])]
  const first = (Math.random() < .5 ? 0 : 1) as 0 | 1
  const started = startTurn(players, first)
  return {
    players: started, phase: 'turn', currentPlayer: first, turn: 1, timer: 60,
    attacks: [], resolutionIndex: 0, selectedAttackerId: null, selectedFrom: null,
    pendingYuno: false, pendingYunoUnitId: null, winner: null,
    message: `Empieza ${started[first].name}, elegido al azar.`,
  }
}

function finishAttackPlanning(state: DuelState): DuelState {
  if (state.pendingYuno) return { ...state, message: 'Elige el objetivo de Yuno antes de terminar el turno.' }
  if (state.attacks.length === 0) return nextTurn(state, state.players)
  const players: [DuelPlayer, DuelPlayer] = state.players.map((player) => ({
    ...player,
    board: player.board.map((unit) => ({ ...unit })),
  })) as [DuelPlayer, DuelPlayer]
  let winner: 0 | 1 | null = null
  const deathsByAttacker = new Map<string, Unit[]>()
  const missedAttackers = new Set<string>()

  // Commit all prepared combat damage immediately; animations below only visualize these results.
  for (const order of state.attacks) {
    const playerIndex = state.currentPlayer
    const enemyIndex = (1 - playerIndex) as 0 | 1
    const own = players[playerIndex]
    const enemy = players[enemyIndex]
    const attacker = own.board.find((unit) => unit.id === order.attackerId)
    const target = order.targetId ? enemy.board.find((unit) => unit.id === order.targetId) : null
    if (!attacker || attacker.currentHealth <= 0 || !canAttack(attacker) || (order.targetId && (!target || target.currentHealth <= 0))) continue

    const attackerId = attacker.id
    const attackerDamage = attacker.attack
    const attackerSnapshot = { ...attacker }
    own.board = own.board.map((unit) => unit.id === attackerId ? { ...unit, attackedThisTurn: true } : unit)
    if (target?.kind === 'luck' && order.luckRoll < .3) {
      missedAttackers.add(attackerId)
      continue
    }
    if (target) {
      const targetId = target.id
      const targetSnapshot = { ...target }
      const targetDamage = receiveDamage(target, attacker, attacker.attack)
      const attackerDamageResult = receiveDamage(attacker, target, target.attack)
      const targetHealth = targetDamage.currentHealth
      const attackerHealth = attackerDamageResult.currentHealth
      const deaths: Unit[] = []
      if (targetHealth <= 0) deaths.push(targetSnapshot)
      if (attackerHealth <= 0) deaths.push(attackerSnapshot)
      if (deaths.length) deathsByAttacker.set(attackerId, deaths)
      enemy.board = enemy.board
        .map((unit) => unit.id === targetId ? { ...unit, ...targetDamage } : unit)
      own.board = own.board
        .map((unit) => unit.id === attackerId ? { ...unit, ...attackerDamageResult } : unit)
    } else {
      enemy.life = Math.max(0, enemy.life - attackerDamage)
    }

    if (enemy.life <= 0) {
      winner = playerIndex
      break
    }
  }

  return {
    ...state,
    players,
    attacks: state.attacks.map((order) => ({
      ...order,
      deaths: deathsByAttacker.get(order.attackerId) ?? [],
      missed: missedAttackers.has(order.attackerId),
    })),
    winner, phase: 'resolving', resolutionIndex: 0,
    selectedAttackerId: null, selectedFrom: null,
    message: 'Resolviendo ataques preparados…',
  }
}

function reducer(state: DuelState, action: Action): DuelState {
  if (action.type === 'TICK' && state.phase === 'turn') {
    if (state.timer > 1) return { ...state, timer: state.timer - 1 }
    return finishAttackPlanning({ ...state, timer: 0 })
  }

  if (action.type === 'PLAY_CARD' && state.phase === 'turn' && !state.pendingYuno) {
    const playerIndex = state.currentPlayer
    const enemyIndex = (1 - playerIndex) as 0 | 1
    const players = [...state.players] as [DuelPlayer, DuelPlayer]
    const player = { ...players[playerIndex], board: [...players[playerIndex].board] }
    const card = player.hand.find((item) => item.id === action.cardId)
    if (!card) return state
    if (card.mana > player.mana || player.board.length >= 7) {
      return { ...state, message: player.board.length >= 7 ? 'El campo admite un máximo de 7 cartas.' : 'No tienes maná suficiente para esa carta.' }
    }
    player.hand = player.hand.filter((item) => item.id !== card.id)
    player.mana -= card.mana
    const newUnit: Unit = { ...card, currentHealth: card.health, summoningSick: true, attackedThisTurn: false }
    const boardIndex = Math.max(0, Math.min(action.boardIndex ?? player.board.length, player.board.length))
    player.board.splice(boardIndex, 0, newUnit)
    players[playerIndex] = player

    if (card.kind === 'mimosa') {
      player.board = player.board.map((unit) => ({ ...unit, currentHealth: Math.min(unit.health, unit.currentHealth + 3) }))
      return { ...state, players, selectedAttackerId: null, selectedFrom: null, message: 'Mimosa entra en juego y cura 3 de vida a tus unidades.' }
    }
    if (card.kind === 'vangeance') {
      player.board = player.board.map((unit) => ({ ...unit, attack: unit.attack + 3 }))
      return { ...state, players, selectedAttackerId: null, selectedFrom: null, message: 'Vangeance entra en juego y fortalece a todos tus aliados con +3 de ataque.' }
    }
    if (card.kind === 'noelle') {
      const noelleIndex = player.board.findIndex((unit) => unit.id === card.id)
      const closestAllyIndex = player.board
        .map((_, index) => ({ index, distance: Math.abs(index - noelleIndex) }))
        .filter(({ index }) => index !== noelleIndex)
        .sort((left, right) => left.distance - right.distance || left.index - right.index)[0]?.index
      if (closestAllyIndex !== undefined) {
        player.board = player.board.map((unit, index) => index === closestAllyIndex
          ? { ...unit, armor: (unit.armor ?? 0) + 2 }
          : unit)
        return { ...state, players, selectedAttackerId: null, selectedFrom: null, message: `Noelle entra en juego y otorga 2 de armadura a ${player.board[closestAllyIndex].name}.` }
      }
      return { ...state, players, selectedAttackerId: null, selectedFrom: null, message: 'Noelle entra en juego, pero no hay otro aliado que pueda recibir armadura.' }
    }
    if (card.kind === 'yuno' && players[enemyIndex].board.length > 0) {
      return { ...state, players, pendingYuno: true, pendingYunoUnitId: card.id, selectedAttackerId: null, selectedFrom: null, message: 'Yuno entra en juego. Selecciona una unidad rival para hacerle 1 de daño.' }
    }
    return { ...state, players, selectedAttackerId: null, selectedFrom: null, message: `${card.name} entra en juego. No podrá atacar hasta tu siguiente turno.` }
  }

  if (action.type === 'YUNO_TARGET' && state.phase === 'turn' && state.pendingYuno) {
    const enemyIndex = (1 - state.currentPlayer) as 0 | 1
    const players = [...state.players] as [DuelPlayer, DuelPlayer]
    const enemy = { ...players[enemyIndex] }
    const target = enemy.board.find((unit) => unit.id === action.targetId)
    if (!target) return state
    if (target.kind === 'asta') {
      return { ...state, pendingYuno: false, pendingYunoUnitId: null, message: 'Asta es inmune al efecto de Yuno.' }
    }
    const yunoSource = state.players[state.currentPlayer].board.find((unit) => unit.id === state.pendingYunoUnitId)
    const damage = yunoSource ? receiveDamage(target, yunoSource, 1) : { currentHealth: target.currentHealth - 1, armor: target.armor ?? 0 }
    const hp = damage.currentHealth
    enemy.board = hp <= 0
      ? enemy.board.filter((unit) => unit.id !== target.id)
      : enemy.board.map((unit) => unit.id === target.id ? { ...unit, ...damage } : unit)
    players[enemyIndex] = enemy
    return {
      ...state,
      players,
      pendingYuno: false,
      pendingYunoUnitId: null,
      message: hp < target.currentHealth
        ? `${target.name} recibe 1 de daño de Yuno.`
        : damage.armor < (target.armor ?? 0) ? `La armadura de ${target.name} absorbe el ataque de Yuno.` : `El ataque de Yuno no hace daño a ${target.name}.`,
    }
  }

  if (action.type === 'SELECT_ATTACKER' && state.phase === 'turn' && !state.pendingYuno) {
    const player = state.players[state.currentPlayer]
    const unit = player.board.find((item) => item.id === action.unitId)
    if (!unit) return state
    const existingOrder = state.attacks.find((attack) => attack.attackerId === unit.id)
    if (existingOrder) {
      return {
        ...state,
        attacks: state.attacks.filter((attack) => attack.attackerId !== unit.id),
        selectedAttackerId: unit.id, selectedFrom: action.from,
        message: `${unit.name}: elige el nuevo objetivo para editar su ataque.`,
      }
    }
    if (!canAttack(unit)) {
      return { ...state, selectedAttackerId: null, selectedFrom: null, message: unit.summoningSick ? 'Esa unidad acaba de entrar en juego; podrá atacar en tu siguiente turno.' : 'Esa unidad ya tiene un ataque preparado o ya atacó este turno.' }
    }
    return { ...state, selectedAttackerId: unit.id, selectedFrom: action.from, message: `${unit.name} seleccionada. Apunta a una unidad rival o a su héroe.` }
  }

  if (action.type === 'CHOOSE_TARGET' && state.phase === 'turn' && state.selectedAttackerId && !state.pendingYuno) {
    const enemy = state.players[(1 - state.currentPlayer) as 0 | 1]
    const taunts = enemy.board.filter((unit) => unit.taunt)
    if (taunts.length && (action.targetId === null || !taunts.some((unit) => unit.id === action.targetId))) {
      return { ...state, message: `Provocar obliga a atacar primero a ${taunts.map((unit) => unit.name).join(', ')}.` }
    }
    const attacker = state.players[state.currentPlayer].board.find((unit) => unit.id === state.selectedAttackerId)
    if (!attacker || !canAttack(attacker)) {
      return { ...state, selectedAttackerId: null, selectedFrom: null, message: 'El atacante ya no está disponible. Selecciona otra unidad.' }
    }
    const target = action.targetId ? enemy.board.find((unit) => unit.id === action.targetId) : null
    const order: AttackOrder = {
      attackerId: attacker.id,
      attacker: { ...attacker },
      targetId: action.targetId,
      target: target ? { ...target } : null,
      deaths: [],
      luckRoll: action.luckRoll,
      missed: false,
      from: state.selectedFrom ?? action.to,
      to: action.to,
    }
    const plannedDamage = target
      ? Math.max(0, target.currentHealth - receiveDamage(target, attacker, attacker.attack).currentHealth)
      : attacker.attack
    return {
      ...state,
      attacks: [...state.attacks.filter((item) => item.attackerId !== attacker.id), order],
      selectedAttackerId: null, selectedFrom: null,
      message: target
          ? `Ataque preparado: ${attacker.name} → ${target.name} (${plannedDamage} de daño). Se aplicará al terminar el turno.`
        : `Ataque preparado: ${attacker.name} → héroe rival (${attacker.attack} de daño). Se aplicará al terminar el turno.`,
    }
  }

  if (action.type === 'CANCEL_SELECTION') {
    return { ...state, selectedAttackerId: null, selectedFrom: null, message: 'Selección de atacante cancelada.' }
  }

  if (action.type === 'END_TURN' && state.phase === 'turn') return finishAttackPlanning(state)

  if (action.type === 'RESOLVE_ATTACK' && state.phase === 'resolving') {
    const players: [DuelPlayer, DuelPlayer] = state.players.map((player) => ({
      ...player,
      board: player.board.filter((unit) => unit.currentHealth > 0),
    })) as [DuelPlayer, DuelPlayer]
    const nextIndex = state.resolutionIndex + 1
    if (nextIndex < state.attacks.length) return { ...state, players, resolutionIndex: nextIndex }
    if (state.winner !== null) {
      return { ...state, players, phase: 'finished', attacks: [], message: `${players[state.winner].name} gana: el héroe rival llegó a 0 de vida.` }
    }
    return nextTurn(state, players)
  }

  return state
}

function center(element: HTMLElement | null): Point | null {
  if (!element) return null
  const bounds = element.getBoundingClientRect()
  return { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 }
}

function toPagePoint(point: Point): Point {
  return { x: point.x + window.scrollX, y: point.y + window.scrollY }
}

function toViewportPoint(point: Point): Point {
  return { x: point.x - window.scrollX, y: point.y - window.scrollY }
}

export function LocalDuelPage({ initialPlayers }: { initialPlayers: [InitialPlayer, InitialPlayer] }) {
  const [state, dispatch] = useReducer(reducer, initialPlayers, createState)
  const [pointer, setPointer] = useState<Point>({ x: 0, y: 0 })
  const [aimTargetValid, setAimTargetValid] = useState(false)
  const [, refreshViewport] = useState(0)
  const [arrowPositions, setArrowPositions] = useState<Record<string, { from: Point; to: Point }>>({})
  const [flight, setFlight] = useState<{ from: Point; to: Point; card: Unit; key: number } | null>(null)
  const [entryStrike, setEntryStrike] = useState<{ from: Point; to: Point; card: Unit; failed: boolean; key: number } | null>(null)
  const [failureFlash, setFailureFlash] = useState<{ point: Point; key: number } | null>(null)
  const [healBursts, setHealBursts] = useState<Array<{ unitId: string; amount: number; point: Point; key: number }>>([])
  const [previewCard, setPreviewCard] = useState<CardPreview | null>(null)
  const [draggingCardId, setDraggingCardId] = useState<string | null>(null)
  const [boardDropActive, setBoardDropActive] = useState(false)
  const [dropInsertionIndex, setDropInsertionIndex] = useState<number | null>(null)
  const units = useRef(new Map<string, HTMLButtonElement>())
  const heroes = useRef(new Map<number, HTMLButtonElement>())
  const entryStrikeIndex = useRef(0)
  const healBurstIndex = useRef(0)
  const attackFailureIndex = useRef(0)
  const active = state.players[state.currentPlayer]
  const enemyIndex = (1 - state.currentPlayer) as 0 | 1
  const enemy = state.players[enemyIndex]
  const taunts = enemy.board.filter((unit) => unit.taunt)
  const selected = active.board.find((unit) => unit.id === state.selectedAttackerId)
  const draggedCard = active.hand.find((card) => card.id === draggingCardId)
  const currentOrder = state.phase === 'resolving' ? state.attacks[state.resolutionIndex] : null
  const aimingUnitId = state.selectedAttackerId ?? (state.pendingYuno ? state.pendingYunoUnitId : null)

  useEffect(() => {
    if (state.phase === 'finished') return
    const interval = window.setInterval(() => dispatch({ type: 'TICK' }), 1000)
    return () => window.clearInterval(interval)
  }, [state.phase])

  useEffect(() => {
    if (!currentOrder) return
    let resolutionTimeout: number | undefined
    const frame = window.requestAnimationFrame(() => {
      const from = center(units.current.get(currentOrder.attackerId) ?? null) ?? toViewportPoint(currentOrder.from)
      const targetElement = currentOrder.targetId
        ? units.current.get(currentOrder.targetId) ?? null
        : heroes.current.get(enemyIndex) ?? null
      const to = center(targetElement) ?? toViewportPoint(currentOrder.to)
      const card = active.board.find((unit) => unit.id === currentOrder.attackerId) ?? currentOrder.attacker
      if (from && to && card) {
        setFlight({ from, to, card, key: state.resolutionIndex })
        // Resolve from game state even if the browser skips the animation-end event.
        resolutionTimeout = window.setTimeout(() => {
          setFlight(null)
          if (currentOrder.missed) {
            attackFailureIndex.current += 1
            setFailureFlash({ point: to, key: attackFailureIndex.current })
          }
          dispatch({ type: 'RESOLVE_ATTACK' })
        }, currentOrder.deaths.length ? 6900 : 4400)
      } else dispatch({ type: 'RESOLVE_ATTACK' })
    })
    return () => {
      window.cancelAnimationFrame(frame)
      if (resolutionTimeout !== undefined) window.clearTimeout(resolutionTimeout)
    }
  }, [currentOrder, state.phase, state.resolutionIndex, active.board, enemyIndex])

  useEffect(() => {
    const handleViewportChange = () => {
      refreshViewport((revision) => revision + 1)
      const positions: Record<string, { from: Point; to: Point }> = {}
      for (const attack of state.attacks) {
        const from = center(units.current.get(attack.attackerId) ?? null) ?? toViewportPoint(attack.from)
        const targetElement = attack.targetId
          ? units.current.get(attack.targetId) ?? null
          : heroes.current.get(enemyIndex) ?? null
        positions[attack.attackerId] = {
          from,
          to: center(targetElement) ?? toViewportPoint(attack.to),
        }
      }
      if (aimingUnitId) {
        positions.selected = {
          from: center(units.current.get(aimingUnitId) ?? null)
            ?? (state.selectedFrom ? toViewportPoint(state.selectedFrom) : { x: 0, y: 0 }),
          to: { x: 0, y: 0 },
        }
      }
      setArrowPositions(positions)

      if (state.phase !== 'resolving' || !currentOrder) return

      const from = center(units.current.get(currentOrder.attackerId) ?? null) ?? toViewportPoint(currentOrder.from)
      const targetElement = currentOrder.targetId
        ? units.current.get(currentOrder.targetId) ?? null
        : heroes.current.get(enemyIndex) ?? null
      const to = center(targetElement) ?? toViewportPoint(currentOrder.to)
      const card = active.board.find((unit) => unit.id === currentOrder.attackerId) ?? currentOrder.attacker
      setFlight((previous) => previous ? { from, to, card, key: previous.key } : previous)
    }

    window.addEventListener('scroll', handleViewportChange, { capture: true, passive: true })
    window.addEventListener('resize', handleViewportChange)
    const frame = window.requestAnimationFrame(handleViewportChange)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', handleViewportChange, true)
      window.removeEventListener('resize', handleViewportChange)
    }
  }, [currentOrder, state.phase, state.attacks, state.selectedAttackerId, state.selectedFrom, state.pendingYuno, state.pendingYunoUnitId, aimingUnitId, enemyIndex, active.board])

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    setPointer({ x: event.clientX, y: event.clientY })
    if (!state.selectedAttackerId) {
      setAimTargetValid(false)
      return
    }
    const target = event.target instanceof Element
      ? event.target.closest<HTMLButtonElement>('.enemy-row .duel-unit, button.duel-hero')
      : null
    setAimTargetValid(Boolean(target && !target.disabled))
  }

  function pointFrom(element: HTMLElement): Point {
    return toPagePoint(center(element) ?? { x: 0, y: 0 })
  }

  function animateEntryAttack(target: Unit, targetElement: HTMLElement) {
    const source = state.pendingYunoUnitId
      ? active.board.find((unit) => unit.id === state.pendingYunoUnitId)
      : null
    const from = source ? center(units.current.get(source.id) ?? null) : null
    const to = center(targetElement)
    if (source && from && to) {
      entryStrikeIndex.current += 1
      setEntryStrike({ from, to, card: source, failed: target.kind === 'asta', key: entryStrikeIndex.current })
    }
  }

  function finishEntryAttackAnimation() {
    if (entryStrike?.failed) setFailureFlash({ point: entryStrike.to, key: entryStrike.key })
    setEntryStrike(null)
  }

  function playCard(card: InitialCard, boardIndex?: number) {
    if (card.kind === 'mimosa') {
      const bursts = active.board.flatMap((unit) => {
        const amount = Math.min(3, unit.health - unit.currentHealth)
        const point = center(units.current.get(unit.id) ?? null)
        if (amount <= 0 || !point) return []
        healBurstIndex.current += 1
        return [{ unitId: unit.id, amount, point, key: healBurstIndex.current }]
      })
      setHealBursts((previous) => [...previous, ...bursts])
    }
    dispatch({ type: 'PLAY_CARD', cardId: card.id, boardIndex })
  }

  function canPlayFromHand(card: InitialCard): boolean {
    return state.phase === 'turn'
      && !state.pendingYuno
      && card.mana <= active.mana
      && active.board.length < 7
  }

  function updateDropInsertionIndex(clientX: number) {
    const nextIndex = active.board.findIndex((unit) => {
      const bounds = units.current.get(unit.id)?.getBoundingClientRect()
      return bounds ? clientX < bounds.left + bounds.width / 2 : false
    })
    const insertionIndex = nextIndex < 0 ? active.board.length : nextIndex
    setDropInsertionIndex((previous) => previous === insertionIndex ? previous : insertionIndex)
  }

  function dropCardOnBoard(event: DragEvent<HTMLElement>) {
    event.preventDefault()
    const cardId = event.dataTransfer.getData('application/x-manazia-card')
    const card = active.hand.find((item) => item.id === cardId)
    if (card && canPlayFromHand(card)) {
      playCard(card, dropInsertionIndex ?? active.board.length)
      setPreviewCard(null)
    }
    setDraggingCardId(null)
    setBoardDropActive(false)
    setDropInsertionIndex(null)
  }

  function renderUnit(unit: Unit, isOwn: boolean) {
    const isSelected = state.selectedAttackerId === unit.id
    const isPlanned = state.attacks.some((attack) => attack.attackerId === unit.id)
    const isCurrentAttacker = state.phase === 'resolving' && currentOrder?.attackerId === unit.id
    const isCurrentTarget = state.phase === 'resolving' && currentOrder?.targetId === unit.id && !currentOrder.missed
    const isCurrentDeath = state.phase === 'resolving' && Boolean(currentOrder?.deaths.some((deadUnit) => deadUnit.id === unit.id))
    const isTargetShieldBreaking = isCurrentTarget && Boolean(currentOrder?.target?.armor) && (unit.armor ?? 0) === 0
    const isAttackerShieldBreaking = isCurrentAttacker && Boolean(currentOrder?.attacker.armor) && (unit.armor ?? 0) === 0
    const isShieldBreaking = isTargetShieldBreaking || isAttackerShieldBreaking
    const armorToDisplay = isTargetShieldBreaking
      ? currentOrder?.target?.armor ?? 0
      : isAttackerShieldBreaking ? currentOrder?.attacker.armor ?? 0 : unit.armor ?? 0
    const hasArmorAura = armorToDisplay > 0
    const isPendingEntryAttack = state.pendingYuno && state.pendingYunoUnitId === unit.id
    const canTarget = !isOwn && (state.pendingYuno || Boolean(state.selectedAttackerId))
    const disabled = state.phase !== 'turn'
      || (!isOwn && !state.pendingYuno && Boolean(state.selectedAttackerId) && taunts.length > 0 && !unit.taunt)
    return (
      <button
        ref={(element) => { if (element) units.current.set(unit.id, element); else units.current.delete(unit.id) }}
        key={unit.id}
        type="button"
        className={`duel-unit kind-${unit.kind}${canAttack(unit) && isOwn ? ' unit-ready' : ''}${isSelected ? ' unit-selected' : ''}${isPlanned ? ' unit-planned' : ''}${canTarget ? ' unit-targetable' : ''}${isCurrentAttacker ? ' unit-attacking' : ''}${isCurrentTarget ? ' unit-hit' : ''}${isCurrentDeath ? ' unit-doomed' : ''}${hasArmorAura ? ' unit-armored' : ''}${isShieldBreaking ? ' unit-shield-breaking' : ''}${isPendingEntryAttack ? ' unit-entry-pending' : ''}`}
        disabled={disabled}
        title={unit.ability}
        onClick={(event) => {
          if (isOwn) {
            if (state.pendingYuno || state.selectedAttackerId === unit.id || (!canAttack(unit) && !isPlanned)) {
              setPreviewCard(unit)
              return
            }
            setAimTargetValid(false)
            dispatch({ type: 'SELECT_ATTACKER', unitId: unit.id, from: pointFrom(event.currentTarget) })
          }
          else if (state.pendingYuno) {
            animateEntryAttack(unit, event.currentTarget)
            dispatch({ type: 'YUNO_TARGET', targetId: unit.id })
          }
          else if (state.selectedAttackerId) dispatch({ type: 'CHOOSE_TARGET', targetId: unit.id, to: pointFrom(event.currentTarget), luckRoll: Math.random() })
          else setPreviewCard(unit)
        }}
      >
        <img className="duel-card-artwork" src={getCardArtwork(unit.kind)} alt="" />
        {hasArmorAura && <span className="duel-armor-aura" aria-hidden="true" />}
        {isCurrentTarget && <span className="duel-impact-smoke" aria-hidden="true" />}
        <span className="duel-unit-mana">{unit.mana}</span>
        {hasArmorAura && <span className="duel-armor-badge">ARM {armorToDisplay}</span>}
        {unit.taunt && <span className="duel-taunt">PROVOCAR</span>}
        <strong>{unit.name}</strong>
        <span className="duel-unit-stats"><b>{unit.attack} ATQ</b><b>{unit.currentHealth}/{unit.health} VIDA</b></span>
        {isPlanned && <span className="duel-planned-label">ATAQUE PREPARADO</span>}
      </button>
    )
  }

  function renderDropPreview(card: InitialCard) {
    return (
      <div className={`duel-unit duel-drop-preview kind-${card.kind}`} aria-hidden="true">
        <img className="duel-card-artwork" src={getCardArtwork(card.kind)} alt="" />
        <span className="duel-unit-mana">{card.mana}</span>
        <strong>{card.name}</strong>
        <span className="duel-unit-stats"><b>{card.attack} ATQ</b><b>{card.health}/{card.health} VIDA</b></span>
        <span className="duel-drop-label">SOLTAR AQUÍ</span>
      </div>
    )
  }

  if (state.phase === 'finished') {
    return (
      <main className="duel-screen duel-finished">
        <section className="duel-finish-card">
          <p className="duel-eyebrow">El duelo ha terminado</p>
          <h1>{state.winner === null ? 'Fin de la partida' : `${state.players[state.winner].name} vence`}</h1>
          <div className="duel-final-lives">{state.players.map((player, index) => <span key={index}>{player.name}<b>{player.life} vida</b></span>)}</div>
          <p>{state.message}</p>
          <Link className="duel-button" to="/lobby">Volver a la lobby</Link>
        </section>
      </main>
    )
  }

  return (
    <main
      className="duel-screen"
      onPointerMove={onPointerMove}
      onClick={(event) => {
        if (!state.selectedAttackerId) return
        const target = event.target instanceof Element ? event.target : null
        if (target?.closest('.enemy-row .duel-unit, button.duel-hero, .own-row .duel-unit, .duel-secondary-button, .duel-end-turn')) return
        setAimTargetValid(false)
        dispatch({ type: 'CANCEL_SELECTION' })
      }}
    >
      <svg className="duel-arrows" aria-hidden="true">
        <defs><marker id="attack-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M 0 0 L 10 5 L 0 10 z" /></marker></defs>
        {state.attacks.map((attack) => {
          const position = arrowPositions[attack.attackerId] ?? { from: toViewportPoint(attack.from), to: toViewportPoint(attack.to) }
          return <line key={attack.attackerId} x1={position.from.x} y1={position.from.y} x2={position.to.x} y2={position.to.y} className="planned-arrow" markerEnd="url(#attack-arrow)" />
        })}
        {aimingUnitId && arrowPositions.selected && (
          <>
            <line x1={arrowPositions.selected.from.x} y1={arrowPositions.selected.from.y} x2={pointer.x} y2={pointer.y} className={`aim-arrow${state.pendingYuno ? ' entry-aim-arrow' : ''}`} markerEnd="url(#attack-arrow)" />
            {state.selectedAttackerId && !aimTargetValid && <text x={pointer.x} y={pointer.y} className="aim-invalid-x" textAnchor="middle" dominantBaseline="central">×</text>}
          </>
        )}
      </svg>

      <header className="duel-header">
        <Link className="duel-exit" to="/lobby">← Salir</Link>
        <span className="duel-title">MANAZIA <small>· DUELO LOCAL</small></span>
        <span className="duel-timer">{String(Math.floor(state.timer / 60)).padStart(2, '0')}:{String(state.timer % 60).padStart(2, '0')}</span>
      </header>

      <p className="duel-message" role="status">{state.phase === 'resolving' ? 'Resolviendo los ataques preparados…' : state.message}</p>
      <section
        className={`duel-board${boardDropActive ? ' board-drop-active' : ''}`}
        aria-label="Tablero de juego; arrastra aquí una carta de tu mano para jugarla"
        onDragOver={(event) => {
          if (event.dataTransfer.types.includes('application/x-manazia-card')) {
            event.preventDefault()
            event.dataTransfer.dropEffect = 'move'
            setBoardDropActive(true)
            updateDropInsertionIndex(event.clientX)
          }
        }}
        onDragLeave={(event) => {
          if (event.currentTarget === event.target) {
            setBoardDropActive(false)
            setDropInsertionIndex(null)
          }
        }}
        onDrop={dropCardOnBoard}
      >
        <div className="duel-player opponent-player">
          <div className="duel-player-info"><strong>{enemy.name}</strong><span>{enemy.deck.length} cartas en mazo</span></div>
          <button
            ref={(element) => { if (element) heroes.current.set(enemyIndex, element); else heroes.current.delete(enemyIndex) }}
            type="button"
            className={`duel-hero${state.selectedAttackerId && taunts.length === 0 ? ' hero-targetable' : ''}${state.phase === 'resolving' && currentOrder?.targetId === null ? ' hero-hit' : ''}`}
            disabled={state.phase !== 'turn' || !state.selectedAttackerId || state.pendingYuno || taunts.length > 0}
            onClick={(event) => dispatch({ type: 'CHOOSE_TARGET', targetId: null, to: pointFrom(event.currentTarget), luckRoll: Math.random() })}
            aria-label={`${enemy.name}, ${enemy.life} de vida`}
          >{enemy.life}<small>VIDA</small>{state.phase === 'resolving' && currentOrder?.targetId === null && <span className="duel-impact-smoke" aria-hidden="true" />}</button>
          <span className="duel-mana">{enemy.mana}/{enemy.maxMana} MANÁ</span>
        </div>
        <div className="duel-row enemy-row">
          {enemy.board.length ? enemy.board.map((unit) => renderUnit(unit, false)) : <span className="duel-empty">El campo rival está vacío</span>}
        </div>
        <div className="duel-midline"><span>VS</span></div>
        <div className={`duel-row own-row${boardDropActive ? ' own-row-drop-active' : ''}`}>
          {active.board.length || (boardDropActive && draggingCardId) ? (
            <>
              {active.board.map((unit, index) => (
                <Fragment key={unit.id}>
                  {boardDropActive && draggedCard && dropInsertionIndex === index && renderDropPreview(draggedCard)}
                  {renderUnit(unit, true)}
                </Fragment>
              ))}
              {boardDropActive && draggedCard && dropInsertionIndex === active.board.length && renderDropPreview(draggedCard)}
            </>
          ) : <span className="duel-empty">Juega una carta para invocarla</span>}
        </div>
        <div className="duel-player own-player">
          <div className="duel-player-info"><strong>{active.name}</strong><span>{active.deck.length} cartas en mazo</span></div>
          <span className="duel-hero own-hero">{active.life}<small>VIDA</small></span>
          <span className="duel-mana">{active.mana}/{active.maxMana} MANÁ</span>
        </div>
      </section>

      <section className="duel-hand-section">
        <div className="duel-hand-header"><h2>Mano de {active.name}</h2><span>Turno {state.turn} · {active.name} juega</span></div>
        {state.attacks.length > 0 && (
          <div className="duel-attack-queue" aria-live="polite">
            <strong>Se resolverán al terminar el turno:</strong>
            {state.attacks.map((order) => {
              const attacker = active.board.find((unit) => unit.id === order.attackerId) ?? order.attacker
              const target = order.targetId ? enemy.board.find((unit) => unit.id === order.targetId)?.name ?? 'objetivo derrotado' : enemy.name
              const targetUnit = order.targetId ? enemy.board.find((unit) => unit.id === order.targetId) ?? order.target : null
              const damage = targetUnit
                ? targetUnit.currentHealth - receiveDamage(targetUnit, attacker, attacker.attack).currentHealth
                : attacker.attack
              return <span key={order.attackerId}>{attacker.name} → {target} · {damage} daño</span>
            })}
          </div>
        )}
        <div className="duel-hand">
          {active.hand.map((card) => (
            <button
              key={card.id}
              type="button"
              className={`duel-hand-card kind-${card.kind}${!canPlayFromHand(card) ? ' card-cannot-play' : ''}${draggingCardId === card.id ? ' card-dragging' : ''}`}
              disabled={state.phase !== 'turn'}
              draggable={canPlayFromHand(card)}
              onClick={() => setPreviewCard(card)}
              onDragStart={(event) => {
                if (!canPlayFromHand(card)) {
                  event.preventDefault()
                  return
                }
                event.dataTransfer.setData('application/x-manazia-card', card.id)
                event.dataTransfer.effectAllowed = 'move'
                setDraggingCardId(card.id)
              }}
            onDragEnd={() => { setDraggingCardId(null); setBoardDropActive(false); setDropInsertionIndex(null) }}
            >
              <img className="duel-card-artwork" src={getCardArtwork(card.kind)} alt="" />
              <span className="hand-card-cost">{card.mana}</span><span className="hand-card-id">{card.displayId}</span>
              <strong>{card.name}</strong>
              <span className="hand-card-ability">{card.ability}</span>
              <span className="hand-card-stats"><b>{card.attack} ATQ</b><b>{card.health} VIDA</b></span>
            </button>
          ))}
          {!active.hand.length && <span className="duel-empty-hand">No quedan cartas en tu mano.</span>}
        </div>
        <footer className="duel-controls">
          <span>{state.pendingYuno ? 'Selecciona una unidad rival para resolver la habilidad de Yuno.' : selected ? `Apuntando con ${selected.name}: mueve la flecha y haz clic en el objetivo. Los ataques se ejecutan al terminar el turno.` : state.selectedAttackerId ? 'Fija un objetivo o vuelve a hacer clic en tu atacante para cancelar.' : 'Selecciona una unidad preparada y fija su objetivo. Vuelve a pulsar el atacante para editar un plan.'}</span>
          {state.selectedAttackerId && <button type="button" className="duel-secondary-button" onClick={() => dispatch({ type: 'CANCEL_SELECTION' })}>Cancelar selección</button>}
          <button type="button" className="duel-end-turn" disabled={state.phase !== 'turn' || state.pendingYuno} onClick={() => dispatch({ type: 'END_TURN' })}>
            {state.attacks.length ? `Terminar turno · ${state.attacks.length} ataque(s)` : 'Terminar turno'}
          </button>
        </footer>
      </section>

      {previewCard && (
        <div className="duel-card-preview-backdrop" onClick={() => setPreviewCard(null)}>
          <section className={`duel-card-preview kind-${previewCard.kind}`} role="dialog" aria-modal="true" aria-label={`Carta ${previewCard.name}`} onClick={(event) => event.stopPropagation()}>
            <img className="duel-card-artwork" src={getCardArtwork(previewCard.kind)} alt="" />
            <button className="duel-card-preview-close" type="button" onClick={() => setPreviewCard(null)} aria-label="Cerrar vista de carta">×</button>
            <span className="duel-card-preview-cost">{previewCard.mana} MANÁ</span>
            <strong>{previewCard.name}</strong>
            <span className="duel-card-preview-ability">{previewCard.ability}</span>
            <span className="duel-card-preview-stats"><b>{previewCard.attack} ATQ</b><b>{previewCard.currentHealth ?? previewCard.health}/{previewCard.health} VIDA</b>{'armor' in previewCard && (previewCard.armor ?? 0) > 0 && <b>{previewCard.armor} ARM</b>}</span>
            <small>{canPlayFromHand(previewCard) ? 'Arrástrala al tablero para jugarla' : 'No se puede jugar ahora'}</small>
          </section>
        </div>
      )}

      {flight && currentOrder && (
        <div
          key={flight.key}
          className={`duel-flyer${currentOrder.missed ? ' duel-attack-missed' : ''}`}
          style={{
            left: flight.from.x,
            top: flight.from.y,
            '--flight-x': `${flight.to.x - flight.from.x}px`,
            '--flight-y': `${flight.to.y - flight.from.y}px`,
            '--flight-mid-x': `${(flight.to.x - flight.from.x) * .55}px`,
            '--flight-mid-y': `${(flight.to.y - flight.from.y) * .55 - 90}px`,
          } as CSSProperties}
        >
          <img className="duel-card-artwork" src={getCardArtwork(flight.card.kind)} alt="" /><span>{flight.card.name}</span><b>{flight.card.attack} ATQ</b>
        </div>
      )}

      {entryStrike && (
        <div
          key={`entry-strike-${entryStrike.key}`}
          className="duel-flyer duel-entry-flyer"
          style={{
            left: entryStrike.from.x,
            top: entryStrike.from.y,
            '--flight-x': `${entryStrike.to.x - entryStrike.from.x}px`,
            '--flight-y': `${entryStrike.to.y - entryStrike.from.y}px`,
          } as CSSProperties}
          onAnimationEnd={finishEntryAttackAnimation}
        >
          <img className="duel-card-artwork" src={getCardArtwork(entryStrike.card.kind)} alt="" />
          <span>{entryStrike.card.name}</span><b>{entryStrike.card.attack} ATQ</b>
        </div>
      )}
      {failureFlash && (
        <span
          key={`failure-${failureFlash.key}`}
          className="duel-failure-word"
          style={{ left: failureFlash.point.x, top: failureFlash.point.y }}
          onAnimationEnd={() => setFailureFlash(null)}
        >¡FALLÓ!</span>
      )}
      {healBursts.map((burst) => (
        <span
          key={`heal-${burst.unitId}-${burst.key}`}
          className="duel-heal-float"
          style={{ left: burst.point.x, top: burst.point.y }}
          onAnimationEnd={() => setHealBursts((previous) => previous.filter((item) => item.key !== burst.key))}
          aria-label={`+${burst.amount} de vida`}
        >+{burst.amount}</span>
      ))}

      {state.phase === 'resolving' && currentOrder?.deaths.map((unit) => {
        const position = arrowPositions[currentOrder.attackerId]
        const point = unit.id === currentOrder.attackerId
          ? position?.from ?? toViewportPoint(currentOrder.from)
          : position?.to ?? toViewportPoint(currentOrder.to)
        return (
          <div
            key={`death-${unit.id}-${currentOrder.attackerId}`}
            className="duel-death-break"
            style={{ left: point.x, top: point.y }}
            aria-hidden="true"
          >
            <span className="duel-death-half death-upper"><img src={getCardArtwork(unit.kind)} alt="" /></span>
            <span className="duel-death-half death-lower"><img src={getCardArtwork(unit.kind)} alt="" /></span>
            <span className="duel-death-crack" />
          </div>
        )
      })}
    </main>
  )
}
