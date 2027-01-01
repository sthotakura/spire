import { readFileSync } from 'node:fs'
import Ajv from 'ajv'
import { describe, expect, it } from 'vitest'
import { redemptionOutcome } from './autocall'
import { deliveryFrom, productIssues, type Autocall, type BasketReturn, type Coupon, type Product, type SingleUnderlier, type Underlier } from './note'

// A downside barrier observed on every close beside an autocall and a contingent coupon: docs/daily-observation.md, "A daily barrier
// beside an autocall and a contingent coupon". The levels are synthetic.
const stock = (level = 100): SingleUnderlier => ({ kind: 'single', components: [{ asset: { kind: 'equity', name: 'Synthetic Stock' } }], determination: { initial: { kind: 'given', level }, final: { kind: 'final-date' } } })
const basketOf = (kind: Exclude<BasketReturn['kind'], 'rank-weighted'>): Underlier => {
  const names = ['Stock A', 'Stock B']
  return {
    kind: 'basket',
    components: names.map((name) => ({ asset: { kind: 'equity' as const, name }, ...(kind === 'weighted' ? { weight: 0.5 } : {}) })),
    determination: { initial: { kind: 'given', levels: names.map((asset) => ({ asset, level: 100 })) }, final: { kind: 'final-date' }, basketReturn: { kind } },
  }
}
const autocall = (terms: Partial<Autocall> = {}): Autocall => ({ kind: 'autocall', schedule: { frequency: 'quarterly' }, trigger: 1, firstReviewMonth: 6, callAmount: 0, ...terms })
const early = (...mechanisms: Extract<Product['redemption'], { kind: 'early-redemption' }>['mechanisms']): Product['redemption'] => ({ kind: 'early-redemption', mechanisms })
const contingent: Coupon = { schedule: { frequency: 'quarterly' }, rate: 0.08, barrier: 0.7 }
const down = (observation: 'final' | 'daily-close' = 'daily-close') => ({ direction: 'downside' as const, rate: 1, barrier: { level: 0.7, observation } })
const note = (terms: Partial<Product> = {}, payoff: Partial<Product['payoff']> = {}): Product => ({
  wrapper: 'note',
  principalAmount: 1000,
  term: { months: 12 },
  redemption: early(autocall()),
  underlier: stock(),
  payoff: { participations: [down()], ...payoff },
  coupon: contingent,
  ...terms,
})
const fieldsOf = (product: Product) => productIssues(product).map(({ field }) => field)

describe('the worked examples: the same terms read on every close and on the final date', () => {
  it.each([
    ['A. never reached', [90, 85, 88], 85, 85, 80, 1000, 1080],
    ['B. reached between reviews', [90, 85, 88], 85, 65, 80, 850, 1080],
    ['C. reached on a review', [90, 65, 88], 85, 65, 60, 850, 1060],
    ['D. reached, then a full recovery', [90, 85, 88], 105, 65, 80, 1000, 1080],
    ['E. reached, then called in month 6', [90, 102, 88], 85, 65, 40, 1000, 1040],
    ['F. ends below the barrier', [90, 85, 88], 60, 60, 60, 600, 660],
  ])('%s', (_name, reviews, final, lowestClose, coupons, redemption, finalDateTotal) => {
    const outcome = redemptionOutcome(note(), reviews, { initial: 100, final, lowestClose })
    expect(outcome.payments.at(-1)!.redemption).toBeCloseTo(redemption, 9)
    expect(outcome.totalPaid).toBeCloseTo(coupons + redemption, 9)
    expect(redemptionOutcome(note({}, { participations: [down('final')] }), reviews, { initial: 100, final }).totalPaid).toBeCloseTo(finalDateTotal, 9)
  })
})

// Terms after JPMorgan's auto callable contingent interest notes on one stock, due January 2019 (424B2 dated 13 October 2017).
const filing = (initial = 100) => note({ term: { months: 15 }, coupon: { ...contingent, rate: 0.0635 }, underlier: stock(initial) })
const c = 15.875
const four = (level: number) => [level, level, level, level]

