import { describe, expect, it } from 'vitest'
import { redemptionOutcome } from './autocall'
import { basketBreakdown, maturityPayment, paymentBreakdown, productIssues, tierAt, validateProduct, type BasketUnderlier, type Coupon, type Product, type RangeTier, type Redemption, type SingleProduct } from './note'

// Synthetic: the equity index example in docs/wedding-cake.md, read on the final date.
const tiers: RangeTier[] = [
  { lowerBound: 0.85, upperBound: 1.2, amount: 0.15 },
  { lowerBound: 0.7, upperBound: 1.35, amount: 0.075 },
  { lowerBound: 0.55, upperBound: 1.5, amount: 0.05 },
]
const tiered: SingleProduct = {
  wrapper: 'note',
  redemption: { kind: 'bullet' },
  term: { months: 12 },
  underlier: {
    kind: 'single',
    components: [{ asset: { kind: 'equity-index', name: 'Synthetic Index' } }],
    determination: { initial: { kind: 'given', level: 100 }, final: { kind: 'final-date' } },
  },
  payoff: { participations: [], tieredRange: { tiers } },
  principalAmount: 1000,
}
const fixedCoupon: Coupon = { schedule: { frequency: 'quarterly' }, rate: 0.04 }
const issuerCall: Redemption = { kind: 'early-redemption', mechanisms: [{ kind: 'issuer-call', schedule: { frequency: 'quarterly' }, callAmount: 0 }] }
const autocall: Redemption = { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'quarterly' }, trigger: 1, callAmount: 0.02 }] }
const withTiers = (product: Product, list: RangeTier[]): Product => ({ ...product, payoff: { ...product.payoff, tieredRange: { tiers: list } } })
const messages = (product: Product) => productIssues(product).filter(({ field }) => field === 'tieredRange').map(({ message }) => message)

describe('tiered range payment', () => {
  it.each([
    [100, 1150],
    [120, 1150],
    [85, 1150],
    [122, 1075],
    [70, 1075],
    [135, 1075],
    [60, 1050],
    [150, 1050],
    [160, 1000],
    [50, 1000],
    [54.99, 1000],
    [150.01, 1000],
  ])('pays the narrowest range’s return at a final level of %s: %s', (final, payment) => {
    expect(maturityPayment(tiered, { initial: 100, final })).toBeCloseTo(payment, 8)
  })

  it('states the level, the range and the return in the breakdown', () => {
    expect(paymentBreakdown(tiered, { initial: 100, final: 122 }).tieredRange).toEqual({ level: 1.22, tier: 1, amount: 0.075 })
    expect(paymentBreakdown(tiered, { initial: 100, final: 160 }).tieredRange).toEqual({ level: 1.6, amount: 0 })
  })

  it('reads the final level as a fraction of the initial level', () => {
    // 122.4 ÷ 102 is 1.2000000000000002 in floating point: on the 120% bound, so in the first range.
    expect(maturityPayment(tiered, { initial: 102, final: 122.4 })).toBeCloseTo(1150, 8)
  })

  it('reads an averaged final level', () => {
    const averaged: Product = { ...tiered, underlier: { ...tiered.underlier, determination: { initial: { kind: 'given', level: 100 }, final: { kind: 'averaging', observationCount: 2 } } } }
    expect(validateProduct(averaged)).toEqual([])
    // The average of 110 and 134 is 122, in the second range.
    expect(maturityPayment(averaged, { initial: 100, final: 122 })).toBeCloseTo(1075, 8)
  })

  it('reads a basket’s level, which a weighted basket and a worst-of basket each reduce to one return', () => {
    const basket = (kind: 'weighted' | 'worst-of'): BasketUnderlier => ({
      kind: 'basket',
      components: kind === 'weighted' ? [{ asset: { kind: 'equity-index', name: 'Index A' }, weight: 0.5 }, { asset: { kind: 'equity-index', name: 'Index B' }, weight: 0.5 }] : [{ asset: { kind: 'equity-index', name: 'Index A' } }, { asset: { kind: 'equity-index', name: 'Index B' } }],
      determination: { initial: { kind: 'given', levels: [{ asset: 'Index A', level: 100 }, { asset: 'Index B', level: 50 }] }, final: { kind: 'final-date' }, basketReturn: { kind } },
    })
    // Index A ends at 150 (+50%) and Index B at 40 (−20%).
    const weighted = { ...tiered, underlier: basket('weighted') }
    const weightedLevels = basketBreakdown(weighted.underlier, [[150], [40]]).levels
    expect(weightedLevels.final).toBeCloseTo(115, 9)
    expect(maturityPayment(weighted, weightedLevels)).toBeCloseTo(1150, 8)
    // Worst-of reads the worst performer, −20%, in the second range, although Index A is far above every upper bound: an assumption of
    // this reference, which no filing shows.
    const worst = { ...tiered, underlier: basket('worst-of') }
    expect(maturityPayment(worst, basketBreakdown(worst.underlier, [[150], [40]]).levels)).toBeCloseTo(1075, 8)
  })

  it('pays a single range’s return inside it and principal outside it', () => {
    const single = withTiers(tiered, [{ lowerBound: 0.9, upperBound: 1.1, amount: 0.04 }])
    expect(validateProduct(single)).toEqual([])
    expect(maturityPayment(single, { initial: 100, final: 110 })).toBeCloseTo(1040, 8)
    expect(maturityPayment(single, { initial: 100, final: 111 })).toBeCloseTo(1000, 8)
  })
})

