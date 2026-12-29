import { describe, expect, it } from 'vitest'
import { sampleBySlug } from '../content/examples'
import { redemptionOutcome } from './autocall'
import { basketBreakdown, basketLevelFrom, productIssues, validateProduct, type BasketReturn, type BasketUnderlier, type Coupon, type EarlyMechanism, type Product } from './note'

// The rule and its sources are in docs/rank-weighted.md.
const names = ['Index A', 'Index B', 'Index C']
const basket = (basketReturn: BasketReturn, initial: number[] = [100, 100, 100], assetWeights?: number[]): BasketUnderlier => ({
  kind: 'basket',
  components: initial.map((_, i) => ({ asset: { kind: 'equity-index', name: names[i] }, ...(assetWeights && { weight: assetWeights[i] }) })),
  determination: { initial: { kind: 'given', levels: initial.map((level, i) => ({ asset: names[i], level })) }, final: { kind: 'final-date' }, basketReturn },
})
const ranked = (weights: number[], initial?: number[]) => basket({ kind: 'rank-weighted', weights }, initial)
type Payoff = Product['payoff']
const oneForOne: Payoff = { participations: [{ direction: 'downside', rate: 1 }, { direction: 'upside', rate: 1 }] }
const note = (underlier: BasketUnderlier, payoff: Payoff = oneForOne, overrides: Partial<Product> = {}): Product =>
  ({ wrapper: 'note', principalAmount: 1000, term: { months: 60 }, redemption: { kind: 'bullet' }, underlier, payoff, ...overrides })
// From each asset's level on the final date to the payments, with nothing worked out here.
const outcome = (product: Product, final: number[]) => redemptionOutcome(product, [], basketBreakdown(product.underlier as BasketUnderlier, final.map((level) => [level])).levels)
const pays = (product: Product, final: number[]) => outcome(product, final).payment

// An independent reading of JPMorgan's pricing supplement of December 22, 2026 set these payments before the rule was designed: Q01 to Q23
// are its own scenarios, and E1 to E3 the supplement's three examples. The amounts stay as they were first written.
describe('the rank-weighted note of December 2026, from the final levels of its three indices to the payment', () => {
  const pricing = [577.26, 2969.745559, 1459.278197]
  const scenarios: Array<[id: string, purpose: string, final: number[], payment: number, initial?: number[]]> = [
    ['Q01', 'all rise', [140, 120, 110], 1372],
    ['Q02', 'the first and last indices swapped', [110, 120, 140], 1372],
    ['Q03', 'the same returns, rotated', [110, 140, 120], 1372],
    ['Q04', 'all fall', [90, 75, 40], 879],
    ['Q05', 'mixed, and the note gains', [130, 90, 20], 1244],
    ['Q06', 'the best index rises and the note still loses', [105, 50, 45], 973],
    ['Q07', 'just below break-even', [106.99, 57, 50], 999.914],
    ['Q08', 'exactly at break-even', [107, 57, 50], 1000],
    ['Q09', 'just above break-even', [107.01, 57, 50], 1000.086],
    ['Q10', 'nothing moves', [100, 100, 100], 1000],
    ['Q11', 'the second just below the best', [120, 119.99, 80], 1199.986],
    ['Q12', 'a tie for the best', [120, 120, 80], 1200],
    ['Q13', 'the second overtakes the best', [120, 120.01, 80], 1200.086],
    ['Q14', 'the worst just below the second', [130, 90, 89.99], 1244],
    ['Q15', 'a tie for second and worst', [130, 90, 90], 1244],
    ['Q16', 'the worst overtakes the second', [130, 90, 90.01], 1244.014],
    ['Q17', 'the worst index falls to zero', [130, 90, 0], 1244],
    ['Q18', 'a large rise, with no cap', [300, 250, 100], 2930],
    ['Q19', 'a near-total loss', [1, 0, 0], 8.6],
    ['Q20', 'a total loss', [0, 0, 0], 0],
    // Its levels during the term differ from Q01's, and there is no input for them.
    ['Q21', 'the first index ranks last during the term', [140, 120, 110], 1372],
    ['Q22', 'ranked by return, not by level, from the note’s own initial levels', [692.712, 3266.7201149, 1021.4947379], 1186, pricing],
    ['E1', 'every return positive', [105, 110, 115], 1143],
    ['E2', 'every return negative', [70, 60, 50], 686],
    ['E3', 'mixed returns', [101, 10, 20], 896.6],
  ]
  it.each(scenarios)('%s: %s', (_, __, final, payment, initial) => {
    const { payments, totalPaid, ...rest } = outcome(note(ranked([0.86, 0.14, 0], initial)), final)
    expect(rest.payment).toBeCloseTo(payment, 6)
    expect(totalPaid).toBeCloseTo(payment, 6)
    expect(payments).toHaveLength(1)
    expect(payments[0]).toMatchObject({ month: 60, coupon: 0 })
  })

  // Stated as "about $1,185.99702", so it is read to that many places.
  it('Q23: the same levels at the decimals the supplement prints', () => {
    expect(Math.abs(pays(note(ranked([0.86, 0.14, 0], pricing)), [692.71, 3266.720115, 1021.494738]) - 1185.99702)).toBeLessThan(1e-5)
  })

  it('is the sample the builder opens', () => {
    const { product, finalLevels } = sampleBySlug('rank-weighted-basket-return-note')!
    expect(finalLevels).toEqual([105, 110, 115])
    expect(pays(product, finalLevels!)).toBeCloseTo(1143, 6)
    expect(pays(product, [70, 60, 50])).toBeCloseTo(686, 6)
    expect(pays(product, [101, 10, 20])).toBeCloseTo(896.6, 6)
  })
})

