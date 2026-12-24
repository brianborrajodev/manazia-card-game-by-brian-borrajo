import type { InitialPlayer } from '../pages/InitialSelectionPage'
import type { AIDifficulty } from '../types/AIDifficulty'

export const DUEL_SETUP_STORAGE_KEY = 'manazia-duel-setup'

export type DuelSetupPayload = {
  players: [InitialPlayer, InitialPlayer]
  aiDifficulty?: AIDifficulty
}

function isDuelSetup(value: unknown): value is DuelSetupPayload {
  if (!value || typeof value !== 'object') return false
  const players = (value as { players?: unknown }).players
  return Array.isArray(players) && players.length === 2 && players.every((player) => (
    Boolean(player)
    && typeof player === 'object'
    && typeof (player as { name?: unknown }).name === 'string'
    && (player as { name: string }).name.trim().length > 0
    && Array.isArray((player as { deck?: unknown }).deck)
    && Array.isArray((player as { hand?: unknown }).hand)
  ))
}

export function loadDuelSetup(): DuelSetupPayload | null {
  if (typeof sessionStorage === 'undefined') return null
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(DUEL_SETUP_STORAGE_KEY) ?? 'null')
    return isDuelSetup(parsed) ? parsed : null
  } catch {
    return null
  }
}

export function saveDuelSetup(setup: DuelSetupPayload): void {
  if (typeof sessionStorage === 'undefined') return
  try {
    sessionStorage.setItem(DUEL_SETUP_STORAGE_KEY, JSON.stringify(setup))
  } catch {
    // El almacenamiento temporal puede no estar disponible; la partida sigue funcionando en memoria.
  }
}

export function clearDuelSetup(): void {
  if (typeof sessionStorage === 'undefined') return
  try {
    sessionStorage.removeItem(DUEL_SETUP_STORAGE_KEY)
  } catch {
    // No hay nada que limpiar si el almacenamiento no está disponible.
  }
}