describe('the paths of an independent reading of the public note', () => {
  // S12 is a low during the day, which a scenario cannot state: it shows only that a lowest close just above the barrier does not reach it.
  it.each<[string, number, number[], number, number, number[], number, number]>([
    ['S01 no call, no breach', 100, [105, 99.99, 99.99, 99.99], 130, 75, [c, c, c, c, c], 1000, 15],
    ['S02 called at the initial level', 100, [100, 100, 40, 40], 40, 40, [c, c], 1000, 6],
    ['S03 called just above it', 100, [95, 99.99, 100.01, 90], 90, 75, [c, c, c], 1000, 9],
    ['S04 breached, then called', 100, [69.99, 65, 70, 100.01], 90, 65, [0, 0, c, c], 1000, 12],
    ['S05 at the barrier throughout', 100, [70, 70.01, 70, 70.01], 70, 70, [c, c, c, c, c], 1000, 15],
    ['S06 breached on the final date', 100, four(90), 69.99, 69.99, [c, c, c, c, 0], 699.9, 15],
    ['S07 breached, recovers to 80', 100, four(90), 80, 69.99, [c, c, c, c, c], 800, 15],
    ['S08 breached, just below the initial level', 100, four(90), 99.99, 69.99, [c, c, c, c, c], 999.9, 15],
    ['S09 breached, at the initial level', 100, four(90), 100, 69.99, [c, c, c, c, c], 1000, 15],
    ['S10 as S07, not breached', 100, four(90), 80, 75, [c, c, c, c, c], 1000, 15],
    ['S11 breached, ends at the barrier', 100, four(90), 70, 69.99, [c, c, c, c, c], 700, 15],
    ['S12 lowest close just above the barrier', 100, four(90), 80, 70.01, [c, c, c, c, c], 1000, 15],
    ['S13 no coupons', 100, four(60), 30, 30, [0, 0, 0, 0, 0], 300, 15],
    ['S14 four missed, then a recovery', 100, four(69.99), 100, 69.99, [0, 0, 0, 0, c], 1000, 15],
    ['A01 the filing’s levels, called', 156.99, [109.9, 109.89, 156.98, 156.99], 120, 109.89, [c, 0, c, c], 1000, 12],
    ['A02 the filing’s levels, breached at the end', 156.99, four(120), 109.89, 109.89, [c, c, c, c, 0], 109890 / 156.99, 15],
    ['A03 the filing’s levels, not breached', 156.99, four(120), 109.9, 109.9, [c, c, c, c, c], 1000, 15],
  ])('%s', (_name, initial, reviews, final, lowestClose, coupons, redemption, month) => {
    const outcome = redemptionOutcome(filing(initial), reviews, { initial, final, lowestClose })
    expect(outcome.coupons.map(({ paid }) => Number(paid.toFixed(9)))).toEqual(coupons)
    expect(outcome.payments.at(-1)!.redemption).toBeCloseTo(redemption, 6)
    expect(outcome.months).toBe(month)
  })

  // The filing gives reviews 3 and 4 as a range, so their levels here are chosen within it.
  it.each([
    ['1', [105, 110, 90, 90], 90, 1031.75],
    ['2', [95, 85, 65, 65], 105, 1047.625],
    ['3', [95, 95, 90, 90], 70, 1079.375],
    ['4', [65, 60, 60, 60], 50, 500],
  ])('pays the total of the filing’s Example %s', (_name, reviews, final, total) => {
    expect(redemptionOutcome(filing(), reviews, { initial: 100, final }).totalPaid).toBeCloseTo(total, 9)
  })
})

