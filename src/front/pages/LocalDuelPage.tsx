import { Fragment, useEffect, useReducer, useRef, useState } from 'react'
import type { CSSProperties, DragEvent, PointerEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { createDeveloperTestCardCollection } from './InitialSelectionPage'
import type { InitialCard, InitialPlayer } from './InitialSelectionPage'
import type { AIDifficulty } from '../types/AIDifficulty'
import { getCardArtwork } from '../utils/cardArtwork'
import { shuffle } from '../utils/shuffle'
import { InGameNavbar } from '../components/InGameNavbar'
import { AngelHeartIcon, ArmorShieldIcon, AttackFistIcon, CurseWandIcon, FireFlameIcon, HealthHeartIcon, HourglassIcon, ImmunitySwordIcon, MantrapIcon, ManaFlameIcon, PoisonSkullIcon } from '../components/CardStatIcons'
import { applySilence } from '../utils/cardStateEffects'
import '../styles/LocalDuelPage.css'

type Unit = InitialCard & { currentHealth: number; summoningSick: boolean; attackedThisTurn: boolean }
type DeadUnit = Unit & { damageReceived: number; sourceName: string }
type CardPreview = InitialCard & { currentHealth?: number }
type DuelPlayer = InitialPlayer & { life: number; board: Unit[]; mana: number; maxMana: number; fatigue: number }
type Point = { x: number; y: number }

const MAX_HAND_SIZE = 9
const MAX_BOARD_UNITS = 6
type AttackOrder = { id: string; attackerId: string; attacker: Unit; targetId: string | null; target: Unit | null; deaths: DeadUnit[]; luckRoll: number; missed: boolean; from: Point; to: Point }
type DeathRecord = { id: string; card: Unit; playerName: string; turn: number; damageReceived: number; sourceName: string }
type EffectDeathAnimation = { card: Unit; point: Point; key: number }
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
  capacityWarningToken: number
  deathHistory: DeathRecord[]
  aiDifficulty?: AIDifficulty
  developerMode: boolean
}

type Action =
  | { type: 'TICK' }
  | { type: 'PLAY_CARD'; cardId: string; boardIndex?: number; effectTargetId?: string }
  | { type: 'ADD_TEST_CARD'; playerIndex: 0 | 1; card: InitialCard; instanceId: string; effectTargetId?: string }
  | { type: 'CLEAR_TEST_BOARD' }
  | { type: 'SELECT_ATTACKER'; unitId: string; from: Point }
  | { type: 'CHOOSE_TARGET'; targetId: string | null; to: Point; luckRoll: number }
  | { type: 'YUNO_TARGET'; targetId: string; effect: 'damage' | 'magna' | 'finral' }
  | { type: 'CANCEL_SELECTION' }
  | { type: 'END_TURN' }
  | { type: 'RESOLVE_ATTACK' }
  | { type: 'AI_TURN' }

function canAttack(unit: Unit): boolean {
  const attacksUsed = unit.attacksUsed ?? (unit.attackedThisTurn ? 1 : 0)
  return !unit.summoningSick && attacksUsed < (unit.maxAttacksPerTurn ?? 1) && (unit.rootedTurns ?? 0) <= 0 && (unit.frozenTurns ?? 0) <= 0
}

function attackLimit(unit: Unit): number {
  return unit.maxAttacksPerTurn ?? 1
}

function hasEffectImmunity(unit: Unit): boolean {
  return unit.kind === 'asta' || unit.kind === 'asta-adult' || unit.kind === 'asta-devil-union' || unit.kind === 'lucifero' || (unit.immuneTurns ?? 0) > 0
}

function randomSample<T>(items: T[], amount: number): T[] {
  const remaining = [...items]
  const selected: T[] = []
  while (remaining.length > 0 && selected.length < amount) {
    selected.push(remaining.splice(Math.floor(Math.random() * remaining.length), 1)[0])
  }
  return selected
}

function receiveDamage(defender: Unit, attacker: Unit, damage: number): { currentHealth: number; armor: number } {
  const armor = defender.silenced ? 0 : (defender.armor ?? 0)
  if ((attacker.kind === 'yami' && !attacker.silenced) || armor <= 0) {
    return { currentHealth: defender.currentHealth - damage, armor }
  }
  const absorbed = Math.min(armor, damage)
  return {
    currentHealth: defender.currentHealth - (damage - absorbed),
    armor: armor - absorbed,
  }
}

function getBlockingTaunts(board: Unit[], attacks: AttackOrder[]): Unit[] {
  return board.filter((unit) => {
    if (!unit.taunt) return false
    let projected = { ...unit }
    const incoming = attacks.filter((attack) => attack.targetId === unit.id)
    for (const attack of incoming) {
      const dodges = !projected.silenced && ((projected.kind === 'luck' && attack.luckRoll < .3)
        || ((projected.kind === 'patry' || projected.kind === 'yuno-boreas') && attack.luckRoll < .1))
      if (attack.missed || dodges) continue
      if (projected.zoraWard && !projected.silenced) {
        projected = { ...projected, zoraWard: false }
        continue
      }
      const damage = receiveDamage(projected, attack.attacker, attack.attacker.attack)
      projected = { ...projected, ...damage }
      if (projected.currentHealth <= 0) {
        if (projected.reviveAvailable && !projected.revived) {
          projected = { ...projected, currentHealth: projected.health, reviveAvailable: false, revived: true }
        } else return false
      }
    }
    return true
  })
}

function recoverOrRemove(unit: Unit): Unit[] {
  if (unit.currentHealth > 0) return [unit]
  if (unit.reviveAvailable && !unit.revived) {
    return [{ ...unit, currentHealth: unit.health, reviveAvailable: false, revived: true, summoningSick: true, attackedThisTurn: false }]
  }
  return []
}

function draw(player: DuelPlayer): DuelPlayer {
  if (player.deck.length === 0) {
    const fatigue = player.fatigue + 1
    return { ...player, fatigue, life: Math.max(0, player.life - fatigue) }
  }
  const deck = [...player.deck]
  const card = deck.pop()!
  return { ...player, deck, hand: player.hand.length < MAX_HAND_SIZE ? [...player.hand, card] : player.hand }
}

function startTurn(players: [DuelPlayer, DuelPlayer], playerIndex: 0 | 1): [DuelPlayer, DuelPlayer] {
  const next = [...players] as [DuelPlayer, DuelPlayer]
  const player = next[playerIndex]
  const ursula = next[(1 - playerIndex) as 0 | 1].board.find((unit) => unit.kind === 'ursula' && !unit.silenced && unit.currentHealth > 0)
  const maxMana = Math.min(12, player.maxMana + 1)
  const board: Unit[] = player.board.flatMap<Unit>((unit): Unit[] => {
    if ((unit.banishedTurns ?? 0) > 0) {
      const banishedTurns = unit.banishedTurns! - 1
      return [{ ...unit, banishedTurns, immuneTurns: Math.max(0, (unit.immuneTurns ?? 0) - 1), summoningSick: false, attackedThisTurn: false, attacksUsed: 0, maxAttacksPerTurn: unit.jackBonusAvailable ? 2 : 1, jackBonusAvailable: false }]
    }
    const poisonTurns = Math.max(0, (unit.poisonTurns ?? 0) - 1)
    const burnTurns = Math.max(0, (unit.burnTurns ?? 0) - 1)
    const immune = hasEffectImmunity(unit)
    const langrisBoostTurns = Math.max(0, (unit.langrisBoostTurns ?? 0) - 1)
    const langrisBoost = unit.kind === 'langris' && (unit.langrisBoostTurns ?? 0) > 0 && !unit.silenced ? 1 : 0
    const mereoleonaBoost = unit.kind === 'mereoleona' && !unit.silenced && unit.attack < 10 ? 1 : 0
    return recoverOrRemove({
      ...unit,
      poisonTurns,
      burnTurns,
      immuneTurns: Math.max(0, (unit.immuneTurns ?? 0) - 1),
      langrisBoostTurns,
      attack: Math.min(10, unit.attack + langrisBoost + mereoleonaBoost),
       currentHealth: unit.currentHealth - (!immune && (unit.poisonTurns ?? 0) > 0 ? 1 : 0) - (!immune && (unit.burnTurns ?? 0) > 0 ? 1 : 0) - (!immune && ursula && unit.cursedByUrsulaId === ursula.id ? 1 : 0),
      summoningSick: false,
      attackedThisTurn: false,
      attacksUsed: 0,
      maxAttacksPerTurn: unit.jackBonusAvailable ? 2 : 1,
      jackBonusAvailable: false,
    })
  })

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
  const afterOutgoingTurn = [...players] as [DuelPlayer, DuelPlayer]
  const outgoing = afterOutgoingTurn[state.currentPlayer]
  afterOutgoingTurn[state.currentPlayer] = {
    ...outgoing,
    board: outgoing.board.map((unit) => ({
      ...unit,
      rootedTurns: Math.max(0, (unit.rootedTurns ?? 0) - 1),
      frozenTurns: Math.max(0, (unit.frozenTurns ?? 0) - 1),
    })),
  }
  const nextPlayers = startTurn(afterOutgoingTurn, nextPlayer)
  const burnedDraw = players[nextPlayer].hand.length >= MAX_HAND_SIZE && players[nextPlayer].deck.length > 0
  if (nextPlayers[nextPlayer].life <= 0) {
    return { ...state, players: nextPlayers, phase: 'finished', winner: state.currentPlayer, attacks: [], selectedAttackerId: null, message: `${nextPlayers[nextPlayer].name} perdió al quedarse sin vida.` }
  }
  return {
    ...state, players: nextPlayers, currentPlayer: nextPlayer, turn: state.turn + 1,
    timer: 60, phase: 'turn', attacks: [], resolutionIndex: 0,
    selectedAttackerId: null, selectedFrom: null, pendingYuno: false, pendingYunoUnitId: null,
    message: burnedDraw
      ? `Turno de ${nextPlayers[nextPlayer].name}. La carta robada se rompió porque la mano ya tenía ${MAX_HAND_SIZE} cartas.`
      : `Turno de ${nextPlayers[nextPlayer].name}. Roba una carta y prepara tus acciones.`,
  }
}

