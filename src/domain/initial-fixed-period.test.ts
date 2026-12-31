import { describe, expect, it } from 'vitest'
import { redemptionOutcome } from './autocall'
import { couponRateOn, productIssues, validateProduct, type Coupon, type FloatingRate, type InitialFixedPeriod, type Product } from './note'
import { startingProduct } from './starting-note'

// A fixed to floating coupon: a stated rate for an initial period, then the reference rate plus the spread, within its bounds
// (docs/floating-coupon.md, A fixed rate for an initial period).
const quarterly = { frequency: 'quarterly' } as const
const callableFrom = (firstReviewMonth: number): Product['redemption'] => ({ kind: 'early-redemption', mechanisms: [{ kind: 'issuer-call', schedule: quarterly, firstReviewMonth, callAmount: 0 }] })
const noteOf = (months: number, redemption: Product['redemption'], initialFixedPeriod: InitialFixedPeriod | undefined, rate: Partial<FloatingRate>, coupon: Partial<Coupon> = {}): Product => ({
  ...startingProduct,
  term: { months },
  redemption,
  coupon: { schedule: quarterly, ...(initialFixedPeriod ? { initialFixedPeriod } : {}), rate: { reference: 'Synthetic overnight rate', spread: 0, floor: 0, ...rate }, ...coupon },
  payoff: { participations: [], principalProtection: 1 },
})
// JPMorgan's callable fixed to floating rate notes due 2029: three years, 4.10% for a year, then compounded SOFR + 0.75% with a 0.00%
// floor, and an issuer call from month 24 (424B2 of 16 April 2026).
const jpm = (coupon: Partial<Coupon> = {}) => noteOf(36, callableFrom(24), { rate: 0.041, months: 12 }, { spread: 0.0075 }, coupon)
// The outcome at percentages a year for the floating reviews, the last read with the final level.
const outcomeAt = (note: Product, percents: number[], issuerCallsOnReview?: number, final = 100) => {
  const rates = percents.map((percent) => percent / 100)
  return redemptionOutcome(note, [], { initial: 100, final, lastReferenceRate: rates.at(-1) }, { referenceRates: rates.slice(0, -1), issuerCallsOnReview })
}
const paid = (outcome: ReturnType<typeof outcomeAt>) => outcome.coupons.map((test) => Math.round(test.paid * 1e6) / 1e6)
const falling = [3.6, 3.4, 3.2, 3, 2.8, 2.6, 2.4, 2.2]
const all = (percent: number) => Array<number>(8).fill(percent)