describe('the lowest close and the review levels', () => {
  it('refuses a lowest close above a review level, a review after a call included', () => {
    expect(() => redemptionOutcome(note(), [90, 65, 88], { initial: 100, final: 85, lowestClose: 66 })).toThrow('no higher than any review level')
    expect(() => redemptionOutcome(note(), [90, 102, 60], { initial: 100, final: 85, lowestClose: 66 })).toThrow('no higher than any review level')
    expect(redemptionOutcome(note(), [90, 65, 88], { initial: 100, final: 85, lowestClose: 65 }).maturity?.barrierReached).toBe(true)
  })

  it('takes the lowest level the scenario states when none is given, so a review below the barrier reaches it', () => {
    const { maturity } = redemptionOutcome(note(), [90, 65, 88], { initial: 100, final: 85 })
    expect(maturity).toMatchObject({ lowestClose: 65, barrierReached: true })
    expect(redemptionOutcome(note(), [90, 85, 88], { initial: 100, final: 105 }).maturity).toMatchObject({ lowestClose: 85, barrierReached: false })
  })

  it('leaves a barrier read on the final date unaffected by the reviews', () => {
    const { maturity } = redemptionOutcome(note({}, { participations: [down('final')] }), [90, 65, 88], { initial: 100, final: 85 })
    expect(maturity).toMatchObject({ lowestClose: undefined, barrierReached: false })
  })

  it.each([90, 69.99, 0])('pays the same on a call, early or on the final review, with a lowest close of %s', (lowestClose) => {
    expect(redemptionOutcome(note(), [90, 102, 95], { initial: 100, final: 95, lowestClose }).payment).toBeCloseTo(1020, 9)
    const onFinal = note({ redemption: early(autocall({ callOnFinalReview: true, triggerStep: -0.05, callAmount: 0.03 })) })
    // The trigger is 85% on the final review, so 95 is called and the fall is not borne.
    expect(redemptionOutcome(onFinal, [94, 90, 90], { initial: 100, final: 95, lowestClose: Math.min(lowestClose, 90) })).toMatchObject({ endedBy: 'autocall', months: 12 })
    expect(redemptionOutcome(onFinal, [94, 90, 89], { initial: 100, final: 95, lowestClose: Math.min(lowestClose, 89) }).payment).toBeCloseTo(1050, 9)
  })

  it('pays remembered coupons beside a loss', () => {
    const memory = note({ coupon: { ...contingent, memory: true } })
    const outcome = redemptionOutcome(memory, [90, 65, 60], { initial: 100, final: 85 })
    expect(outcome.coupons.map(({ paid }) => paid)).toEqual([20, 0, 0, 60])
    expect(outcome.payment).toBeCloseTo(910, 9)
  })
})

describe('a worst-of basket, whose levels are the basket’s own', () => {
  const worstOf = note({ underlier: basketOf('worst-of') })
  it('is called whatever its lowest level, and bears the fall after a breach between reviews or on one', () => {
    expect(redemptionOutcome(worstOf, [90, 100, 95], { initial: 100, final: 60, lowestClose: 50 }).totalPaid).toBeCloseTo(1040, 9)
    expect(redemptionOutcome(worstOf, [90, 85, 88], { initial: 100, final: 85, lowestClose: 65 }).totalPaid).toBeCloseTo(930, 9)
    expect(redemptionOutcome(worstOf, [90, 65, 88], { initial: 100, final: 85 }).totalPaid).toBeCloseTo(910, 9)
  })
})

describe('delivery', () => {
  it('delivers shares after a breach and a recovery above the barrier, below the initial level, and cash when called', () => {
    const delivering = note({ settlement: 'delivery' })
    const { maturity } = redemptionOutcome(delivering, [90, 85, 88], { initial: 100, final: 85, lowestClose: 65 })
    expect(deliveryFrom(delivering, maturity!, 85)).toMatchObject({ shares: 10, cash: 0 })
    expect(deliveryFrom(delivering, redemptionOutcome(delivering, [90, 85, 88], { initial: 100, final: 85, lowestClose: 70 }).maturity!, 85)).toBeUndefined()
    expect(redemptionOutcome(delivering, [90, 102, 88], { initial: 100, final: 85, lowestClose: 65 }).payment).toBeCloseTo(1020, 9)
  })
})

