import { describe, expect, it } from 'vitest'
import { maturityPayment, paymentBreakdown, productIssues, type BasketReturn, type BasketUnderlier, type Product, type SingleProduct } from './note'

// Synthetic: the worked examples in docs/digital-return.md, under Proposal: a digital barrier observed on every close. The levels are
// the basket's own, from a starting level of 100, and the lowest close is the basket's lowest level over the term.
const basketOf = (kind: Exclude<BasketReturn['kind'], 'rank-weighted'>, count: number): BasketUnderlier => {
  const names = Array.from({ length: count }, (_, index) => `Synthetic Index ${String.fromCharCode(65 + index)}`)
  return {
    kind: 'basket',
    components: names.map((name) => ({ asset: { kind: 'equity-index', name }, ...(kind === 'weighted' ? { weight: 1 / count } : {}) })),
    determination: { initial: { kind: 'given', levels: names.map((asset) => ({ asset, level: 100 })) }, final: { kind: 'final-date' }, basketReturn: { kind } },
  }
}

// After the JPMorgan Digital Barrier Notes of 16 April 2025: the worst of three indices, a 16.25% digital return with its barrier at 70%
// and a 60% trigger, both on every close, and no upside participation.
const digitalBarrierNote: Product = {
  wrapper: 'note',
  redemption: { kind: 'bullet' },
  term: { months: 15 },
  underlier: basketOf('worst-of', 3),
  payoff: {
    participations: [{ direction: 'downside', rate: 1, barrier: { level: 0.6, observation: 'daily-close' } }],
    digitalReturn: { amount: 0.1625, barrier: { level: 0.7, observation: 'daily-close' } },
  },
  principalAmount: 1000,
}

// After the JPMorgan Capped Daily Observation Knock-Out Notes of 29 March 2011: an equally weighted basket of 12 stocks, 100% of a rise up
// to a 20% maximum return, and a knock-out when the basket closes more than 25.57% below its starting level, which takes away the 0%
// contingent minimum return.
const knockOutNote: Product = {
  wrapper: 'note',
  redemption: { kind: 'bullet' },
  term: { months: 12 },
  underlier: basketOf('weighted', 12),
  payoff: {
    participations: [
      { direction: 'downside', rate: 1, barrier: { level: 0.7443, observation: 'daily-close' } },
      { direction: 'upside', rate: 1, cap: 0.2 },
    ],
  },
  principalAmount: 1000,
}

const pay = (product: Product, final: number, lowestClose: number) => maturityPayment(product, { initial: 100, final, lowestClose })

describe('a digital barrier observed on every close', () => {
  it.each([180, 116.25, 100, 95, 70])('pays the digital return at a final level of %s when no close was below 70', (final) => {
    expect(pay(digitalBarrierNote, final, Math.min(final, 70))).toBeCloseTo(1162.5, 8)
  })

  it.each([180, 100, 69.99, 60])('repays principal at a final level of %s when a close was below 70 but none below 60', (final) => {
    expect(pay(digitalBarrierNote, final, Math.min(final, 60))).toBeCloseTo(1000, 8)
    expect(pay(digitalBarrierNote, final, Math.min(final, 69.99))).toBeCloseTo(1000, 8)
  })

  it.each([
    [180, 1000],
    [100, 1000],
    [95, 950],
    [70, 700],
    [69.99, 699.9],
    [59.99, 599.9],
    [40, 400],
    [0, 0],
  ])('after a close below 60, pays at a final level of %s: %s', (final, payment) => {
    expect(pay(digitalBarrierNote, final, Math.min(final, 59.99))).toBeCloseTo(payment, 8)
  })

  it('meets the digital barrier with a lowest close at its level and loses it a hair below, whatever the final level', () => {
    expect(paymentBreakdown(digitalBarrierNote, { initial: 100, final: 120, lowestClose: 70 }).digitalReturn?.reached).toBe(true)
    expect(paymentBreakdown(digitalBarrierNote, { initial: 100, final: 120, lowestClose: 69.99 }).digitalReturn?.reached).toBe(false)
  })

  it('reports the lowest close it read', () => {
    expect(paymentBreakdown(digitalBarrierNote, { initial: 100, final: 120, lowestClose: 65 }).lowestClose).toBe(65)
  })

  it('reads the final level on a single underlier when no close went below it, as the other daily barriers do', () => {
    const single: SingleProduct = {
      ...digitalBarrierNote,
      underlier: { kind: 'single', components: [{ asset: { kind: 'equity-index', name: 'Synthetic Index' } }], determination: { initial: { kind: 'given', level: 100 } , final: { kind: 'final-date' } } },
      payoff: { participations: [{ direction: 'downside', rate: 1 }], digitalReturn: { amount: 0.1625, barrier: { level: 0.7, observation: 'daily-close' } } },
    }
    expect(maturityPayment(single, { initial: 100, final: 90 })).toBeCloseTo(1162.5, 8)
    expect(maturityPayment(single, { initial: 100, final: 90, lowestClose: 65 })).toBeCloseTo(900, 8)
  })
})

