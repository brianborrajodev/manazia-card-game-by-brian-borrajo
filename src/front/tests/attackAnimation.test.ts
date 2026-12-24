import { describe, expect, it } from 'vitest'
import { getAttackAnimationDuration, getAttackTimingKey, getElapsedAttackAnimation } from '../utils/attackAnimation'

describe('attack animation timing', () => {
  it('uses a different timing key for the same attack order in later turns', () => {
    const firstTurnKey = getAttackTimingKey(1, 0, 0, 'asta-copy-1-attack-1')
    const thirdTurnKey = getAttackTimingKey(3, 0, 0, 'asta-copy-1-attack-1')

    expect(firstTurnKey).not.toBe(thirdTurnKey)
    expect(getElapsedAttackAnimation({ key: firstTurnKey, elapsed: 4400 }, thirdTurnKey)).toBe(0)
  })

  it('restores elapsed time only when the timing key matches (pause/resume)', () => {
    const key = getAttackTimingKey(2, 1, 0, 'yuno-copy-1-attack-1')
    expect(getElapsedAttackAnimation({ key, elapsed: 1500 }, key)).toBe(1500)
    expect(getElapsedAttackAnimation(null, key)).toBe(0)
  })

  it('extends the resolution duration when the attack causes deaths', () => {
    expect(getAttackAnimationDuration(0)).toBe(4400)
    expect(getAttackAnimationDuration(1)).toBe(6900)
    expect(getAttackAnimationDuration(2)).toBe(9400)
  })
})
