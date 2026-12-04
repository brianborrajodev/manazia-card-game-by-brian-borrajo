import { describe, expect, it } from 'vitest'
import { getCardArtwork } from '../components/cardArtwork'

describe('getCardArtwork', () => {
  it('returns the artwork assigned to a known card kind', () => {
    expect(getCardArtwork('yami')).toContain('yami')
  })

  it('uses Asta artwork for an unknown card kind', () => {
    expect(getCardArtwork('unknown-card')).toBe(getCardArtwork('asta'))
  })
})
