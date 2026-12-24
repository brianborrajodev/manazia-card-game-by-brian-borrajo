import type { AIDifficulty } from '../types/AIDifficulty'
import type { DuelSetupPayload } from './duelSetupStorage'

export type RouteLocationState = Record<string, unknown> | null

const DECK_SIZE = 10
const MAX_GUEST_DECK_SLOTS = 10
const AI_DIFFICULTIES: readonly AIDifficulty[] = ['Fácil', 'Medio', 'Difícil']

function asRecord(state: RouteLocationState): Record<string, unknown> {
  return state && typeof state === 'object' ? state : {}
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isCardArray(value: unknown): value is unknown[] {
  return Array.isArray(value) && value.every((card) => Boolean(card) && typeof card === 'object')
}

function hasValidDeck(value: unknown): value is unknown[] {
  return isCardArray(value) && value.length === DECK_SIZE
}

function hasValidPlayerNames(state: Record<string, unknown>): boolean {
  const names = state.playerNames
  return Array.isArray(names) && names.length === 2 && names.every(isNonEmptyString)
}

function hasValidPlayerDecks(value: unknown): boolean {
  return Array.isArray(value) && value.length === 2 && value.every(hasValidDeck)
}

function hasValidDifficulty(value: unknown): value is AIDifficulty {
  return typeof value === 'string' && AI_DIFFICULTIES.includes(value as AIDifficulty)
}

function hasValidPlayers(value: unknown): boolean {
  return Array.isArray(value) && value.length === 2 && value.every((player) => {
    if (!player || typeof player !== 'object') return false
    const candidate = player as { name?: unknown; deck?: unknown; hand?: unknown }
    const deck = candidate.deck
    const hand = candidate.hand
    return isNonEmptyString(candidate.name)
      && isCardArray(deck)
      && isCardArray(hand)
      && deck.length > 0
      && hand.length > 0
      && deck.length + hand.length === DECK_SIZE
  })
}

/** Devuelve la ruta a la que redirigir, o null cuando el acceso es válido. */
const SESSION_ONLY_ROUTES = new Set(['/guest/start', '/guest', '/lobby'])

export function getProtectedRouteRedirect(
  pathname: string,
  state: RouteLocationState,
  storedDuelSetup: DuelSetupPayload | null = null,
  hasSession = true,
): string | null {
  if (SESSION_ONLY_ROUTES.has(pathname)) {
    return hasSession ? null : '/'
  }

  const data = asRecord(state)

  if (pathname === '/guest/deck-builder') {
    if (!hasSession) return '/'
    const slotIndex = data.guestSlotIndex
    const validSlot = typeof slotIndex === 'number'
      && Number.isInteger(slotIndex)
      && slotIndex >= 0
      && slotIndex < MAX_GUEST_DECK_SLOTS
    return data.guestDeckOnly === true && validSlot ? null : '/guest'
  }

  const modeBuilder = pathname.match(/^\/local\/([^/]+)\/deck-builder$/)
  if (modeBuilder) {
    const mode = modeBuilder[1]
    if (mode === 'ai') return hasValidDifficulty(data.difficulty) ? null : '/ai/difficulty'
    if (mode === 'pvp') return null
    return '/lobby'
  }

  if (pathname === '/local/deck-builder') {
    return hasValidPlayerNames(data) ? null : '/local/setup'
  }

  if (pathname === '/local/ai/deck-confirmed') {
    return hasValidDifficulty(data.difficulty) && hasValidDeck(data.playerDeck) ? null : '/ai/difficulty'
  }

  if (pathname === '/local/pvp/deck-confirmed') {
    return hasValidPlayerNames(data) && hasValidPlayerDecks(data.playerDecks) ? null : '/local/setup'
  }

  if (pathname === '/local/pvp/deck-edit') {
    const playerIndex = data.playerIndex
    return hasValidPlayerNames(data)
      && hasValidPlayerDecks(data.playerDecks)
      && (playerIndex === 0 || playerIndex === 1)
      ? null
      : '/local/setup'
  }

  if (pathname === '/local/selection') {
    if (!hasValidPlayerNames(data)) return '/local/setup'
    if (hasValidPlayerDecks(data.playerDecks)) return null
    if (hasValidDeck(data.playerDeck) && hasValidDifficulty(data.aiDifficulty)) return null
    return '/local/setup'
  }

  if (pathname === '/local/game') {
    const statePlayers = hasValidPlayers(data.players) ? data.players : null
    const storedPlayers = storedDuelSetup && hasValidPlayers(storedDuelSetup.players) ? storedDuelSetup.players : null
    const players = statePlayers ?? storedPlayers
    const difficulty = data.aiDifficulty ?? storedDuelSetup?.aiDifficulty
    if (!players) return '/local/setup'
    if (difficulty !== undefined && !hasValidDifficulty(difficulty)) return '/local/setup'
    return null
  }

  if (pathname.startsWith('/decks/')) {
    return /^\/decks\/(ai|pvp)$/.test(pathname) ? null : '/lobby'
  }

  return null
}
