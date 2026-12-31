import { describe, expect, it } from 'vitest'
import { redemptionOutcome, type ScenarioChoices } from '../domain/autocall'
import { productIssues, validateProduct, type Autocall, type CallSchedule, type Coupon, type HolderPut, type IssuerCall, type Product } from '../domain/note'
import { startingProduct } from '../domain/starting-note'
import { explainRedemption, redemptionFormula, redemptionSteps } from './autocall'
import { sampleBySlug } from './examples'
import { summarize } from './summary'

// docs/issuer-call-stated-months.md: JPMorgan's callable fixed rate note due 2030, with one call date, two years into four.
const note = sampleBySlug('callable-fixed-rate-note')!.product
const levels = { initial: 100, final: 100 }
const text = (segments: Array<{ text: string }>) => segments.map(({ text }) => text).join('')
const issuerCall = (schedule: CallSchedule, terms: Partial<IssuerCall> = {}): IssuerCall => ({ kind: 'issuer-call', schedule, callAmount: 0, ...terms })
// The starting note, which has an underlier, with these mechanisms and coupon.
const product = (months: number, mechanisms: Array<Autocall | IssuerCall | HolderPut>, coupon?: Coupon, terms: Partial<Product> = {}): Product => ({
  ...startingProduct, term: { months }, redemption: { kind: 'early-redemption', mechanisms }, ...(coupon ? { coupon } : {}), ...terms,
})
const autocall = (schedule: CallSchedule): Autocall => ({ kind: 'autocall', schedule, trigger: 1, callAmount: 0.08 })
const annual = { frequency: 'annual' } as const
const quarterly = { frequency: 'quarterly' } as const

describe('the single-call issuer callable sample', () => {
  const paid = (choices: ScenarioChoices) => redemptionOutcome(note, [], {}, choices).payments.map(({ month, amount }) => [month, amount])

  it('pays every coupon and principal when it is not called', () => {
    expect(paid({})).toEqual([[12, 50], [24, 50], [36, 50], [48, 1050]])
    expect(redemptionOutcome(note, [], {}).totalPaid).toBe(1200)
  })

  it('pays principal and that year’s coupon when it is called in month 24', () => {
    expect(paid({ issuerCallsOnReview: 1 })).toEqual([[12, 50], [24, 1050]])
    expect(redemptionOutcome(note, [], {}, { issuerCallsOnReview: 1 })).toMatchObject({ endedBy: 'issuer-call', months: 24, totalPaid: 1100 })
  })

  it('has no second call', () => {
    expect(() => redemptionOutcome(note, [], {}, { issuerCallsOnReview: 2 })).toThrow('The issuer can call on reviews 1 to 1.')
  })

  it('names the month in the sentence, the rule and the steps', () => {
    const called = redemptionOutcome(note, [], {}, { issuerCallsOnReview: 1 })
    expect(text(summarize(note))).toContain('that the issuer may call early on the review in month 24 only, repaying principal,')
    expect(summarize(note).find(({ text }) => text === 'the review in month 24')?.concept).toBe('issuer-schedule')
    expect(text(redemptionFormula(note)[0].segments)).toBe('On the review in month 24, if the issuer calls, pay Principal × (1 + Call amount) and end')
    expect(explainRedemption(note, called)).toContain('on review 1 of 1, after 24 months')
    expect(redemptionSteps(note, called)[0]).toMatchObject({ title: 'Call review', value: 'Month 24', how: 'The issuer can call in this month only', concept: 'issuer-schedule' })
  })
})