describe('tier matching', () => {
  it('finds the first range that contains a level, bounds included, whatever the level’s unit', () => {
    expect(tierAt(tiers, 1)).toBe(0)
    expect(tierAt(tiers, 1.25)).toBe(1)
    expect(tierAt(tiers, 0.5)).toBe(-1)
    const rates: RangeTier[] = [{ lowerBound: 0.0525, upperBound: 0.055, amount: 0.1 }, { lowerBound: 0.05125, upperBound: 0.05625, amount: 0.08 }]
    expect(tierAt(rates, 0.056)).toBe(1)
  })
})

describe('tiered range rules', () => {
  it('accepts the example', () => {
    expect(validateProduct(tiered)).toEqual([])
  })

  it('needs at least one range', () => {
    expect(messages(withTiers(tiered, []))).toEqual(['A tiered range return needs at least one range.'])
  })

  it.each([
    [{ lowerBound: 0, upperBound: 1.2, amount: 0.1 }, 'Range 1: each bound must be greater than 0% and at most 200% of the initial level.'],
    [{ lowerBound: 0.8, upperBound: 2.01, amount: 0.1 }, 'Range 1: each bound must be greater than 0% and at most 200% of the initial level.'],
    [{ lowerBound: 1.2, upperBound: 1.2, amount: 0.1 }, 'Range 1: the lower bound must be below the upper bound.'],
    [{ lowerBound: 0.8, upperBound: 1.2, amount: 0 }, 'Range 1: the return must be greater than zero.'],
  ])('refuses a range outside the limits: %o', (tier, message) => {
    expect(messages(withTiers(tiered, [tier]))).toEqual([message])
  })

  it('accepts bounds at the limits and any return above zero', () => {
    expect(validateProduct(withTiers(tiered, [{ lowerBound: 0.0001, upperBound: 2, amount: 3 }]))).toEqual([])
  })

  it('needs each range inside the next and wider', () => {
    expect(messages(withTiers(tiered, [tiers[1], tiers[0]]))).toEqual(['Range 2 must contain range 1 and be wider: each range is inside the next.'])
    expect(messages(withTiers(tiered, [tiers[0], tiers[0]]))).toEqual(['Range 2 must contain range 1 and be wider: each range is inside the next.'])
    expect(messages(withTiers(tiered, [tiers[0], { lowerBound: 0.9, upperBound: 1.3, amount: 0.05 }]))).toEqual(['Range 2 must contain range 1 and be wider: each range is inside the next.'])
    // Wider on one side only is still wider.
    expect(validateProduct(withTiers(tiered, [tiers[0], { lowerBound: 0.85, upperBound: 1.3, amount: 0.05 }]))).toEqual([])
  })

  it('needs each range to pay less than the one inside it', () => {
    expect(messages(withTiers(tiered, [tiers[0], { ...tiers[1], amount: 0.15 }]))).toEqual(['Range 2 must pay less than range 1: the narrower range pays more.'])
  })

  it('is a payoff of its own', () => {
    const combined = (payoff: Partial<Product['payoff']>): Product => ({ ...tiered, payoff: { ...tiered.payoff, ...payoff } })
    const message = 'A tiered range return is a payoff of its own: it cannot be combined with participation, principal protection, a digital return, absolute return in both directions or a minimum return.'
    expect(messages(combined({ participations: [{ direction: 'upside', rate: 1 }] }))).toContain(message)
    expect(messages(combined({ principalProtection: 1 }))).toContain(message)
    expect(messages(combined({ digitalReturn: { amount: 0.1, barrier: { level: 1, observation: 'final' } } }))).toContain(message)
  })

  it('is on a note, in cash', () => {
    expect(messages({ ...tiered, wrapper: 'deposit' })).toContain('A tiered range return is available on notes only.')
    expect(messages({ ...tiered, settlement: 'delivery' })).toContain('A tiered range return pays in cash: principal is repaid in full.')
  })

  it('takes a coupon and an early redemption, but not amortization or a holder put', () => {
    expect(validateProduct({ ...tiered, coupon: fixedCoupon })).toEqual([])
    expect(validateProduct({ ...tiered, coupon: { ...fixedCoupon, barrier: 0.8, memory: true } })).toEqual([])
    expect(validateProduct({ ...tiered, redemption: issuerCall })).toEqual([])
    expect(validateProduct({ ...tiered, redemption: autocall, coupon: fixedCoupon })).toEqual([])
    expect(validateProduct({ ...tiered, redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'amortization', schedule: { frequency: 'quarterly' }, method: 'level-payment' }] }, coupon: fixedCoupon })).toContain('Amortization repays the whole principal by the end of the term, so it cannot be combined with a payoff feature: nothing is left at maturity for one to apply to.')
    expect(validateProduct({ ...tiered, redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'holder-put', schedule: { frequency: 'quarterly' } }] } }).some((message) => message.startsWith('A holder put needs a tracker'))).toBe(true)
  })

  it('pays the ranges at maturity beside the coupons, and the call amount when called', () => {
    // Not called, at 100: the first range's 1,150 and the last quarterly coupon of 10, after three coupons of 10.
    const held = redemptionOutcome({ ...tiered, redemption: issuerCall, coupon: fixedCoupon }, [], { initial: 100, final: 100 })
    expect(held.payments.map(({ month, amount }) => [month, amount])).toEqual([[3, 10], [6, 10], [9, 10], [12, 1160]])
    // Called by the issuer on the second review: principal and that review's coupon, and the ranges are not read.
    const called = redemptionOutcome({ ...tiered, redemption: issuerCall, coupon: fixedCoupon }, [], { initial: 100, final: 100 }, { issuerCallsOnReview: 2 })
    expect(called.payments.map(({ month, amount }) => [month, amount])).toEqual([[3, 10], [6, 1010]])
    // Autocalled at 105 on the second review, at or above the 100% trigger: principal plus the 2% call amount.
    const autocalled = redemptionOutcome({ ...tiered, redemption: autocall }, [95, 105, 100], { initial: 100, final: 100 })
    expect([autocalled.endedBy, autocalled.months, autocalled.payment]).toEqual(['autocall', 6, 1020])
  })

  it('refuses an adjustment factor other than 100%', () => {
    expect(validateProduct({ ...tiered, redemption: { kind: 'bullet', adjustmentFactor: 0.99 } })).toContain('An adjustment factor other than 100% cannot be combined with a tiered range return: its ranges test the final level, and whether they read it before or after the factor is not settled.')
    expect(validateProduct({ ...tiered, redemption: { kind: 'bullet', adjustmentFactor: 1 } })).toEqual([])
  })
})

