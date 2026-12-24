export type AttackTiming = { key: string; elapsed: number }

export function getAttackTimingKey(turn: number, playerIndex: 0 | 1, resolutionIndex: number, orderId: string): string {
  return `${turn}:${playerIndex}:${resolutionIndex}:${orderId}`
}

export function getAttackAnimationDuration(deathCount: number): number {
  return deathCount ? 6900 + Math.max(0, deathCount - 1) * 2500 : 4400
}

export function getElapsedAttackAnimation(timing: AttackTiming | null, key: string): number {
  return timing?.key === key ? timing.elapsed : 0
}
