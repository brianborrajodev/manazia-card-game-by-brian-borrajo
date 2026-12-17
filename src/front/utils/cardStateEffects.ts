export type SilencedCardState = {
  silenced?: boolean
  armor?: number
  taunt?: boolean
  reviveAvailable?: boolean
  revived?: boolean
  zoraWard?: boolean
  chainedTargetId?: string
  langrisBoostTurns?: number
  jackBonusAvailable?: boolean
  marsFanaBonusApplied?: boolean
  fanaMarsBonusApplied?: boolean
  cursedByUrsulaId?: string
  attack: number
  health: number
  currentHealth: number
}

export function applySilence<T extends SilencedCardState>(card: T): T {
  let attack = card.attack
  let health = card.health
  let currentHealth = card.currentHealth

  if (card.marsFanaBonusApplied) {
    attack = Math.max(0, attack - 3)
    health = Math.max(1, health - 3)
    currentHealth = Math.max(1, Math.min(currentHealth - 3, health))
  }
  if (card.fanaMarsBonusApplied) {
    attack = Math.max(0, attack - 2)
    health = Math.max(1, health - 2)
    currentHealth = Math.max(1, Math.min(currentHealth - 2, health))
  }

  return {
    ...card,
    silenced: true,
    armor: 0,
    taunt: false,
    reviveAvailable: false,
    revived: false,
    zoraWard: false,
    chainedTargetId: undefined,
    langrisBoostTurns: 0,
    jackBonusAvailable: false,
    marsFanaBonusApplied: false,
    fanaMarsBonusApplied: false,
    cursedByUrsulaId: undefined,
    attack,
    health,
    currentHealth,
  }
}
