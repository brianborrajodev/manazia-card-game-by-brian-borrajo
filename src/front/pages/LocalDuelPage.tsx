import { Fragment, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import type { CSSProperties, DragEvent, PointerEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { createDeveloperTestCardCollection } from './InitialSelectionPage'
import type { InitialCard, InitialPlayer } from './InitialSelectionPage'
import type { AIDifficulty } from '../types/AIDifficulty'
import { getAttackAnimationDuration, getAttackTimingKey, getElapsedAttackAnimation } from '../utils/attackAnimation'
import type { AttackTiming } from '../utils/attackAnimation'
import { getCardArtwork } from '../utils/cardArtwork'
import { clearDuelSetup } from '../utils/duelSetupStorage'
import { shuffle } from '../utils/shuffle'
import { InGameNavbar } from '../components/InGameNavbar'
import { AngelHeartIcon, ArmorShieldIcon, AttackFistIcon, CurseWandIcon, FireFlameIcon, HealthHeartIcon, HourglassIcon, ImmunitySwordIcon, MantrapIcon, ManaFlameIcon, PoisonSkullIcon } from '../components/CardStatIcons'
import { applySilence } from '../utils/cardStateEffects'
import { applyEffectVolume, playEffect } from '../utils/soundEffects'
import alarmInGameSound from '../assets/audio/sfx/alarm-in-game.wav'
import hitOnCrystalSound from '../assets/audio/sfx/hit-on-cristal.wav'
import invocationInGameSound from '../assets/audio/sfx/invocation-in-game.wav'
import hitOnCardSound from '../assets/audio/sfx/hit-on-card.wav'
import deathCardSound from '../assets/audio/sfx/death-card.mp3'
import deathCrystalSound from '../assets/audio/sfx/death-cristal.wav'
import cardToHandSound from '../assets/audio/sfx/card-to-hand.wav'
import playerAIcon from '../assets/images/ui/player-a.svg'
import playerBIcon from '../assets/images/ui/player-b.svg'
import '../styles/LocalDuelPage.css'


type Unit = InitialCard & { currentHealth: number; summoningSick: boolean; attackedThisTurn: boolean }
type CardFaceUnit = InitialCard & { currentHealth?: number }
type DeadUnit = Unit & { damageReceived: number; sourceName: string; playerIndex: 0 | 1 }
type CardPreview = InitialCard & { currentHealth?: number }
type DuelPlayer = InitialPlayer & { life: number; board: Unit[]; mana: number; maxMana: number; fatigue: number }
type Point = { x: number; y: number }
type BurnedDrawEvent = { card: InitialCard; turn: number }
type BurnedDrawAnimation = { card: InitialCard; from: Point; to: Point; key: number }
type DrawCardEvent = { card: InitialCard; turn: number }
type DrawCardAnimation = { card: InitialCard; turn: number; from: Point; to: Point; width: number; height: number; key: number }
type UnitEffectDetail = { name: string; description: string }

const MAX_HAND_SIZE = 9
const MAX_BOARD_UNITS = 6
const TUTORIAL_STEPS = [
  {
    title: 'La vida de los cristales',
    description: 'Este número muestra la vida del cristal rival. Si llega a 0, ganas; si el tuyo llega a 0, pierdes.',
    mobileDescription: 'Si el cristal rival llega a 0, ganas. Si el tuyo llega a 0, pierdes.',
    example: 'El rival empieza con 30 VIDA: debes reducirla a 0.',
    mobileExample: 'Ambos empiezan con 30 de vida.',
    target: '.opponent-player .duel-hero-vital',
  },
  {
    title: 'El reloj del turno',
    description: 'Tienes 60 segundos para jugar. Si el reloj llega a cero, el turno termina automáticamente.',
    mobileDescription: 'Tienes 60 segundos por turno. Si llega a 0, el turno termina solo.',
    example: '01:00 = un minuto disponible.',
    mobileExample: '01:00 = 1 minuto.',
    target: '.duel-utility-timer',
  },
  {
    title: 'Tu mano y tu mazo',
    description: 'Aquí ves cuántas cartas tienes en la mano; puedes tener hasta 9. El contador de tu mazo indica cuántas cartas te quedan por robar.',
    mobileDescription: 'Puedes tener hasta 9 cartas en mano. El mazo muestra cuántas te quedan.',
    example: 'MANO 3/9 = tienes 3 cartas y puedes llegar a 9.',
    mobileExample: 'MANO 3/9 = 3 cartas en mano.',
    target: '.duel-hand-counter',
  },
  {
    title: 'Tu contador de maná',
    description: 'El número grande indica el maná disponible y el pequeño el máximo. Empiezas con 1/1. Al comenzar cada uno de tus turnos, el máximo aumenta en 1 hasta 12 y se recarga; lo que no gastes no se acumula.',
    mobileDescription: 'El maná paga cartas. Sube 1 por turno hasta 12 y se recarga al inicio.',
    example: 'Con 1/1 puedes pagar una carta de coste 1.',
    mobileExample: '1/1 permite jugar una carta de coste 1.',
    target: '.duel-utility-own-mana, .own-player .duel-mobile-mana',
  },
  {
    title: '¿Puedo jugar esta carta?',
    description: 'La llama azul muestra el coste. Las cartas con brillo dorado cuestan lo que puedes pagar; las apagadas requieren más maná. También necesitas que sea tu turno y tener espacio en el campo.',
    mobileDescription: 'La llama azul es el coste. Si brilla, puedes jugarla; si no, te falta maná.',
    example: 'Tienes 1 maná: Asta (1) sí; Yuno (2) todavía no.',
    mobileExample: 'Con 1 maná: Asta sí, Yuno no.',
    target: '.duel-hand-card:nth-child(1) .hand-card-cost',
  },
  {
    title: 'Invoca una carta',
    description: 'Arrastra una carta dorada desde tu mano hasta tu lado del campo. Al soltarla, se paga su coste y aparece allí. Puedes tener hasta 6 unidades; una recién invocada espera hasta tu siguiente turno para atacar.',
    mobileDescription: 'Toca una carta jugable y luego tu campo. En PC se arrastra. Máximo 6 unidades.',
    example: 'Arrastra Asta (coste 1) hasta este espacio.',
    mobileExample: 'Toca Asta y luego tu campo.',
    target: '.own-row',
  },
  {
    title: 'Lee sus estadísticas',
    description: 'El puño indica el ataque y el corazón la vida de la carta. Haz clic en una carta de tu mano para consultar sus detalles y habilidad; verla no gasta maná.',
    mobileDescription: 'El puño es ataque y el corazón es vida. Toca una carta para ver sus detalles.',
    example: 'Asta tiene 1 de ataque y 3 de vida.',
    mobileExample: 'Asta: 1 ataque, 3 vida.',
    target: '.duel-hand-card:nth-child(1) .hand-card-stats',
  },
  {
    title: 'Ataca y termina el turno',
    description: 'Selecciona una unidad aliada que ya pueda atacar y luego elige una unidad enemiga o el cristal rival. Terminar el turno resuelve los ataques y la IA juega después.',
    mobileDescription: 'Elige una unidad lista, apunta al enemigo o al cristal y pulsa Terminar turno.',
    example: 'Unidad lista → objetivo rival → Terminar turno.',
    mobileExample: 'Unidad → objetivo → Terminar turno.',
    target: '.duel-midline-end-turn',
  },
] as const
type TutorialGuideLayout = {
  focus: { left: number; top: number; width: number; height: number; x: number; y: number; radius: number }
  callout: { left: number; top: number }
  connector: { fromX: number; fromY: number; toX: number; toY: number }
  viewport: { width: number; height: number }
}
type AttackOrder = { id: string; attackerId: string; attacker: Unit; targetId: string | null; target: Unit | null; deaths: DeadUnit[]; luckRoll: number; missed: boolean; skipped?: boolean; playersAfter?: [DuelPlayer, DuelPlayer]; from: Point; to: Point }

function getDeathSequence(order: AttackOrder | null | undefined, attackerPlayer: 0 | 1): DeadUnit[] {
  if (!order) return []
  const isAttacker = (unit: DeadUnit) => unit.id === order.attackerId && unit.playerIndex === attackerPlayer
  return [...order.deaths].sort((first, second) => Number(isAttacker(second)) - Number(isAttacker(first)))
}
type DeathRecord = { id: string; card: InitialCard; playerName: string; turn: number; damageReceived: number; sourceName: string; cause?: string }
type EffectDeathAnimation = { card: Unit; point: Point; key: number }
type EffectDeathEvent = { card: Unit; playerIndex: 0 | 1 }
type DuelState = {
  players: [DuelPlayer, DuelPlayer]
  phase: 'turn' | 'resolving' | 'ending' | 'finished'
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
  surrenderedPlayerIndex: 0 | 1 | null
  message: string
  lastMove: string
  capacityWarningToken: number
  fatigueDamageNotice: { amount: number; playerIndex: 0 | 1; token: number } | null
  burnedDrawEvent: BurnedDrawEvent | null
  drawnCardEvent: DrawCardEvent | null
  deathHistory: DeathRecord[]
  effectDeaths: EffectDeathEvent[]
  summonsByPlayer: [number, number]
  manaSpentByPlayer: [number, number]
  effectDamageByPlayer: [number, number]
  burnedCardsByPlayer: [number, number]
  damageReceivedByPlayer: [number, number]
  damageDealtByPlayer: [number, number]
  turnElapsedSecondsByPlayer: [number, number]
  turnDurationTotalByPlayer: [number, number]
  completedTurnsByPlayer: [number, number]
  aiDifficulty?: AIDifficulty
  developerMode: boolean
  tutorialMode: boolean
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
  | { type: 'SURRENDER' }
  | { type: 'SHOW_RESULT' }
  | { type: 'RESOLVE_ATTACK' }
  | { type: 'AI_TURN' }

function canAttack(unit: Unit): boolean {
  const attacksUsed = unit.attacksUsed ?? (unit.attackedThisTurn ? 1 : 0)
  return !unit.summoningSick && attacksUsed < (unit.maxAttacksPerTurn ?? 1) && (unit.rootedTurns ?? 0) <= 0 && (unit.frozenTurns ?? 0) <= 0
}

function getDeathCauseSummary(record: DeathRecord): string {
  const cause = record.cause ?? record.sourceName
  return record.cause
    ? `Causa : ${cause}`
    : `Causa : ${cause} · ${record.damageReceived} de daño recibido`
}

function attackLimit(unit: Unit): number {
  return unit.maxAttacksPerTurn ?? 1
}

function hasEffectImmunity(unit: InitialCard): boolean {
  return unit.kind === 'asta' || unit.kind === 'asta-adult' || unit.kind === 'asta-devil-union' || unit.kind === 'lucifero' || (unit.immuneTurns ?? 0) > 0
}

function getUnitEffectDetails(unit: Unit): UnitEffectDetail[] {
  const details: UnitEffectDetail[] = [{ name: 'Habilidad', description: unit.ability }]
  if ((unit.armor ?? 0) > 0) details.push({ name: 'Armadura', description: `${unit.armor} puntos que absorben daño recibido.` })
  if (unit.taunt && !unit.silenced) details.push({ name: 'Provocar', description: 'Los enemigos deben atacar esta carta mientras puedan.' })
  if ((unit.poisonTurns ?? 0) > 0) details.push({ name: 'Veneno', description: `Pierde 1 de vida al inicio de su turno durante ${unit.poisonTurns} turnos.` })
  if ((unit.burnTurns ?? 0) > 0) details.push({ name: 'Quemadura', description: `Pierde 1 de vida al inicio de su turno durante ${unit.burnTurns} turnos.` })
  if ((unit.rootedTurns ?? 0) > 0) details.push({ name: 'Enraizada', description: `No puede atacar durante ${unit.rootedTurns} turnos.` })
  if ((unit.frozenTurns ?? 0) > 0) details.push({ name: 'Congelada', description: `No puede atacar durante ${unit.frozenTurns} turnos.` })
  if (unit.cursedByUrsulaId) details.push({ name: 'Maldición de Úrsula', description: 'Pierde 1 de vida al inicio del turno mientras Úrsula siga en el campo.' })
  if (unit.silenced) details.push({ name: 'Silencio', description: 'Sus habilidades y efectos especiales están desactivados.' })
  if (hasEffectImmunity(unit)) {
    details.push({
      name: 'Inmunidad',
      description: (unit.immuneTurns ?? 0) > 0
        ? `No recibe efectos durante ${unit.immuneTurns} turnos.`
        : 'No recibe efectos de cartas.',
    })
  }
  if (unit.reviveAvailable && !unit.revived) details.push({ name: 'Resurrección', description: 'Puede regresar al campo una vez después de morir.' })
  if (unit.zoraWard && !unit.silenced) details.push({ name: 'Trampa de Zora', description: 'Anula el primer ataque que reciba.' })
  if ((unit.banishedTurns ?? 0) > 0) details.push({ name: 'Destierro', description: `Regresará al campo en ${unit.banishedTurns} turnos.` })
  if (unit.chainedTargetId) details.push({ name: 'Enlace de Magna', description: 'Copia las estadísticas de la carta enlazada.' })
  if (unit.kind === 'langris' && (unit.langrisBoostTurns ?? 0) > 0 && !unit.silenced) {
    details.push({ name: 'Potenciación de Langris', description: `Aumenta su ataque en 1 al inicio del turno durante ${unit.langrisBoostTurns} turnos.` })
  }
  if (unit.marsFanaBonusApplied) details.push({ name: 'Bonificación de Mars', description: 'Obtuvo +3 de ataque y +3 de vida gracias a Fana.' })
  if (unit.fanaMarsBonusApplied) details.push({ name: 'Bonificación de Fana', description: 'Obtuvo +2 de ataque y +2 de vida gracias a Mars.' })
  if (unit.kind === 'mereoleona' && !unit.silenced) details.push({ name: 'Crecimiento', description: 'Aumenta su ataque al inicio del turno, hasta un máximo de 10.' })
  if (unit.maxAttacksPerTurn && unit.maxAttacksPerTurn > 1) {
    details.push({ name: 'Ataques adicionales', description: `Puede atacar hasta ${unit.maxAttacksPerTurn} veces este turno.` })
  } else if (unit.jackBonusAvailable) {
    details.push({ name: 'Ataques adicionales', description: 'Podrá atacar dos veces en su próximo turno.' })
  }
  if (unit.summoningSick) details.push({ name: 'Recién invocada', description: 'No puede atacar hasta su próximo turno.' })
  return details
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

function isDefeatedByPlannedAttacks(unit: Unit, attacks: AttackOrder[]): boolean {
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
        } else return true
      }
    }
    return false
}

function getBlockingTaunts(board: Unit[], attacks: AttackOrder[]): Unit[] {
  return board.filter((unit) => unit.taunt && !isDefeatedByPlannedAttacks(unit, attacks))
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

function getSecondaryEffectDamage(unit: Unit, ursula?: Unit): number {
  if ((unit.banishedTurns ?? 0) > 0 || hasEffectImmunity(unit)) return 0
  return Number((unit.poisonTurns ?? 0) > 0)
    + Number((unit.burnTurns ?? 0) > 0)
    + Number(Boolean(ursula && unit.cursedByUrsulaId === ursula.id))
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
    const secondaryEffectDamage = getSecondaryEffectDamage(unit, ursula)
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
      currentHealth: unit.currentHealth - secondaryEffectDamage,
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
  const ursula = afterOutgoingTurn[state.currentPlayer].board.find((unit) => unit.kind === 'ursula' && !unit.silenced && unit.currentHealth > 0)
  const secondaryEffectDamage = afterOutgoingTurn[nextPlayer].board.reduce((damage, unit) => (
    damage + Math.min(Math.max(0, unit.currentHealth), getSecondaryEffectDamage(unit, ursula))
  ), 0)
  const effectDamageByPlayer = [...state.effectDamageByPlayer] as [number, number]
  effectDamageByPlayer[state.currentPlayer] += secondaryEffectDamage
  const nextPlayers = startTurn(afterOutgoingTurn, nextPlayer)
  const burnedDrawCard = players[nextPlayer].hand.length >= MAX_HAND_SIZE && players[nextPlayer].deck.length > 0
    ? players[nextPlayer].deck[players[nextPlayer].deck.length - 1]
    : null
  const drawnCard = !burnedDrawCard && players[nextPlayer].deck.length > 0
    ? players[nextPlayer].deck[players[nextPlayer].deck.length - 1]
    : null
  const burnedDraw = burnedDrawCard !== null
  const fatigueDamage = players[nextPlayer].deck.length === 0 ? players[nextPlayer].fatigue + 1 : 0
  const fatigueDamageNotice = fatigueDamage > 0
    ? { amount: fatigueDamage, playerIndex: nextPlayer, token: (state.fatigueDamageNotice?.token ?? 0) + 1 }
    : state.fatigueDamageNotice
  const burnedCardsByPlayer = [...state.burnedCardsByPlayer] as [number, number]
  if (burnedDraw) burnedCardsByPlayer[nextPlayer] += 1
  const deathHistory = burnedDrawCard
    ? [...state.deathHistory, {
        id: burnedDrawCard.id,
        card: burnedDrawCard,
        playerName: players[nextPlayer].name,
        turn: state.turn + 1,
        damageReceived: 0,
        sourceName: '',
        cause: 'Robo con mano llena',
      }]
    : state.deathHistory
  if (nextPlayers[nextPlayer].life <= 0) {
    return {
      ...state,
      players: nextPlayers,
      effectDamageByPlayer,
      burnedCardsByPlayer,
      deathHistory,
      burnedDrawEvent: burnedDrawCard ? { card: burnedDrawCard, turn: state.turn + 1 } : null,
      drawnCardEvent: drawnCard ? { card: drawnCard, turn: state.turn + 1 } : null,
      fatigueDamageNotice,
      phase: 'ending',
      winner: state.currentPlayer,
      attacks: [],
      selectedAttackerId: null,
      message: state.tutorialMode && nextPlayer === 0
        ? 'Has perdido al quedarte sin vida.'
        : `${nextPlayers[nextPlayer].name} perdió al quedarse sin vida.`,
    }
  }
  const turnElapsedSecondsByPlayer = [...state.turnElapsedSecondsByPlayer] as [number, number]
  turnElapsedSecondsByPlayer[nextPlayer] = 0
  return {
    ...state, players: nextPlayers, currentPlayer: nextPlayer, turn: state.turn + 1,
    effectDamageByPlayer, burnedCardsByPlayer, turnElapsedSecondsByPlayer,
    deathHistory,
    fatigueDamageNotice,
    burnedDrawEvent: burnedDrawCard ? { card: burnedDrawCard, turn: state.turn + 1 } : null,
    drawnCardEvent: drawnCard ? { card: drawnCard, turn: state.turn + 1 } : null,
    timer: 60, phase: 'turn', attacks: [], resolutionIndex: 0,
    selectedAttackerId: null, selectedFrom: null, pendingYuno: false, pendingYunoUnitId: null,
    message: fatigueDamage > 0
      ? `Turno de ${nextPlayers[nextPlayer].name}. No tienes cartas en el mazo y pierdes ${fatigueDamage} de vida.`
      : burnedDraw
        ? `Turno de ${nextPlayers[nextPlayer].name}. La carta robada se rompió porque la mano ya tenía ${MAX_HAND_SIZE} cartas.`
        : `Turno de ${nextPlayers[nextPlayer].name}. Roba una carta y prepara tus acciones.`,
  }
}

function snapshotAttackPlayers(players: [DuelPlayer, DuelPlayer]): [DuelPlayer, DuelPlayer] {
  return players.map((player) => ({
    ...player,
    board: player.board.map((unit) => ({ ...unit })),
  })) as [DuelPlayer, DuelPlayer]
}

function createState({ initialPlayers, aiDifficulty, developerMode = false, tutorialMode = false }: { initialPlayers: [InitialPlayer, InitialPlayer]; aiDifficulty?: AIDifficulty; developerMode?: boolean; tutorialMode?: boolean }): DuelState {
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
    pendingYuno: false, pendingYunoUnitId: null, winner: null, surrenderedPlayerIndex: null,
    message: developerMode
      ? 'Campo de pruebas: añade cualquier carta gratis al lado superior o inferior.'
      : aiDifficulty ? `Empieza ${started[first].name}. Prepara tu primer turno.` : `Empieza ${started[first].name}, elegido al azar.`,
    lastMove: 'La partida acaba de comenzar.',
    capacityWarningToken: 0,
    fatigueDamageNotice: null,
    burnedDrawEvent: null,
    drawnCardEvent: null,
    deathHistory: [],
    effectDeaths: [],
    summonsByPlayer: [0, 0],
    manaSpentByPlayer: [0, 0],
    effectDamageByPlayer: [0, 0],
    burnedCardsByPlayer: [0, 0],
    damageReceivedByPlayer: [0, 0],
    damageDealtByPlayer: [0, 0],
    turnElapsedSecondsByPlayer: [0, 0],
    turnDurationTotalByPlayer: [0, 0],
    completedTurnsByPlayer: [0, 0],
    aiDifficulty,
    developerMode,
    tutorialMode,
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
  const skippedOrders = new Set<string>()
  const playersAfterOrder = new Map<string, [DuelPlayer, DuelPlayer]>()

  for (const [orderIndex, order] of state.attacks.entries()) {
    const playerIndex = state.currentPlayer
    const enemyIndex = (1 - playerIndex) as 0 | 1
    const own = players[playerIndex]
    const enemy = players[enemyIndex]
    const attacker = own.board.find((unit) => unit.id === order.attackerId)
    const target = order.targetId ? enemy.board.find((unit) => unit.id === order.targetId) : null
    if (!attacker || attacker.currentHealth <= 0 || !canAttack(attacker) || (order.targetId && (!target || target.currentHealth <= 0))) {
      skippedOrders.add(order.id)
      playersAfterOrder.set(order.id, snapshotAttackPlayers(players))
      continue
    }

    const attackerId = attacker.id
    const attackerDamage = attacker.attack
    const attackerSnapshot = { ...attacker }
    own.board = own.board.map((unit) => unit.id === attackerId
      ? { ...unit, attackedThisTurn: true, attacksUsed: (unit.attacksUsed ?? 0) + 1 }
      : unit)
    const targetDodges = Boolean(target && !target.silenced && ((target.kind === 'luck' && order.luckRoll < .3) || ((target.kind === 'patry' || target.kind === 'yuno-boreas') && order.luckRoll < .1)))
    if (targetDodges) {
      missedOrders.add(order.id)
      playersAfterOrder.set(order.id, snapshotAttackPlayers(players))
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
      if (targetHealth <= 0) deaths.push({ ...targetSnapshot, damageReceived: Math.max(0, target.currentHealth - targetHealth), sourceName: attacker.name, playerIndex: enemyIndex })
      const visibleEnemyBoard = enemy.board.filter((unit) => (unit.banishedTurns ?? 0) <= 0)
      const targetPosition = visibleEnemyBoard.findIndex((unit) => unit.id === targetId)
      const splashTargets = attacker.kind === 'megicula' && !attacker.silenced && targetWasDamaged
        ? [visibleEnemyBoard[targetPosition - 1], visibleEnemyBoard[targetPosition + 1]].filter((unit): unit is Unit => Boolean(unit))
        : []
      const splashDamage = new Map<string, { currentHealth: number; armor: number }>()
      for (const splashTarget of splashTargets) {
        const result = receiveDamage(splashTarget, attacker, 1)
        splashDamage.set(splashTarget.id, result)
        if (result.currentHealth <= 0) deaths.push({ ...splashTarget, damageReceived: Math.max(0, splashTarget.currentHealth - result.currentHealth), sourceName: attacker.name, playerIndex: enemyIndex })
        if (splashTarget.kind === 'licht' && !splashTarget.silenced && result.currentHealth < splashTarget.currentHealth) {
          attackerDamageResult = receiveDamage({ ...attacker, ...attackerDamageResult }, splashTarget, 2)
        }
      }
      const attackerHealth = attackerDamageResult.currentHealth
      if (attackerHealth <= 0) deaths.push({ ...attackerSnapshot, damageReceived: Math.max(0, attackerSnapshot.currentHealth - attackerHealth), sourceName: target.name, playerIndex })
      const nachtRetaliation = target.kind === 'nacht' && !target.silenced && targetHealth <= 0 && attackerHealth > 0
      if (nachtRetaliation) deaths.push({ ...attackerSnapshot, currentHealth: 0, damageReceived: attackerSnapshot.currentHealth, sourceName: target.name, playerIndex })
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

    playersAfterOrder.set(order.id, snapshotAttackPlayers(players))
    if (enemy.life <= 0) {
      winner = playerIndex
      for (const pendingOrder of state.attacks.slice(orderIndex + 1)) skippedOrders.add(pendingOrder.id)
      break
    }
  }

  const finalPlayers = snapshotAttackPlayers(players)
  return {
    ...state,
    players: state.players,
    attacks: state.attacks.map((order) => ({
      ...order,
      deaths: deathsByOrder.get(order.id) ?? [],
      missed: missedOrders.has(order.id),
      skipped: skippedOrders.has(order.id),
      playersAfter: playersAfterOrder.get(order.id) ?? finalPlayers,
    })),
    winner, phase: 'resolving', resolutionIndex: 0,
    selectedAttackerId: null, selectedFrom: null,
    message,
  }
}

function finishTimedOutTurn(state: DuelState): DuelState {
  return finishAttackPlanning({
    ...state,
    timer: 0,
    selectedAttackerId: null,
    selectedFrom: null,
    pendingYuno: false,
    pendingYunoUnitId: null,
  })
}

function reduceDuelAction(state: DuelState, action: Action): DuelState {
  if (state.phase === 'ending' && action.type === 'SHOW_RESULT') return { ...state, phase: 'finished' }
  if (state.phase === 'ending' || state.phase === 'finished') return state
  if (action.type === 'SURRENDER') {
    const surrenderedPlayerIndex = state.aiDifficulty ? 0 : state.currentPlayer
    const winner = (1 - surrenderedPlayerIndex) as 0 | 1
    return {
      ...state,
      phase: 'ending',
      winner,
      surrenderedPlayerIndex,
      attacks: [],
      selectedAttackerId: null,
      selectedFrom: null,
      pendingYuno: false,
      pendingYunoUnitId: null,
      message: state.tutorialMode ? 'Te has rendido.' : `${state.players[surrenderedPlayerIndex].name} se rindió.`,
      lastMove: state.tutorialMode ? 'Te has rendido.' : `${state.players[surrenderedPlayerIndex].name} se rindió.`,
    }
  }
  if (action.type === 'AI_TURN' && state.aiDifficulty && state.currentPlayer === 1 && state.phase === 'turn') {
    let next = state
    const difficulty = state.aiDifficulty
    // La IA juega en los turnos globales pares.
    const aiTurnNumber = Math.floor(state.turn / 2)
    const playable = [...next.players[1].hand].filter((card) => card.mana <= next.players[1].mana).sort((left, right) => right.mana - left.mana)
    const canPlayCards = !state.tutorialMode || aiTurnNumber >= 2
    const cardsToPlay = !canPlayCards ? []
      : difficulty === 'Fácil' ? (playable.length ? [playable[Math.floor(Math.random() * playable.length)]] : [])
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
    const skipAttacks = state.tutorialMode && aiTurnNumber % 3 === 2
    const attackers = skipAttacks ? [] : [...next.players[1].board]
    for (const attacker of attackers) {
      if (!canAttack(attacker)) continue
      const enemyUnits = next.players[0].board.filter((unit) => !isDefeatedByPlannedAttacks(unit, next.attacks))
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
    if (state.timer > 1) {
      const turnElapsedSecondsByPlayer = [...state.turnElapsedSecondsByPlayer] as [number, number]
      turnElapsedSecondsByPlayer[state.currentPlayer] += 1
      return { ...state, timer: state.timer - 1, turnElapsedSecondsByPlayer }
    }
    if (state.timer === 1) {
      const turnElapsedSecondsByPlayer = [...state.turnElapsedSecondsByPlayer] as [number, number]
      turnElapsedSecondsByPlayer[state.currentPlayer] += 1
      return finishTimedOutTurn({ ...state, turnElapsedSecondsByPlayer })
    }
    return finishTimedOutTurn(state)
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
    if (action.targetId && (!target || isDefeatedByPlannedAttacks(target, state.attacks))) {
      return { ...state, message: 'Esta carta ya será derrotada por un ataque preparado. Elige otro objetivo.' }
    }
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
    const projectedPlayers = currentOrder.playersAfter ?? state.players
    const players: [DuelPlayer, DuelPlayer] = state.players.map((player, playerIndex) => {
      const projectedUnits = new Map(projectedPlayers[playerIndex].board.map((unit) => [unit.id, unit] as const))
      const updatedBoard = player.board.map((unit) => {
        const projectedUnit = projectedUnits.get(unit.id)
        return projectedUnit ? { ...unit, ...projectedUnit } : unit
      })
      return {
        ...player,
        life: projectedPlayers[playerIndex].life,
        board: updatedBoard.flatMap((unit) => currentOrder.deaths.some((deadUnit) => deadUnit.id === unit.id && deadUnit.playerIndex === playerIndex)
          ? recoverOrRemove(unit)
          : [unit]),
      }
    }) as [DuelPlayer, DuelPlayer]
    const nextIndex = state.resolutionIndex + 1
    if (nextIndex < state.attacks.length) return { ...state, players, resolutionIndex: nextIndex }
    if (state.winner !== null) {
      return {
        ...state,
        players,
        phase: 'ending',
        attacks: [],
        message: state.tutorialMode
          ? 'Has ganado: el héroe rival llegó a 0 de vida.'
          : `${players[state.winner].name} gana: el héroe rival llegó a 0 de vida.`,
      }
    }
    return nextTurn(state, players)
  }

  return state
}

function getEffectDamage(before: [DuelPlayer, DuelPlayer], after: [DuelPlayer, DuelPlayer]): number {
  let totalDamage = 0
  for (const playerIndex of [0, 1] as const) {
    const updatedUnits = new Map<string, Unit>(after[playerIndex].board.map((unit) => [unit.id, unit] as const))
    for (const unit of before[playerIndex].board) {
      const updatedUnit = updatedUnits.get(unit.id)
      const damage = updatedUnit
        ? Math.max(0, unit.currentHealth - updatedUnit.currentHealth)
        : Math.max(0, unit.currentHealth)
      totalDamage += updatedUnit?.revived && !unit.revived
        ? Math.max(damage, Math.max(0, unit.currentHealth))
        : damage
    }
  }
  return totalDamage
}

function getDamageReceived(before: [DuelPlayer, DuelPlayer], after: [DuelPlayer, DuelPlayer]): [number, number] {
  const damageByPlayer: [number, number] = [0, 0]
  for (const playerIndex of [0, 1] as const) {
    const updatedUnits = new Map<string, Unit>(after[playerIndex].board.map((unit) => [unit.id, unit] as const))
    let damage = Math.max(0, before[playerIndex].life - after[playerIndex].life)
    for (const unit of before[playerIndex].board) {
      const updatedUnit = updatedUnits.get(unit.id)
      const healthLost = updatedUnit
        ? Math.max(0, unit.currentHealth - updatedUnit.currentHealth)
        : Math.max(0, unit.currentHealth)
      damage += updatedUnit?.revived && !unit.revived
        ? Math.max(healthLost, Math.max(0, unit.currentHealth))
        : Math.min(Math.max(0, unit.currentHealth), healthLost)
    }
    damageByPlayer[playerIndex] = damage
  }
  return damageByPlayer
}

function recordTurnCompletion(state: DuelState, playerIndex: 0 | 1, durationSeconds: number): DuelState {
  const turnDurationTotalByPlayer = [...state.turnDurationTotalByPlayer] as [number, number]
  turnDurationTotalByPlayer[playerIndex] += durationSeconds
  const completedTurnsByPlayer = [...state.completedTurnsByPlayer] as [number, number]
  completedTurnsByPlayer[playerIndex] += 1
  const turnElapsedSecondsByPlayer = [...state.turnElapsedSecondsByPlayer] as [number, number]
  turnElapsedSecondsByPlayer[playerIndex] = 0
  return { ...state, turnDurationTotalByPlayer, completedTurnsByPlayer, turnElapsedSecondsByPlayer }
}

function formatDuration(seconds: number): string {
  const totalSeconds = Math.round(seconds)
  const minutes = Math.floor(totalSeconds / 60)
  const remainingSeconds = totalSeconds % 60
  return minutes > 0 ? `${minutes} min ${remainingSeconds} s` : `${totalSeconds} s`
}

function reduceDuel(state: DuelState, action: Action): DuelState {
  let next = reduceDuelAction(state, action)
  if (next === state) return next

  const turnCompleted = state.phase === 'turn'
    && (next.phase !== 'turn' || next.currentPlayer !== state.currentPlayer)
    && ((action.type === 'END_TURN')
      || (action.type === 'TICK' && state.timer === 1))
  if (turnCompleted) {
    const durationSeconds = action.type === 'TICK'
      ? state.turnElapsedSecondsByPlayer[state.currentPlayer] + 1
      : state.turnElapsedSecondsByPlayer[state.currentPlayer]
    next = recordTurnCompletion(next, state.currentPlayer, durationSeconds)
  }

  const effectDamage = action.type === 'PLAY_CARD' || (action.type === 'YUNO_TARGET' && action.effect === 'damage')
    ? getEffectDamage(state.players, next.players)
    : 0
  const effectDamageByPlayer = [...next.effectDamageByPlayer] as [number, number]
  effectDamageByPlayer[state.currentPlayer] += effectDamage
  const damageByPlayer = action.type === 'AI_TURN' || action.type === 'ADD_TEST_CARD'
    ? [0, 0] as [number, number]
    : getDamageReceived(state.players, next.players)
  const damageReceivedByPlayer = [...next.damageReceivedByPlayer] as [number, number]
  const damageDealtByPlayer = [...next.damageDealtByPlayer] as [number, number]
  for (const playerIndex of [0, 1] as const) {
    damageReceivedByPlayer[playerIndex] += damageByPlayer[playerIndex]
    damageDealtByPlayer[playerIndex] += damageByPlayer[(1 - playerIndex) as 0 | 1]
  }
  const nextWithStats = {
    ...next,
    effectDamageByPlayer,
    damageReceivedByPlayer,
    damageDealtByPlayer,
  }

  if (action.type === 'PLAY_CARD') {
    const player = state.players[state.currentPlayer]
    const card = player.hand.find((item) => item.id === action.cardId)
    if (card && !next.players[state.currentPlayer].hand.some((item) => item.id === card.id)) {
      const summonsByPlayer = [...nextWithStats.summonsByPlayer] as [number, number]
      summonsByPlayer[state.currentPlayer] += 1
      const manaSpentByPlayer = [...nextWithStats.manaSpentByPlayer] as [number, number]
      if (!state.developerMode) manaSpentByPlayer[state.currentPlayer] += card.mana
      return { ...nextWithStats, summonsByPlayer, manaSpentByPlayer, lastMove: `${player.name} invocó a ${card.name}.` }
    }
  }

  if (action.type === 'CHOOSE_TARGET' && next.attacks.length > state.attacks.length) {
    const player = state.players[state.currentPlayer]
    const attacker = player.board.find((unit) => unit.id === state.selectedAttackerId)
    if (attacker) {
      const enemy = state.players[(1 - state.currentPlayer) as 0 | 1]
      const target = action.targetId ? enemy.board.find((unit) => unit.id === action.targetId) : null
      return {
        ...nextWithStats,
        lastMove: `${player.name} preparó un ataque con ${attacker.name} contra ${target?.name ?? 'el cristal rival'}.`,
      }
    }
  }

  if (action.type === 'YUNO_TARGET') {
    const player = state.players[state.currentPlayer]
    const source = player.board.find((unit) => unit.id === state.pendingYunoUnitId)
    const target = state.players[(1 - state.currentPlayer) as 0 | 1].board.find((unit) => unit.id === action.targetId)
    if (source && target) {
      const lastMove = hasEffectImmunity(target)
        ? `${player.name} intentó usar a ${source.name} contra ${target.name}, pero es inmune.`
        : source.kind === 'magna'
          ? `${player.name} usó a Magna para copiar las estadísticas de ${target.name}.`
          : source.kind === 'finral'
            ? `${player.name} desterró temporalmente a ${target.name} con Finral.`
            : `${player.name} atacó a ${target.name} con ${source.name}.`
      return { ...nextWithStats, lastMove }
    }
  }

  if (action.type === 'END_TURN' && state.phase === 'turn' && state.attacks.length === 0) {
    return { ...nextWithStats, lastMove: `${state.players[state.currentPlayer].name} terminó su turno.` }
  }

  return nextWithStats
}

function reducer(state: DuelState, action: Action): DuelState {
  if (action.type === 'CLEAR_TEST_BOARD' && state.developerMode) {
    const players: [DuelPlayer, DuelPlayer] = [
      { ...state.players[0], board: [] },
      { ...state.players[1], board: [] },
    ]
    return { ...state, players, selectedAttackerId: null, selectedFrom: null, pendingYuno: false, pendingYunoUnitId: null, message: 'Se limpió el tablero de ambos jugadores.', lastMove: `${state.players[state.currentPlayer].name} limpió el campo de pruebas.` }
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

  const livingUnits = new Set(next.players.flatMap((player, playerIndex) => player.board.map((unit) => getUnitElementKey(playerIndex, unit.id))))
  const removedUnits = state.players.flatMap((player, playerIndex) => player.board
    .filter((unit) => !livingUnits.has(getUnitElementKey(playerIndex, unit.id)))
    .map((card) => ({ card, playerIndex: playerIndex as 0 | 1 })))
  const deaths = state.players.flatMap((player, playerIndex) => player.board
    .filter((unit) => !livingUnits.has(getUnitElementKey(playerIndex, unit.id)))
    .map((unit) => {
      const attackDeath = action.type === 'RESOLVE_ATTACK'
        ? state.attacks[state.resolutionIndex]?.deaths.find((deadUnit) => deadUnit.id === unit.id && deadUnit.playerIndex === playerIndex)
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
    ? {
        ...next,
        deathHistory: [...next.deathHistory, ...deaths],
        effectDeaths: action.type === 'RESOLVE_ATTACK' || action.type === 'CLEAR_TEST_BOARD' ? next.effectDeaths : removedUnits,
      }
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

function getUnitElementKey(playerIndex: number, unitId: string): string {
  return `${playerIndex}:${unitId}`
}

export function LocalDuelPage({ initialPlayers, aiDifficulty, developerMode = false, tutorialMode = false, tutorialReturnToGuest = false }: { initialPlayers: [InitialPlayer, InitialPlayer]; aiDifficulty?: AIDifficulty; developerMode?: boolean; tutorialMode?: boolean; tutorialReturnToGuest?: boolean }) {
  const navigate = useNavigate()
  const [state, dispatch] = useReducer(reducer, { initialPlayers, aiDifficulty, developerMode, tutorialMode }, createState)
  const [tutorialStep, setTutorialStep] = useState(0)
  const [tutorialGuideOpen, setTutorialGuideOpen] = useState(tutorialMode)
  const [tutorialGuideLayout, setTutorialGuideLayout] = useState<TutorialGuideLayout | null>(null)
  const [isPaused, setIsPaused] = useState(false)
  const [resumeCountdown, setResumeCountdown] = useState<number | null>(null)
  const [resumeCountdownPosition, setResumeCountdownPosition] = useState<Point | null>(null)
  const [testCardPickerOpen, setTestCardPickerOpen] = useState(false)
  const [testCardSearch, setTestCardSearch] = useState('')
  const [pointer, setPointer] = useState<Point>({ x: 0, y: 0 })
  const [aimTargetValid, setAimTargetValid] = useState(false)
  const [, refreshViewport] = useState(0)
  const [arrowPositions, setArrowPositions] = useState<Record<string, { from: Point; to: Point }>>({})
  const [chainPositions, setChainPositions] = useState<Record<string, { from: Point; to: Point }>>({})
  const [flight, setFlight] = useState<{ from: Point; to: Point; card: Unit; playerIndex: 0 | 1; key: string } | null>(null)
  const [deathAnimationPosition, setDeathAnimationPosition] = useState<Point | null>(null)
  const [effectDeathAnimations, setEffectDeathAnimations] = useState<EffectDeathAnimation[]>([])
  const [burnedDrawAnimation, setBurnedDrawAnimation] = useState<BurnedDrawAnimation | null>(null)
  const [drawCardAnimation, setDrawCardAnimation] = useState<DrawCardAnimation | null>(null)
  const [completedDrawEventTurn, setCompletedDrawEventTurn] = useState<number | null>(null)
  const [entryStrike, setEntryStrike] = useState<{ from: Point; to: Point; card: Unit; failed: boolean; key: number } | null>(null)
  const [failureFlash, setFailureFlash] = useState<{ point: Point; key: number } | null>(null)
  const [healBursts, setHealBursts] = useState<Array<{ unitId: string; amount: number; point: Point; key: number }>>([])
  const [previewCard, setPreviewCard] = useState<CardPreview | null>(null)
  const [banishingUnitId, setBanishingUnitId] = useState<string | null>(null)
  const [dismissedCapacityWarning, setDismissedCapacityWarning] = useState(0)
  const [deathPreview, setDeathPreview] = useState<DeathRecord | null>(null)
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false)
  const deathHistoryRef = useRef<HTMLDivElement>(null)
  const tutorialGuideDialogRef = useRef<HTMLElement>(null)
  const [draggingCardId, setDraggingCardId] = useState<string | null>(null)
  const [boardDropActive, setBoardDropActive] = useState(false)
  const [dropInsertionIndex, setDropInsertionIndex] = useState<number | null>(null)
  const [selectedHandCardId, setSelectedHandCardId] = useState<string | null>(null)
  const [isCoarsePointer, setIsCoarsePointer] = useState(() => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse), (max-width: 810px)').matches)

  const duelBoardRef = useRef<HTMLElement>(null)
  const opponentPlayerHeaderRef = useRef<HTMLDivElement>(null)
  const ownPlayerNameRef = useRef<HTMLElement>(null)
  const duelMidlineRef = useRef<HTMLDivElement>(null)
  const playerUtilityRef = useRef<HTMLElement>(null)
  const burnedDrawManaRef = useRef<HTMLDivElement>(null)
  const drawDeckRef = useRef<HTMLDivElement>(null)
  const handContainerRef = useRef<HTMLDivElement>(null)
  const drawnCards = useRef(new Map<string, HTMLButtonElement>())
  const suppressNextCardClickRef = useRef(false)
  const touchDragRef = useRef<{ cardId: string; startX: number; startY: number; dragging: boolean; offsetX: number; offsetY: number } | null>(null)
  const [touchDragGhost, setTouchDragGhost] = useState<{ card: InitialCard; x: number; y: number; offsetX: number; offsetY: number } | null>(null)
  const units = useRef(new Map<string, HTMLButtonElement>())
  const heroes = useRef(new Map<number, HTMLElement>())
  const entryStrikeIndex = useRef(0)
  const healBurstIndex = useRef(0)
  const attackFailureIndex = useRef(0)
  const effectDeathIndex = useRef(0)
  const unitPositions = useRef(new Map<string, Point>())
  const handledEffectDeaths = useRef(state.effectDeaths)
  const burnedDrawAnimationIndex = useRef(0)
  const drawCardAnimationIndex = useRef(0)
  const attackTiming = useRef<AttackTiming | null>(null)
  const pausedRef = useRef(tutorialMode)
  const alarmInGameAudioRef = useRef<HTMLAudioElement | null>(null)
  const crystalHitAudioRef = useRef<HTMLAudioElement | null>(null)
  const cardHitAudioRef = useRef<HTMLAudioElement | null>(null)

  useLayoutEffect(() => {
    if (handledEffectDeaths.current !== state.effectDeaths) {
      handledEffectDeaths.current = state.effectDeaths
      const animations = state.effectDeaths.map(({ card, playerIndex }) => {
        effectDeathIndex.current += 1
        return {
          card,
          point: unitPositions.current.get(getUnitElementKey(playerIndex, card.id))
            ?? { x: window.innerWidth / 2, y: window.innerHeight / 2 },
          key: effectDeathIndex.current,
        }
      })
      setEffectDeathAnimations((previous) => [...previous, ...animations])
    }
  }, [state.effectDeaths])

  useLayoutEffect(() => {
    unitPositions.current = new Map([...units.current].flatMap(([key, element]) => {
      const point = center(element)
      return point ? [[key, point] as const] : []
    }))
  })

  useEffect(() => {
    const media = window.matchMedia('(pointer: coarse), (max-width: 810px)')
    const update = () => setIsCoarsePointer(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  const active = state.players[state.currentPlayer]
  const isBoardAtCapacity = active.board.length >= MAX_BOARD_UNITS
  const enemyIndex = (1 - state.currentPlayer) as 0 | 1
  const enemy = state.players[enemyIndex]
  const isAiTurn = Boolean(aiDifficulty && state.currentPlayer === 1)

  const selectedHandCard = selectedHandCardId
    && state.phase === 'turn'
    && !isAiTurn
    ? active.hand.find((card) => card.id === selectedHandCardId) ?? null
    : null

  const displayedHandPlayer = isAiTurn ? state.players[0] : active
  const upperPlayer = isAiTurn ? active : enemy
  const lowerPlayer = isAiTurn ? enemy : active
  const upperPlayerIndex = isAiTurn ? state.currentPlayer : enemyIndex
  const lowerPlayerIndex = isAiTurn ? enemyIndex : state.currentPlayer
  const upperPlayerIdentityClass = upperPlayerIndex === 0 ? 'duel-player-a' : 'duel-player-b'
  const lowerPlayerIdentityClass = lowerPlayerIndex === 0 ? 'duel-player-a' : 'duel-player-b'
  const taunts = getBlockingTaunts(enemy.board, state.attacks)
  const draggedCard = active.hand.find((card) => card.id === draggingCardId)
  const currentOrder = state.phase === 'resolving' ? state.attacks[state.resolutionIndex] : null
  const preparedAttackOrders = state.phase === 'turn' && state.attacks.length > 0
    ? finishAttackPlanning(state).attacks
    : []
  const aimingUnitId = state.selectedAttackerId ?? (state.pendingYuno ? state.pendingYunoUnitId : null)
  const developerTestCards = developerMode
    ? createDeveloperTestCardCollection().filter((card) => card.name.toLocaleLowerCase().includes(testCardSearch.trim().toLocaleLowerCase()))
    : []
  const showCapacityWarning = state.capacityWarningToken > dismissedCapacityWarning
  function closeTutorialGuide() {
    pausedRef.current = false
    setTutorialGuideOpen(false)
  }

  useEffect(() => {
    if (state.phase === 'finished') return
    const confirmBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = 'Se perderá todo el progreso de la partida si recargas o cierras la página.'
    }
    window.addEventListener('beforeunload', confirmBeforeUnload)
    return () => window.removeEventListener('beforeunload', confirmBeforeUnload)
  }, [state.phase])

  useEffect(() => {
    if (!tutorialGuideOpen) return
    let frame = 0
    const updateLayout = () => {
      // Algunos pasos tienen varios selectores (p. ej. versión escritorio y móvil): se usa el primero visible.
      const target = Array.from(document.querySelectorAll<HTMLElement>(TUTORIAL_STEPS[tutorialStep].target)).find((element) => {
        const bounds = element.getBoundingClientRect()
        return bounds.width > 0 && bounds.height > 0
      }) ?? null
      const dialog = tutorialGuideDialogRef.current
      if (!target || !dialog) {
        setTutorialGuideLayout(null)
        return
      }

      const targetRect = target.getBoundingClientRect()
      if (targetRect.width === 0 || targetRect.height === 0) {
        setTutorialGuideLayout(null)
        return
      }
      const dialogRect = dialog.getBoundingClientRect()
      const viewportWidth = window.innerWidth
      const viewportHeight = window.innerHeight
      const margin = 12
      const maxLeft = Math.max(margin, viewportWidth - dialogRect.width - margin)
      const maxTop = Math.max(margin, viewportHeight - dialogRect.height - margin)
      const candidates = [
        { left: margin, top: margin },
        { left: maxLeft, top: margin },
        { left: margin, top: maxTop },
        { left: maxLeft, top: maxTop },
        { left: (viewportWidth - dialogRect.width) / 2, top: margin },
        { left: (viewportWidth - dialogRect.width) / 2, top: maxTop },
      ].map((candidate) => ({
        left: Math.max(margin, Math.min(maxLeft, candidate.left)),
        top: Math.max(margin, Math.min(maxTop, candidate.top)),
      }))
      const targetCenterX = targetRect.left + targetRect.width / 2
      const targetCenterY = targetRect.top + targetRect.height / 2
      const callout = candidates.reduce<{ left: number; top: number; score: number }>((best, candidate) => {
        const overlapX = Math.max(0, Math.min(candidate.left + dialogRect.width, targetRect.right) - Math.max(candidate.left, targetRect.left))
        const overlapY = Math.max(0, Math.min(candidate.top + dialogRect.height, targetRect.bottom) - Math.max(candidate.top, targetRect.top))
        const overlapArea = overlapX * overlapY
        const distance = Math.hypot(candidate.left + dialogRect.width / 2 - targetCenterX, candidate.top + dialogRect.height / 2 - targetCenterY)
        const score = overlapArea * 10 + distance
        return score < best.score ? { ...candidate, score } : best
      }, { ...candidates[0], score: Number.POSITIVE_INFINITY })
      const dx = targetCenterX - (callout.left + dialogRect.width / 2)
      const dy = targetCenterY - (callout.top + dialogRect.height / 2)
      const edgeRatio = 1 / Math.max(Math.abs(dx) / (dialogRect.width / 2), Math.abs(dy) / (dialogRect.height / 2), 1)
      setTutorialGuideLayout({
        focus: {
          left: targetRect.left,
          top: targetRect.top,
          width: targetRect.width,
          height: targetRect.height,
          x: targetCenterX,
          y: targetCenterY,
          radius: Math.min(170, Math.max(55, Math.max(targetRect.width, targetRect.height) / 2 + 24)),
        },
        callout: { left: callout.left, top: callout.top },
        connector: {
          fromX: callout.left + dialogRect.width / 2 + dx * edgeRatio,
          fromY: callout.top + dialogRect.height / 2 + dy * edgeRatio,
          toX: targetCenterX,
          toY: targetCenterY,
        },
        viewport: { width: viewportWidth, height: viewportHeight },
      })
    }
    const scheduleUpdate = () => {
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(updateLayout)
    }
    scheduleUpdate()
    window.addEventListener('resize', scheduleUpdate)
    window.addEventListener('scroll', scheduleUpdate, true)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', scheduleUpdate)
      window.removeEventListener('scroll', scheduleUpdate, true)
    }
  }, [tutorialGuideOpen, tutorialStep])

  function pauseGame() {
    pausedRef.current = true
    setResumeCountdown(null)
    setIsPaused(true)
  }

  function beginResumeCountdown() {
    const bounds = duelBoardRef.current?.getBoundingClientRect()
    setResumeCountdownPosition(bounds
      ? { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 }
      : { x: window.innerWidth / 2, y: window.innerHeight / 2 })
    setResumeCountdown(3)
  }

  useEffect(() => {
    if (!showCapacityWarning) return
    const warningToken = state.capacityWarningToken
    const timeout = window.setTimeout(() => setDismissedCapacityWarning(warningToken), 3000)
    return () => window.clearTimeout(timeout)
  }, [showCapacityWarning, state.capacityWarningToken])

  useEffect(() => {
    const event = state.burnedDrawEvent
    if (!event) return
    const frame = window.requestAnimationFrame(() => {
      const manaBounds = burnedDrawManaRef.current?.getBoundingClientRect()
      const from = manaBounds && manaBounds.width > 0 && manaBounds.height > 0
        ? { x: manaBounds.left + manaBounds.width / 2, y: manaBounds.top + manaBounds.height / 2 }
        : { x: window.innerWidth - 64, y: window.innerHeight * .68 }
      const to = { x: window.innerWidth / 2, y: window.innerHeight / 2 }
      burnedDrawAnimationIndex.current += 1
      setBurnedDrawAnimation({
        card: event.card,
        from,
        to,
        key: burnedDrawAnimationIndex.current,
      })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [state.burnedDrawEvent])

  useEffect(() => {
    const event = state.drawnCardEvent
    if (!event || developerMode || (aiDifficulty && state.currentPlayer === 1)) return
    const frame = window.requestAnimationFrame(() => {
      const deckBounds = drawDeckRef.current?.getBoundingClientRect()
      const targetCard = drawnCards.current.get(event.card.id)
      const targetBounds = targetCard?.getBoundingClientRect()
      const handBounds = handContainerRef.current?.getBoundingClientRect()
      const from = deckBounds && deckBounds.width > 0 && deckBounds.height > 0
        ? { x: deckBounds.left + deckBounds.width / 2, y: deckBounds.top + deckBounds.height / 2 }
        : { x: window.innerWidth - 64, y: window.innerHeight * .82 }
      const to = targetBounds && targetBounds.width > 0 && targetBounds.height > 0
        ? { x: targetBounds.left + targetBounds.width / 2, y: targetBounds.top + targetBounds.height / 2 }
        : handBounds && handBounds.width > 0 && handBounds.height > 0
          ? { x: handBounds.left + handBounds.width / 2, y: handBounds.top + handBounds.height / 2 }
          : { x: window.innerWidth / 2, y: window.innerHeight * .85 }
      drawCardAnimationIndex.current += 1
      setDrawCardAnimation({
        card: event.card,
        turn: event.turn,
        from,
        to,
        width: targetBounds?.width || 126,
        height: targetBounds?.height || 151,
        key: drawCardAnimationIndex.current,
      })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [aiDifficulty, developerMode, state.currentPlayer, state.drawnCardEvent])

  useLayoutEffect(() => {
    const name = ownPlayerNameRef.current
    const screen = name?.closest<HTMLElement>('.duel-screen')
    if (!name || !screen) return
    const bounds = name.getBoundingClientRect()
    screen.style.setProperty('--duel-own-name-y', `${bounds.top + bounds.height / 2}px`)
  })

  useEffect(() => {
    const midline = duelMidlineRef.current
    const utility = playerUtilityRef.current
    const opponentHeader = opponentPlayerHeaderRef.current
    const ownName = ownPlayerNameRef.current
    if (!midline || !utility || !opponentHeader || !ownName) return

    // Las variables se comparten con el tablero: el contador del mazo se alinea con el cristal.
    const layoutRoot = utility.closest<HTMLElement>('.duel-screen') ?? document.documentElement

    const updateDividerPosition = () => {
      const bounds = midline.getBoundingClientRect()
      const opponentBounds = opponentHeader.getBoundingClientRect()
      const ownNameBounds = ownName.getBoundingClientRect()
      layoutRoot.style.setProperty('--duel-divider-y', `${bounds.top + bounds.height / 2}px`)
      layoutRoot.style.setProperty('--duel-opponent-row-y', `${opponentBounds.top + opponentBounds.height / 2}px`)
      layoutRoot.style.setProperty('--duel-own-name-y', `${ownNameBounds.top + ownNameBounds.height / 2}px`)
    }
    const observer = new ResizeObserver(updateDividerPosition)
    observer.observe(midline)
    observer.observe(opponentHeader)
    observer.observe(ownName)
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
    if (state.phase === 'finished' || state.phase === 'ending' || developerMode || isPaused) return
    const interval = window.setInterval(() => {
      if (!pausedRef.current) dispatch({ type: 'TICK' })
    }, 1000)
    return () => window.clearInterval(interval)
  }, [developerMode, isPaused, state.phase])

  useEffect(() => {
    if (!alarmInGameAudioRef.current) {
      const audio = new Audio(alarmInGameSound)
      audio.loop = true
      alarmInGameAudioRef.current = audio
    }
    const audio = alarmInGameAudioRef.current
    const shouldPlay = state.phase === 'turn' && state.timer > 0 && state.timer <= 10 && applyEffectVolume(audio)
    if (shouldPlay) {
      if (audio.paused) void audio.play().catch(() => {
        // In-game alarm is optional and may be blocked before user interaction.
      })
    } else if (!audio.paused) {
      audio.pause()
      audio.currentTime = 0
    }
  }, [state.phase, state.timer])

  useEffect(() => () => {
    alarmInGameAudioRef.current?.pause()
    alarmInGameAudioRef.current = null
  }, [])

  useEffect(() => {
    if (state.phase !== 'ending' || isPaused) return
    const timeout = window.setTimeout(() => {
      if (!pausedRef.current) dispatch({ type: 'SHOW_RESULT' })
    }, 6500)
    return () => window.clearTimeout(timeout)
  }, [isPaused, state.phase])

  useEffect(() => {
    if (developerMode || tutorialMode) return
    if (state.phase === 'ending' || state.phase === 'finished') clearDuelSetup()
  }, [developerMode, tutorialMode, state.phase])

  useEffect(() => {
    if (resumeCountdown === null) return
    const timeout = window.setTimeout(() => {
      if (resumeCountdown === 1) {
        setResumeCountdown(null)
        pausedRef.current = false
        setIsPaused(false)
      } else {
        setResumeCountdown(resumeCountdown - 1)
      }
    }, 1000)
    return () => window.clearTimeout(timeout)
  }, [resumeCountdown])

  useEffect(() => {
    if (!aiDifficulty || state.phase !== 'turn' || state.currentPlayer !== 1 || isPaused) return
    const timer = window.setTimeout(() => {
      if (!pausedRef.current) dispatch({ type: 'AI_TURN' })
    }, 3000)
    return () => window.clearTimeout(timer)
  }, [aiDifficulty, isPaused, state.phase, state.currentPlayer, state.turn])

  useEffect(() => {
    if (isPaused || !currentOrder) return
    if (currentOrder.skipped) {
      attackTiming.current = null
      dispatch({ type: 'RESOLVE_ATTACK' })
      return
    }
    let resolutionTimeout: number | undefined
    let attackerReturnTimeout: number | undefined
    let crystalHitTimeout: number | undefined
    const timingKey = getAttackTimingKey(state.turn, state.currentPlayer, state.resolutionIndex, currentOrder.id)
    const duration = getAttackAnimationDuration(currentOrder.deaths.length)
    const elapsedBeforePause = getElapsedAttackAnimation(attackTiming.current, timingKey)
    const remainingDuration = Math.max(0, duration - elapsedBeforePause)
    if (!currentOrder.targetId && !currentOrder.missed) {
      if (!crystalHitAudioRef.current) crystalHitAudioRef.current = new Audio(hitOnCrystalSound)
      const crystalHitAudio = crystalHitAudioRef.current
      const impactDelay = Math.max(0, 2200 - elapsedBeforePause)
      crystalHitTimeout = window.setTimeout(() => playEffect(crystalHitAudio), impactDelay)
    }
    if (currentOrder.targetId && !currentOrder.missed) {
      if (!cardHitAudioRef.current) cardHitAudioRef.current = new Audio(hitOnCardSound)
      const cardHitAudio = cardHitAudioRef.current
      const impactDelay = Math.max(0, 2200 - elapsedBeforePause)
      crystalHitTimeout = window.setTimeout(() => playEffect(cardHitAudio), impactDelay)
    }
    let timelineStartedAt: number | undefined
    const frame = window.requestAnimationFrame(() => {
      const from = center(units.current.get(getUnitElementKey(state.currentPlayer, currentOrder.attackerId)) ?? null) ?? toViewportPoint(currentOrder.from)
      const targetElement = currentOrder.targetId
        ? units.current.get(getUnitElementKey(enemyIndex, currentOrder.targetId)) ?? null
        : heroes.current.get(enemyIndex) ?? null
      const to = center(targetElement) ?? toViewportPoint(currentOrder.to)
      const card = active.board.find((unit) => unit.id === currentOrder.attackerId) ?? currentOrder.attacker
      if (from && to && card) {
        const attackerDies = currentOrder.deaths.some((deadUnit) => (
          deadUnit.id === currentOrder.attackerId && deadUnit.playerIndex === state.currentPlayer
        ))
        timelineStartedAt = performance.now()
        if (elapsedBeforePause < duration) attackTiming.current = { key: timingKey, elapsed: elapsedBeforePause }
        if (currentOrder.deaths.length > 0 && !attackerDies && elapsedBeforePause >= 4200) {
          setFlight(null)
        } else if (elapsedBeforePause < duration) {
          setFlight({ from, to, card, playerIndex: state.currentPlayer, key: timingKey })
        }
        if (currentOrder.deaths.length > 0 && !attackerDies && elapsedBeforePause < 4200) {
          attackerReturnTimeout = window.setTimeout(() => {
            if (!pausedRef.current) setFlight(null)
          }, 4200 - elapsedBeforePause)
        }
        // Resolve from game state even if the browser skips the animation-end event.
        resolutionTimeout = window.setTimeout(() => {
          if (pausedRef.current) return
          attackTiming.current = null
          setFlight(null)
          if (currentOrder.missed) {
            attackFailureIndex.current += 1
            setFailureFlash({ point: to, key: attackFailureIndex.current })
          }
          dispatch({ type: 'RESOLVE_ATTACK' })
        }, remainingDuration)
      } else {
        attackTiming.current = null
        dispatch({ type: 'RESOLVE_ATTACK' })
      }
    })
    return () => {
      window.cancelAnimationFrame(frame)
      if (resolutionTimeout !== undefined) window.clearTimeout(resolutionTimeout)
      if (crystalHitTimeout !== undefined) window.clearTimeout(crystalHitTimeout)
      if (attackerReturnTimeout !== undefined) window.clearTimeout(attackerReturnTimeout)
      // Solo se conserva el progreso al pausar; reutilizarlo tras resolver un ataque
      // omitiría la animación de vuelo en ataques posteriores con la misma clave.
      if (pausedRef.current && timelineStartedAt !== undefined) {
        attackTiming.current = {
          key: timingKey,
          elapsed: Math.min(duration, elapsedBeforePause + performance.now() - timelineStartedAt),
        }
      } else {
        attackTiming.current = null
      }
    }
  }, [currentOrder, isPaused, state.phase, state.resolutionIndex, state.currentPlayer, state.turn, active.board, enemyIndex])

  useEffect(() => {
    const handleViewportChange = () => {
      refreshViewport((revision) => revision + 1)
      const positions: Record<string, { from: Point; to: Point }> = {}
      for (const attack of state.attacks) {
        const from = center(units.current.get(getUnitElementKey(state.currentPlayer, attack.attackerId)) ?? null) ?? toViewportPoint(attack.from)
        const targetElement = attack.targetId
          ? units.current.get(getUnitElementKey(enemyIndex, attack.targetId)) ?? null
          : heroes.current.get(enemyIndex) ?? null
        positions[attack.id] = {
          from,
          to: center(targetElement) ?? toViewportPoint(attack.to),
        }
      }
      if (aimingUnitId) {
        positions.selected = {
          from: center(units.current.get(getUnitElementKey(state.currentPlayer, aimingUnitId)) ?? null)
            ?? (state.selectedFrom ? toViewportPoint(state.selectedFrom) : { x: 0, y: 0 }),
          to: { x: 0, y: 0 },
        }
      }
      setArrowPositions(positions)
      const chains: Record<string, { from: Point; to: Point }> = {}
      for (const playerIndex of [0, 1] as const) {
        const targetPlayerIndex = (1 - playerIndex) as 0 | 1
        for (const unit of state.players[playerIndex].board) {
          if (!unit.chainedTargetId) continue
          const from = center(units.current.get(getUnitElementKey(playerIndex, unit.id)) ?? null)
          const to = center(units.current.get(getUnitElementKey(targetPlayerIndex, unit.chainedTargetId)) ?? null)
          if (from && to) chains[getUnitElementKey(playerIndex, unit.id)] = { from: toViewportPoint(from), to: toViewportPoint(to) }
        }
      }
      setChainPositions(chains)

      if (state.phase !== 'resolving' || !currentOrder) return

      const from = center(units.current.get(getUnitElementKey(state.currentPlayer, currentOrder.attackerId)) ?? null) ?? toViewportPoint(currentOrder.from)
      const targetElement = currentOrder.targetId
        ? units.current.get(getUnitElementKey(enemyIndex, currentOrder.targetId)) ?? null
        : heroes.current.get(enemyIndex) ?? null
      const to = center(targetElement) ?? toViewportPoint(currentOrder.to)
      const card = active.board.find((unit) => unit.id === currentOrder.attackerId) ?? currentOrder.attacker
      setFlight((previous) => previous ? { ...previous, from, to, card } : previous)
    }

    window.addEventListener('scroll', handleViewportChange, { capture: true, passive: true })
    window.addEventListener('resize', handleViewportChange)
    const frame = window.requestAnimationFrame(handleViewportChange)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', handleViewportChange, true)
      window.removeEventListener('resize', handleViewportChange)
    }
  }, [currentOrder, state.phase, state.attacks, state.players, state.currentPlayer, state.selectedAttackerId, state.selectedFrom, state.pendingYuno, state.pendingYunoUnitId, aimingUnitId, enemyIndex, active.board])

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
    const from = source ? center(units.current.get(getUnitElementKey(state.currentPlayer, source.id)) ?? null) : null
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

  function playCard(card: InitialCard, boardIndex?: number) {
    if (!canPlayFromHand(card)) return
    const invocationAudio = new Audio(invocationInGameSound)
    playEffect(invocationAudio)
    if (card.kind === 'mimosa' && active.board.length < MAX_BOARD_UNITS) {
      const bursts = active.board.flatMap((unit) => {
        const amount = Math.min(3, unit.health - unit.currentHealth)
        const point = center(units.current.get(getUnitElementKey(state.currentPlayer, unit.id)) ?? null)
        if (amount <= 0 || !point) return []
        healBurstIndex.current += 1
        return [{ unitId: unit.id, amount, point, key: healBurstIndex.current }]
      })
      setHealBursts((previous) => [...previous, ...bursts])
    }
    const effectTarget = card.kind === 'dorothy' && canPlayFromHand(card) && active.board.length < MAX_BOARD_UNITS
      ? randomSample(enemy.board.filter((unit) => (unit.banishedTurns ?? 0) <= 0 && !hasEffectImmunity(unit)), 1)[0]
      : undefined
    dispatch({ type: 'PLAY_CARD', cardId: card.id, boardIndex, effectTargetId: effectTarget?.id })
  }

  function addDeveloperTestCard(card: InitialCard, playerIndex: 0 | 1) {
    const opponentIndex = (1 - playerIndex) as 0 | 1
    const effectTarget = card.kind === 'dorothy'
      ? randomSample(state.players[opponentIndex].board.filter((unit) => (unit.banishedTurns ?? 0) <= 0 && !hasEffectImmunity(unit)), 1)[0]
      : undefined
    const instanceId = `test-${playerIndex === 0 ? 'lower' : 'upper'}-${Date.now()}-${Math.random().toString(36).slice(2)}`
    dispatch({ type: 'ADD_TEST_CARD', playerIndex, card, instanceId, effectTargetId: effectTarget?.id })
  }

  function canPlayFromHand(card: InitialCard): boolean {
    return state.phase === 'turn'
      && !state.pendingYuno
      && card.mana <= active.mana
  }

  function getDropInsertionIndex(clientX: number) {
    const nextIndex = active.board.findIndex((unit) => {
      const bounds = units.current.get(getUnitElementKey(state.currentPlayer, unit.id))?.getBoundingClientRect()
      return bounds ? clientX < bounds.left + bounds.width / 2 : false
    })
    return nextIndex < 0 ? active.board.length : nextIndex
  }

  function updateDropInsertionIndex(clientX: number) {
    const insertionIndex = getDropInsertionIndex(clientX)
    setDropInsertionIndex((previous) => previous === insertionIndex ? previous : insertionIndex)
  }

  function beginTouchDrag(card: InitialCard, event: PointerEvent<HTMLButtonElement>) {
    if (!isCoarsePointer || isAiTurn || !canPlayFromHand(card)) return
    if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return
    const bounds = event.currentTarget.getBoundingClientRect()
    touchDragRef.current = {
      cardId: card.id,
      startX: event.clientX,
      startY: event.clientY,
      dragging: false,
      offsetX: event.clientX - bounds.left,
      offsetY: event.clientY - bounds.top,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function moveTouchDrag(event: PointerEvent<HTMLElement>) {
    const drag = touchDragRef.current
    if (!drag) return
    const card = active.hand.find((item) => item.id === drag.cardId)
    if (!card || !canPlayFromHand(card)) {
      touchDragRef.current = null
      setTouchDragGhost(null)
      setDraggingCardId(null)
      setBoardDropActive(false)
      setDropInsertionIndex(null)
      return
    }
    const moved = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) >= 10
    if (!drag.dragging) {
      if (!moved) return
      drag.dragging = true
      suppressNextCardClickRef.current = true
      setDraggingCardId(card.id)
      setSelectedHandCardId(card.id)
    }
    setTouchDragGhost({ card, x: event.clientX, y: event.clientY, offsetX: drag.offsetX, offsetY: drag.offsetY })
    const boardBounds = duelBoardRef.current?.getBoundingClientRect()
    const overBoard = boardBounds
      ? event.clientX >= boardBounds.left && event.clientX <= boardBounds.right && event.clientY >= boardBounds.top && event.clientY <= boardBounds.bottom
      : false
    setBoardDropActive(overBoard)
    if (overBoard) updateDropInsertionIndex(event.clientX)
    else setDropInsertionIndex(null)
  }

  function endTouchDrag(event: PointerEvent<HTMLElement>) {
    const drag = touchDragRef.current
    if (!drag) return
    const card = active.hand.find((item) => item.id === drag.cardId)
    const wasDragging = drag.dragging
    const boardBounds = duelBoardRef.current?.getBoundingClientRect()
    const droppedOnBoard = boardBounds
      ? event.clientX >= boardBounds.left && event.clientX <= boardBounds.right && event.clientY >= boardBounds.top && event.clientY <= boardBounds.bottom
      : false
    touchDragRef.current = null
    setTouchDragGhost(null)
    if (!wasDragging) return
    if (droppedOnBoard && card && canPlayFromHand(card)) {
      playCard(card, getDropInsertionIndex(event.clientX))
      setSelectedHandCardId(null)
    }
    setDraggingCardId(null)
    setBoardDropActive(false)
    setDropInsertionIndex(null)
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
    setSelectedHandCardId(null)
  }

  function getUnitEffectClasses(unit: Unit): string {
    return `${unit.taunt ? ' unit-taunt' : ''}${(unit.armor ?? 0) > 0 ? ' unit-armored' : ''}${unit.silenced ? ' unit-silenced' : ''}${(unit.poisonTurns ?? 0) > 0 ? ' unit-poisoned' : ''}${(unit.burnTurns ?? 0) > 0 ? ' unit-burned' : ''}${(unit.rootedTurns ?? 0) > 0 ? ' unit-rooted' : ''}${(unit.frozenTurns ?? 0) > 0 ? ' unit-frozen' : ''}${hasEffectImmunity(unit) ? ' unit-immune' : ''}${unit.chainedTargetId ? ' unit-chained' : ''}`
  }

  function renderUnitFace(unit: CardFaceUnit, options: { armorToDisplay: number; isCurrentTarget: boolean; isProjectedLethal: boolean; isProjectedAttackerDeath: boolean; isPlanned: boolean; isBurnedDraw?: boolean }) {
    const hasArmorAura = options.armorToDisplay > 0
    const currentHealth = unit.currentHealth ?? unit.health
    return (
      <>
        <img className={`duel-card-artwork${options.isBurnedDraw ? ' duel-burned-draw-base-artwork' : ''}`} src={getCardArtwork(unit.kind)} alt="" />
        {unit.taunt && <span className="duel-taunt-frame" aria-hidden="true" />}
        {hasArmorAura && <span className="duel-armor-aura" aria-hidden="true" />}
        {options.isCurrentTarget && <span className="duel-impact-smoke" aria-hidden="true" />}
        <span className="duel-unit-mana" aria-label={`${unit.mana} de maná`}>
          <ManaFlameIcon />
          <strong>{unit.mana}</strong>
        </span>
        {hasArmorAura && <span className="duel-armor-badge" aria-label={`${options.armorToDisplay} de armadura`}><ArmorShieldIcon /><strong>{options.armorToDisplay}</strong></span>}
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
        {options.isProjectedLethal && <span className="duel-lethal-skull" aria-label="Los ataques preparados derrotarán esta carta">☠</span>}
        {options.isProjectedAttackerDeath && <span className="duel-lethal-skull" aria-label="Esta carta morirá por la represalia al atacar">☠</span>}
        <span className="duel-unit-stats">
          <b className="duel-attack-icon" aria-label={`${unit.attack} de ataque`}>
            <AttackFistIcon />
            <strong>
              {unit.attack}
              {unit.kind === 'langris' && (unit.langrisBoostTurns ?? 0) > 0 && !unit.silenced && <span className="duel-attack-boost">+</span>}
            </strong>
          </b>
          <b className="duel-health-icon" aria-label={`${currentHealth} de ${unit.health} de vida`}>
            <HealthHeartIcon />
            <strong>{currentHealth}/{unit.health}</strong>
          </b>
        </span>
        {options.isPlanned && <span className="duel-planned-label">ATAQUE PREPARADO</span>}
      </>
    )
  }

  function renderUnit(unit: Unit, isOwn: boolean, playerIndex: 0 | 1) {
    const effectDetails = getUnitEffectDetails(unit)
    const effectTooltipId = `duel-unit-effects-${playerIndex}-${unit.id}`
    const isBanishing = playerIndex === enemyIndex && banishingUnitId === unit.id
    const isSelected = playerIndex === state.currentPlayer && state.selectedAttackerId === unit.id
    const isPlanned = playerIndex === state.currentPlayer && state.attacks.some((attack) => attack.attackerId === unit.id)
    const isCurrentAttacker = state.phase === 'resolving'
      && playerIndex === state.currentPlayer
      && currentOrder?.attackerId === unit.id
    const isCurrentDeath = state.phase === 'resolving'
      && Boolean(currentOrder?.deaths.some((deadUnit) => deadUnit.id === unit.id && deadUnit.playerIndex === playerIndex))
    const deathSequenceIndex = isCurrentDeath
      ? getDeathSequence(currentOrder, state.currentPlayer).findIndex((deadUnit) => deadUnit.id === unit.id && deadUnit.playerIndex === playerIndex)
      : -1
    const hideAttackerDuringFlight = Boolean(flight && isCurrentAttacker && flight.playerIndex === playerIndex)
    const isCurrentTarget = state.phase === 'resolving'
      && playerIndex === enemyIndex
      && currentOrder?.targetId === unit.id
      && !currentOrder.missed
    const shouldPromptAttack = state.phase === 'turn'
      && isOwn
      && !isAiTurn
      && !state.pendingYuno
      && !isPlanned
      && canAttack(unit)
    const isTargetShieldBreaking = isCurrentTarget && Boolean(currentOrder?.target?.armor) && (unit.armor ?? 0) === 0
    const isAttackerShieldBreaking = isCurrentAttacker && Boolean(currentOrder?.attacker.armor) && (unit.armor ?? 0) === 0
    const isShieldBreaking = isTargetShieldBreaking || isAttackerShieldBreaking
    const armorToDisplay = isTargetShieldBreaking
      ? currentOrder?.target?.armor ?? 0
      : isAttackerShieldBreaking ? currentOrder?.attacker.armor ?? 0 : unit.armor ?? 0
    const hasArmorAura = armorToDisplay > 0
    const isPendingEntryAttack = playerIndex === state.currentPlayer && state.pendingYuno && state.pendingYunoUnitId === unit.id
    const isProjectedLethal = playerIndex === enemyIndex && isDefeatedByPlannedAttacks(unit, state.attacks)
    const isProjectedAttackerDeath = playerIndex === state.currentPlayer && preparedAttackOrders.some((attack) => (
      attack.attackerId === unit.id
      && attack.deaths.some((deadUnit) => deadUnit.id === unit.id && deadUnit.playerIndex === playerIndex)
    ))
    const canTarget = !isOwn && !isProjectedLethal && (state.pendingYuno || Boolean(state.selectedAttackerId))
    const disabled = state.phase !== 'turn' || isAiTurn || Boolean(banishingUnitId)
      || (!isOwn && isProjectedLethal && (state.pendingYuno || Boolean(state.selectedAttackerId)))
      || (!isOwn && !state.pendingYuno && Boolean(state.selectedAttackerId) && taunts.length > 0 && !unit.taunt)
    return (
      <button
        ref={(element) => {
          const elementKey = getUnitElementKey(playerIndex, unit.id)
          if (element) units.current.set(elementKey, element)
          else units.current.delete(elementKey)
        }}
        key={isCurrentAttacker || isCurrentTarget ? `${unit.id}-${currentOrder?.id}` : unit.id}
        type="button"
        style={deathSequenceIndex >= 0 ? { '--unit-death-time': `${4.2 + deathSequenceIndex * 2.5}s` } as CSSProperties : undefined}
        aria-describedby={isCoarsePointer ? undefined : effectTooltipId}
        className={`duel-unit ${isCoarsePointer ? '' : 'has-effect-tooltip '}kind-${unit.kind}${unit.taunt ? ' unit-taunt' : ''}${canAttack(unit) && isOwn ? ' unit-ready' : ''}${shouldPromptAttack ? ' unit-ready-attention' : ''}${isSelected ? ' unit-selected' : ''}${isPlanned ? ' unit-planned' : ''}${canTarget ? ' unit-targetable' : ''}${isCurrentAttacker ? ' unit-attacking' : ''}${hideAttackerDuringFlight ? ' unit-attack-hidden' : ''}${isCurrentTarget ? ' unit-hit' : ''}${isCurrentDeath ? ' unit-doomed' : ''}${hasArmorAura ? ' unit-armored' : ''}${isShieldBreaking ? ' unit-shield-breaking' : ''}${isPendingEntryAttack ? ' unit-entry-pending' : ''}${unit.silenced ? ' unit-silenced' : ''}${(unit.poisonTurns ?? 0) > 0 ? ' unit-poisoned' : ''}${(unit.burnTurns ?? 0) > 0 ? ' unit-burned' : ''}${(unit.rootedTurns ?? 0) > 0 ? ' unit-rooted' : ''}${(unit.frozenTurns ?? 0) > 0 ? ' unit-frozen' : ''}${hasEffectImmunity(unit) ? ' unit-immune' : ''}${unit.chainedTargetId ? ' unit-chained' : ''}${isBanishing ? ' unit-banishing' : ''}`}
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
        {renderUnitFace(unit, { armorToDisplay, isCurrentTarget, isProjectedLethal, isProjectedAttackerDeath, isPlanned })}
        {!isCoarsePointer && (
          <span
            id={effectTooltipId}
            className="duel-effect-tooltip duel-effect-tooltip-above"
            role="tooltip"
          >
            <strong>{unit.name} · Efectos</strong>
            {effectDetails.map((detail) => (
              <span className="duel-effect-tooltip-entry" key={detail.name}>
                <b>{detail.name}:</b> {detail.description}
              </span>
            ))}
          </span>
        )}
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

  function renderHandCardFace(card: InitialCard) {
    return (
      <>
        <img className="duel-card-artwork" src={getCardArtwork(card.kind)} alt="" draggable={false} />
        <span className="hand-card-cost" aria-label={`${card.mana} de maná`}><ManaFlameIcon /><strong>{card.mana}</strong></span>
        <span className="hand-card-id">{card.displayId}</span>
        <strong>{card.name.split(/[ (]/, 1)[0]}</strong>
        <span className="hand-card-stats"><b className="duel-attack-icon"><AttackFistIcon /><strong>{card.attack}</strong></b><b className="duel-health-icon"><HealthHeartIcon /><strong>{card.health}</strong></b></span>
      </>
    )
  }

  function renderDrawCardAnimation(animation: DrawCardAnimation) {
    return (
      <div
        key={`draw-card-${animation.key}`}
        className={`duel-hand-card duel-drawn-card kind-${animation.card.kind}`}
        style={{
          left: animation.from.x,
          top: animation.from.y,
          width: animation.width,
          height: animation.height,
          '--draw-card-x': `${animation.to.x - animation.from.x}px`,
          '--draw-card-y': `${animation.to.y - animation.from.y}px`,
        } as CSSProperties}
        onAnimationStart={(event) => {
          if (event.target === event.currentTarget && event.animationName === 'draw-card-to-hand') playEffect(new Audio(cardToHandSound))
        }}
        onAnimationEnd={(event) => {
          if (event.target !== event.currentTarget || event.animationName !== 'draw-card-to-hand') return
          setCompletedDrawEventTurn(animation.turn)
          setDrawCardAnimation(null)
        }}
        aria-hidden="true"
      >
        {renderHandCardFace(animation.card)}
      </div>
    )
  }

  function renderBurnedDrawAnimation(animation: BurnedDrawAnimation) {
    const card: Unit = {
      ...animation.card,
      currentHealth: animation.card.health,
      summoningSick: true,
      attackedThisTurn: false,
    }
    return (
      <div
        key={`burned-draw-${animation.key}`}
        className={`duel-unit duel-burned-draw kind-${card.kind}${getUnitEffectClasses(card)}`}
        style={{
          left: animation.from.x,
          top: animation.from.y,
          '--burned-draw-x': `${animation.to.x - animation.from.x}px`,
          '--burned-draw-y': `${animation.to.y - animation.from.y}px`,
        } as CSSProperties}
        onAnimationStart={(event) => {
          if (event.target === event.currentTarget && event.animationName === 'burned-draw-to-center') {
            window.setTimeout(() => playEffect(new Audio(deathCardSound)), 1456)
          }
        }}
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget && event.animationName === 'burned-draw-to-center') {
            setBurnedDrawAnimation(null)
          }
        }}
        aria-hidden="true"
      >
        {renderUnitFace(card, {
          armorToDisplay: card.armor ?? 0,
          isCurrentTarget: false,
          isProjectedLethal: false,
          isProjectedAttackerDeath: false,
          isPlanned: false,
          isBurnedDraw: true,
        })}
        <img className="duel-burned-draw-fragment duel-burned-draw-fragment-top" src={getCardArtwork(card.kind)} alt="" />
        <img className="duel-burned-draw-fragment duel-burned-draw-fragment-bottom" src={getCardArtwork(card.kind)} alt="" />
      </div>
    )
  }

  function renderDeathHistoryEntries(onSelect?: () => void) {
    if (state.deathHistory.length === 0) {
      return <p className="duel-history-empty">Las cartas derrotadas aparecerán aquí.</p>
    }
    return state.deathHistory.map((record, index) => (
      <button
        className="duel-history-entry"
        type="button"
        key={`${record.id}-${index}`}
        onClick={() => {
          setDeathPreview(record)
          onSelect?.()
        }}
        aria-label={`Ver información de la baja de ${record.card.name}`}
      >
        <img src={getCardArtwork(record.card.kind)} alt="" />
        <div className="duel-history-entry-copy">
          <strong>{record.card.name}</strong>
          <span>{record.playerName} · Turno {record.turn}</span>
          <small>{getDeathCauseSummary(record)}</small>
        </div>
      </button>
    ))
  }

  const breakingPlayerIndex = state.surrenderedPlayerIndex
    ?? (state.winner === null ? null : (1 - state.winner) as 0 | 1)

  if (state.phase === 'finished') {
    const isVictory = state.surrenderedPlayerIndex === null
      && state.winner !== null
      && (!state.aiDifficulty || state.winner === 0)
    const resultPlayerIndex = state.surrenderedPlayerIndex ?? (state.aiDifficulty ? 0 : state.winner)
    const defeatedPlayerIndex = state.surrenderedPlayerIndex
      ?? (state.winner === null ? null : state.winner === 0 ? 1 : 0)
    const defeatedPlayerName = defeatedPlayerIndex === null ? null : state.players[defeatedPlayerIndex].name
    const winnerName = state.winner === null ? null : state.players[state.winner].name
    const resultPlayerLabel = state.winner === null
      ? null
      : state.aiDifficulty
        ? state.winner === 1
          ? `IA - ${state.aiDifficulty} ganó la partida`
          : 'Ganaste la partida'
        : `${winnerName ?? 'El jugador'} ganó la partida`
    const resultLossReason = tutorialMode
      ? state.surrenderedPlayerIndex !== null
        ? 'Te has rendido.'
        : 'Has perdido porque tu cristal llegó a 0 de vida.'
      : state.surrenderedPlayerIndex !== null
        ? `${defeatedPlayerName ?? 'El jugador'} se rindió.`
        : `${defeatedPlayerName ?? 'El jugador'} perdió porque su cristal llegó a 0 de vida.`
    const totalSummons = state.summonsByPlayer[0] + state.summonsByPlayer[1]
    const totalManaSpent = state.manaSpentByPlayer[0] + state.manaSpentByPlayer[1]
    const totalEffectDamage = state.effectDamageByPlayer[0] + state.effectDamageByPlayer[1]
    const totalBurnedCards = state.burnedCardsByPlayer[0] + state.burnedCardsByPlayer[1]
    const totalDamageReceived = state.damageReceivedByPlayer[0] + state.damageReceivedByPlayer[1]
    const totalDamageDealt = state.damageDealtByPlayer[0] + state.damageDealtByPlayer[1]
    const completedTurns = state.completedTurnsByPlayer[0] + state.completedTurnsByPlayer[1]
    const totalTurnDuration = state.turnDurationTotalByPlayer[0] + state.turnDurationTotalByPlayer[1]
    const averageTurnDuration = completedTurns > 0 ? formatDuration(totalTurnDuration / completedTurns) : '—'
    const activeUnits = state.players.reduce((total, player) => total + player.board.filter((unit) => (unit.banishedTurns ?? 0) <= 0).length, 0)
    return (
      <main className={`duel-screen duel-result-screen ${isVictory ? 'is-victory' : 'is-defeat'}`}>
        <aside className="duel-result-history duel-death-history" aria-label="Historial de cartas derrotadas">
          <header className="duel-death-history-header">
            <h2>Historial</h2>
            <span>{state.deathHistory.length} {state.deathHistory.length === 1 ? 'baja' : 'bajas'}</span>
          </header>
          <div className="duel-death-history-list" role="list">
            {state.deathHistory.length === 0
              ? <p className="duel-history-empty" role="listitem">No hubo cartas derrotadas en esta partida.</p>
              : state.deathHistory.map((record, index) => (
                <div className="duel-history-entry" key={`${record.id}-${index}`} role="listitem">
                  <img src={getCardArtwork(record.card.kind)} alt="" />
                  <div className="duel-history-entry-copy">
                    <strong>{record.card.name}</strong>
                    <span>{record.playerName} · Turno {record.turn}</span>
                    <small>{getDeathCauseSummary(record)}</small>
                  </div>
                </div>
              ))}
          </div>
        </aside>
        <section className="duel-result-content" role="status" aria-live="assertive">
          <div className="duel-result-emblem" aria-hidden="true">
            {resultPlayerIndex !== null && <img src={resultPlayerIndex === 0 ? playerAIcon : playerBIcon} alt="" />}
          </div>
          <p className="duel-result-kicker">{tutorialMode ? 'Tutorial finalizado' : state.surrenderedPlayerIndex !== null ? 'Rendición' : 'El duelo ha terminado'}</p>
          <h1>{tutorialMode ? isVictory ? 'Tutorial superado' : 'Tutorial fallido' : isVictory ? '¡Victoria!' : 'Derrota'}</h1>
          <p className="duel-result-loss-reason">{tutorialMode
            ? isVictory
              ? 'Has derrotado a la Guía. ¡Buen trabajo!'
              : `Sigue entrenando. ${resultLossReason}`
            : resultLossReason}</p>
          {!tutorialMode && resultPlayerLabel && <p className="duel-result-player">{resultPlayerLabel}</p>}
          <div className="duel-result-rule" aria-hidden="true"><span /><i>✦</i><span /></div>
          <button className="duel-button duel-finish-exit" type="button" onClick={() => navigate(tutorialReturnToGuest ? '/guest' : '/lobby', { replace: true })}>{tutorialReturnToGuest ? 'Continuar como invitado' : <><span className="back-label-full">Volver al menú</span><span className="back-label-mobile">Volver</span></>}</button>
        </section>
        <aside className="duel-result-stats" aria-label="Estadísticas de la partida">
          <header className="duel-result-stats-header">
            <h2>Estadísticas</h2>
            <span>Final</span>
          </header>
          <dl className="duel-result-stats-list">
            <div><dt>Asesinatos</dt><dd>{state.deathHistory.length}</dd></div>
            <div><dt>Invocaciones</dt><dd>{totalSummons}</dd></div>
            <div><dt>Maná gastado</dt><dd>{totalManaSpent}</dd></div>
            <div><dt>Daño por efectos secundarios</dt><dd>{totalEffectDamage}</dd></div>
            <div><dt>Cartas quemadas</dt><dd>{totalBurnedCards}</dd></div>
            <div><dt>Daño recibido</dt><dd>{totalDamageReceived}</dd></div>
            <div><dt>Daño infligido</dt><dd>{totalDamageDealt}</dd></div>
            <div><dt>Tiempo promedio por turno</dt><dd>{averageTurnDuration}</dd></div>
            <div><dt>Turnos jugados</dt><dd>{state.turn}</dd></div>
            <div><dt>Unidades en campo</dt><dd>{activeUnits}</dd></div>
          </dl>
          <div className="duel-result-player-stats">
            {state.players.map((player, index) => (
              <div key={index}>
                <strong>{player.name}</strong>
                <span>{state.summonsByPlayer[index]} invoc. · {state.manaSpentByPlayer[index]} maná · {state.effectDamageByPlayer[index]} daño · {player.life} vida</span>
              </div>
            ))}
          </div>
        </aside>
      </main>
    )
  }

  return (
    <main
      className={`duel-screen${tutorialMode ? ' duel-tutorial-mode' : ''}${!aiDifficulty && !developerMode ? ' duel-pvp-mode' : ''}${state.phase === 'ending' ? ' duel-ending' : ''}${isPaused && resumeCountdown === null ? ' is-paused' : ''} relative box-border flex h-screen h-dvh min-h-0 flex-col overflow-hidden px-7 py-0 text-[#efe6d5] max-[680px]:px-[10px]`}
      onPointerMove={onPointerMove}
      onClick={(event) => {
        const target = event.target instanceof Element ? event.target : null
        if (selectedHandCard) {
          if (!target?.closest('.duel-hand-card, .duel-board, .duel-card-preview-backdrop')) {
            setSelectedHandCardId(null)
          }
        }
        if (!state.selectedAttackerId) return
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
      {state.fatigueDamageNotice && (
        <div key={state.fatigueDamageNotice.token} className="duel-capacity-notice-overlay duel-fatigue-notice-overlay" role="alert">
          <div className="duel-capacity-notice duel-fatigue-notice">
            Has perdido -{state.fatigueDamageNotice.amount} por no tener cartas en el mazo.
          </div>
        </div>
      )}
      <svg className="duel-arrows" aria-hidden="true">
        <defs><marker id="attack-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M 0 0 L 10 5 L 0 10 z" /></marker></defs>
        {state.attacks.map((attack, index) => {
          if (state.phase === 'resolving' && index <= state.resolutionIndex) return null
          const position = arrowPositions[attack.id] ?? { from: toViewportPoint(attack.from), to: toViewportPoint(attack.to) }
          return <line key={attack.id} x1={position.from.x} y1={position.from.y} x2={position.to.x} y2={position.to.y} className="planned-arrow" markerEnd="url(#attack-arrow)" />
        })}
        {Object.entries(chainPositions).map(([id, position]) =>
          <line key={`chain-${id}`} x1={position.from.x} y1={position.from.y} x2={position.to.x} y2={position.to.y} className="magna-chain-link" />,
        )}
        {aimingUnitId && arrowPositions.selected && (!isCoarsePointer || !state.selectedAttackerId) && (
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
        disableProfileMenu={tutorialMode}
        onPause={pauseGame}
        canPause={!developerMode}
        onSurrender={() => dispatch({ type: 'SURRENDER' })}
      />
      {tutorialGuideOpen && (
        <div
          className="tutorial-guide-overlay"
          style={tutorialGuideLayout ? {
            background: `radial-gradient(circle at ${tutorialGuideLayout.focus.x}px ${tutorialGuideLayout.focus.y}px, transparent 0, transparent ${tutorialGuideLayout.focus.radius}px, rgb(0 0 0 / 82%) ${tutorialGuideLayout.focus.radius + 68}px)`,
          } : undefined}
        >
          {tutorialGuideLayout && (
            <>
              <div
                className="tutorial-guide-focus"
                style={{
                  left: tutorialGuideLayout.focus.left,
                  top: tutorialGuideLayout.focus.top,
                  width: tutorialGuideLayout.focus.width,
                  height: tutorialGuideLayout.focus.height,
                }}
                aria-hidden="true"
              />
              <svg
                className="tutorial-guide-connector"
                viewBox={`0 0 ${tutorialGuideLayout.viewport.width} ${tutorialGuideLayout.viewport.height}`}
                aria-hidden="true"
              >
                <defs>
                  <marker id="tutorial-guide-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto">
                    <path d="M 0 0 L 10 5 L 0 10 z" fill="#e8c273" />
                  </marker>
                </defs>
                <line
                  x1={tutorialGuideLayout.connector.fromX}
                  y1={tutorialGuideLayout.connector.fromY}
                  x2={tutorialGuideLayout.connector.toX}
                  y2={tutorialGuideLayout.connector.toY}
                  markerEnd="url(#tutorial-guide-arrow)"
                />
              </svg>
            </>
          )}
          <section
            ref={tutorialGuideDialogRef}
            className="tutorial-guide-dialog"
            style={tutorialGuideLayout ? { left: tutorialGuideLayout.callout.left, top: tutorialGuideLayout.callout.top, transform: 'none' } : undefined}
            role="dialog"
            aria-modal="true"
            aria-labelledby="tutorial-guide-title"
            aria-describedby="tutorial-guide-description"
          >
            <svg className="tutorial-guide-cloud-shape" viewBox="0 0 700 520" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient id="tutorial-guide-cloud-fill" x1="0" x2="1" y1="0" y2="1">
                  <stop offset="0%" stopColor="#292725" />
                  <stop offset="72%" stopColor="#111314" />
                  <stop offset="100%" stopColor="#171513" />
                </linearGradient>
              </defs>
              <path d="M118 92C77 91 56 65 70 42 85 17 124 22 139 51 145 15 184 3 211 29 235 1 286 8 299 42 332 12 382 14 402 47 431 17 478 24 490 56 529 36 570 58 565 91 621 81 663 110 651 147 689 172 686 213 650 233 687 266 674 308 636 323 663 361 637 397 598 395 599 438 557 459 522 434 494 480 445 488 411 455 376 493 322 491 295 456 255 483 207 463 200 429 157 451 113 432 116 397 72 400 43 370 62 336 22 320 17 279 51 254 19 222 30 183 68 167 48 137 70 105 109 106Z" fill="url(#tutorial-guide-cloud-fill)" stroke="#9a8057" strokeWidth="5" strokeLinejoin="round" />
            </svg>
            <div className="tutorial-guide-content">
              <header className="tutorial-guide-header">
                <p className="tutorial-guide-step">Tutorial · paso {tutorialStep + 1} de {TUTORIAL_STEPS.length}</p>
                <button className="tutorial-guide-exit" type="button" onClick={() => navigate(tutorialReturnToGuest ? '/guest' : '/lobby')}>Salir al menú</button>
              </header>
              <h2 id="tutorial-guide-title">{TUTORIAL_STEPS[tutorialStep].title}</h2>
              <p className="tutorial-guide-description" id="tutorial-guide-description">{isCoarsePointer ? TUTORIAL_STEPS[tutorialStep].mobileDescription : TUTORIAL_STEPS[tutorialStep].description}</p>
              <div className="tutorial-guide-example" role="note">
                <strong>Ejemplo</strong>
                <span>{isCoarsePointer ? TUTORIAL_STEPS[tutorialStep].mobileExample : TUTORIAL_STEPS[tutorialStep].example}</span>
              </div>
              <div className="tutorial-guide-progress" aria-label={`Paso ${tutorialStep + 1} de ${TUTORIAL_STEPS.length}`}>
                {TUTORIAL_STEPS.map((step, index) => <span key={step.title} className={index === tutorialStep ? 'is-active' : ''} />)}
              </div>
              <footer className="tutorial-guide-actions">
                <button className="tutorial-guide-skip" type="button" onClick={closeTutorialGuide}>Saltar indicaciones</button>
                <div className="tutorial-guide-navigation">
                  {tutorialStep > 0 && <button className="tutorial-guide-previous" type="button" onClick={() => setTutorialStep(tutorialStep - 1)}>Anterior</button>}
                  <button className="tutorial-guide-next" type="button" onClick={() => tutorialStep < TUTORIAL_STEPS.length - 1 ? setTutorialStep(tutorialStep + 1) : closeTutorialGuide()}>
                    {tutorialStep < TUTORIAL_STEPS.length - 1 ? 'Siguiente' : 'Empezar tutorial'}
                  </button>
                </div>
              </footer>
            </div>
          </section>
        </div>
      )}
      {isPaused && resumeCountdown === null && (
        <div className="duel-pause-overlay">
          <section className="duel-pause-dialog" role="dialog" aria-modal="true" aria-labelledby="duel-pause-title">
            <p className="duel-surrender-eyebrow">Partida pausada</p>
            <h2 id="duel-pause-title">¿Continuar partida?</h2>
            <button className="duel-pause-resume" type="button" onClick={beginResumeCountdown}>Continuar partida</button>
          </section>
        </div>
      )}
      {isPaused && resumeCountdown !== null && (
        <div className="duel-resume-countdown" role="status" aria-label={`Partida reanudándose en ${resumeCountdown}`}>
          <span
            key={resumeCountdown}
            className="duel-resume-countdown-number"
            style={{
              left: resumeCountdownPosition?.x ?? window.innerWidth / 2,
              top: resumeCountdownPosition?.y ?? window.innerHeight / 2,
            }}
          >{resumeCountdown}</span>
        </div>
      )}

      <aside className="duel-death-history" aria-label="Historial de cartas derrotadas">
        <header className="duel-death-history-header">
          <h2>Historial</h2>
          <span>{state.deathHistory.length} {state.deathHistory.length === 1 ? 'baja' : 'bajas'}</span>
        </header>
        <div className="duel-death-history-list" ref={deathHistoryRef} aria-live="polite">
          {renderDeathHistoryEntries()}
        </div>
      </aside>

      <aside ref={playerUtilityRef} className="duel-player-utility" aria-label={`Recursos de ${active.name}`}>
        <div className="duel-turn-badge duel-utility-turn-badge" aria-live="polite">Último movimiento: {state.lastMove}</div>
        <div className={`duel-utility-timer${state.timer <= 10 ? ' duel-timer-critical' : ''}`} role="timer" tabIndex={0} aria-label="Tiempo restante del turno" aria-describedby={isCoarsePointer ? undefined : 'duel-timer-tooltip'}>
          {String(Math.floor(state.timer / 60)).padStart(2, '0')}:{String(state.timer % 60).padStart(2, '0')}
          {!isCoarsePointer && <span id="duel-timer-tooltip" className="duel-utility-timer-tooltip duel-tooltip-cloud" role="tooltip">Tiempo restante para jugar este turno; al llegar a cero, se cerrará automáticamente.</span>}
        </div>
        <div ref={upperPlayerIndex === state.currentPlayer ? burnedDrawManaRef : undefined} className="duel-utility-mana duel-utility-opponent-mana">
          <span>MANÁ RIVAL</span>
          <strong>{upperPlayer.mana}<small>/{upperPlayer.maxMana}</small></strong>
        </div>
        <div ref={lowerPlayerIndex === state.currentPlayer ? burnedDrawManaRef : undefined} className="duel-utility-mana duel-utility-own-mana">
          <span>MANÁ</span>
          <strong>{lowerPlayer.mana}<small>/{lowerPlayer.maxMana}</small></strong>
        </div>
        <div ref={drawDeckRef} className="duel-utility-deck" tabIndex={0} aria-label={`${lowerPlayer.deck.length} cartas en el mazo de ${lowerPlayer.name}`} aria-describedby={isCoarsePointer ? undefined : 'duel-own-deck-tooltip'}>
          <div className="duel-utility-deck-stack" aria-hidden="true">
            {lowerPlayer.deck.length > 2 && <span />}
            {lowerPlayer.deck.length > 1 && <span />}
            {lowerPlayer.deck.length > 0 && <span />}
            {!lowerPlayer.deck.length && <span className="duel-utility-deck-empty" />}
          </div>
          <strong>{lowerPlayer.deck.length}</strong>
          <span>CARTAS</span>
          {!isCoarsePointer && <span id="duel-own-deck-tooltip" className="duel-own-deck-tooltip duel-tooltip-cloud" role="tooltip">Cartas que quedan en tu mazo.</span>}
        </div>
      </aside>

      <div className="duel-top-feedback">
        <p className="duel-message" role="status">{state.phase === 'resolving' ? 'Resolviendo los ataques preparados…' : state.message}</p>
        <div className="duel-mobile-history">
          <button
            className="duel-mobile-history-toggle"
            type="button"
            aria-expanded={mobileHistoryOpen}
            aria-controls="duel-mobile-history-panel"
            onClick={() => setMobileHistoryOpen((open) => !open)}
          >
            <span>Historial</span>
            <span className="duel-mobile-history-count">{state.deathHistory.length} {state.deathHistory.length === 1 ? 'baja' : 'bajas'}</span>
            <svg className="duel-mobile-history-chevron" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" /></svg>
          </button>
          {mobileHistoryOpen && (
            <div id="duel-mobile-history-panel" className="duel-mobile-history-panel" role="region" aria-label="Historial de cartas derrotadas">
              {renderDeathHistoryEntries(() => setMobileHistoryOpen(false))}
            </div>
          )}
        </div>
      </div>
      <section
        ref={duelBoardRef}
        className={`duel-board${boardDropActive ? ' board-drop-active' : ''}${boardDropActive && isBoardAtCapacity ? ' board-capacity-full' : ''}${selectedHandCard && isCoarsePointer ? ' board-mobile-summon-ready' : ''}`}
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
        onClick={(event) => {
          if (!selectedHandCard || !isCoarsePointer) return
          const target = event.target instanceof Element ? event.target : null
          if (target?.closest('.duel-unit, .duel-hero, .duel-end-turn, .duel-secondary-button, .duel-player-info, .duel-opponent-deck-count')) return
          const card = selectedHandCard
          if (card && canPlayFromHand(card)) {
            playCard(card, active.board.length)
            setSelectedHandCardId(null)
          }
        }}
      >
        <div ref={opponentPlayerHeaderRef} className={`duel-player opponent-player ${upperPlayerIdentityClass}${upperPlayerIndex === state.currentPlayer ? ' duel-player-turn-active' : ''}`}>
          <div className="duel-player-info">
            <strong><span>{upperPlayer.name}</span></strong>
            <span className="duel-mobile-mana" aria-label={`Maná rival: ${upperPlayer.mana} de ${upperPlayer.maxMana}`}>
              <ManaFlameIcon />
              <strong>{upperPlayer.mana}<small>/{upperPlayer.maxMana}</small></strong>
            </span>
            <div className="duel-opponent-deck-count" tabIndex={0} aria-label={`${upperPlayer.deck.length} cartas en el mazo de ${upperPlayer.name}`}>
              <div className="duel-utility-deck-stack duel-opponent-deck-stack" aria-hidden="true">
                {upperPlayer.deck.length > 2 && <span />}
                {upperPlayer.deck.length > 1 && <span />}
                {upperPlayer.deck.length > 0 && <span />}
                {!upperPlayer.deck.length && <span className="duel-utility-deck-empty" />}
              </div>
              <span>{upperPlayer.deck.length}</span>
              {!isCoarsePointer && <span className="duel-opponent-deck-tooltip duel-tooltip-cloud" role="tooltip">Esta es la cantidad de cartas que tiene tu oponente</span>}
            </div>
          </div>
          <button
            ref={(element) => { if (element) heroes.current.set(upperPlayerIndex, element); else heroes.current.delete(upperPlayerIndex) }}
            type="button"
            className={`duel-hero${state.selectedAttackerId && taunts.length === 0 ? ' hero-targetable' : ''}${state.phase === 'resolving' && currentOrder?.targetId === null && upperPlayerIndex === enemyIndex ? ' hero-hit' : ''}${state.phase === 'ending' && upperPlayerIndex === breakingPlayerIndex ? ' crystal-breaking' : ''}`}
            onAnimationStart={(event) => { if (event.target === event.currentTarget && event.animationName === 'crystal-defeat-sequence') playEffect(new Audio(deathCrystalSound)) }}
            disabled={state.phase !== 'turn' || isAiTurn || !state.selectedAttackerId || state.pendingYuno || taunts.length > 0}
            onClick={(event) => dispatch({ type: 'CHOOSE_TARGET', targetId: null, to: pointFrom(event.currentTarget), luckRoll: Math.random() })}
            aria-label={`${upperPlayer.name}, ${upperPlayer.life} de vida`}
            aria-describedby={isCoarsePointer ? undefined : 'duel-opponent-life-tooltip'}
          ><strong className="duel-hero-vital">{upperPlayer.life}<small>VIDA</small></strong>{!isCoarsePointer && <span id="duel-opponent-life-tooltip" className="duel-opponent-life-tooltip duel-tooltip-cloud" role="tooltip">Vida actual de tu oponente. Si llega a 0, derrotas a tu rival.</span>}{state.phase === 'resolving' && currentOrder?.targetId === null && upperPlayerIndex === enemyIndex && <span className="duel-impact-smoke" aria-hidden="true" />}</button>
        </div>
        <div className={`duel-row enemy-row ${upperPlayerIdentityClass}-row`}>
          {upperPlayer.board.filter((unit) => (unit.banishedTurns ?? 0) <= 0).length ? upperPlayer.board.filter((unit) => (unit.banishedTurns ?? 0) <= 0).map((unit) => renderUnit(unit, upperPlayerIndex === state.currentPlayer, upperPlayerIndex)) : <span className="duel-empty">El campo rival está vacío</span>}
        </div>
        <div ref={duelMidlineRef} className="duel-midline">
          <span>VS</span>
          <button type="button" className="duel-end-turn duel-midline-end-turn" disabled={state.phase !== 'turn' || isAiTurn || state.pendingYuno} onClick={() => dispatch({ type: 'END_TURN' })}>
            {isCoarsePointer ? 'Terminar turno' : state.attacks.length ? `Terminar turno · ${state.attacks.length} ataque(s)` : 'Terminar turno'}
          </button>
        </div>
        <div className={`duel-row own-row ${lowerPlayerIdentityClass}-row${boardDropActive && !isBoardAtCapacity ? ' own-row-drop-active' : ''}`}>
          {lowerPlayer.board.length || (boardDropActive && draggingCardId) ? (
            <>
              {lowerPlayer.board.filter((unit) => (unit.banishedTurns ?? 0) <= 0).map((unit, index) => (
                <Fragment key={unit.id}>
                  {boardDropActive && !isBoardAtCapacity && draggedCard && dropInsertionIndex === index && renderDropPreview(draggedCard)}
                  {renderUnit(unit, lowerPlayerIndex === state.currentPlayer, lowerPlayerIndex)}
                </Fragment>
              ))}
              {boardDropActive && !isBoardAtCapacity && draggedCard && dropInsertionIndex === lowerPlayer.board.length && renderDropPreview(draggedCard)}
            </>
          ) : <span className="duel-empty">Tu campo está vacío</span>}
        </div>
        <div className={`duel-player own-player ${lowerPlayerIdentityClass}${lowerPlayerIndex === state.currentPlayer ? ' duel-player-turn-active' : ''}`}>
          <div className="duel-player-info">
            <strong ref={ownPlayerNameRef}><span>{lowerPlayer.name}</span></strong>
            <span className="duel-mobile-mana" aria-label={`Maná: ${lowerPlayer.mana} de ${lowerPlayer.maxMana}`}>
              <ManaFlameIcon />
              <strong>{lowerPlayer.mana}<small>/{lowerPlayer.maxMana}</small></strong>
            </span>
          </div>
          <span ref={(element) => { if (element) heroes.current.set(lowerPlayerIndex, element); else heroes.current.delete(lowerPlayerIndex) }} className={`duel-hero own-hero${state.phase === 'resolving' && currentOrder?.targetId === null && lowerPlayerIndex === enemyIndex ? ' hero-hit' : ''}${state.phase === 'ending' && lowerPlayerIndex === breakingPlayerIndex ? ' crystal-breaking' : ''}`} onAnimationStart={(event) => { if (event.target === event.currentTarget && event.animationName === 'crystal-defeat-sequence') playEffect(new Audio(deathCrystalSound)) }} tabIndex={0} aria-label={`${lowerPlayer.name}, ${lowerPlayer.life} de vida`} aria-describedby={isCoarsePointer ? undefined : 'duel-own-life-tooltip'}>
            <strong className="duel-hero-vital">{lowerPlayer.life}<small>VIDA</small></strong>
            {!isCoarsePointer && <span id="duel-own-life-tooltip" className="duel-hero-tooltip duel-tooltip-cloud" role="tooltip">Vida actual de tu cristal. Si llega a 0, pierdes la partida.</span>}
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
        <div className="duel-hand-counter">Mano {displayedHandPlayer.hand.length}/9</div>
        <div ref={handContainerRef} className="duel-hand">
          {displayedHandPlayer.hand.map((card, index) => {
              const isDrawAnimating = (
                state.drawnCardEvent?.card.id === card.id
                && completedDrawEventTurn !== state.drawnCardEvent.turn
              ) || drawCardAnimation?.card.id === card.id
              const hasEnoughMana = isAiTurn
                ? card.mana <= displayedHandPlayer.mana
                : canPlayFromHand(card)
              const canDragCard = !isAiTurn && hasEnoughMana
              return (
                <button
                  ref={(element) => {
                    if (element) drawnCards.current.set(card.id, element)
                    else drawnCards.current.delete(card.id)
                  }}
                  key={card.id}
                  type="button"
                  style={{ zIndex: index + 1 }}
                  className={`duel-hand-card kind-${card.kind}${hasEnoughMana ? ' card-playable' : ' card-cannot-play'}${draggingCardId === card.id ? ' card-dragging' : ''}${selectedHandCard?.id === card.id ? ' card-selected-mobile' : ''}${isDrawAnimating ? ' card-draw-hidden' : ''}`}
                  disabled={state.phase !== 'turn'}
                  draggable={canDragCard && !isCoarsePointer}
                  onClick={() => {
                    if (suppressNextCardClickRef.current) {
                      suppressNextCardClickRef.current = false
                      return
                    }
                    if (isCoarsePointer && !isAiTurn) {
                      if (canPlayFromHand(card)) {
                        if (selectedHandCardId === card.id) {
                          setSelectedHandCardId(null)
                          setPreviewCard(card)
                        } else {
                          setSelectedHandCardId(card.id)
                        }
                      }
                      return
                    }
                    setPreviewCard(card)
                  }}
                  onPointerDown={(event) => beginTouchDrag(card, event)}
                  onPointerMove={(event) => moveTouchDrag(event)}
                  onPointerUp={(event) => endTouchDrag(event)}
                  onPointerCancel={() => {
                    if (touchDragRef.current?.cardId === card.id) {
                      touchDragRef.current = null
                      setTouchDragGhost(null)
                      setDraggingCardId(null)
                      setBoardDropActive(false)
                      setDropInsertionIndex(null)
                    }
                  }}
                  onDragStart={(event) => {
                    if (!canDragCard || isCoarsePointer) {
                      event.preventDefault()
                      return
                    }
                    event.dataTransfer.setData('application/x-manazia-card', card.id)
                    event.dataTransfer.effectAllowed = 'move'
                    const cardBounds = event.currentTarget.getBoundingClientRect()
                    event.dataTransfer.setDragImage(event.currentTarget, event.clientX - cardBounds.left, event.clientY - cardBounds.top)
                    setDraggingCardId(card.id)
                    setSelectedHandCardId(null)
                  }}
                  onDragEnd={() => { setDraggingCardId(null); setBoardDropActive(false); setDropInsertionIndex(null) }}
                >
                  {renderHandCardFace(card)}
                </button>
              )
            })}
        </div>
        </>}
      </div>

      {drawCardAnimation && renderDrawCardAnimation(drawCardAnimation)}

      {touchDragGhost && (
        <div
          className={`duel-unit duel-touch-drag-ghost kind-${touchDragGhost.card.kind}`}
          style={{ left: touchDragGhost.x - touchDragGhost.offsetX, top: touchDragGhost.y - touchDragGhost.offsetY }}
          aria-hidden="true"
        >
          {renderUnitFace(touchDragGhost.card, {
            armorToDisplay: touchDragGhost.card.armor ?? 0,
            isCurrentTarget: false,
            isProjectedLethal: false,
            isProjectedAttackerDeath: false,
            isPlanned: false,
          })}
        </div>
      )}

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
            {renderUnitFace(previewCard, {
              armorToDisplay: previewCard.armor ?? 0,
              isCurrentTarget: false,
              isProjectedLethal: false,
              isProjectedAttackerDeath: false,
              isPlanned: false,
            })}
            <button className="duel-card-preview-close" type="button" onClick={() => setPreviewCard(null)} aria-label="Cerrar vista de carta">×</button>
            <strong>{previewCard.name}</strong>
            <span className="duel-preview-ability">{previewCard.ability}</span>
          </section>
        </div>
      )}

      {effectDeathAnimations.map((effectDeathAnimation) => (
        <div
          key={`effect-death-${effectDeathAnimation.key}`}
          className="duel-death-break duel-effect-death-break"
          style={{ left: effectDeathAnimation.point.x, top: effectDeathAnimation.point.y }}
          onAnimationStart={(event) => {
            if (event.target === event.currentTarget && event.animationName === 'death-break-reveal') playEffect(new Audio(deathCardSound))
          }}
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget && event.animationName === 'death-break-reveal') {
              setEffectDeathAnimations((previous) => previous.filter((item) => item.key !== effectDeathAnimation.key))
            }
          }}
          aria-hidden="true"
        >
          <span className="duel-death-half death-upper"><img src={getCardArtwork(effectDeathAnimation.card.kind)} alt="" /></span>
          <span className="duel-death-half death-lower"><img src={getCardArtwork(effectDeathAnimation.card.kind)} alt="" /></span>
          <span className="duel-death-crack" />
        </div>
      ))}

      {burnedDrawAnimation && renderBurnedDrawAnimation(burnedDrawAnimation)}

      {flight && currentOrder && (
        <div
          key={flight.key}
          className={`duel-unit duel-flyer kind-${flight.card.kind}${getUnitEffectClasses(flight.card)}${currentOrder.missed ? ' duel-attack-missed' : ''}`}
          style={{
            left: flight.from.x,
            top: flight.from.y,
            '--flight-x': `${flight.to.x - flight.from.x}px`,
            '--flight-y': `${flight.to.y - flight.from.y}px`,
            '--flight-mid-x': `${(flight.to.x - flight.from.x) * .55}px`,
            '--flight-mid-y': `${(flight.to.y - flight.from.y) * .55 - 90}px`,
          } as CSSProperties}
          aria-hidden="true"
        >
          {renderUnitFace(flight.card, {
            armorToDisplay: flight.card.armor ?? 0,
            isCurrentTarget: false,
            isProjectedLethal: false,
            isProjectedAttackerDeath: currentOrder.deaths.some((deadUnit) => (
              deadUnit.id === flight.card.id && deadUnit.playerIndex === flight.playerIndex
            )),
            isPlanned: false,
          })}
        </div>
      )}

      {entryStrike && (
        <div
          key={`entry-strike-${entryStrike.key}`}
          className={`duel-unit duel-flyer duel-entry-flyer kind-${entryStrike.card.kind}${getUnitEffectClasses(entryStrike.card)}`}
          style={{
            left: entryStrike.from.x,
            top: entryStrike.from.y,
            '--flight-x': `${entryStrike.to.x - entryStrike.from.x}px`,
            '--flight-y': `${entryStrike.to.y - entryStrike.from.y}px`,
          } as CSSProperties}
          onAnimationEnd={finishEntryAttackAnimation}
          aria-hidden="true"
        >
          {renderUnitFace(entryStrike.card, {
            armorToDisplay: entryStrike.card.armor ?? 0,
            isCurrentTarget: false,
            isProjectedLethal: false,
            isProjectedAttackerDeath: false,
            isPlanned: false,
          })}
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

      {state.phase === 'resolving' && getDeathSequence(currentOrder, state.currentPlayer)
        .map((unit, deathIndex) => {
        const point = deathAnimationPosition ?? { x: window.innerWidth / 2, y: window.innerHeight / 2 }
        const sequenceDelay = deathIndex * 2.5
        return (
          <div
            key={`death-${unit.id}-${currentOrder?.attackerId}`}
            className="duel-death-break"
            style={{ left: point.x, top: point.y, animationDelay: `${4.2 + sequenceDelay}s` }}
            onAnimationStart={(event) => {
              if (event.target === event.currentTarget && event.animationName === 'death-break-reveal') playEffect(new Audio(deathCardSound))
            }}
            aria-hidden="true"
          >
            <span className="duel-death-half death-upper" style={{ animationDelay: `${4.4 + sequenceDelay}s` }}><img src={getCardArtwork(unit.kind)} alt="" /></span>
            <span className="duel-death-half death-lower" style={{ animationDelay: `${4.4 + sequenceDelay}s` }}><img src={getCardArtwork(unit.kind)} alt="" /></span>
            <span className="duel-death-crack" style={{ animationDelay: `${4.2 + sequenceDelay}s` }} />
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
              <p>
                Causa : <strong className="duel-death-cause-name">{deathPreview.cause ?? deathPreview.sourceName}</strong>
                {!deathPreview.cause && <> · <span className="duel-death-damage">{deathPreview.damageReceived} de daño recibido</span></>}.
              </p>
              <small>Propietario: {deathPreview.playerName}</small>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}