describe('what can and cannot be beside a daily downside barrier', () => {
  const up = (terms: object = {}): Partial<Product['payoff']> => ({ participations: [down(), { direction: 'upside', rate: 1, ...terms }] })
  const floating = { reference: 'Synthetic overnight rate', spread: 0.01, floor: 0 }
  // The validator ignores a field it does not know, so each product is checked against the schema too, which refuses one.
  const fitsSchema = new Ajv().compile(JSON.parse(readFileSync('docs/schema/product.schema.json', 'utf8')))
  it.each<[string, Product]>([
    ['an autocall alone', note({ coupon: undefined })],
    ['a contingent coupon alone', note({ redemption: { kind: 'bullet' } })],
    ['an autocall and a non-contingent coupon', note({ coupon: { ...contingent, barrier: undefined } })],
    ['a certificate', note({ wrapper: 'certificate' })],
    ['delivery', note({ settlement: 'delivery' })],
    ['delivery on a worst-of basket', note({ settlement: 'delivery', underlier: basketOf('worst-of') })],
    ['memory', note({ coupon: { ...contingent, memory: true } })],
    ['a floating rate', note({ coupon: { ...contingent, rate: floating } })],
    ['a floating rate after an initial fixed period', note({ coupon: { schedule: contingent.schedule, rate: floating, initialFixedPeriod: { months: 6, rate: 0.05 } } })],
    ['a range accrual', note({ coupon: { schedule: contingent.schedule, rate: 0.08, accrual: { reference: 'Synthetic rate', upperBound: 0.05 } } })],
    ['stated months', note({ redemption: early(autocall({ schedule: { months: [6] }, firstReviewMonth: undefined })) })],
    ['a call amount', note({ redemption: early(autocall({ callAmount: 0.05 })) })],
    ['a stepped trigger', note({ redemption: early(autocall({ triggerStep: -0.05 })) })],
    ['a call on the final review', note({ redemption: early(autocall({ callOnFinalReview: true })) })],
    ['upside participation', note({}, up())],
    ['capped upside participation', note({}, up({ cap: 0.2 }))],
    ['a final-date upside barrier with a rebate', note({}, up({ barrier: { level: 1.3, observation: 'final', rebate: 0.02 } }))],
    ['a final-date digital return', note({}, { digitalReturn: { amount: 0.1, barrier: { level: 0.8, observation: 'final' } } })],
    ['principal protection', note({}, { principalProtection: 0.9 })],
    ['averaging', note({ underlier: { ...stock(), determination: { initial: { kind: 'given', level: 100 }, final: { kind: 'averaging', observationCount: 3 } } } })],
    ['a worst-of basket', note({ underlier: basketOf('worst-of') })],
    ['a weighted basket', note({ underlier: basketOf('weighted') })],
  ])('allows %s', (_name, product) => {
    expect(productIssues(product)).toEqual([])
    fitsSchema(JSON.parse(JSON.stringify(product)))
    expect(fitsSchema.errors).toBeNull()
  })

  const issuerCall = { kind: 'issuer-call' as const, schedule: { frequency: 'quarterly' as const }, callAmount: 0 }
  it.each<[string, Product, string[]]>([
    ['an issuer call', note({ redemption: early(issuerCall) }), ['schedule']],
    ['an issuer call beside an autocall', note({ redemption: early(autocall(), issuerCall) }), ['schedule']],
    ['a daily upside barrier', note({}, up({ barrier: { level: 1.3, observation: 'daily-close' } })), ['schedule', 'couponSchedule']],
    ['a daily digital barrier', note({}, { digitalReturn: { amount: 0.1, barrier: { level: 0.8, observation: 'daily-close' } } }), ['schedule', 'couponSchedule']],
    ['a daily barrier of barrier absolute return', note({}, { participations: [], barrierAbsoluteReturn: { rate: 1, lowerBarrier: { level: 0.8, observation: 'daily-close' }, upperBarrier: { level: 1.25, observation: 'final' } } }), ['schedule', 'couponSchedule']],
    ['lookback', note({ underlier: { ...stock(), determination: { initial: { kind: 'lookback', observationCount: 3 }, final: { kind: 'final-date' } } } }), ['barrier']],
    ['a best-of basket', note({ underlier: basketOf('best-of') }), ['barrier']],
    ['an adjustment factor', note({ redemption: { ...early(autocall()), adjustmentFactor: 0.99 } }), ['adjustmentFactor']],
  ])('refuses %s', (_name, product, fields) => {
    expect(fieldsOf(product).sort()).toEqual([...fields].sort())
  })
})
