import { describe, expect, it } from 'vitest'
import { applySilence } from '../utils/cardStateEffects'

describe('applySilence', () => {
  it('removes armor and special card protections', () => {
    const silenced = applySilence({
      attack: 3,
      health: 5,
      currentHealth: 4,
      armor: 2,
      taunt: true,
      reviveAvailable: true,
      zoraWard: true,
      chainedTargetId: 'rival',
      jackBonusAvailable: true,
    })

    expect(silenced).toMatchObject({
      silenced: true,
      armor: 0,
      taunt: false,
      reviveAvailable: false,
      revived: false,
      zoraWard: false,
      chainedTargetId: undefined,
      jackBonusAvailable: false,
    })
  })

  it('removes mutual Fana and Mars bonuses', () => {
    const fana = applySilence({
      attack: 5,
      health: 4,
      currentHealth: 4,
      fanaMarsBonusApplied: true,
    })
    const mars = applySilence({
      attack: 6,
      health: 7,
      currentHealth: 7,
      marsFanaBonusApplied: true,
    })

    expect(fana.attack).toBe(3)
    expect(fana.health).toBe(2)
    expect(mars.attack).toBe(3)
    expect(mars.health).toBe(4)
  })
})