describe('the payments of the JPMorgan note, from a reading of the filing made before the design', () => {
  const aroundTheFloor = [-0.76, -0.75, -0.74, -0.01, 0, 0.01, -3, 3]
  // Reference rates, the call review if any, the floating coupons, the month it ends, the final payment and the total received.
  it.each<[string, number[], number | undefined, number[], number, number, number]>([
    ['falling rates, not called', falling, undefined, [10.875, 10.375, 9.875, 9.375, 8.875, 8.375, 7.875, 7.375], 36, 1007.375, 1114],
    ['falling rates, called in month 24', falling, 1, [10.875, 10.375, 9.875, 9.375], 24, 1009.375, 1081.5],
    ['falling rates, called in month 27', falling, 2, [10.875, 10.375, 9.875, 9.375, 8.875], 27, 1008.875, 1090.375],
    ['falling rates, called in month 30', falling, 3, [10.875, 10.375, 9.875, 9.375, 8.875, 8.375], 30, 1008.375, 1098.75],
    ['falling rates, called in month 33', falling, 4, [10.875, 10.375, 9.875, 9.375, 8.875, 8.375, 7.875], 33, 1007.875, 1106.625],
    ['rates around the floor', aroundTheFloor, undefined, [0, 0, 0.025, 1.85, 1.875, 1.9, 0, 9.375], 36, 1009.375, 1056.025],
    ['-2.00% throughout, not called', all(-2), undefined, all(0), 36, 1000, 1041],
    ['-2.00% throughout, called in month 24', all(-2), 1, [0, 0, 0, 0], 24, 1000, 1041],
    ['9.00% throughout, with no cap', all(9), undefined, all(24.375), 36, 1024.375, 1236],
  ])('%s', (_, percents, call, floatingCoupons, month, final, total) => {
    const outcome = outcomeAt(jpm(), percents, call)
    expect(paid(outcome)).toEqual([10.25, 10.25, 10.25, 10.25, ...floatingCoupons])
    expect(outcome.months).toBe(month)
    expect(outcome.payment).toBeCloseTo(final, 8)
    expect(outcome.totalPaid).toBeCloseTo(total, 8)
    // The note reads no underlier, so it pays the same with none.
    const { underlier: _underlier, ...none } = jpm()
    const { maturity: _maturity, ...rest } = outcome
    const rates = percents.map((percent) => percent / 100)
    expect(redemptionOutcome(none, [], { lastReferenceRate: rates.at(-1) }, { referenceRates: rates.slice(0, -1), issuerCallsOnReview: call })).toEqual(rest)
  })

  it('matches the filing\'s table of rates and its two examples', () => {
    const rate = jpm().coupon!.rate
    const table = [[9, 9.75], [8, 8.75], [7, 7.75], [6, 6.75], [5, 5.75], [4, 4.75], [3, 3.75], [2, 2.75], [1.5, 2.25], [1, 1.75], [0.5, 1.25], [0, 0.75], [-0.5, 0.25], [-0.75, 0], [-1, 0], [-2, 0], [-3, 0]]
    for (const [reference, expected] of table) expect(couponRateOn(rate, reference / 100)).toBeCloseTo(expected / 100, 12)
    expect(paid(outcomeAt(jpm(), all(1)))[4]).toBe(4.375)
    expect(paid(outcomeAt(jpm(), all(-2)))[4]).toBe(0)
  })

  it('reads no underlier', () => {
    for (const final of [0, 50, 250]) expect(outcomeAt(jpm(), falling, undefined, final).totalPaid).toBeCloseTo(1114, 8)
  })
})

describe('the switch from fixed to floating', () => {
  it('leaves a fixed review without a reference rate, and no floating rate changes its coupon', () => {
    const outcome = outcomeAt(jpm(), all(20))
    expect(outcome.coupons.map(({ rate }) => rate).slice(0, 4)).toEqual([0.041, 0.041, 0.041, 0.041])
    expect(outcome.coupons[4].rate).toBeCloseTo(0.2075, 12)
    expect(outcome.coupons.map(({ referenceRate }) => referenceRate).slice(0, 5)).toEqual([undefined, undefined, undefined, undefined, 0.2])
    expect(paid(outcome).slice(0, 4)).toEqual(paid(outcomeAt(jpm(), all(-5))).slice(0, 4))
  })

  it('pays the Morgan Stanley terms: 6.00% for a year, then the reference rate + 0.25% held at a 7.00% cap', () => {
    const outcome = outcomeAt(noteOf(60, { kind: 'bullet' }, { rate: 0.06, months: 12 }, { spread: 0.0025, cap: 0.07 }), [7, ...Array<number>(15).fill(4)])
    expect(paid(outcome).slice(0, 6)).toEqual([15, 15, 15, 15, 17.5, 10.625])
  })

  it('pays the synthetic worked example', () => {
    const note = noteOf(24, callableFrom(15), { rate: 0.05, months: 12 }, { spread: 0.01 })
    const outcome = outcomeAt(note, [3, 1, -1.5, 2])
    expect(paid(outcome)).toEqual([12.5, 12.5, 12.5, 12.5, 10, 5, 0, 7.5])
    expect(outcome.totalPaid).toBeCloseTo(1072.5, 8)
    const called = outcomeAt(note, [3, 1, -1.5, 2], 2)
    expect(called.months).toBe(18)
    expect(called.payment).toBeCloseTo(1005, 8)
    expect(called.totalPaid).toBeCloseTo(1065, 8)
  })

  it('applies neither the floor nor the cap to the fixed rate', () => {
    const bounds = { floor: 0.03, cap: 0.04 }
    expect(paid(outcomeAt(noteOf(24, { kind: 'bullet' }, { rate: 0.09, months: 12 }, bounds), [0, 0, 9, 9]))).toEqual([22.5, 22.5, 22.5, 22.5, 7.5, 7.5, 10, 10])
    expect(paid(outcomeAt(noteOf(24, { kind: 'bullet' }, { rate: 0.01, months: 12 }, bounds), [0, 0, 9, 9]))).toEqual([2.5, 2.5, 2.5, 2.5, 7.5, 7.5, 10, 10])
  })

  it('pays the fixed coupon with a call before the switch and on it, and the floating one after it', () => {
    const note = noteOf(24, callableFrom(3), { rate: 0.05, months: 12 }, { spread: 0.01 })
    const ends = [2, 4, 5].map((review) => outcomeAt(note, [3, 1, -1.5, 2], review))
    expect(ends.map(({ months }) => months)).toEqual([6, 12, 15])
    expect(ends.map(({ payment }) => payment)).toEqual([1012.5, 1012.5, 1010])
    expect(ends.map(({ totalPaid }) => totalPaid)).toEqual([1025, 1050, 1060])
  })
})

