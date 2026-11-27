import type { Allocation, Bucket } from './types'

export const TOTAL_BP = 10000

export function totalPercentBp(buckets: Pick<Bucket, 'percentBp'>[]): number {
  return buckets.reduce((sum, b) => sum + b.percentBp, 0)
}

export function splitPaycheck(amountCents: number, buckets: Bucket[]): Allocation[] {
  if (buckets.length === 0) return []
  if (totalPercentBp(buckets) !== TOTAL_BP) {
    throw new Error('Bucket percentages must total 100%')
  }
  const allocations = buckets.map((b) => ({
    bucketId: b.id,
    percentBp: b.percentBp,
    amountCents: Math.floor((amountCents * b.percentBp) / TOTAL_BP),
  }))
  const leftover = amountCents - allocations.reduce((s, a) => s + a.amountCents, 0)
  if (leftover !== 0) {
    const bufferIndex = buckets.findIndex((b) => b.isBuffer)
    const target =
      bufferIndex >= 0
        ? bufferIndex
        : buckets.reduce((best, b, i) => (b.percentBp > buckets[best].percentBp ? i : best), 0)
    allocations[target].amountCents += leftover
  }
  return allocations
}