// The examples in two other issuers' pricing supplements, as each index's return in percent.
describe('other public rank-weighted notes', () => {
  const barrier = (rate: number): Payoff => ({ participations: [{ direction: 'downside', rate: 1, barrier: { level: 0.75, observation: 'final' } }, { direction: 'upside', rate }] })
  it.each([
    ['Barclays, July 2026, example 1', [0.5, 0.3, 0.2], 0.96, [10, 22, -20], 1096],
    ['Barclays, July 2026, example 2', [0.5, 0.3, 0.2], 0.96, [-40, -30, -6], 1000],
    ['Barclays, July 2026, example 3', [0.5, 0.3, 0.2], 0.96, [-60, -72.5, -35], 500],
    ['Morgan Stanley No. 7,849, example 1', [0.5, 0.35, 0.15], 1.24, [-5, 50, 100], 1827.7],
    ['Morgan Stanley No. 7,849, example 2', [0.5, 0.35, 0.15], 1.24, [10, -30, -25], 1000],
    ['Morgan Stanley No. 7,849, example 3', [0.5, 0.35, 0.15], 1.24, [-65, 10, -60], 742.5],
  ] as Array<[string, number[], number, number[], number]>)('%s', (_, weights, rate, returns, payment) => {
    expect(pays(note(ranked(weights), barrier(rate)), returns.map((percent) => 100 + percent))).toBeCloseTo(payment, 6)
  })
})

describe('the rank-weighted return', () => {
  it('pays the worked example, from three different initial levels', () => {
    const product = note(ranked([0.6, 0.3, 0.1], [100, 50, 200]))
    for (const [final, payment] of [[[130, 55, 180], 1200], [[110, 65, 180], 1200], [[90, 40, 100], 830], [[120, 60, 100], 1130]] as Array<[number[], number]>) expect(pays(product, final)).toBeCloseTo(payment, 6)
  })

  it('does not depend on which asset has which return', () => {
    const product = note(ranked([0.6, 0.3, 0.1]))
    for (const final of [[130, 110, 90], [130, 90, 110], [110, 130, 90], [110, 90, 130], [90, 130, 110], [90, 110, 130]]) expect(pays(product, final)).toBeCloseTo(1200, 6)
  })

  it('keeps the assets in their own order in the breakdown, beside the weight of each rank', () => {
    const measured = basketBreakdown(ranked([0.6, 0.3, 0.1]), [[90], [130], [110]])
    expect(measured.components.map(({ asset }) => asset)).toEqual(names)
    expect(measured.rankWeights).toEqual([0.6, 0.3, 0.1])
  })

  it('equals best-of with every weight on the first rank, and worst-of with every weight on the last', () => {
    for (const final of [[130, 110, 90], [50, 60, 70], [100, 100, 40], [0, 0, 0]]) {
      const observed = final.map((level) => [level])
      expect(basketBreakdown(ranked([1, 0, 0]), observed).levels).toEqual(basketBreakdown(basket({ kind: 'best-of' }), observed).levels)
      expect(basketBreakdown(ranked([0, 0, 1]), observed).levels).toEqual(basketBreakdown(basket({ kind: 'worst-of' }), observed).levels)
    }
  })

  it('does not reach a barrier the basket ends exactly on', () => {
    const product = note(ranked([0.5, 0.3, 0.2]), { participations: [{ direction: 'downside', rate: 1, barrier: { level: 0.8, observation: 'final' } }, { direction: 'upside', rate: 1 }] })
    expect(pays(product, [60, 70, 94])).toBe(1000)
    expect(pays(product, [60, 70, 93.98])).toBeCloseTo(799.9, 6)
  })

  it('allows two assets, and more than three', () => {
    expect(pays(note(ranked([0.7, 0.3], [100, 100])), [90, 120])).toBeCloseTo(1110, 6)
    const four = ranked([0.45, 0.25, 0.2, 0.1])
    four.components.push({ asset: { kind: 'equity-index', name: 'Index D' } })
    four.determination.initial.levels.push({ asset: 'Index D', level: 100 })
    expect(pays(note(four), [110, 120, 130, 140])).toBeCloseTo(1305, 6)
  })
})