describe('an issuer call on several stated months', () => {
  const several = product(48, [issuerCall({ months: [12, 30] }, { callAmount: 0.1, callAmountBasis: 'per-year' })])

  it('calls on the listed month, with the call amount from the start of the term', () => {
    expect(redemptionOutcome(several, [], levels, { issuerCallsOnReview: 1 })).toMatchObject({ months: 12, payment: 1100 })
    expect(redemptionOutcome(several, [], levels, { issuerCallsOnReview: 2 })).toMatchObject({ months: 30, payment: 1250 })
  })

  it('names every month', () => {
    const called = redemptionOutcome(several, [], levels, { issuerCallsOnReview: 2 })
    expect(text(summarize(several))).toContain('on the reviews in months 12 and 30 only, paying 10% for each year elapsed above principal,')
    expect(text(redemptionFormula(several)[0].segments)).toMatch(/^On the reviews in months 12 and 30, if the issuer calls, pay /)
    expect(explainRedemption(several, called)).toContain('on review 2 of 2, after 30 months')
    expect(redemptionSteps(several, called)[0]).toMatchObject({ title: 'Call reviews', value: 'Months 12 and 30', how: 'The issuer can call in these months only' })
  })

  it.each<[string, number[], string]>([
    ['an empty list', [], 'on the stated months only'],
    ['an entry that is not a number yet', [12, Number.NaN], 'on the review in month 12 only'],
  ])('reads well while the list is being typed: %s', (_, months, phrase) => {
    const draft = product(48, [issuerCall({ months })])
    expect(text(summarize(draft))).toContain(phrase)
    expect(text(summarize(draft)) + text(redemptionFormula(draft)[0].segments)).not.toMatch(/NaN|undefined/)
  })

  const coupons: Array<[string, Coupon, number[], object, ScenarioChoices]> = [
    ['a fixed', { schedule: quarterly, rate: 0.05 }, [], {}, {}],
    ['a floating', { schedule: quarterly, rate: { reference: 'Synthetic overnight rate', spread: 0.01, floor: 0 } }, [], { lastReferenceRate: 0.04 }, { referenceRates: Array<number>(11).fill(0.03) }],
    ['a contingent', { schedule: quarterly, rate: 0.08, barrier: 0.7 }, Array<number>(11).fill(90), {}, {}],
  ]
  it.each(coupons)('pays the same as a frequency that gives the same months, beside %s coupon', (_, coupon, reviewLevels, last, choices) => {
    const regular = product(36, [issuerCall(quarterly, { firstReviewMonth: 24 })], coupon)
    const stated = product(36, [issuerCall({ months: [24, 27, 30, 33] })], coupon)
    for (const issuerCallsOnReview of [undefined, 1, 2, 3, 4]) {
      const [a, b] = [regular, stated].map((each) => redemptionOutcome(each, reviewLevels, { ...levels, ...last }, { ...choices, issuerCallsOnReview }))
      expect(b).toEqual(a)
    }
  })
})

describe('an issuer call on stated months beside another mechanism', () => {
  it('comes first on a month that is also an autocall review', () => {
    const both = product(36, [autocall({ months: [12] }), issuerCall({ months: [12] })])
    const outcome = redemptionOutcome(both, [120], levels, { issuerCallsOnReview: 1 })
    expect(outcome).toMatchObject({ endedBy: 'issuer-call', months: 12, payment: 1000, tests: [] })
    expect(explainRedemption(both, outcome)).toContain('the issuer’s call comes first')
  })

  it.each<[string, CallSchedule, CallSchedule]>([
    ['both on stated months', { months: [12] }, { months: [18] }],
    ['the autocall on a frequency', annual, { months: [18] }],
    ['the issuer call on a frequency', { months: [12] }, { frequency: 'semi-annual' }],
  ])('ends on the earlier month, with %s', (_, automatic, issuers) => {
    const both = product(24, [autocall(automatic), issuerCall(issuers)])
    const issuerCallsOnReview = 'months' in issuers ? 1 : 3
    expect(redemptionOutcome(both, [120], levels, { issuerCallsOnReview })).toMatchObject({ endedBy: 'autocall', months: 12, issuerCallNotReached: issuerCallsOnReview })
    expect(redemptionOutcome(both, [90], levels, { issuerCallsOnReview })).toMatchObject({ endedBy: 'issuer-call', months: 18 })
  })

  it('keeps its own colour in the sentence, and has no step for its months beside an autocall', () => {
    const both = product(36, [autocall({ months: [12] }), issuerCall({ months: [24] })])
    const phrase = (concept: string) => summarize(both).filter((segment) => segment.concept === concept).map(({ text }) => text)
    expect(phrase('schedule')).toEqual(['the review in month 12'])
    expect(phrase('issuer-schedule')).toEqual(['the review in month 24'])
    expect(redemptionSteps(both, redemptionOutcome(both, [90], levels)).map(({ title }) => title)).not.toContain('Call review')
  })

  it('stands beside a holder put, each counted over the reviews it can use', () => {
    const tracker = product(24, [issuerCall({ months: [18] }), { kind: 'holder-put', schedule: { frequency: 'semi-annual' }, firstReviewMonth: 12 }], undefined, { payoff: { participations: [{ direction: 'downside', rate: 1 }, { direction: 'upside', rate: 1 }] } })
    expect(validateProduct(tracker)).toEqual([])
    const put = redemptionOutcome(tracker, [], levels, { issuerCallsOnReview: 1, holderPut: { review: 1, level: 120 } })
    expect(put).toMatchObject({ endedBy: 'holder-put', months: 12, payment: 1200 })
    expect(explainRedemption(tracker, put)).toContain('on review 1 of 2, after 12 months')
    expect(redemptionSteps(tracker, put).slice(0, 2).map(({ title }) => title)).toEqual(['Call review', 'First put review'])
    const call = redemptionOutcome(tracker, [], levels, { issuerCallsOnReview: 1, holderPut: { review: 2, level: 120 } })
    expect(call).toMatchObject({ endedBy: 'issuer-call', months: 18, payment: 1000 })
    expect(explainRedemption(tracker, call)).toContain('on review 1 of 1, after 18 months')
  })
})

