import { tierAt, type RangeTier } from '../domain/note'

// A tiered range return on a rate, drawn against the rate itself: a flat step for each stretch of rates between two bounds, paying
// the narrowest range that holds it, or nothing outside every range. A bound belongs to every range it closes, so the payment at a
// bound is the inner range's, which is drawn as a filled dot at the end of the inner step. See docs/wedding-cake.md.
export interface RateStep { from: number; to: number; amount: number }

export function tieredRateSteps(tiers: RangeTier[]): { low: number; high: number; steps: RateStep[] } {
  const widest = tiers.at(-1)!
  // Room either side of the widest range, a quarter of its width and at least a quarter of a point, so principal shows on both sides.
  const room = Math.max(0.0025, (widest.upperBound - widest.lowerBound) / 4)
  const low = widest.lowerBound - room
  const high = widest.upperBound + room
  const bounds = [...new Set([low, ...tiers.flatMap(({ lowerBound, upperBound }) => [lowerBound, upperBound]), high])].sort((a, b) => a - b)
  const steps = bounds.slice(1).map((to, i) => {
    const from = bounds[i]
    const tier = tierAt(tiers, (from + to) / 2)
    return { from, to, amount: tier < 0 ? 0 : tiers[tier].amount }
  })
  return { low, high, steps }
}

// A rate to three decimal places of a percent, as bounds such as 5.125% need, with a true minus.
export const tierRateText = (fraction: number) => {
  const value = Math.round(fraction * 1e7) / 1e5
  return `${value < 0 ? '−' : ''}${Math.abs(value).toLocaleString('en-US', { maximumFractionDigits: 3 })}%`
}

// Ticks every quarter, half or whole point, whichever gives at most eight.
export function tieredRateTicks(low: number, high: number): number[] {
  const every = [0.0025, 0.005, 0.01, 0.02, 0.05].find((size) => (high - low) / size <= 8) ?? 0.05
  const first = Math.ceil(low / every - 1e-9) * every
  return Array.from({ length: Math.floor((high - first) / every + 1e-9) + 1 }, (_, i) => Math.round((first + i * every) * 1e6) / 1e6)
}

// The steps in words, for a screen reader. A coupon's last payment, `lastCoupon`, an amount, is paid with the maturity payment at every rate.
export function tieredRateDescription(tiers: RangeTier[], principal: number, lastCoupon = 0): string {
  const amount = (paid: number) => (principal * (1 + paid) + lastCoupon).toLocaleString('en-US', { maximumFractionDigits: 2 })
  const ranges = tiers.map(({ lowerBound, upperBound, amount: paid }) => `${amount(paid)} for a rate from ${tierRateText(lowerBound)} to ${tierRateText(upperBound)}`)
  return `Payment at maturity${lastCoupon ? ', with the last coupon,' : ''} against the rate on the final date: ${ranges.join(', otherwise ')}, and ${amount(0)} outside every range.`
}
