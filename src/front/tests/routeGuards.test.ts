import { describe, expect, it } from 'vitest'
import { createDeveloperTestCardCollection } from '../pages/InitialSelectionPage'
import { getProtectedRouteRedirect } from '../utils/routeGuards'
import type { DuelSetupPayload } from '../utils/duelSetupStorage'

function makeCards(count: number) {
  return createDeveloperTestCardCollection().slice(0, count)
}

function makePlayers(): DuelSetupPayload['players'] {
  return [
    { name: 'Jugador A', deck: makeCards(7), hand: makeCards(3) },
    { name: 'Jugador B', deck: makeCards(7), hand: makeCards(3) },
  ]
}

describe('getProtectedRouteRedirect', () => {
  it('allows valid states on every protected step of the flow', () => {
    const fullDeck = makeCards(10)
    const fullDecks: [typeof fullDeck, typeof fullDeck] = [fullDeck, fullDeck]
    expect(getProtectedRouteRedirect('/guest/deck-builder', { guestDeckOnly: true, guestSlotIndex: 0 })).toBeNull()
    expect(getProtectedRouteRedirect('/local/ai/deck-builder', { difficulty: 'Medio' })).toBeNull()
    expect(getProtectedRouteRedirect('/local/pvp/deck-builder', null)).toBeNull()
    expect(getProtectedRouteRedirect('/local/deck-builder', { playerNames: ['A', 'B'] })).toBeNull()
    expect(getProtectedRouteRedirect('/local/ai/deck-confirmed', { difficulty: 'Fácil', playerDeck: fullDeck })).toBeNull()
    expect(getProtectedRouteRedirect('/local/pvp/deck-confirmed', { playerNames: ['A', 'B'], playerDecks: fullDecks })).toBeNull()
    expect(getProtectedRouteRedirect('/local/pvp/deck-edit', { playerNames: ['A', 'B'], playerDecks: fullDecks, playerIndex: 1 })).toBeNull()
    expect(getProtectedRouteRedirect('/local/selection', { playerNames: ['A', 'B'], playerDecks: fullDecks })).toBeNull()
    expect(getProtectedRouteRedirect('/local/selection', { playerNames: ['A', 'B'], playerDeck: fullDeck, aiDifficulty: 'Difícil' })).toBeNull()
    expect(getProtectedRouteRedirect('/local/game', { players: makePlayers(), aiDifficulty: 'Fácil' })).toBeNull()
    expect(getProtectedRouteRedirect('/decks/ai', null)).toBeNull()
    expect(getProtectedRouteRedirect('/decks/pvp', null)).toBeNull()
  })

  it('redirects missing state to the nearest valid step of each flow', () => {
    expect(getProtectedRouteRedirect('/guest/deck-builder', null)).toBe('/guest')
    expect(getProtectedRouteRedirect('/local/ai/deck-builder', null)).toBe('/ai/difficulty')
    expect(getProtectedRouteRedirect('/local/deck-builder', null)).toBe('/local/setup')
    expect(getProtectedRouteRedirect('/local/ai/deck-confirmed', null)).toBe('/ai/difficulty')
    expect(getProtectedRouteRedirect('/local/pvp/deck-confirmed', null)).toBe('/local/setup')
    expect(getProtectedRouteRedirect('/local/pvp/deck-edit', null)).toBe('/local/setup')
    expect(getProtectedRouteRedirect('/local/selection', null)).toBe('/local/setup')
    expect(getProtectedRouteRedirect('/local/game', null)).toBe('/local/setup')
  })

  it('rejects incomplete decks, invalid names, modes, difficulties and guest slots', () => {
    const shortDeck = makeCards(9)
    expect(getProtectedRouteRedirect('/guest/deck-builder', { guestDeckOnly: true, guestSlotIndex: 10 })).toBe('/guest')
    expect(getProtectedRouteRedirect('/guest/deck-builder', { guestSlotIndex: 0 })).toBe('/guest')
    expect(getProtectedRouteRedirect('/local/other/deck-builder', null)).toBe('/lobby')
    expect(getProtectedRouteRedirect('/local/ai/deck-builder', { difficulty: 'Experto' })).toBe('/ai/difficulty')
    expect(getProtectedRouteRedirect('/local/deck-builder', { playerNames: ['A', ''] })).toBe('/local/setup')
    expect(getProtectedRouteRedirect('/local/ai/deck-confirmed', { difficulty: 'Medio', playerDeck: shortDeck })).toBe('/ai/difficulty')
    expect(getProtectedRouteRedirect('/local/pvp/deck-confirmed', { playerNames: ['A', 'B'], playerDecks: [shortDeck, makeCards(10)] })).toBe('/local/setup')
    expect(getProtectedRouteRedirect('/local/pvp/deck-edit', { playerNames: ['A', 'B'], playerDecks: [makeCards(10), makeCards(10)], playerIndex: 2 })).toBe('/local/setup')
    expect(getProtectedRouteRedirect('/decks/other', null)).toBe('/lobby')
  })

  it('restores /local/game from the mirrored duel setup after a reload', () => {
    const stored: DuelSetupPayload = { players: makePlayers(), aiDifficulty: 'Medio' }
    expect(getProtectedRouteRedirect('/local/game', null, stored)).toBeNull()
    expect(getProtectedRouteRedirect('/local/game', null, { players: [{ name: 'A', deck: makeCards(7), hand: makeCards(2) }, stored.players[1]] })).toBe('/local/setup')
    expect(getProtectedRouteRedirect('/local/game', { aiDifficulty: 'Inválida' }, stored)).toBe('/local/setup')
  })

  it('requires an active session for /guest/start, /guest and /lobby', () => {
    for (const pathname of ['/guest/start', '/guest', '/lobby']) {
      expect(getProtectedRouteRedirect(pathname, null, null, false)).toBe('/')
      expect(getProtectedRouteRedirect(pathname, null, null, true)).toBeNull()
    }
    expect(getProtectedRouteRedirect('/guest/deck-builder', { guestDeckOnly: true, guestSlotIndex: 0 }, null, false)).toBe('/')
  })

  it('leaves open routes unrestricted', () => {
    expect(getProtectedRouteRedirect('/', null, null, false)).toBeNull()
    expect(getProtectedRouteRedirect('/local/dev-field', null, null, false)).toBeNull()
  })
})