describe('a downside barrier observed on every close on a weighted basket', () => {
  it.each([
    [190, 1200, 1200],
    [120, 1200, 1200],
    [115, 1150, 1150],
    [100, 1000, 1000],
    [95, 1000, 950],
    [85, 1000, 850],
    [74.43, 1000, 744.3],
  ])('at a basket level of %s pays %s without a knock-out and %s after one', (final, kept, knockedOut) => {
    expect(pay(knockOutNote, final, Math.min(final, 74.43))).toBeCloseTo(kept, 8)
    expect(pay(knockOutNote, final, 74.42)).toBeCloseTo(knockedOut, 8)
  })

  it.each([[74.42, 744.2], [50, 500], [0, 0]])('below the knock-out level, at a basket level of %s pays %s', (final, payment) => {
    expect(pay(knockOutNote, final, final)).toBeCloseTo(payment, 8)
  })
})

describe('validation of a barrier observed on every close on a basket', () => {
  it('accepts both notes', () => {
    expect(productIssues(digitalBarrierNote)).toEqual([])
    expect(productIssues(knockOutNote)).toEqual([])
  })

  it('accepts a daily digital barrier on a weighted basket and refuses it on a best-of basket', () => {
    expect(productIssues({ ...digitalBarrierNote, underlier: basketOf('weighted', 3) })).toEqual([])
    expect(productIssues({ ...digitalBarrierNote, payoff: { ...digitalBarrierNote.payoff, participations: [{ direction: 'downside', rate: 1 }] }, underlier: basketOf('best-of', 3) }))
      .toEqual([{ field: 'digitalReturn', message: 'A digital barrier cannot be observed daily with lookback, or with a best-of or rank-weighted basket.' }])
  })

  it('refuses a daily digital barrier with lookback', () => {
    const lookback: SingleProduct = {
      ...digitalBarrierNote,
      underlier: { kind: 'single', components: [{ asset: { kind: 'equity-index', name: 'Synthetic Index' } }], determination: { initial: { kind: 'lookback', observationCount: 3 }, final: { kind: 'final-date' } } },
      payoff: { participations: [{ direction: 'downside', rate: 1 }], digitalReturn: { amount: 0.1625, barrier: { level: 0.7, observation: 'daily-close' } } },
    }
    expect(productIssues(lookback)).toEqual([{ field: 'digitalReturn', message: 'A digital barrier cannot be observed daily with lookback, or with a best-of or rank-weighted basket.' }])
  })

  it('refuses a daily digital barrier with a call or a contingent coupon, which a daily downside barrier is not', () => {
    const digitalOnly: Product = { ...digitalBarrierNote, payoff: { participations: [{ direction: 'downside', rate: 1 }], digitalReturn: { amount: 0.1625, barrier: { level: 0.7, observation: 'daily-close' } } } }
    const called: Product = { ...digitalOnly, redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'quarterly' }, trigger: 1, callAmount: 0.08 }] } }
    expect(productIssues(called).map(({ message }) => message)).toContain('An autocall can be combined with a downside barrier observed on every close, but not with another barrier observed that way: no public note was found with one.')
    const withCoupon: Product = { ...digitalOnly, coupon: { schedule: { frequency: 'quarterly' }, rate: 0.08, barrier: 0.7 } }
    expect(productIssues(withCoupon).map(({ message }) => message)).toContain('A contingent coupon can be combined with a downside barrier observed on every close, but not with another barrier observed that way: no public note was found with one.')
  })

  it('refuses a daily digital barrier beside upside participation measured from the digital return, and allows one measured from the initial level', () => {
    const above = (measuredFrom: 'digital-return' | 'initial-level'): Product => ({ ...digitalBarrierNote, payoff: { ...digitalBarrierNote.payoff, participations: [...digitalBarrierNote.payoff.participations, { direction: 'upside', rate: 1.5, measuredFrom }] } })
    expect(productIssues(above('digital-return'))).toEqual([{ field: 'participations', message: 'Upside participation measured from the digital return needs a digital barrier observed on the final date.' }])
    expect(productIssues(above('initial-level'))).toEqual([])
  })
})