function createState({ initialPlayers, aiDifficulty, developerMode = false }: { initialPlayers: [InitialPlayer, InitialPlayer]; aiDifficulty?: AIDifficulty; developerMode?: boolean }): DuelState {
  const makePlayer = (player: InitialPlayer): DuelPlayer => {
    const originalCards = [...player.deck, ...player.hand]
    const cards = Array.from({ length: 3 }, (_, copyIndex) => originalCards.map((card) => ({
      ...card,
      id: `${card.id}-copy-${copyIndex + 1}`,
    }))).flat()
    const handIds = new Set(player.hand.map((card) => `${card.id}-copy-1`))
    const hand = cards.filter((card) => handIds.has(card.id))
    const deck = shuffle(cards.filter((card) => !handIds.has(card.id)))
    return {
      ...player, deck, hand, life: 30,
      board: [], mana: 0, maxMana: 0, fatigue: 0,
    }
  }
  const players: [DuelPlayer, DuelPlayer] = [makePlayer(initialPlayers[0]), makePlayer(initialPlayers[1])]
  const first = aiDifficulty ? 0 : (Math.random() < .5 ? 0 : 1) as 0 | 1
  players[first] = { ...players[first], mana: 1, maxMana: 1 }
  const started = players
  return {
    players: started, phase: 'turn', currentPlayer: first, turn: 1, timer: 60,
    attacks: [], resolutionIndex: 0, selectedAttackerId: null, selectedFrom: null,
    pendingYuno: false, pendingYunoUnitId: null, winner: null,
    message: developerMode ? 'Campo de pruebas: añade cualquier carta gratis al lado superior o inferior.' : `Empieza ${started[first].name}, elegido al azar.`,
    capacityWarningToken: 0,
    deathHistory: [],
    aiDifficulty,
    developerMode,
  }
}

function finishAttackPlanning(state: DuelState, message = 'Resolviendo ataques preparados…'): DuelState {
  if (state.pendingYuno) return { ...state, message: 'Elige el objetivo de Yuno antes de terminar el turno.' }
  if (state.attacks.length === 0) return nextTurn(state, state.players)
  const players: [DuelPlayer, DuelPlayer] = state.players.map((player) => ({
    ...player,
    board: player.board.map((unit) => ({ ...unit })),
  })) as [DuelPlayer, DuelPlayer]
  let winner: 0 | 1 | null = null
  const deathsByOrder = new Map<string, DeadUnit[]>()
  const missedOrders = new Set<string>()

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
    own.board = own.board.map((unit) => unit.id === attackerId
      ? { ...unit, attackedThisTurn: true, attacksUsed: (unit.attacksUsed ?? 0) + 1 }
      : unit)
    const targetDodges = Boolean(target && !target.silenced && ((target.kind === 'luck' && order.luckRoll < .3) || ((target.kind === 'patry' || target.kind === 'yuno-boreas') && order.luckRoll < .1)))
    if (targetDodges) {
      missedOrders.add(order.id)
      continue
    }
    if (target) {
      const targetId = target.id
      const targetSnapshot = { ...target }
      const zoraEvades = Boolean(target.zoraWard && !target.silenced)
      const targetDamage = zoraEvades
        ? { currentHealth: target.currentHealth, armor: target.armor ?? 0 }
        : receiveDamage(target, attacker, attacker.attack)
      let attackerDamageResult = zoraEvades
        ? { currentHealth: attacker.currentHealth, armor: attacker.armor ?? 0 }
        : receiveDamage(attacker, target, target.attack)
      const targetWasDamaged = !zoraEvades
      if (target.kind === 'licht' && !target.silenced && targetWasDamaged) {
        attackerDamageResult = receiveDamage({ ...attacker, ...attackerDamageResult }, target, 2)
      }
      const lifeSteal = attacker.kind === 'vanica-base' ? 1 : attacker.kind === 'vanica-100' ? 2 : 0
      if (lifeSteal && targetWasDamaged && attackerDamageResult.currentHealth > 0) {
        attackerDamageResult.currentHealth = Math.min(attacker.health, attackerDamageResult.currentHealth + lifeSteal)
      }
      const targetHealth = targetDamage.currentHealth
      const deaths: DeadUnit[] = []
      if (targetHealth <= 0) deaths.push({ ...targetSnapshot, damageReceived: Math.max(0, target.currentHealth - targetHealth), sourceName: attacker.name })
      const visibleEnemyBoard = enemy.board.filter((unit) => (unit.banishedTurns ?? 0) <= 0)
      const targetPosition = visibleEnemyBoard.findIndex((unit) => unit.id === targetId)
      const splashTargets = attacker.kind === 'megicula' && !attacker.silenced && targetWasDamaged
        ? [visibleEnemyBoard[targetPosition - 1], visibleEnemyBoard[targetPosition + 1]].filter((unit): unit is Unit => Boolean(unit))
        : []
      const splashDamage = new Map<string, { currentHealth: number; armor: number }>()
      for (const splashTarget of splashTargets) {
        const result = receiveDamage(splashTarget, attacker, 1)
        splashDamage.set(splashTarget.id, result)
        if (result.currentHealth <= 0) deaths.push({ ...splashTarget, damageReceived: Math.max(0, splashTarget.currentHealth - result.currentHealth), sourceName: attacker.name })
        if (splashTarget.kind === 'licht' && !splashTarget.silenced && result.currentHealth < splashTarget.currentHealth) {
          attackerDamageResult = receiveDamage({ ...attacker, ...attackerDamageResult }, splashTarget, 2)
        }
      }
      const attackerHealth = attackerDamageResult.currentHealth
      if (attackerHealth <= 0) deaths.push({ ...attackerSnapshot, damageReceived: Math.max(0, attackerSnapshot.currentHealth - attackerHealth), sourceName: target.name })
      const nachtRetaliation = target.kind === 'nacht' && !target.silenced && targetHealth <= 0 && attackerHealth > 0
      if (nachtRetaliation) deaths.push({ ...attackerSnapshot, currentHealth: 0, damageReceived: attackerSnapshot.currentHealth, sourceName: target.name })
      if (deaths.length) deathsByOrder.set(order.id, deaths)
      enemy.board = enemy.board
        .map((unit) => unit.id === targetId
          ? { ...unit, ...targetDamage, zoraWard: zoraEvades ? false : target.zoraWard }
          : splashDamage.has(unit.id) ? { ...unit, ...splashDamage.get(unit.id)! } : unit)
      own.board = own.board
        .map((unit) => unit.id === attackerId ? { ...unit, ...attackerDamageResult, currentHealth: nachtRetaliation ? 0 : attackerDamageResult.currentHealth } : unit)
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
      deaths: deathsByOrder.get(order.id) ?? [],
      missed: missedOrders.has(order.id),
    })),
    winner, phase: 'resolving', resolutionIndex: 0,
    selectedAttackerId: null, selectedFrom: null,
    message,
  }
}