// The LIBOR note in docs/wedding-cake.md, on a synthetic rate read as a level on the final date.
const rateTiers: RangeTier[] = [
  { lowerBound: 0.0525, upperBound: 0.055, amount: 0.1 },
  { lowerBound: 0.05125, upperBound: 0.05625, amount: 0.08 },
  { lowerBound: 0.0475, upperBound: 0.0575, amount: 0.06 },
]
const onRate: Product = {
  wrapper: 'note',
  redemption: { kind: 'bullet' },
  term: { months: 12 },
  underlier: { kind: 'rate', name: 'Synthetic 6-month rate', final: { kind: 'final-date' } },
  payoff: { participations: [], tieredRange: { tiers: rateTiers } },
  principalAmount: 1000,
}

describe('a tiered range return on a rate', () => {
  // The filing's four examples, and a rate on a bound of the first and of the third range.
  it.each([
    [0.05375, 1100],
    [0.0525, 1100],
    [0.056, 1080],
    [0.0505, 1060],
    [0.0575, 1060],
    [0.04625, 1000],
  ])('pays the narrowest range’s return at a rate of %s: %s', (finalRate, payment) => {
    expect(maturityPayment(onRate, { initial: Number.NaN, final: Number.NaN, finalRate })).toBeCloseTo(payment, 8)
  })

  it('reads the rate as a level, with no initial level or return', () => {
    const b = paymentBreakdown(onRate, { initial: Number.NaN, final: Number.NaN, finalRate: 0.056 })
    expect(b.tieredRange).toEqual({ level: 0.056, tier: 1, amount: 0.08 })
    expect(b.underlierReturn).toBeNaN()
    expect(b.payment).toBeCloseTo(1080, 8)
  })

  it('needs a rate on the final date within the limits', () => {
    expect(() => paymentBreakdown(onRate, { initial: Number.NaN, final: Number.NaN })).toThrow('The rate on the final date must be between −5% and 20% a year.')
    expect(() => paymentBreakdown(onRate, { initial: Number.NaN, final: Number.NaN, finalRate: 0.21 })).toThrow('between −5% and 20%')
  })

  it('accepts bounds from −5% to 20% a year, a negative rate included', () => {
    expect(validateProduct(withTiers(onRate, [{ lowerBound: -0.05, upperBound: 0.2, amount: 0.01 }]))).toEqual([])
    expect(maturityPayment(withTiers(onRate, [{ lowerBound: -0.01, upperBound: 0.01, amount: 0.03 }]), { initial: Number.NaN, final: Number.NaN, finalRate: -0.005 })).toBeCloseTo(1030, 8)
    expect(messages(withTiers(onRate, [{ lowerBound: -0.06, upperBound: 0.2, amount: 0.01 }]))).toEqual(['Range 1: each bound must be between −5% and 20% a year.'])
    expect(messages(withTiers(onRate, [{ lowerBound: 0.01, upperBound: 0.21, amount: 0.01 }]))).toEqual(['Range 1: each bound must be between −5% and 20% a year.'])
  })

  it('needs a tiered range return, and a name', () => {
    expect(messages({ ...onRate, payoff: { participations: [{ direction: 'upside', rate: 1 }] } })).toEqual(['A rate underlier needs a tiered range return: the rate is read as a level, and every other payoff feature reads a return from an initial level.'])
    expect(productIssues({ ...onRate, underlier: { kind: 'rate', name: ' ', final: { kind: 'final-date' } } }).map(({ message }) => message)).toEqual(['Enter a name for the rate.'])
  })

  it('cannot be delivered', () => {
    expect(productIssues({ ...onRate, settlement: 'delivery' }).map(({ message }) => message)).toContain('Delivery needs stocks or fund shares: an index cannot be delivered.')
  })
  it('takes a coupon that reads no level and an issuer call, but not an autocall or a contingent coupon', () => {
    expect(validateProduct({ ...onRate, redemption: issuerCall, coupon: fixedCoupon })).toEqual([])
    expect(messages({ ...onRate, redemption: autocall })).toEqual(['An autocall cannot be combined with a rate underlier: its trigger is a share of an initial level, and a rate has none.'])
    expect(messages({ ...onRate, coupon: { ...fixedCoupon, barrier: 0.8 } })).toEqual(['A contingent coupon cannot be combined with a rate underlier: its barrier is a share of an initial level, and a rate has none.'])
  })

  it('pays the ranges at maturity beside the coupons, and principal when the issuer calls', () => {
    const note = { ...onRate, redemption: issuerCall, coupon: fixedCoupon }
    const levels = { initial: Number.NaN, final: Number.NaN, finalRate: 0.05375 }
    expect(redemptionOutcome(note, [], levels).payments.map(({ month, amount }) => [month, amount])).toEqual([[3, 10], [6, 10], [9, 10], [12, 1110]])
    expect(redemptionOutcome(note, [], levels, { issuerCallsOnReview: 3 }).payments.map(({ month, amount }) => [month, amount])).toEqual([[3, 10], [6, 10], [9, 1010]])
  })
})
