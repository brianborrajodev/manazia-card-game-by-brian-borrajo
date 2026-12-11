import { describe, expect, it } from 'vitest'
import { shuffle } from '../utils/shuffle'

describe('shuffle', () => {
  it('returns a shuffled copy containing the same items without mutating the input', () => {
    const input = ['a', 'b', 'c', 'd']
    const result = shuffle(input)

    expect(result).not.toBe(input)
    expect([...result].sort()).toEqual([...input].sort())
    expect(input).toEqual(['a', 'b', 'c', 'd'])
  })
})