describe('the reference rates of the scenario', () => {
  it('are one for each floating review, no more and no fewer', () => {
    for (const count of [7, 9, 12]) expect(() => outcomeAt(jpm(), Array<number>(count).fill(3))).toThrow('Expected a reference rate for each of the 8 floating coupon reviews.')
  })

  it('are only the last one when only the last review floats', () => {
    expect(paid(outcomeAt(noteOf(12, { kind: 'bullet' }, { rate: 0.05, months: 9 }, {}), [2]))).toEqual([12.5, 12.5, 12.5, 5])
  })

  it('are not read after a call', () => {
    expect(outcomeAt(jpm(), [3.6, 3.4, 3.2, 3, 9, 9, 9, 9], 1)).toEqual(outcomeAt(jpm(), falling, 1))
  })
})

describe('validation of an initial fixed period', () => {
  const messages = (period: InitialFixedPeriod, coupon: Partial<Coupon> = {}) => {
    const issues = productIssues(jpm({ initialFixedPeriod: period, ...coupon }))
    expect(issues.every(({ field }) => field === 'coupon')).toBe(true)
    return issues.map(({ message }) => message)
  }

  it('accepts one coupon period, and every period but the last', () => {
    for (const months of [3, 12, 33]) expect(messages({ rate: 0.041, months })).toEqual([])
  })

  it('needs a rate above zero and a whole number of coupon periods, shorter than the term', () => {
    for (const rate of [0, -0.01, Number.NaN, Number.POSITIVE_INFINITY]) expect(messages({ rate, months: 12 })).toEqual(['The rate of an initial fixed period must be greater than zero.'])
    for (const months of [0, -3, 4.5, Number.NaN]) expect(messages({ rate: 0.041, months })).toEqual(['An initial fixed period must be a whole number of months, at least one.'])
    expect(messages({ rate: 0.041, months: 10 })).toEqual(['An initial fixed period must be a whole number of coupon periods.'])
    for (const months of [36, 39]) expect(messages({ rate: 0.041, months })).toEqual(['An initial fixed period must be shorter than the term, so that the coupon floats after it.'])
  })

  it('needs a floating rate after it, and no barrier', () => {
    const period = { rate: 0.041, months: 12 }
    expect(messages(period, { rate: 0.05 })).toEqual(['An initial fixed period needs a floating rate after it.'])
    expect(messages(period, { barrier: 0.7 })).toEqual(['An initial fixed period is available only on a non-contingent coupon in this reference.'])
    // A range accrual refuses a floating rate, so it cannot have a period either way.
    const accrual = { reference: 'Synthetic 10-year rate', upperBound: 0.05 }
    expect(messages(period, { accrual })).toEqual(['A range accrual is available only at a fixed rate in this reference.'])
    expect(messages(period, { accrual, rate: 0.05 })).toEqual(['An initial fixed period needs a floating rate after it.'])
  })

  it('reports a term that does not hold whole coupon periods once', () => {
    expect(validateProduct({ ...jpm(), term: { months: 35 }, redemption: { kind: 'bullet' } })).toEqual(['The term must hold a whole number of coupon periods.'])
  })
})