describe('a call between coupon dates', () => {
  const notAdded = ', no coupon review on this date, and interest accrued to this date is not added'
  const callStep = (each: Product, reviewLevels: number[], last: object, choices: ScenarioChoices) => {
    const outcome = redemptionOutcome(each, reviewLevels, { ...levels, ...last }, choices)
    return { payment: outcome.payment, how: redemptionSteps(each, outcome).find(({ result }) => result)!.how }
  }
  const floating: Coupon = { schedule: annual, rate: { reference: 'Synthetic overnight rate', spread: 0.01, floor: 0 } }
  const accrual: Coupon = { schedule: annual, rate: 0.08, accrual: { reference: 'Synthetic 10-year rate', upperBound: 0.05 } }
  const cases: Array<[string, Coupon, object, ScenarioChoices]> = [
    ['a fixed', { schedule: annual, rate: 0.05 }, {}, {}],
    ['a floating', floating, { lastReferenceRate: 0.04 }, { referenceRates: [0.04, 0.04] }],
    ['a range accrual', accrual, { lastAccrualShare: 1 }, { accrualShares: [1, 1] }],
  ]

  it.each(cases)('pays principal and the call amount only, and says so beside %s coupon', (_, coupon, last, choices) => {
    for (const schedule of [{ months: [18] }, { frequency: 'semi-annual' }] as CallSchedule[]) {
      const { payment, how } = callStep(product(36, [issuerCall(schedule, { callAmount: 0.02 })], coupon), [], last, { ...choices, issuerCallsOnReview: 'months' in schedule ? 1 : 3 })
      expect(payment).toBe(1020)
      expect(how).toContain(notAdded)
    }
  })

  it('says so before the first coupon, when there is no earlier one', () => {
    const { payment, how } = callStep(product(36, [issuerCall({ months: [6] })], { schedule: annual, rate: 0.05 }), [], {}, { issuerCallsOnReview: 1 })
    expect(payment).toBe(1000)
    expect(how).toContain(notAdded)
  })

  it('says so for an autocall', () => {
    const { payment, how } = callStep(product(36, [autocall({ months: [18] })], { schedule: annual, rate: 0.05 }), [100], {}, {})
    expect(payment).toBe(1080)
    expect(how).toContain(notAdded)
  })

  it('does not for a holder put, which pays the maturity formula and not a call price', () => {
    const tracker = product(36, [{ kind: 'holder-put', schedule: { frequency: 'semi-annual' } }], { schedule: annual, rate: 0.05 }, { payoff: { participations: [{ direction: 'downside', rate: 1 }, { direction: 'upside', rate: 1 }] } })
    expect(callStep(tracker, [], {}, { holderPut: { review: 1, level: 120 } }).how).toMatch(/, no coupon review on this date$/)
  })

  it('does not beside a contingent coupon, which is earned on its review', () => {
    const { how } = callStep(product(36, [issuerCall({ months: [18] })], { schedule: annual, rate: 0.08, barrier: 0.7 }), [90, 90], {}, { issuerCallsOnReview: 1 })
    expect(how).toMatch(/, no coupon review on this date$/)
  })
})

describe('validation of an issuer call on stated months', () => {
  const issues = (schedule: unknown, terms: Partial<IssuerCall> = {}) => productIssues(product(36, [issuerCall(schedule as CallSchedule, terms)]))

  it.each<[string, unknown]>([
    ['no month', { months: [] }],
    ['months that fall', { months: [24, 12] }],
    ['a month twice', { months: [12, 12] }],
    ['month 0', { months: [0, 12] }],
    ['a month that is not whole', { months: [6.5, 12] }],
    ['the end of the term', { months: [12, 36] }],
    ['a month after the end of the term', { months: [40] }],
    ['a frequency as well', { frequency: 'annual', months: [12] }],
  ])('rejects %s', (_, schedule) => {
    expect(issues(schedule).map(({ field }) => field)).toEqual(['schedule'])
  })

  it('does not suggest a call on the final review, which an issuer call cannot have', () => {
    expect(issues({ months: [36] })[0].message).toBe('Stated months come before the end of the term, from month 1 to month 35. Month 36 is the end of the term, which is not a call.')
  })

  it('rejects a first review month beside them, and accepts one month or several', () => {
    expect(issues({ months: [12] }, { firstReviewMonth: 12 }).map(({ field }) => field)).toEqual(['firstReviewMonth'])
    for (const months of [[1], [35], [6, 12, 30]]) expect(issues({ months })).toEqual([])
  })
})