function reduceDuel(state: DuelState, action: Action): DuelState {
  if (action.type === 'AI_TURN' && state.aiDifficulty && state.currentPlayer === 1 && state.phase === 'turn') {
    let next = state
    const difficulty = state.aiDifficulty
    const playable = [...next.players[1].hand].filter((card) => card.mana <= next.players[1].mana).sort((left, right) => right.mana - left.mana)
    const cardsToPlay = difficulty === 'Fácil' ? (playable.length ? [playable[Math.floor(Math.random() * playable.length)]] : [])
      : difficulty === 'Medio' ? playable.slice(0, 1) : playable
    for (const card of cardsToPlay) {
      if (next.players[1].board.length >= MAX_BOARD_UNITS) break
      next = reducer(next, { type: 'PLAY_CARD', cardId: card.id })
      if (next.pendingYuno) {
        const target = [...next.players[0].board].filter((unit) => !hasEffectImmunity(unit)).sort((a, b) => a.currentHealth - b.currentHealth)[0]
          ?? next.players[0].board[0]
        if (target) next = reducer(next, { type: 'YUNO_TARGET', targetId: target.id, effect: 'damage' })
      }
    }
    const attackers = [...next.players[1].board]
    for (const attacker of attackers) {
      if (!canAttack(attacker)) continue
      const enemyUnits = next.players[0].board
      const taunts = getBlockingTaunts(enemyUnits, next.attacks)
      const target = taunts.length
        ? [...taunts].sort((a, b) => a.currentHealth - b.currentHealth)[0]
        : difficulty === 'Fácil' ? enemyUnits[Math.floor(Math.random() * Math.max(1, enemyUnits.length))] : [...enemyUnits].sort((a, b) => a.currentHealth - b.currentHealth)[0]
      next = reducer(next, { type: 'SELECT_ATTACKER', unitId: attacker.id, from: { x: 0, y: 0 } })
      next = reducer(next, { type: 'CHOOSE_TARGET', targetId: target?.id ?? null, to: { x: 0, y: 0 }, luckRoll: Math.random() })
    }
    return reducer(next, { type: 'END_TURN' })
  }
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
    if (player.board.length >= MAX_BOARD_UNITS) {
      return {
        ...state,
        capacityWarningToken: state.capacityWarningToken + 1,
        message: 'No puedes tener más de 6 cartas en el campo.',
      }
    }
    if (card.mana > player.mana) return { ...state, message: 'No tienes maná suficiente para esa carta.' }
    player.hand = player.hand.filter((item) => item.id !== card.id)
    player.mana -= card.mana
    const newUnit: Unit = {
      ...card,
      currentHealth: card.health,
      summoningSick: true,
      attackedThisTurn: false,
      attacksUsed: 0,
      maxAttacksPerTurn: 1,
      jackBonusAvailable: card.kind === 'jack',
      langrisBoostTurns: card.kind === 'langris' ? 3 : undefined,
      immuneTurns: card.kind === 'zagred' ? 1 : 0,
    }
    const boardIndex = Math.max(0, Math.min(action.boardIndex ?? player.board.length, player.board.length))
    player.board.splice(boardIndex, 0, newUnit)
    players[playerIndex] = player
    players[enemyIndex] = { ...players[enemyIndex], board: [...players[enemyIndex].board] }
    const enemies = players[enemyIndex].board.filter((unit) => (unit.banishedTurns ?? 0) <= 0)
    const randomEnemy = () => enemies[Math.floor(Math.random() * enemies.length)]

    if (card.kind === 'lucifero') {
      const affected = new Set(enemies.filter((unit) => !hasEffectImmunity(unit)).map((unit) => unit.id))
      players[enemyIndex].board = players[enemyIndex].board.flatMap((unit) => {
        if (!affected.has(unit.id)) return [unit]
        return recoverOrRemove({
          ...unit,
          attack: Math.max(0, unit.attack - 2),
          health: Math.max(1, unit.health - 2),
          currentHealth: unit.currentHealth - 2,
        })
      })
      return { ...state, players, selectedAttackerId: null, selectedFrom: null, message: affected.size ? `Lucifero debilita a ${affected.size} enemigo${affected.size === 1 ? '' : 's'} con −2 de ataque y vida.` : 'Lucifero entra; no hay enemigos vulnerables a su pasiva.' }
    }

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
    if (card.kind === 'noelle-valkyrie') {
      player.board = player.board.map((unit) => ({ ...unit, armor: (unit.armor ?? 0) + 3 }))
      return { ...state, players, selectedAttackerId: null, selectedFrom: null, message: 'Noelle (Valkiria) otorga 3 de armadura a todos tus aliados.' }
    }
    if (card.kind === 'yuno-boreas') {
      const target = randomEnemy()
      if (target && !hasEffectImmunity(target)) {
        const damage = receiveDamage(target, newUnit, 2)
        players[enemyIndex].board = players[enemyIndex].board.flatMap((unit) => unit.id === target.id ? recoverOrRemove({ ...unit, ...damage }) : [unit])
      }
      return { ...state, players, selectedAttackerId: null, selectedFrom: null, message: !target ? 'Yuno (Espíritu de Boreas) entra, pero no hay enemigos.' : hasEffectImmunity(target) ? `${target.name} es inmune al golpe de Yuno.` : `Yuno (Espíritu de Boreas) hace 2 de daño a ${target.name}.` }
    }
    if (card.kind === 'charmy') {
      player.board = player.board.map((unit) => ({ ...unit, attack: unit.attack + 1 }))
      return { ...state, players, selectedAttackerId: null, selectedFrom: null, message: 'Charmy entra y da +1 de ataque a todos tus aliados.' }
    }
    if (card.kind === 'fuegoleon') {
      const vulnerableEnemies = enemies.filter((unit) => !hasEffectImmunity(unit))
      const target = randomSample(vulnerableEnemies, 1)[0] ?? randomEnemy()
      const immune = target ? hasEffectImmunity(target) : false
      if (target && !immune) players[enemyIndex].board = players[enemyIndex].board.map((unit) => unit.id === target.id ? { ...unit, burnTurns: 3 } : unit)
      return { ...state, players, selectedAttackerId: null, selectedFrom: null, message: !target ? 'Fuegoleon entra, pero no hay enemigos para quemar.' : immune ? `${target.name} es inmune al fuego.` : `${target.name} queda quemado durante 3 turnos.` }
    }
    if (card.kind === 'julius') {
      const targets = enemies.filter((unit) => !hasEffectImmunity(unit))
      if (targets.length) players[enemyIndex].board = players[enemyIndex].board.map((unit) => targets.some((target) => target.id === unit.id) ? { ...unit, frozenTurns: 1 } : unit)
      return { ...state, players, selectedAttackerId: null, selectedFrom: null, message: targets.length ? `Julius congela a todos los enemigos durante 1 turno.` : 'Julius entra, pero no hay enemigos vulnerables que congelar.' }
    }
    if (card.kind === 'asta-devil-union') {
      const targets = randomSample(enemies.filter((unit) => !hasEffectImmunity(unit)), 2)
      if (targets.length) {
        const damageByTarget = new Map(targets.map((target) => [target.id, receiveDamage(target, newUnit, card.attack)]))
        players[enemyIndex].board = players[enemyIndex].board.flatMap((unit) => {
          const damage = damageByTarget.get(unit.id)
          return damage ? recoverOrRemove({ ...unit, ...damage }) : [unit]
        })
      }
      return { ...state, players, selectedAttackerId: null, selectedFrom: null, message: targets.length ? `Asta (Unión Demoníaca) golpea a ${targets.map((unit) => unit.name).join(' y ')} por ${card.attack} de daño.` : 'Asta entra, pero no hay enemigos vulnerables a los que golpear.' }
    }
    if (card.kind === 'fana') {
      const marsIsPresent = player.board.some((unit) => unit.kind === 'mars')
      player.board = player.board.map((unit) => {
        if (unit.kind === 'mars' && !unit.marsFanaBonusApplied) return { ...unit, attack: unit.attack + 3, health: unit.health + 3, currentHealth: unit.currentHealth + 3, marsFanaBonusApplied: true }
        if (unit.id === card.id && marsIsPresent && !unit.fanaMarsBonusApplied) return { ...unit, attack: unit.attack + 2, health: unit.health + 2, currentHealth: unit.currentHealth + 2, fanaMarsBonusApplied: true }
        return unit
      })
      return { ...state, players, selectedAttackerId: null, selectedFrom: null, message: marsIsPresent ? 'Fana obtiene +2 de ataque y +2 de vida gracias a Mars.' : 'Fana entra en juego; su bonificación se activa si Mars está en tu campo.' }
    }
    if (card.kind === 'mars') {
      const fanas = player.board.filter((unit) => unit.kind === 'fana')
      player.board = player.board.map((unit) => {
        if (unit.id === card.id && fanas.length) return { ...unit, attack: unit.attack + 3, health: unit.health + 3, currentHealth: unit.currentHealth + 3, marsFanaBonusApplied: true }
        if (unit.kind === 'fana' && !unit.fanaMarsBonusApplied) return { ...unit, attack: unit.attack + 2, health: unit.health + 2, currentHealth: unit.currentHealth + 2, fanaMarsBonusApplied: true }
        return unit
      })
      return { ...state, players, selectedAttackerId: null, selectedFrom: null, message: fanas.length ? `Mars y Fana se potencian mutuamente.` : 'Mars entra en juego.' }
    }
    if (card.kind === 'nozel' || card.kind === 'zenon-base' || card.kind === 'zenon-100') {
      const armor = card.kind === 'nozel' ? 3 : card.kind === 'zenon-base' ? 2 : 4
      player.board = player.board.map((unit) => unit.id === card.id ? { ...unit, armor } : unit)
      return { ...state, players, selectedAttackerId: null, selectedFrom: null, message: `${card.name} entra con ${armor} de armadura.` }
    }
    if (card.kind === 'rhya') {
      const strongestAlly = player.board.filter((unit) => unit.id !== card.id).sort((left, right) => right.attack - left.attack)[0]
      if (strongestAlly) player.board = player.board.map((unit) => unit.id === card.id ? { ...unit, attack: strongestAlly.attack } : unit)
      return { ...state, players, selectedAttackerId: null, selectedFrom: null, message: strongestAlly ? `Rhya copia los ${strongestAlly.attack} de ataque de ${strongestAlly.name}.` : 'Rhya entra, pero no tiene un aliado cuyo ataque copiar.' }
    }
    if (card.kind === 'lilith-naamah') {
      const copiesToSummon = Math.min(1, MAX_BOARD_UNITS - player.board.length)
      for (let copyIndex = 0; copyIndex < copiesToSummon; copyIndex += 1) {
        player.board.push({ ...newUnit, id: `${card.id}-copy-${copyIndex + 1}`, displayId: `${card.displayId}-C${copyIndex + 1}`, summoningSick: true, attacksUsed: 0, attackedThisTurn: false })
      }
      return { ...state, players, selectedAttackerId: null, selectedFrom: null, message: copiesToSummon ? `Lilith y Naamah invocan ${copiesToSummon} copia${copiesToSummon === 1 ? '' : 's'}.` : 'No queda espacio en el campo para sus copias.' }
    }
    if (card.kind === 'rill') {
      const count = Math.min(2, MAX_BOARD_UNITS - player.board.length)
      for (let index = 0; index < count; index += 1) {
        player.board.push({
          ...card,
          id: `${card.id}-decoy-${index + 1}`,
          displayId: `${card.displayId}-D${index + 1}`,
          kind: 'rill-decoy',
          name: 'Señuelo de Rill',
          attack: 0,
          health: 1,
          currentHealth: 1,
          mana: 0,
          armor: 0,
          taunt: true,
          ability: 'Provocar. 1 de vida y 0 de ataque.',
          summoningSick: true,
          attacksUsed: 0,
          maxAttacksPerTurn: 1,
          attackedThisTurn: false,
        })
      }
      return { ...state, players, selectedAttackerId: null, selectedFrom: null, message: `Rill invoca ${count} señuelo${count === 1 ? '' : 's'} con Provocar.` }
    }
    if (card.kind === 'gauche') {
      const closest = player.board.filter((unit) => unit.id !== card.id).sort((a, b) => Math.abs(player.board.indexOf(a) - player.board.indexOf(newUnit)) - Math.abs(player.board.indexOf(b) - player.board.indexOf(newUnit)))[0]
      if (closest && player.board.length < MAX_BOARD_UNITS) player.board.push({ ...closest, id: `${card.id}-clone`, displayId: `${closest.displayId}-C`, currentHealth: closest.currentHealth, summoningSick: true, attackedThisTurn: false, attacksUsed: 0, maxAttacksPerTurn: 1, jackBonusAvailable: closest.kind === 'jack', armor: closest.armor, reviveAvailable: closest.reviveAvailable })
      return { ...state, players, selectedAttackerId: null, selectedFrom: null, message: closest ? `Gauche clona a ${closest.name}.` : 'Gauche entra, pero no hay un aliado que pueda clonar.' }
    }
    if (card.kind === 'secre') {
      const allies = player.board.filter((unit) => unit.id !== card.id)
      const ally = allies[Math.floor(Math.random() * allies.length)] ?? newUnit
      player.board = player.board.map((unit) => unit.id === ally.id ? { ...unit, attack: unit.attack + 2, health: unit.health + 1, currentHealth: unit.currentHealth + 1 } : unit)
      return { ...state, players, selectedAttackerId: null, selectedFrom: null, message: `Secre otorga +2 de ataque y +1 de vida a ${ally.name}.` }
    }
    if (card.kind === 'vanessa') {
      const allies = player.board.filter((unit) => unit.id !== card.id)
      const ally = allies[Math.floor(Math.random() * allies.length)] ?? newUnit
      player.board = player.board.map((unit) => unit.id === ally.id ? { ...unit, reviveAvailable: true } : unit)
      return { ...state, players, selectedAttackerId: null, selectedFrom: null, message: `Vanessa concede una resurrección a ${ally.name}.` }
    }
    if (card.kind === 'zora') {
      player.board = player.board.map((unit) => unit.id === card.id ? { ...unit, zoraWard: true } : unit)
      return { ...state, players, selectedAttackerId: null, selectedFrom: null, message: 'Zora prepara su trampa: anulará el primer ataque que reciba.' }
    }
    if (card.kind === 'gordon') {
      const target = randomEnemy()
      const immune = target ? hasEffectImmunity(target) : false
      if (target && !immune) players[enemyIndex].board = players[enemyIndex].board.map((unit) => unit.id === target.id ? { ...unit, poisonTurns: 2 } : unit)
      return { ...state, players, selectedAttackerId: null, selectedFrom: null, message: !target ? 'Gordon entra, pero no hay enemigos para envenenar.' : immune ? `${target.name} es inmune al veneno.` : `${target.name} queda envenenado durante 2 turnos.` }
    }
    if (card.kind === 'ursula') {
      const target = randomEnemy()
      const immune = target ? hasEffectImmunity(target) : false
      if (target && !immune) {
        players[enemyIndex].board = players[enemyIndex].board.map((unit) => unit.id === target.id ? { ...unit, cursedByUrsulaId: card.id } : unit)
      }
      return { ...state, players, selectedAttackerId: null, selectedFrom: null, message: !target ? 'Ursula entra, pero no hay enemigos para maldecir.' : immune ? `${target.name} es inmune a la maldición de Ursula.` : `Ursula maldice a ${target.name}; perderá 1 de vida al inicio de cada turno mientras ella siga viva.` }
    }
    if (card.kind === 'grey') {
      const target = randomEnemy()
      if (target && !hasEffectImmunity(target)) {
        players[enemyIndex].board = players[enemyIndex].board.map((unit) => unit.id === target.id ? applySilence(unit) : unit)
      }
      return { ...state, players, selectedAttackerId: null, selectedFrom: null, message: target ? `${target.name} queda silenciado.` : 'Grey entra, pero no hay enemigos para silenciar.' }
    }
    if (card.kind === 'henry') {
      const target = randomEnemy()
      if (target && !hasEffectImmunity(target) && !target.silenced) players[enemyIndex].board = players[enemyIndex].board.map((unit) => unit.id === target.id ? { ...unit, attack: 1, health: 1, currentHealth: 1 } : unit)
      return { ...state, players, selectedAttackerId: null, selectedFrom: null, message: target ? `Henry reduce las estadísticas de ${target.name} a 1/1.` : 'Henry entra, pero no hay enemigos para debilitar.' }
    }
    if (card.kind === 'charlotte') {
      const targets = randomSample(enemies.filter((unit) => !hasEffectImmunity(unit)), 2)
      if (targets.length) players[enemyIndex].board = players[enemyIndex].board.map((unit) => targets.some((target) => target.id === unit.id) ? { ...unit, rootedTurns: 2 } : unit)
      return { ...state, players, selectedAttackerId: null, selectedFrom: null, message: targets.length ? `Charlotte enraíza a ${targets.map((unit) => unit.name).join(' y ')} durante 2 turnos.` : 'Charlotte entra, pero no hay enemigos vulnerables que enraizar.' }
    }
    if (card.kind === 'dante-100') {
      const reduction = 2
      const targets = randomSample(enemies.filter((unit) => !hasEffectImmunity(unit)), 2)
      if (targets.length) players[enemyIndex].board = players[enemyIndex].board.flatMap((unit) => {
        if (!targets.some((target) => target.id === unit.id)) return [unit]
        return recoverOrRemove({ ...unit, attack: Math.max(0, unit.attack - reduction), health: Math.max(0, unit.health - reduction), currentHealth: unit.currentHealth - reduction })
      })
      return { ...state, players, selectedAttackerId: null, selectedFrom: null, message: targets.length ? `${card.name} reduce en ${reduction} el ataque y la vida de ${targets.map((unit) => unit.name).join(' y ')}.` : `${card.name} entra, pero no hay enemigos vulnerables.` }
    }
    if (card.kind === 'dorothy') {
      const vulnerableEnemies = enemies.filter((unit) => !hasEffectImmunity(unit))
      const target = vulnerableEnemies.find((unit) => unit.id === action.effectTargetId) ?? randomSample(vulnerableEnemies, 1)[0]
      if (target) players[enemyIndex].board = players[enemyIndex].board.flatMap((unit) => unit.id === target.id ? recoverOrRemove({ ...unit, currentHealth: 0 }) : [unit])
      return { ...state, players, selectedAttackerId: null, selectedFrom: null, message: target ? `Dorothy destruye a ${target.name}.` : 'Dorothy entra, pero no hay enemigos vulnerables que destruir.' }
    }
    if (card.kind === 'yuno' || card.kind === 'yuno-adult' || card.kind === 'magna' || card.kind === 'finral') {
      if (enemies.length > 0) {
        const effect = card.kind === 'magna' ? 'magna' : card.kind === 'finral' ? 'finral' : 'damage'
        const instruction = effect === 'magna' ? 'elige un rival para copiar sus estadísticas' : effect === 'finral' ? 'elige un rival para desterrarlo durante 2 turnos' : `elige un rival para hacerle ${card.kind === 'yuno-adult' ? 2 : 1} de daño`
        return { ...state, players, pendingYuno: true, pendingYunoUnitId: card.id, selectedAttackerId: null, selectedFrom: null, message: `${card.name} entra en juego: ${instruction}.` }
      }
    }
    return { ...state, players, selectedAttackerId: null, selectedFrom: null, message: `${card.name} entra en juego. No podrá atacar hasta tu siguiente turno.` }
  }

  if (action.type === 'YUNO_TARGET' && state.phase === 'turn' && state.pendingYuno) {
    const enemyIndex = (1 - state.currentPlayer) as 0 | 1
    const players = [...state.players] as [DuelPlayer, DuelPlayer]
    players[enemyIndex] = { ...players[enemyIndex], board: [...players[enemyIndex].board] }
    players[state.currentPlayer] = { ...players[state.currentPlayer], board: [...players[state.currentPlayer].board] }
    const enemy = players[enemyIndex]
    const target = enemy.board.find((unit) => unit.id === action.targetId)
    if (!target) return state
    const source = state.players[state.currentPlayer].board.find((unit) => unit.id === state.pendingYunoUnitId)
    const effect = source?.kind === 'magna' ? 'magna' : source?.kind === 'finral' ? 'finral' : 'damage'
    if (hasEffectImmunity(target)) {
      return { ...state, pendingYuno: false, pendingYunoUnitId: null, message: `${target.name} es inmune a efectos secundarios.` }
    }
    if (effect === 'magna' && source) {
      players[state.currentPlayer].board = players[state.currentPlayer].board.map((unit) => unit.id === source.id
        ? { ...unit, attack: target.attack, health: target.health, currentHealth: target.currentHealth, chainedTargetId: target.id }
        : unit)
      return { ...state, players, pendingYuno: false, pendingYunoUnitId: null, message: `Magna se enlaza a ${target.name} y copia sus estadísticas.` }
    }
    if (effect === 'finral') {
      players[enemyIndex].board = players[enemyIndex].board.map((unit) => unit.id === target.id ? { ...unit, banishedTurns: 2 } : unit)
      return { ...state, players, pendingYuno: false, pendingYunoUnitId: null, message: `${target.name} desaparece durante 2 turnos.` }
    }
    const damageAmount = source?.kind === 'yuno-adult' ? 2 : 1
    const damage = source ? receiveDamage(target, source, damageAmount) : { currentHealth: target.currentHealth - damageAmount, armor: target.armor ?? 0 }
    const hp = damage.currentHealth
    enemy.board = enemy.board.flatMap((unit) => unit.id === target.id
      ? recoverOrRemove({ ...unit, ...damage })
      : [unit])
    players[enemyIndex] = enemy
    return {
      ...state,
      players,
      pendingYuno: false,
      pendingYunoUnitId: null,
      message: hp < target.currentHealth
        ? `${target.name} recibe ${damageAmount} de daño de Yuno.`
        : damage.armor < (target.armor ?? 0) ? `La armadura de ${target.name} absorbe el ataque de Yuno.` : `El ataque de Yuno no hace daño a ${target.name}.`,
    }
  }

  if (action.type === 'SELECT_ATTACKER' && state.phase === 'turn' && !state.pendingYuno) {
    const player = state.players[state.currentPlayer]
    const unit = player.board.find((item) => item.id === action.unitId)
    if (!unit) return state
    const existingOrders = state.attacks.filter((attack) => attack.attackerId === unit.id)
    if (existingOrders.length >= attackLimit(unit)) {
      const editedOrder = existingOrders[existingOrders.length - 1]
      return {
        ...state,
        attacks: state.attacks.filter((attack) => attack.id !== editedOrder.id),
        selectedAttackerId: unit.id, selectedFrom: action.from,
        message: `${unit.name}: elige el nuevo objetivo para editar ese ataque.`,
      }
    }
    if (!canAttack(unit)) {
      const message = unit.summoningSick
        ? 'Esa unidad acaba de entrar en juego; podrá atacar en tu siguiente turno.'
        : (unit.rootedTurns ?? 0) > 0 ? 'Esa unidad está enraizada y no puede atacar este turno.'
          : (unit.frozenTurns ?? 0) > 0 ? 'Esa unidad está congelada y no puede atacar este turno.'
            : 'Esa unidad ya tiene todos sus ataques preparados o ya atacó este turno.'
      return { ...state, selectedAttackerId: null, selectedFrom: null, message }
    }
    const nextAttack = existingOrders.length + 1
    return { ...state, selectedAttackerId: unit.id, selectedFrom: action.from, message: `${unit.name} seleccionada para ${nextAttack > 1 ? `su ataque ${nextAttack}` : 'atacar'}. Apunta a una unidad rival o a su héroe.` }
  }

  if (action.type === 'CHOOSE_TARGET' && state.phase === 'turn' && state.selectedAttackerId && !state.pendingYuno) {
    const enemy = state.players[(1 - state.currentPlayer) as 0 | 1]
    const taunts = getBlockingTaunts(enemy.board, state.attacks)
    if (taunts.length && (action.targetId === null || !taunts.some((unit) => unit.id === action.targetId))) {
      return { ...state, message: `Provocar obliga a atacar primero a ${taunts.map((unit) => unit.name).join(', ')}.` }
    }
    const attacker = state.players[state.currentPlayer].board.find((unit) => unit.id === state.selectedAttackerId)
    if (!attacker || !canAttack(attacker)) {
      return { ...state, selectedAttackerId: null, selectedFrom: null, message: 'El atacante ya no está disponible. Selecciona otra unidad.' }
    }
    const target = action.targetId ? enemy.board.find((unit) => unit.id === action.targetId) : null
    const plannedByAttacker = state.attacks.filter((item) => item.attackerId === attacker.id).length
    if (plannedByAttacker >= attackLimit(attacker)) return { ...state, selectedAttackerId: null, selectedFrom: null, message: `${attacker.name} ya tiene todos sus ataques preparados.` }
    const order: AttackOrder = {
      id: `${attacker.id}-attack-${plannedByAttacker + 1}`,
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
      attacks: [...state.attacks, order],
      selectedAttackerId: null, selectedFrom: null,
      message: target
        ? `Ataque ${plannedByAttacker + 1} preparado: ${attacker.name} → ${target.name} (${plannedDamage} de daño). Se aplicará al terminar el turno.`
        : `Ataque ${plannedByAttacker + 1} preparado: ${attacker.name} → héroe rival (${attacker.attack} de daño). Se aplicará al terminar el turno.`,
    }
  }

  if (action.type === 'CANCEL_SELECTION') {
    return { ...state, selectedAttackerId: null, selectedFrom: null, message: 'Selección de atacante cancelada.' }
  }

  if (action.type === 'END_TURN' && state.phase === 'turn') return finishAttackPlanning(state)

  if (action.type === 'RESOLVE_ATTACK' && state.phase === 'resolving') {
    const currentOrder = state.attacks[state.resolutionIndex]
    if (!currentOrder) return state
    const dyingIds = new Set(currentOrder.deaths.map((unit) => unit.id))
    const players: [DuelPlayer, DuelPlayer] = state.players.map((player) => ({
      ...player,
      board: player.board.flatMap((unit) => dyingIds.has(unit.id) ? recoverOrRemove(unit) : [unit]),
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

function reducer(state: DuelState, action: Action): DuelState {
  if (action.type === 'CLEAR_TEST_BOARD' && state.developerMode) {
    const players: [DuelPlayer, DuelPlayer] = [
      { ...state.players[0], board: [] },
      { ...state.players[1], board: [] },
    ]
    return { ...state, players, selectedAttackerId: null, selectedFrom: null, pendingYuno: false, pendingYunoUnitId: null, message: 'Se limpió el tablero de ambos jugadores.' }
  }
  if (action.type === 'ADD_TEST_CARD' && state.developerMode && state.phase !== 'finished') {
    const player = state.players[action.playerIndex]
    if (player.board.length >= MAX_BOARD_UNITS) return { ...state, message: 'El campo admite un máximo de 6 cartas por jugador.' }
    const testCard: InitialCard = {
      ...action.card,
      id: action.instanceId,
    }
    const simulatedPlayers: [DuelPlayer, DuelPlayer] = state.players.map((candidate, index) => index === action.playerIndex
      ? { ...candidate, board: [...candidate.board], hand: [...candidate.hand, testCard], mana: Math.max(candidate.mana, testCard.mana), maxMana: Math.max(candidate.maxMana, testCard.mana) }
      : { ...candidate, board: [...candidate.board], hand: [...candidate.hand] }
    ) as [DuelPlayer, DuelPlayer]
    const simulated = reduceDuel(
      { ...state, players: simulatedPlayers, currentPlayer: action.playerIndex, selectedAttackerId: null, selectedFrom: null, pendingYuno: false, pendingYunoUnitId: null },
      { type: 'PLAY_CARD', cardId: action.instanceId, effectTargetId: action.effectTargetId },
    )
    return {
      ...simulated,
      currentPlayer: simulated.pendingYuno ? action.playerIndex : state.currentPlayer,
      selectedAttackerId: null,
      selectedFrom: null,
      message: simulated.pendingYuno
        ? simulated.message
        : `${action.card.name} invocado en el campo de ${player.name}; sus efectos de entrada se activaron sin coste.`,
    }
  }
  const next = reduceDuel(state, action)
  if (next === state) return state

  const livingUnits = new Set(next.players.flatMap((player) => player.board.map((unit) => unit.id)))
  const deaths = state.players.flatMap((player) => player.board
    .filter((unit) => !livingUnits.has(unit.id))
    .map((unit) => {
      const attackDeath = action.type === 'RESOLVE_ATTACK'
        ? state.attacks[state.resolutionIndex]?.deaths.find((deadUnit) => deadUnit.id === unit.id)
        : undefined
      return {
        id: unit.id,
        card: unit,
        playerName: player.name,
        turn: state.turn,
        damageReceived: attackDeath?.damageReceived ?? Math.max(0, unit.currentHealth),
        sourceName: attackDeath?.sourceName ?? 'Efecto de juego',
      }
    }))

  return deaths.length
    ? { ...next, deathHistory: [...state.deathHistory, ...deaths] }
    : next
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

export function LocalDuelPage({ initialPlayers, aiDifficulty, developerMode = false }: { initialPlayers: [InitialPlayer, InitialPlayer]; aiDifficulty?: AIDifficulty; developerMode?: boolean }) {
  const navigate = useNavigate()
  const [state, dispatch] = useReducer(reducer, { initialPlayers, aiDifficulty, developerMode }, createState)
  const [testCardPickerOpen, setTestCardPickerOpen] = useState(false)
  const [testCardSearch, setTestCardSearch] = useState('')
  const [pointer, setPointer] = useState<Point>({ x: 0, y: 0 })
  const [aimTargetValid, setAimTargetValid] = useState(false)
  const [, refreshViewport] = useState(0)
  const [arrowPositions, setArrowPositions] = useState<Record<string, { from: Point; to: Point }>>({})
  const [chainPositions, setChainPositions] = useState<Record<string, { from: Point; to: Point }>>({})
  const [flight, setFlight] = useState<{ from: Point; to: Point; card: Unit; key: number } | null>(null)
  const [deathAnimationPosition, setDeathAnimationPosition] = useState<Point | null>(null)
  const [effectDeathAnimation, setEffectDeathAnimation] = useState<EffectDeathAnimation | null>(null)
  const [entryStrike, setEntryStrike] = useState<{ from: Point; to: Point; card: Unit; failed: boolean; key: number } | null>(null)
  const [failureFlash, setFailureFlash] = useState<{ point: Point; key: number } | null>(null)
  const [healBursts, setHealBursts] = useState<Array<{ unitId: string; amount: number; point: Point; key: number }>>([])
  const [previewCard, setPreviewCard] = useState<CardPreview | null>(null)
  const [banishingUnitId, setBanishingUnitId] = useState<string | null>(null)
  const [dismissedCapacityWarning, setDismissedCapacityWarning] = useState(0)
  const [deathPreview, setDeathPreview] = useState<DeathRecord | null>(null)
  const deathHistoryRef = useRef<HTMLDivElement>(null)
  const [draggingCardId, setDraggingCardId] = useState<string | null>(null)
  const [boardDropActive, setBoardDropActive] = useState(false)
  const [dropInsertionIndex, setDropInsertionIndex] = useState<number | null>(null)
  const duelBoardRef = useRef<HTMLElement>(null)
  const opponentPlayerHeaderRef = useRef<HTMLDivElement>(null)
  const duelMidlineRef = useRef<HTMLDivElement>(null)
  const playerUtilityRef = useRef<HTMLElement>(null)
  const units = useRef(new Map<string, HTMLButtonElement>())
  const heroes = useRef(new Map<number, HTMLElement>())
  const entryStrikeIndex = useRef(0)
  const healBurstIndex = useRef(0)
  const attackFailureIndex = useRef(0)
  const effectDeathIndex = useRef(0)
  const active = state.players[state.currentPlayer]
  const isBoardAtCapacity = active.board.length >= MAX_BOARD_UNITS
  const enemyIndex = (1 - state.currentPlayer) as 0 | 1
  const enemy = state.players[enemyIndex]
  const isAiTurn = Boolean(aiDifficulty && state.currentPlayer === 1)
  const upperPlayer = isAiTurn ? active : enemy
  const lowerPlayer = isAiTurn ? enemy : active
  const upperPlayerIndex = isAiTurn ? state.currentPlayer : enemyIndex
  const lowerPlayerIndex = isAiTurn ? enemyIndex : state.currentPlayer
  const taunts = getBlockingTaunts(enemy.board, state.attacks)
  const draggedCard = active.hand.find((card) => card.id === draggingCardId)
  const currentOrder = state.phase === 'resolving' ? state.attacks[state.resolutionIndex] : null
  const aimingUnitId = state.selectedAttackerId ?? (state.pendingYuno ? state.pendingYunoUnitId : null)
  const developerTestCards = developerMode
    ? createDeveloperTestCardCollection().filter((card) => card.name.toLocaleLowerCase().includes(testCardSearch.trim().toLocaleLowerCase()))
    : []
  const showCapacityWarning = state.capacityWarningToken > dismissedCapacityWarning

  useEffect(() => {
    if (!showCapacityWarning) return
    const warningToken = state.capacityWarningToken
    const timeout = window.setTimeout(() => setDismissedCapacityWarning(warningToken), 3000)
    return () => window.clearTimeout(timeout)
  }, [showCapacityWarning, state.capacityWarningToken])

  useEffect(() => {
    const midline = duelMidlineRef.current
    const utility = playerUtilityRef.current
    const opponentHeader = opponentPlayerHeaderRef.current
    if (!midline || !utility || !opponentHeader) return

    const updateDividerPosition = () => {
      const bounds = midline.getBoundingClientRect()
      const opponentBounds = opponentHeader.getBoundingClientRect()
      utility.style.setProperty('--duel-divider-y', `${bounds.top + bounds.height / 2}px`)
      utility.style.setProperty('--duel-opponent-row-y', `${opponentBounds.top + opponentBounds.height / 2}px`)
    }
    const observer = new ResizeObserver(updateDividerPosition)
    observer.observe(midline)
    observer.observe(opponentHeader)
    window.addEventListener('resize', updateDividerPosition)
    updateDividerPosition()
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', updateDividerPosition)
    }
  }, [])

  useEffect(() => {
    const history = deathHistoryRef.current
    if (history) history.scrollTop = history.scrollHeight
  }, [state.deathHistory.length])

  useEffect(() => {
    if (state.phase !== 'resolving' || !currentOrder?.deaths.length) return
    const frame = window.requestAnimationFrame(() => {
      const bounds = duelBoardRef.current?.getBoundingClientRect()
      setDeathAnimationPosition(bounds
        ? { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 }
        : { x: window.innerWidth / 2, y: window.innerHeight / 2 })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [currentOrder, state.phase])

  useEffect(() => {
    if (state.phase === 'finished' || developerMode) return
    const interval = window.setInterval(() => dispatch({ type: 'TICK' }), 1000)
    return () => window.clearInterval(interval)
  }, [developerMode, state.phase])

  useEffect(() => {
    if (!aiDifficulty || state.phase !== 'turn' || state.currentPlayer !== 1) return
    const timer = window.setTimeout(() => dispatch({ type: 'AI_TURN' }), 3000)
    return () => window.clearTimeout(timer)
  }, [aiDifficulty, state.phase, state.currentPlayer, state.turn])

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
        positions[attack.id] = {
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
      const chains: Record<string, { from: Point; to: Point }> = {}
      for (const unit of state.players.flatMap((player) => player.board)) {
        if (!unit.chainedTargetId) continue
        const from = center(units.current.get(unit.id) ?? null)
        const to = center(units.current.get(unit.chainedTargetId) ?? null)
        if (from && to) chains[unit.id] = { from: toViewportPoint(from), to: toViewportPoint(to) }
      }
      setChainPositions(chains)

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
  }, [currentOrder, state.phase, state.attacks, state.players, state.selectedAttackerId, state.selectedFrom, state.pendingYuno, state.pendingYunoUnitId, aimingUnitId, enemyIndex, active.board])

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
        setEntryStrike({ from, to, card: source, failed: hasEffectImmunity(target), key: entryStrikeIndex.current })
    }
  }

  function finishEntryAttackAnimation() {
    if (entryStrike?.failed) setFailureFlash({ point: entryStrike.to, key: entryStrike.key })
    setEntryStrike(null)
  }

  function startEffectDeathAnimation(target: Unit) {
    const element = units.current.get(target.id)
    if (!element) return
    const point = center(element)
    if (!point) return
    effectDeathIndex.current += 1
    setEffectDeathAnimation({
      card: target,
      point,
      key: effectDeathIndex.current,
    })
  }

  function playCard(card: InitialCard, boardIndex?: number) {
    if (card.kind === 'mimosa' && active.board.length < MAX_BOARD_UNITS) {
      const bursts = active.board.flatMap((unit) => {
        const amount = Math.min(3, unit.health - unit.currentHealth)
        const point = center(units.current.get(unit.id) ?? null)
        if (amount <= 0 || !point) return []
        healBurstIndex.current += 1
        return [{ unitId: unit.id, amount, point, key: healBurstIndex.current }]
      })
      setHealBursts((previous) => [...previous, ...bursts])
    }
    const effectTarget = card.kind === 'dorothy' && canPlayFromHand(card) && active.board.length < MAX_BOARD_UNITS
      ? randomSample(enemy.board.filter((unit) => (unit.banishedTurns ?? 0) <= 0 && !hasEffectImmunity(unit)), 1)[0]
      : undefined
    if (effectTarget) startEffectDeathAnimation(effectTarget)
    dispatch({ type: 'PLAY_CARD', cardId: card.id, boardIndex, effectTargetId: effectTarget?.id })
  }

  function addDeveloperTestCard(card: InitialCard, playerIndex: 0 | 1) {
    const opponentIndex = (1 - playerIndex) as 0 | 1
    const effectTarget = card.kind === 'dorothy'
      ? randomSample(state.players[opponentIndex].board.filter((unit) => (unit.banishedTurns ?? 0) <= 0 && !hasEffectImmunity(unit)), 1)[0]
      : undefined
    if (effectTarget) startEffectDeathAnimation(effectTarget)
    const instanceId = `test-${playerIndex === 0 ? 'lower' : 'upper'}-${Date.now()}-${Math.random().toString(36).slice(2)}`
    dispatch({ type: 'ADD_TEST_CARD', playerIndex, card, instanceId, effectTargetId: effectTarget?.id })
  }

  function canPlayFromHand(card: InitialCard): boolean {
    return state.phase === 'turn'
      && !state.pendingYuno
      && card.mana <= active.mana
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
    const isBanishing = banishingUnitId === unit.id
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
    let projectedTarget = { ...unit }
    const isProjectedLethal = state.attacks
      .filter((attack) => attack.targetId === unit.id)
      .some((attack) => {
        const attacker = active.board.find((candidate) => candidate.id === attack.attackerId) ?? attack.attacker
        const dodges = !projectedTarget.silenced && ((projectedTarget.kind === 'luck' && attack.luckRoll < .3) || ((projectedTarget.kind === 'patry' || projectedTarget.kind === 'yuno-boreas') && attack.luckRoll < .1))
        if (dodges) return false
        if (projectedTarget.zoraWard && !projectedTarget.silenced) {
          projectedTarget = { ...projectedTarget, zoraWard: false }
          return false
        }
        projectedTarget = { ...projectedTarget, ...receiveDamage(projectedTarget, attacker, attacker.attack) }
        return projectedTarget.currentHealth <= 0
      })
    const canTarget = !isOwn && !isProjectedLethal && (state.pendingYuno || Boolean(state.selectedAttackerId))
    const disabled = state.phase !== 'turn' || isAiTurn || Boolean(banishingUnitId)
      || (!isOwn && isProjectedLethal && (state.pendingYuno || Boolean(state.selectedAttackerId)))
      || (!isOwn && !state.pendingYuno && Boolean(state.selectedAttackerId) && taunts.length > 0 && !unit.taunt)
    return (
      <button
        ref={(element) => { if (element) units.current.set(unit.id, element); else units.current.delete(unit.id) }}
        key={unit.id}
        type="button"
         className={`duel-unit kind-${unit.kind}${unit.taunt ? ' unit-taunt' : ''}${canAttack(unit) && isOwn ? ' unit-ready' : ''}${isSelected ? ' unit-selected' : ''}${isPlanned ? ' unit-planned' : ''}${canTarget ? ' unit-targetable' : ''}${isCurrentAttacker ? ' unit-attacking' : ''}${isCurrentTarget ? ' unit-hit' : ''}${isCurrentDeath ? ' unit-doomed' : ''}${hasArmorAura ? ' unit-armored' : ''}${isShieldBreaking ? ' unit-shield-breaking' : ''}${isPendingEntryAttack ? ' unit-entry-pending' : ''}${unit.silenced ? ' unit-silenced' : ''}${(unit.poisonTurns ?? 0) > 0 ? ' unit-poisoned' : ''}${(unit.burnTurns ?? 0) > 0 ? ' unit-burned' : ''}${(unit.rootedTurns ?? 0) > 0 ? ' unit-rooted' : ''}${(unit.frozenTurns ?? 0) > 0 ? ' unit-frozen' : ''}${hasEffectImmunity(unit) ? ' unit-immune' : ''}${unit.chainedTargetId ? ' unit-chained' : ''}${isBanishing ? ' unit-banishing' : ''}`}
        disabled={disabled}
        onAnimationEnd={(event) => {
          if (event.target !== event.currentTarget || event.animationName !== 'banish-collapse' || !isBanishing) return
          dispatch({ type: 'YUNO_TARGET', targetId: unit.id, effect: 'finral' })
          setBanishingUnitId(null)
        }}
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
            const source = active.board.find((item) => item.id === state.pendingYunoUnitId)
            if (source?.kind === 'finral' && !hasEffectImmunity(unit)) {
              setBanishingUnitId(unit.id)
            } else {
              animateEntryAttack(unit, event.currentTarget)
              dispatch({ type: 'YUNO_TARGET', targetId: unit.id, effect: source?.kind === 'magna' ? 'magna' : source?.kind === 'finral' ? 'finral' : 'damage' })
            }
          }
          else if (state.selectedAttackerId) dispatch({ type: 'CHOOSE_TARGET', targetId: unit.id, to: pointFrom(event.currentTarget), luckRoll: Math.random() })
          else setPreviewCard(unit)
        }}
      >
        <img className="duel-card-artwork" src={getCardArtwork(unit.kind)} alt="" />
        {unit.taunt && <span className="duel-taunt-frame" aria-hidden="true" />}
        {hasArmorAura && <span className="duel-armor-aura" aria-hidden="true" />}
        {isCurrentTarget && <span className="duel-impact-smoke" aria-hidden="true" />}
        <span className="duel-unit-mana" aria-label={`${unit.mana} de maná`}>
          <ManaFlameIcon />
          <strong>{unit.mana}</strong>
        </span>
        {hasArmorAura && <span className="duel-armor-badge" aria-label={`${armorToDisplay} de armadura`}><ArmorShieldIcon /><strong>{armorToDisplay}</strong></span>}
        {unit.silenced && <span className="duel-silenced-icon" role="img" aria-label="Carta silenciada">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 9v6h4l5 4V5L7 9H3Z" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" /><path d="m16 9 5 6m0-6-5 6" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" /></svg>
        </span>}
        {(unit.poisonTurns ?? 0) > 0 && <span className="duel-poison-river" aria-hidden="true" />}
        {(unit.poisonTurns ?? 0) > 0 && (
          <span className="duel-poison-counter" aria-label={`Veneno: ${unit.poisonTurns} turnos`}>
            <PoisonSkullIcon />
            <strong>{unit.poisonTurns}</strong>
          </span>
        )}
        {(unit.burnTurns ?? 0) > 0 && <span className="duel-burn-flames" aria-hidden="true" />}
        {(unit.burnTurns ?? 0) > 0 && (
          <span className="duel-burn-counter" aria-label={`Quemado: ${unit.burnTurns} turnos`}>
            <FireFlameIcon />
            <strong>{unit.burnTurns}</strong>
          </span>
        )}
        {(unit.rootedTurns ?? 0) > 0 && <span className="duel-root-vines" aria-hidden="true" />}
        {(unit.rootedTurns ?? 0) > 0 && (
          <span className="duel-root-counter" aria-label={`Enraizado: ${unit.rootedTurns} turnos`}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M12 22V10M12 14c-3.8-1.1-6-3.4-7-7 4.1.2 7 2.2 8.2 6M12 17c3.5-1.1 5.7-3.3 6.8-7-3.9.2-6.7 2.2-7.8 5.9M12 10C9.8 7.7 9.1 5.2 9.8 2c3 1.2 4.4 3.5 3.9 6.7" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <strong>{unit.rootedTurns}</strong>
          </span>
        )}
        {unit.cursedByUrsulaId && (
          <span className="duel-curse-icon" role="img" aria-label="Carta maldita por Ursula">
            <CurseWandIcon />
          </span>
        )}
        {(unit.frozenTurns ?? 0) > 0 && (
          <span className="duel-frozen-counter" aria-label={`Congelado: ${unit.frozenTurns} turnos`}>
            <HourglassIcon />
            <strong>{unit.frozenTurns}</strong>
          </span>
        )}
        {hasEffectImmunity(unit) && (
          <span className="duel-immunity-icon" role="img" aria-label="Carta inmune a efectos">
            <ImmunitySwordIcon />
          </span>
        )}
        {unit.kind === 'langris' && (unit.langrisBoostTurns ?? 0) > 0 && <span className="duel-status-badge status-langris">+1 ATQ · {unit.langrisBoostTurns}</span>}
        {unit.reviveAvailable && !unit.revived && (
          <span className="duel-revive-icon" role="img" aria-label="Resurrección disponible">
            <AngelHeartIcon />
          </span>
        )}
        {unit.zoraWard && (
          <span className="duel-trap-icon" role="img" aria-label="Trampa lista para anular el próximo ataque">
            <MantrapIcon />
          </span>
        )}
        {isProjectedLethal && <span className="duel-lethal-skull" aria-label="Los ataques preparados derrotarán esta carta">☠</span>}
        <span className="duel-unit-stats">
          <b className="duel-attack-icon" aria-label={`${unit.attack} de ataque`}>
            <AttackFistIcon />
            <strong>{unit.attack}</strong>
          </b>
          <b className="duel-health-icon" aria-label={`${unit.currentHealth} de ${unit.health} de vida`}>
            <HealthHeartIcon />
            <strong>{unit.currentHealth}/{unit.health}</strong>
          </b>
        </span>
        {isPlanned && <span className="duel-planned-label">ATAQUE PREPARADO</span>}
      </button>
    )
  }

  function renderDropPreview(card: InitialCard) {
    return (
      <div className={`duel-unit duel-drop-preview kind-${card.kind}`} aria-hidden="true">
        <img className="duel-card-artwork" src={getCardArtwork(card.kind)} alt="" />
        <span className="duel-unit-mana" aria-label={`${card.mana} de maná`}>
          <ManaFlameIcon />
          <strong>{card.mana}</strong>
        </span>
        <strong>{card.name}</strong>
        <span className="duel-unit-stats"><b className="duel-attack-icon"><AttackFistIcon /><strong>{card.attack}</strong></b><b className="duel-health-icon"><HealthHeartIcon /><strong>{card.health}/{card.health}</strong></b></span>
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
          <button className="duel-button duel-finish-exit" type="button" onClick={() => navigate('/lobby', { replace: true })}>Salir de la partida</button>
        </section>
      </main>
    )
  }

  return (
    <main
      className="duel-screen relative box-border flex h-screen h-dvh min-h-0 flex-col overflow-hidden px-7 py-0 text-[#efe6d5] max-[680px]:px-[10px]"
      onPointerMove={onPointerMove}
      onClick={(event) => {
        if (!state.selectedAttackerId) return
        const target = event.target instanceof Element ? event.target : null
        if (target?.closest('.enemy-row .duel-unit, button.duel-hero, .own-row .duel-unit, .duel-secondary-button, .duel-end-turn')) return
        setAimTargetValid(false)
        dispatch({ type: 'CANCEL_SELECTION' })
      }}
    >
      {showCapacityWarning && (
        <div className="duel-capacity-notice-overlay" role="alert">
          <div className="duel-capacity-notice">No puedes tener más de 6 cartas en el campo.</div>
        </div>
      )}
      <svg className="duel-arrows" aria-hidden="true">
        <defs><marker id="attack-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M 0 0 L 10 5 L 0 10 z" /></marker></defs>
        {state.attacks.map((attack) => {
          const position = arrowPositions[attack.id] ?? { from: toViewportPoint(attack.from), to: toViewportPoint(attack.to) }
          return <line key={attack.id} x1={position.from.x} y1={position.from.y} x2={position.to.x} y2={position.to.y} className="planned-arrow" markerEnd="url(#attack-arrow)" />
        })}
        {Object.entries(chainPositions).map(([id, position]) =>
          <line key={`chain-${id}`} x1={position.from.x} y1={position.from.y} x2={position.to.x} y2={position.to.y} className="magna-chain-link" />,
        )}
        {aimingUnitId && arrowPositions.selected && (
          <>
            <line x1={arrowPositions.selected.from.x} y1={arrowPositions.selected.from.y} x2={pointer.x} y2={pointer.y} className={`aim-arrow${state.pendingYuno ? ' entry-aim-arrow' : ''}`} markerEnd="url(#attack-arrow)" />
            {state.selectedAttackerId && !aimTargetValid && <text x={pointer.x} y={pointer.y} className="aim-invalid-x" textAnchor="middle" dominantBaseline="central">×</text>}
          </>
        )}
      </svg>

      <InGameNavbar
        variant="duel"
        profileName={developerMode ? 'Invitado' : !state.aiDifficulty ? state.players[state.currentPlayer].name : undefined}
        playerIndex={!developerMode && !state.aiDifficulty ? state.currentPlayer : undefined}
        onExit={() => navigate('/lobby', { replace: true })}
      />

      <aside className="duel-death-history" aria-label="Historial de cartas derrotadas">
        <header className="duel-death-history-header">
          <h2>Historial</h2>
          <span>{state.deathHistory.length} {state.deathHistory.length === 1 ? 'baja' : 'bajas'}</span>
        </header>
        <div className="duel-death-history-list" ref={deathHistoryRef} aria-live="polite">
          {state.deathHistory.length === 0
            ? <p className="duel-history-empty">Las cartas derrotadas aparecerán aquí.</p>
            : state.deathHistory.map((record, index) => (
              <button className="duel-history-entry" type="button" key={`${record.id}-${index}`} onClick={() => setDeathPreview(record)} aria-label={`Ver daño recibido por ${record.card.name}`}>
                <img src={getCardArtwork(record.card.kind)} alt="" />
                <div className="duel-history-entry-copy">
                  <strong>{record.card.name}</strong>
                  <span>{record.playerName} · Turno {record.turn}</span>
                  <small>{record.damageReceived} daño · por {record.sourceName}</small>
                </div>
              </button>
            ))}
        </div>
      </aside>

      <aside ref={playerUtilityRef} className="duel-player-utility" aria-label={`Recursos de ${active.name}`}>
        <div className="duel-turn-badge duel-utility-turn-badge">Turno {state.turn} · {active.name} juega</div>
        <div className={`duel-utility-timer${state.timer <= 10 ? ' duel-timer-critical' : ''}`} role="timer" aria-label="Tiempo restante del turno">
          {String(Math.floor(state.timer / 60)).padStart(2, '0')}:{String(state.timer % 60).padStart(2, '0')}
        </div>
        <div className="duel-utility-mana duel-utility-opponent-mana">
          <span>MANÁ RIVAL</span>
          <strong>{upperPlayer.mana}<small>/{upperPlayer.maxMana}</small></strong>
        </div>
        <div className="duel-utility-mana duel-utility-own-mana">
          <span>MANÁ</span>
          <strong>{lowerPlayer.mana}<small>/{lowerPlayer.maxMana}</small></strong>
        </div>
        <div className="duel-utility-deck" aria-label={`${lowerPlayer.deck.length} cartas en el mazo de ${lowerPlayer.name}`}>
          <div className="duel-utility-deck-stack" aria-hidden="true">
            {lowerPlayer.deck.length > 2 && <span />}
            {lowerPlayer.deck.length > 1 && <span />}
            {lowerPlayer.deck.length > 0 && <span />}
            {!lowerPlayer.deck.length && <span className="duel-utility-deck-empty" />}
          </div>
          <strong>{lowerPlayer.deck.length}</strong>
          <span>CARTAS</span>
        </div>
      </aside>

      <p className="duel-message" role="status">{state.phase === 'resolving' ? 'Resolviendo los ataques preparados…' : state.message}</p>
      <section
        ref={duelBoardRef}
        className={`duel-board${boardDropActive ? ' board-drop-active' : ''}${boardDropActive && isBoardAtCapacity ? ' board-capacity-full' : ''}`}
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
        <div ref={opponentPlayerHeaderRef} className={`duel-player opponent-player${upperPlayerIndex === state.currentPlayer ? ' duel-player-turn-active' : ''}`}>
          <div className="duel-player-info">
            <strong>{upperPlayer.name}</strong>
            <div className="duel-opponent-deck-count" aria-label={`${upperPlayer.deck.length} cartas en el mazo de ${upperPlayer.name}`}>
              <div className="duel-utility-deck-stack duel-opponent-deck-stack" aria-hidden="true">
                {upperPlayer.deck.length > 2 && <span />}
                {upperPlayer.deck.length > 1 && <span />}
                {upperPlayer.deck.length > 0 && <span />}
                {!upperPlayer.deck.length && <span className="duel-utility-deck-empty" />}
              </div>
              <span>{upperPlayer.deck.length}</span>
            </div>
          </div>
          <button
            ref={(element) => { if (element) heroes.current.set(upperPlayerIndex, element); else heroes.current.delete(upperPlayerIndex) }}
            type="button"
            className={`duel-hero${state.selectedAttackerId && taunts.length === 0 ? ' hero-targetable' : ''}${state.phase === 'resolving' && currentOrder?.targetId === null && upperPlayerIndex === enemyIndex ? ' hero-hit' : ''}`}
            disabled={state.phase !== 'turn' || isAiTurn || !state.selectedAttackerId || state.pendingYuno || taunts.length > 0}
            onClick={(event) => dispatch({ type: 'CHOOSE_TARGET', targetId: null, to: pointFrom(event.currentTarget), luckRoll: Math.random() })}
            aria-label={`${upperPlayer.name}, ${upperPlayer.life} de vida`}
          ><strong className="duel-hero-vital">{upperPlayer.life}<small>VIDA</small></strong>{state.phase === 'resolving' && currentOrder?.targetId === null && upperPlayerIndex === enemyIndex && <span className="duel-impact-smoke" aria-hidden="true" />}</button>
        </div>
        <div className="duel-row enemy-row">
          {upperPlayer.board.filter((unit) => (unit.banishedTurns ?? 0) <= 0).length ? upperPlayer.board.filter((unit) => (unit.banishedTurns ?? 0) <= 0).map((unit) => renderUnit(unit, upperPlayerIndex === state.currentPlayer)) : <span className="duel-empty">El campo rival está vacío</span>}
        </div>
        <div ref={duelMidlineRef} className="duel-midline">
          <span>VS</span>
          <button type="button" className="duel-end-turn duel-midline-end-turn" disabled={state.phase !== 'turn' || state.pendingYuno} onClick={() => dispatch({ type: 'END_TURN' })}>
            {state.attacks.length ? `Terminar turno · ${state.attacks.length} ataque(s)` : 'Terminar turno'}
          </button>
        </div>
        <div className={`duel-row own-row${boardDropActive && !isBoardAtCapacity ? ' own-row-drop-active' : ''}`}>
          {lowerPlayer.board.length || (boardDropActive && draggingCardId) ? (
            <>
              {lowerPlayer.board.filter((unit) => (unit.banishedTurns ?? 0) <= 0).map((unit, index) => (
                <Fragment key={unit.id}>
                  {boardDropActive && !isBoardAtCapacity && draggedCard && dropInsertionIndex === index && renderDropPreview(draggedCard)}
                  {renderUnit(unit, lowerPlayerIndex === state.currentPlayer)}
                </Fragment>
              ))}
              {boardDropActive && !isBoardAtCapacity && draggedCard && dropInsertionIndex === lowerPlayer.board.length && renderDropPreview(draggedCard)}
            </>
          ) : <span className="duel-empty">Juega una carta para invocarla</span>}
        </div>
        <div className={`duel-player own-player${lowerPlayerIndex === state.currentPlayer ? ' duel-player-turn-active' : ''}`}>
          <div className="duel-player-info"><strong>{lowerPlayer.name}</strong></div>
          <span ref={(element) => { if (element) heroes.current.set(lowerPlayerIndex, element); else heroes.current.delete(lowerPlayerIndex) }} className={`duel-hero own-hero${state.phase === 'resolving' && currentOrder?.targetId === null && lowerPlayerIndex === enemyIndex ? ' hero-hit' : ''}`}>
            <strong className="duel-hero-vital">{lowerPlayer.life}<small>VIDA</small></strong>
            {state.phase === 'resolving' && currentOrder?.targetId === null && lowerPlayerIndex === enemyIndex && <span className="duel-impact-smoke" aria-hidden="true" />}
          </span>
        </div>
      </section>

      <div className="duel-turn-badge">Turno {state.turn} · {active.name} juega</div>
      <div className={`duel-card-hand-panel${developerMode ? ' developer-test-panel' : ''}`}>
        {developerMode ? (
          <div className="developer-test-actions">
            <button className="developer-test-open" type="button" onClick={() => setTestCardPickerOpen(true)}>＋ Añadir carta al campo</button>
            <button className="developer-test-clear" type="button" onClick={() => dispatch({ type: 'CLEAR_TEST_BOARD' })}>Limpiar tablero entero</button>
          </div>
        ) : <>
        <div className="duel-hand-counter">Mano {active.hand.length}/9</div>
        <div className="duel-hand">
          {aiDifficulty && state.currentPlayer === 1
            ? null
            : active.hand.map((card, index) => (
            <button
              key={card.id}
              type="button"
              style={{ zIndex: index + 1 }}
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
              <span className="hand-card-cost" aria-label={`${card.mana} de maná`}><ManaFlameIcon /><strong>{card.mana}</strong></span><span className="hand-card-id">{card.displayId}</span>
              <strong>{card.name.split(/[ (]/, 1)[0]}</strong>
              <span className="hand-card-stats"><b className="duel-attack-icon"><AttackFistIcon /><strong>{card.attack}</strong></b><b className="duel-health-icon"><HealthHeartIcon /><strong>{card.health}</strong></b></span>
            </button>
          ))}
        </div>
        </>}
      </div>

      {developerMode && testCardPickerOpen && (
        <div className="developer-card-picker-backdrop" onClick={() => setTestCardPickerOpen(false)}>
          <section className="developer-card-picker" role="dialog" aria-modal="true" aria-label="Añadir cartas al campo de pruebas" onClick={(event) => event.stopPropagation()}>
            <header>
              <div><p>CAMPO DE PRUEBAS</p><h2>Añadir carta sin coste</h2></div>
              <button type="button" aria-label="Cerrar colección" onClick={() => setTestCardPickerOpen(false)}>×</button>
            </header>
            <label className="developer-card-search">Buscar carta
              <input type="search" value={testCardSearch} onChange={(event) => setTestCardSearch(event.target.value)} placeholder="Nombre de carta..." />
            </label>
            <div className="developer-card-picker-list">
              {developerTestCards.map((card) => (
                <article className="developer-test-card-option" key={card.id}>
                  <img src={getCardArtwork(card.kind)} alt="" />
                  <div className="developer-test-card-copy"><strong>{card.name}</strong><small>{card.mana} maná · {card.attack} ATQ · {card.health} VIDA</small></div>
                  <button type="button" onClick={() => addDeveloperTestCard(card, 1)}>Arriba</button>
                  <button type="button" onClick={() => addDeveloperTestCard(card, 0)}>Abajo</button>
                </article>
              ))}
              {!developerTestCards.length && <p className="developer-card-empty">No hay cartas con ese nombre.</p>}
            </div>
          </section>
        </div>
      )}

      {previewCard && (
        <div className="duel-card-preview-backdrop" onClick={() => setPreviewCard(null)}>
          <section className={`duel-unit duel-card-preview kind-${previewCard.kind}`} role="dialog" aria-modal="true" aria-label={`Carta ${previewCard.name}`} onClick={(event) => event.stopPropagation()}>
            <img className="duel-card-artwork" src={getCardArtwork(previewCard.kind)} alt="" />
            <button className="duel-card-preview-close" type="button" onClick={() => setPreviewCard(null)} aria-label="Cerrar vista de carta">×</button>
            <span className="duel-unit-mana" aria-label={`${previewCard.mana} de maná`}><ManaFlameIcon /><strong>{previewCard.mana}</strong></span>
            <strong>{previewCard.name}</strong>
            <span className="duel-preview-ability">{previewCard.ability}</span>
            <span className="duel-unit-stats">
              <b className="duel-attack-icon"><AttackFistIcon /><strong>{previewCard.attack}</strong></b>
              <b className="duel-health-icon"><HealthHeartIcon /><strong>{previewCard.currentHealth ?? previewCard.health}/{previewCard.health}</strong></b>
            </span>
          </section>
        </div>
      )}

      {effectDeathAnimation && (
        <div
          key={`effect-death-${effectDeathAnimation.key}`}
          className="duel-death-break"
          style={{ left: effectDeathAnimation.point.x, top: effectDeathAnimation.point.y }}
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget && event.animationName === 'death-break-reveal') {
              setEffectDeathAnimation(null)
            }
          }}
          aria-hidden="true"
        >
          <span className="duel-death-half death-upper"><img src={getCardArtwork(effectDeathAnimation.card.kind)} alt="" /></span>
          <span className="duel-death-half death-lower"><img src={getCardArtwork(effectDeathAnimation.card.kind)} alt="" /></span>
          <span className="duel-death-crack" />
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
        const point = deathAnimationPosition ?? { x: window.innerWidth / 2, y: window.innerHeight / 2 }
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

      {deathPreview && (
        <div className="duel-death-detail-backdrop" onClick={() => setDeathPreview(null)}>
          <section className="duel-death-detail" role="dialog" aria-modal="true" aria-label={`Detalles de la muerte de ${deathPreview.card.name}`} onClick={(event) => event.stopPropagation()}>
            <button className="duel-card-preview-close" type="button" onClick={() => setDeathPreview(null)} aria-label="Cerrar detalles">×</button>
            <img src={getCardArtwork(deathPreview.card.kind)} alt="" />
            <div>
              <p className="duel-eyebrow">Carta derrotada · Turno {deathPreview.turn}</p>
              <h2>{deathPreview.card.name}</h2>
              <p><strong>{deathPreview.damageReceived} de daño</strong> recibido de <strong>{deathPreview.sourceName}</strong>.</p>
              <small>Propietario: {deathPreview.playerName}</small>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}