// Weights are accepted within 1e-9 of 100%, so a total can be slightly above it. A basket whose every asset ends at zero must still be
// at zero, not below it, for both kinds of weight.
describe('a weighted sum at the edges of the tolerance', () => {
  const zeros = [0, 0, 0]
  const rules: Array<[string, (weights: number[]) => BasketUnderlier]> = [
    ['rank-weighted', (weights) => ranked(weights)],
    ['weighted', (weights) => basket({ kind: 'weighted' }, [100, 100, 100], weights)],
  ]
  // How far the total is from 100%, in units of 1e-9.
  describe.each(rules)('%s', (_, underlier) => {
    it.each([0, 1e-7, 0.001, 0.1, 0.5, 0.9, 0.99])('is exactly zero when the total is %s billionths above 100%', (over) => {
      const chosen = underlier([0.5, 0.3, 0.2 + over * 1e-9])
      expect(validateProduct(note(chosen))).toEqual([])
      expect(basketBreakdown(chosen, zeros.map((level) => [level])).levels.final).toBe(0)
      expect(basketLevelFrom(chosen, zeros)).toBe(0)
      expect(pays(note(chosen), zeros)).toBe(0)
    })

    it.each([1e-7, 0.001, 0.1, 0.5, 0.9, 0.99])('is never negative when the total is %s billionths below 100%', (under) => {
      const chosen = underlier([0.5, 0.3, 0.2 - under * 1e-9])
      expect(validateProduct(note(chosen))).toEqual([])
      for (const level of [basketBreakdown(chosen, zeros.map((level) => [level])).levels.final, basketLevelFrom(chosen, zeros), pays(note(chosen), zeros)]) {
        expect(level).toBeGreaterThanOrEqual(0)
        expect(level).toBeLessThan(0.00001)
      }
    })

    it('refuses a total just outside the tolerance, on either side', () => {
      for (const past of [1.1e-9, -1.1e-9]) expect(productIssues(note(underlier([0.5, 0.3, 0.2 + past]))).map(({ field }) => field)).toEqual(['weights'])
    })

    it('is zero for every split into whole percents', () => {
      for (let first = 1; first < 99; first++) {
        for (let second = 1; first + second < 100; second++) {
          expect(basketLevelFrom(underlier([first / 100, second / 100, (100 - first - second) / 100]), zeros)).toBe(0)
        }
      }
    })
  })
})

