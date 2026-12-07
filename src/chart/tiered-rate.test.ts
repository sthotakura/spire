import { describe, expect, it } from 'vitest'
import { tieredRateDescription, tieredRateSteps, tieredRateTicks } from './tiered-rate'

// The LIBOR note's ranges in docs/wedding-cake.md.
const tiers = [
  { lowerBound: 0.0525, upperBound: 0.055, amount: 0.1 },
  { lowerBound: 0.05125, upperBound: 0.05625, amount: 0.08 },
  { lowerBound: 0.0475, upperBound: 0.0575, amount: 0.06 },
]

describe('the tiered range chart on a rate', () => {
  it('draws a step for each stretch between bounds, paying the narrowest range that holds it', () => {
    const { low, high, steps } = tieredRateSteps(tiers)
    expect(low).toBeCloseTo(0.045)
    expect(high).toBeCloseTo(0.06)
    expect(steps.map(({ amount }) => amount)).toEqual([0, 0.06, 0.08, 0.1, 0.08, 0.06, 0])
    expect(steps.map(({ from }) => from).slice(1)).toEqual([0.0475, 0.05125, 0.0525, 0.055, 0.05625, 0.0575])
  })

  it('leaves at least a quarter of a point either side of a narrow range', () => {
    const { low, high } = tieredRateSteps([{ lowerBound: 0.05, upperBound: 0.0505, amount: 0.02 }])
    expect(low).toBeCloseTo(0.0475)
    expect(high).toBeCloseTo(0.053)
  })

  it('ticks every quarter of a point on a narrow view', () => {
    expect(tieredRateTicks(0.045, 0.06)).toEqual([0.045, 0.0475, 0.05, 0.0525, 0.055, 0.0575, 0.06])
  })

  it('describes the steps', () => {
    expect(tieredRateDescription(tiers, 1000)).toBe('Payment at maturity against the rate on the final date: 1,100 for a rate from 5.25% to 5.5%, otherwise 1,080 for a rate from 5.125% to 5.625%, otherwise 1,060 for a rate from 4.75% to 5.75%, and 1,000 outside every range.')
  })

  it('adds the last coupon at every rate', () => {
    expect(tieredRateDescription(tiers, 1000, 10)).toBe('Payment at maturity, with the last coupon, against the rate on the final date: 1,110 for a rate from 5.25% to 5.5%, otherwise 1,090 for a rate from 5.125% to 5.625%, otherwise 1,070 for a rate from 4.75% to 5.75%, and 1,010 outside every range.')
  })
})