describe('the terms of a rank-weighted basket', () => {
  const issues = (product: Product) => productIssues(product).map(({ field, message }) => [field, message])
  const weightsOf = (weights: number[]) => issues(note(ranked(weights)))

  it('needs one weight for each asset, each from 0% to 100%, adding up to 100%', () => {
    expect(weightsOf([0.86, 0.14, 0])).toEqual([])
    expect(weightsOf([0, 0, 1])).toEqual([])
    const count = ['weights', 'A rank-weighted basket needs one weight for each asset.']
    expect(weightsOf([0.7, 0.3])).toEqual([count])
    expect(weightsOf([0.4, 0.3, 0.2, 0.1])).toEqual([count])
    const limits = ['weights', 'Each rank weight must be from 0% to 100%.']
    expect(weightsOf([0.6, 0.5, -0.1])).toEqual([limits])
    expect(weightsOf([1.1, 0, -0.1])).toEqual([limits])
    // Within the tolerance on the total, so only the maximum refuses it.
    expect(weightsOf([1 + 5e-10, 0, 0])).toEqual([limits])
    expect(weightsOf([0.6, 0.3, 0.2])).toEqual([['weights', 'Rank weights must add up to 100%.']])
    expect(weightsOf([0.6, 0.4, Number.NaN]).map(([field]) => field)).toEqual(['weights', 'weights'])
  })

  it('does not need a better rank to have the larger weight', () => {
    expect(weightsOf([0.1, 0.3, 0.6])).toEqual([])
  })

  it('has no weight on an asset', () => {
    expect(issues(note(basket({ kind: 'rank-weighted', weights: [0.6, 0.3, 0.1] }, [100, 100, 100], [0.6, 0.3, 0.1])))).toEqual([['weights', 'A rank-weighted basket has a weight for each rank, not for each asset.']])
  })

  const chosen = ranked([0.86, 0.14, 0])
  const mechanism = (terms: EarlyMechanism): Partial<Product> => ({ redemption: { kind: 'early-redemption', mechanisms: [terms] } })
  const contingent: Coupon = { schedule: { frequency: 'quarterly' }, rate: 0.08, barrier: 0.7 }

  it('refuses what reads the basket before the final date', () => {
    const averaged: BasketUnderlier = { ...chosen, determination: { ...chosen.determination, final: { kind: 'averaging', observationCount: 2 } } }
    expect(issues(note(averaged))).toEqual([['basketReturn', 'A rank-weighted basket is read on the final date only: it cannot be combined with an averaged final level.']])
    expect(issues(note(chosen, oneForOne, mechanism({ kind: 'autocall', schedule: { frequency: 'annual' }, trigger: 1, callAmount: 0.08 })))).toEqual([['basketReturn', 'A rank-weighted basket is read on the final date only: it cannot be combined with an autocall.']])
    expect(issues(note(chosen, oneForOne, { coupon: contingent }))).toEqual([['coupon', 'A rank-weighted basket is read on the final date only: it cannot be combined with a contingent coupon.']])
    expect(issues(note(chosen, { participations: [{ direction: 'downside', rate: 1, barrier: { level: 0.7, observation: 'daily-close' } }] })).map(([field]) => field)).toEqual(['barrier'])
    expect(issues(note(chosen, { participations: [], digitalReturn: { amount: 0.2, barrier: { level: 0.7, observation: 'daily-close' } } })).map(([field]) => field)).toEqual(['digitalReturn'])
  })

  it('refuses a holder put and delivery', () => {
    expect(issues(note(chosen, oneForOne, mechanism({ kind: 'holder-put', schedule: { frequency: 'annual' } })))).toEqual([['mechanisms', 'A holder put cannot be combined with a worst-of, best-of or rank-weighted basket, whose return bends.']])
    const stocks: BasketUnderlier = { ...chosen, components: chosen.components.map(({ asset }) => ({ asset: { kind: 'equity', name: asset.name } })) }
    expect(issues(note(stocks, oneForOne, { settlement: 'delivery' }))).toEqual([['settlement', 'Delivery needs one stock or a worst-of basket, so that one asset is delivered.']])
  })

  it('allows a fixed coupon with an issuer call, neither of which reads the basket on a review', () => {
    const product = note(chosen, { participations: [{ direction: 'downside', rate: 1 }] }, { ...mechanism({ kind: 'issuer-call', schedule: { frequency: 'annual' }, callAmount: 0 }), coupon: { schedule: { frequency: 'annual' }, rate: 0.05 } })
    expect(issues(product)).toEqual([])
    // Five coupons of 50, and at maturity a fall of 31.4%.
    const held = outcome(product, [70, 60, 50])
    expect(held.totalPaid).toBeCloseTo(250 + 686, 6)
    expect(held.payments.map(({ month }) => month)).toEqual([12, 24, 36, 48, 60])
  })

  it('allows a buffer and a digital return read on the final date', () => {
    // A basket return of −31.4% past a 20% buffer, and one of −10.34% at or above a 70% digital barrier.
    expect(pays(note(chosen, { participations: [{ direction: 'downside', rate: 1, buffer: 0.2 }] }), [70, 60, 50])).toBeCloseTo(886, 6)
    expect(pays(note(chosen, { participations: [{ direction: 'downside', rate: 1 }], digitalReturn: { amount: 0.2, barrier: { level: 0.7, observation: 'final' } } }), [101, 10, 20])).toBeCloseTo(1200, 6)
  })
})
