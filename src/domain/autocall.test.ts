import { describe, expect, it } from 'vitest'
import { finalCallLevel, paymentAtEnd, redemptionOutcome } from './autocall'
import { annualisedReturn, basketLevelFrom, callReviewCount, productIssues, reviewDates, type IssuerCall, reviewCount, suggestedFrequency, validateProduct, type Autocall, type EarlyMechanism, type BasketUnderlier, type Product, type Schedule, type CallSchedule } from './note'
import { startingProduct } from './starting-note'

// Synthetic: a 12-month note on one index, reviewed monthly, called when the index is at or above its initial level.
const autocall = (terms: Partial<Autocall> = {}): Autocall => ({ kind: 'autocall', schedule: { frequency: 'monthly' }, trigger: 1, callAmount: 0.08, ...terms })
type Unscheduled<T> = Omit<T, 'schedule'> & { schedule?: CallSchedule }
// The call's schedule belongs to the redemption. These examples state it beside the redemption, as a term of the example, and a
// redemption that states none is reviewed monthly. A schedule given as undefined leaves the call without one.
type Overrides = Omit<Partial<Product>, 'redemption'> & { redemption?: { kind: 'bullet' } | Unscheduled<Autocall> | Unscheduled<IssuerCall>; schedule?: CallSchedule }
const callable = (overrides: Overrides = {}): Product => {
  const { schedule, redemption = autocall(), ...rest } = overrides
  const product = { ...startingProduct, term: { months: 12 }, ...rest }
  if (redemption.kind === 'bullet') return { ...product, redemption }
  return { ...product, redemption: { kind: 'early-redemption', mechanisms: [{ ...redemption, schedule: 'schedule' in overrides ? schedule : redemption.schedule ?? { frequency: 'monthly' } } as Autocall | IssuerCall] } }
}
const levels = { initial: 100, final: 100 }
const flat = (count: number, level = 90) => Array.from({ length: count }, () => level)
const fieldsOf = (product: Product) => productIssues(product).map(({ field }) => field)

describe('review count', () => {
  it.each<[Schedule['frequency'], number, number | undefined]>([
    ['monthly', 12, 12], ['quarterly', 12, 4], ['semi-annual', 36, 6], ['annual', 36, 3],
    ['quarterly', 10, undefined], ['annual', 18, undefined],
  ])('%s over %i months is %s reviews', (frequency, months, expected) => {
    expect(reviewCount({ term: { months }, schedule: { frequency } })).toBe(expected)
  })

  it('is one review, the final date, when there is no schedule', () => {
    expect(reviewCount({ term: { months: 36 }, schedule: undefined })).toBe(1)
  })
})

describe('the frequency a term starts with', () => {
  it.each<[number, Schedule['frequency']]>([
    [120, 'semi-annual'], [36, 'semi-annual'], [24, 'semi-annual'], [18, 'semi-annual'], [13, 'monthly'], [15, 'quarterly'],
    [12, 'quarterly'], [9, 'quarterly'], [6, 'quarterly'], [7, 'monthly'], [5, 'monthly'], [3, 'monthly'], [2, 'monthly'],
  ])('%i months starts with %s', (months, expected) => {
    expect(suggestedFrequency(months)).toBe(expected)
  })

  it('always starts valid when the term allows at least two reviews', () => {
    for (let months = 2; months <= 120; months++) {
      expect(fieldsOf(callable({ term: { months }, schedule: { frequency: suggestedFrequency(months) } })), `${months} months`).toEqual([])
    }
  })
})

describe('validation of a schedule and an autocall', () => {
  it('accepts a monthly autocall over a year', () => {
    expect(validateProduct(callable())).toEqual([])
  })

  it('needs a schedule', () => {
    expect(fieldsOf(callable({ schedule: undefined }))).toEqual(['schedule'])
  })

  it('belongs to the redemption, so a bullet product has none', () => {
    expect(fieldsOf(callable({ redemption: { kind: 'bullet' } }))).toEqual([])
  })

  it('needs a term that holds whole periods', () => {
    expect(fieldsOf(callable({ term: { months: 10 }, schedule: { frequency: 'quarterly' } }))).toEqual(['schedule'])
  })

  it('needs at least two reviews, so it can be called before the last', () => {
    expect(fieldsOf(callable({ schedule: { frequency: 'annual' } }))).toEqual(['schedule'])
    expect(validateProduct(callable({ schedule: { frequency: 'semi-annual' } }))).toEqual([])
  })

  it.each([[0, false], [0.01, true], [2, true], [2.01, false], [-1, false], [Number.NaN, false]])('a trigger of %s is accepted: %s', (trigger, ok) => {
    expect(fieldsOf(callable({ redemption: autocall({ trigger }) }))).toEqual(ok ? [] : ['trigger'])
  })

  it.each([[0, true], [0.5, true], [-0.01, false], [Number.NaN, false]])('a call amount of %s is accepted: %s', (callAmount, ok) => {
    expect(fieldsOf(callable({ redemption: autocall({ callAmount }) }))).toEqual(ok ? [] : ['callAmount'])
  })

  it.each([[0, true], [-0.05, true], [0.05, true], [Number.NaN, false], [Number.POSITIVE_INFINITY, false]])('a trigger step of %s is accepted: %s', (triggerStep, ok) => {
    expect(fieldsOf(callable({ redemption: autocall({ triggerStep }) }))).toEqual(ok ? [] : ['triggerStep'])
  })

  it.each([[1, true], [5, true], [11, true], [12, false], [0, false], [-1, false], [1.5, false], [Number.NaN, false]])('a first review in month %s is accepted: %s', (firstReviewMonth, ok) => {
    // Twelve monthly periods: the last review that can call is in month 11, unless the final review calls too.
    expect(fieldsOf(callable({ redemption: autocall({ firstReviewMonth }) }))).toEqual(ok ? [] : ['firstReviewMonth'])
  })

  it('puts the first review a whole number of periods in', () => {
    const quarterly = (firstReviewMonth: number) => callable({ term: { months: 24 }, schedule: { frequency: 'quarterly' }, redemption: autocall({ firstReviewMonth }) })
    expect(validateProduct(quarterly(12))).toEqual([])
    expect(fieldsOf(quarterly(10))).toEqual(['firstReviewMonth'])
    expect(fieldsOf(quarterly(1))).toEqual(['firstReviewMonth'])
  })

  it('leaves the last review to call when the final review is a call too', () => {
    expect(validateProduct(callable({ redemption: autocall({ firstReviewMonth: 12, callOnFinalReview: true }) }))).toEqual([])
    expect(fieldsOf(callable({ redemption: autocall({ firstReviewMonth: 13, callOnFinalReview: true }) }))).toEqual(['firstReviewMonth'])
  })

  it('checks the trigger from the first review to the last that can call, and counts the step from the first review', () => {
    // From month 6, the last review that can call is the 6th, in month 11. From 100% by +20% a review it is 200% there.
    expect(validateProduct(callable({ redemption: autocall({ triggerStep: 0.2, firstReviewMonth: 6 }) }))).toEqual([])
    expect(fieldsOf(callable({ redemption: autocall({ triggerStep: 0.21, firstReviewMonth: 6 }) }))).toEqual(['triggerStep'])
    // A step down of 20% a review reaches zero on the 6th review.
    expect(fieldsOf(callable({ redemption: autocall({ triggerStep: -0.2, firstReviewMonth: 6 }) }))).toEqual(['triggerStep'])
  })

  it('needs the trigger to stay above zero on every review that is tested', () => {
    // Twelve reviews: the last one tested is 11 unless the final review calls too.
    expect(validateProduct(callable({ redemption: autocall({ triggerStep: -0.09 }) }))).toEqual([])
    expect(fieldsOf(callable({ redemption: autocall({ triggerStep: -0.1 }) }))).toEqual(['triggerStep'])
    expect(validateProduct(callable({ redemption: autocall({ triggerStep: -0.09, callOnFinalReview: true }) }))).toEqual([])
    expect(fieldsOf(callable({ redemption: autocall({ triggerStep: -0.1, callOnFinalReview: true }) }))).toEqual(['triggerStep'])
  })

  it('needs the trigger to stay at most 200% on every review that is tested', () => {
    // From 100% by 10% a review, review 11 is 200% and review 12 is 210%.
    expect(validateProduct(callable({ redemption: autocall({ triggerStep: 0.1 }) }))).toEqual([])
    expect(fieldsOf(callable({ redemption: autocall({ triggerStep: 0.11 }) }))).toEqual(['triggerStep'])
    expect(fieldsOf(callable({ redemption: autocall({ triggerStep: 0.1, callOnFinalReview: true }) }))).toEqual(['triggerStep'])
  })

  it('can be combined with lookback, on the assumption that the lookback period ends before the first review', () => {
    const lookback = { ...startingProduct.underlier, determination: { initial: { kind: 'lookback', observationCount: 3 }, final: { kind: 'final-date' } } } as Product['underlier']
    expect(fieldsOf(callable({ underlier: lookback }))).toEqual([])
  })

  it('reads the trigger as a share of the lookback level', () => {
    const lookback = { ...startingProduct.underlier, determination: { initial: { kind: 'lookback', observationCount: 3 }, final: { kind: 'final-date' } } } as Product['underlier']
    // A lookback level of 92: a level of 93 on review 1 is at or above the 100% trigger, measured from it.
    const outcome = redemptionOutcome(callable({ underlier: lookback }), [93, ...flat(10)], { initial: 92, final: 100 })
    expect(outcome.calledAtReview).toBe(1)
    expect(outcome.tests[0].triggerLevel).toBe(92)
  })

  it('can be combined with a downside barrier observed on every close, but not with an upside one', () => {
    const down: Product['payoff'] = { participations: [{ direction: 'downside', barrier: { level: 0.7, observation: 'daily-close' }, rate: 1 }] }
    const up: Product['payoff'] = { participations: [{ direction: 'upside', barrier: { level: 1.3, observation: 'daily-close' }, rate: 1 }] }
    expect(fieldsOf(callable({ payoff: down }))).toEqual([])
    expect(fieldsOf(callable({ payoff: up }))).toEqual(['schedule'])
  })

  it('allows a barrier read on the final date', () => {
    const payoff: Product['payoff'] = { participations: [{ direction: 'downside', barrier: { level: 0.7, observation: 'final' }, rate: 1 }] }
    expect(validateProduct(callable({ payoff }))).toEqual([])
  })

  it('is allowed on a deposit, which still repays principal in full', () => {
    const deposit = callable({ wrapper: 'deposit', payoff: { participations: [{ direction: 'upside', rate: 1 }] } })
    expect(validateProduct(deposit)).toEqual([])
    expect(redemptionOutcome(deposit, flat(11), { initial: 100, final: 70 }).payment).toBe(1000)
  })
})

describe('how an autocall ends', () => {
  it('is called on the first review at or above the trigger, and pays principal plus the call amount', () => {
    const outcome = redemptionOutcome(callable(), [95, 100, 120, ...flat(8)], levels)
    expect(outcome.calledAtReview).toBe(2)
    expect(outcome.payment).toBe(1080)
    expect(outcome.months).toBe(2)
    expect(outcome.tests.map(({ review, called }) => [review, called])).toEqual([[1, false], [2, true]])
  })

  it('is called on the first review when it is at the trigger', () => {
    expect(redemptionOutcome(callable(), [100, ...flat(10)], levels).calledAtReview).toBe(1)
  })

  it('is not called just below the trigger', () => {
    expect(redemptionOutcome(callable(), flat(11, 99.99), levels).calledAtReview).toBeUndefined()
  })

  it('reads the trigger as a share of the initial level', () => {
    const outcome = redemptionOutcome(callable({ redemption: autocall({ trigger: 0.8 }) }), [79, 80, ...flat(9)], levels)
    expect(outcome.calledAtReview).toBe(2)
    expect(outcome.tests[0].triggerLevel).toBe(80)
  })

  it('counts the months of a quarterly schedule from the review it was called on', () => {
    const outcome = redemptionOutcome(callable({ term: { months: 36 }, schedule: { frequency: 'quarterly' } }), [90, 90, 105, ...flat(8)], levels)
    expect(outcome.reviews).toBe(12)
    expect(outcome.calledAtReview).toBe(3)
    expect(outcome.months).toBe(9)
  })

  it('does not test the last review for a call: it pays the payoff at the end of the term', () => {
    const note = callable({ payoff: { participations: [{ direction: 'downside', rate: 1 }] } })
    // Every review before the last is below the trigger, and the final level is above it: nothing calls, and the final level is read
    // by the payoff, which pays principal on a rise when there is no upside participation.
    const outcome = redemptionOutcome(note, flat(11), { initial: 100, final: 130 })
    expect(outcome.calledAtReview).toBeUndefined()
    expect(outcome.payment).toBe(1000)
    expect(outcome.months).toBe(12)
  })

  it('pays the payoff on the final level when it is never called', () => {
    const note = callable({ payoff: { participations: [{ direction: 'downside', rate: 1 }] } })
    const outcome = redemptionOutcome(note, flat(11), { initial: 100, final: 60 })
    expect(outcome.payment).toBe(600)
    expect(outcome.maturity?.payment).toBe(600)
  })

  it('keeps what the payoff would pay at maturity even when the product was called', () => {
    const note = callable({ payoff: { participations: [{ direction: 'upside', rate: 1.5 }] } })
    const outcome = redemptionOutcome(note, [110, ...flat(10)], { initial: 100, final: 140 })
    expect(outcome.payment).toBe(1080)
    expect(outcome.maturity?.payment).toBeCloseTo(1600, 9)
  })

  it('pays principal only on a call with a call amount of zero', () => {
    expect(redemptionOutcome(callable({ redemption: autocall({ callAmount: 0 }) }), [100, ...flat(10)], levels).payment).toBe(1000)
  })

  it('a bullet product has one review and no tests', () => {
    const outcome = redemptionOutcome(startingProduct, [], levels)
    expect(outcome).toMatchObject({ reviews: 1, tests: [], months: 36, payment: 1000 })
  })

  it('rejects the wrong number of review levels', () => {
    expect(() => redemptionOutcome(callable(), flat(10), levels)).toThrow(/11 reviews/)
    expect(() => redemptionOutcome(startingProduct, [100], levels)).toThrow()
  })

  it('rejects a negative or missing review level', () => {
    expect(() => redemptionOutcome(callable(), [-1, ...flat(10)], levels)).toThrow()
    expect(() => redemptionOutcome(callable(), [Number.NaN, ...flat(10)], levels)).toThrow()
  })

  it('rejects an invalid product', () => {
    expect(() => redemptionOutcome(callable({ schedule: undefined }), flat(11), levels)).toThrow(/review schedule/)
  })
})

// Synthetic: three years reviewed every six months. The trigger starts at 100% and steps down 5% a review to 75% on the last, which is
// also a call. A call pays 10% for each year the product has lasted, so 5% after six months and 30% after three years. A fall of more
// than half at the end pays the loss.
describe('a trigger that steps down, a call amount for each year, and a call on the final review', () => {
  const stepped = callable({
    term: { months: 36 },
    schedule: { frequency: 'semi-annual' },
    redemption: autocall({ trigger: 1, triggerStep: -0.05, callAmount: 0.1, callAmountBasis: 'per-year', callOnFinalReview: true }),
    payoff: { participations: [{ direction: 'downside', barrier: { level: 0.5, observation: 'final' }, rate: 1 }] },
  })
  const never = [90, 85, 80, 70, 60]

  it('is valid', () => {
    expect(validateProduct(stepped)).toEqual([])
  })

  it('moves the trigger level by the step on each review', () => {
    const outcome = redemptionOutcome(stepped, never, { initial: 100, final: 60 })
    expect(outcome.tests.map(({ triggerLevel }) => triggerLevel)).toEqual([100, 95, 90, 85, 80, 75])
  })

  it('raises the trigger on each review when the step is positive, so a level that called on review 1 may not call later', () => {
    const rising = callable({ redemption: autocall({ trigger: 1, triggerStep: 0.05 }) })
    expect(redemptionOutcome(rising, flat(11), levels).tests.map(({ triggerLevel }) => triggerLevel).slice(0, 4)).toEqual([100, 105, 110, 115])
    // 104 is below review 2's trigger of 105, and 105 is at it.
    expect(redemptionOutcome(rising, [90, 104, ...flat(9)], levels).calledAtReview).toBeUndefined()
    expect(redemptionOutcome(rising, [90, 105, ...flat(9)], levels).calledAtReview).toBe(2)
  })

  it.each([[1, 100, 0.05, 6], [2, 95, 0.1, 12], [3, 90, 0.15, 18], [4, 85, 0.2, 24], [5, 80, 0.25, 30]])('is called on review %i at %s, paying %s above principal after %i months', (review, level, extra, months) => {
    const reviews = [...never.map((value) => value - 40).slice(0, review - 1), level, ...never.slice(review)].slice(0, 5)
    const outcome = redemptionOutcome(stepped, reviews, { initial: 100, final: 60 })
    expect(outcome.calledAtReview).toBe(review)
    expect(outcome.months).toBe(months)
    expect(outcome.payment).toBeCloseTo(1000 * (1 + extra), 9)
  })

  it('is not called when a review is just below its own lowered trigger', () => {
    expect(redemptionOutcome(stepped, [99.99, 94.99, 89.99, 84.99, 79.99], { initial: 100, final: 60 }).calledAtReview).toBeUndefined()
  })

  it('tests the final level on the last review, and pays the call price in place of the payoff', () => {
    const outcome = redemptionOutcome(stepped, never, { initial: 100, final: 75 })
    expect(outcome.calledAtReview).toBe(6)
    expect(outcome.months).toBe(36)
    expect(outcome.payment).toBeCloseTo(1300, 9)
    // The payoff alone would have paid principal here, as the level is above the barrier.
    expect(outcome.maturity?.payment).toBe(1000)
  })

  it('pays the payoff when the final level is below the final trigger', () => {
    const outcome = redemptionOutcome(stepped, never, { initial: 100, final: 74 })
    expect(outcome.calledAtReview).toBeUndefined()
    expect(outcome.payment).toBe(1000)
    expect(outcome.tests).toHaveLength(6)
  })

  it('pays the payoff on a fall past the barrier', () => {
    expect(redemptionOutcome(stepped, never, { initial: 100, final: 40 }).payment).toBe(400)
  })

  it('does not test the final review when it is not a call', () => {
    const note = callable({ ...stepped, redemption: autocall({ schedule: { frequency: 'semi-annual' }, trigger: 1, triggerStep: -0.05, callAmount: 0.1, callAmountBasis: 'per-year' }) })
    const outcome = redemptionOutcome(note, never, { initial: 100, final: 100 })
    expect(outcome.calledAtReview).toBeUndefined()
    expect(outcome.tests).toHaveLength(5)
  })

  it('pays the same call amount on every review when the basis is flat', () => {
    const flatNote = callable({ ...stepped, redemption: autocall({ schedule: { frequency: 'semi-annual' }, callAmount: 0.1, callAmountBasis: 'flat' }) })
    expect(redemptionOutcome(flatNote, [100, ...never.slice(1)], levels).payment).toBe(1100)
    expect(redemptionOutcome(flatNote, [90, 90, 90, 90, 100], levels).payment).toBe(1100)
  })
})

// A final review that is the only call: upside participation, a trigger above the initial level, and the call amount as what the note
// pays at and above it. Against the final level, that is a shark fin.
describe('a final review that calls, as the payment at the end of the term', () => {
  const fin = callable({
    redemption: autocall({ trigger: 1.2, callAmount: 0.1, callOnFinalReview: true }),
    payoff: { participations: [{ direction: 'upside', rate: 1 }] },
  })

  it('has a final call level at the trigger of the last review', () => {
    expect(finalCallLevel(fin, 100)).toBe(120)
    expect(finalCallLevel(callable({ redemption: autocall({ trigger: 1, triggerStep: -0.05, callOnFinalReview: true }) }), 100)).toBeCloseTo(45, 9)
  })

  it('has none unless the final review is a call', () => {
    expect(finalCallLevel(callable(), 100)).toBeUndefined()
    expect(finalCallLevel(startingProduct, 100)).toBeUndefined()
  })

  it.each([[80, 1000], [100, 1000], [110, 1100], [119.99, 1199.9], [120, 1100], [150, 1100], [200, 1100]])('pays %s at a final level of %s', (final, payment) => {
    expect(paymentAtEnd(fin, { initial: 100, final })).toBeCloseTo(payment, 6)
  })

  it('pays the maturity payment when the final review is not a call', () => {
    const plain = callable({ payoff: { participations: [{ direction: 'upside', rate: 1 }] } })
    for (const final of [60, 100, 130, 180]) expect(paymentAtEnd(plain, { initial: 100, final })).toBe(redemptionOutcome(plain, flat(11), { initial: 100, final }).maturity?.payment)
  })

  it('uses the call amount for the whole term when it accrues for each year', () => {
    const perYear = callable({ term: { months: 24 }, schedule: { frequency: 'semi-annual' }, redemption: autocall({ trigger: 1.2, callAmount: 0.1, callAmountBasis: 'per-year', callOnFinalReview: true }), payoff: { participations: [{ direction: 'upside', rate: 1 }] } })
    expect(paymentAtEnd(perYear, { initial: 100, final: 130 })).toBeCloseTo(1200, 9)
  })
})

// A first review later than one period in: the months before it are a non-call period with no review in it. Monthly reviews from
// month 6 of 12, as the public note read for the chapter can be called, without its coupons.
describe('a first review later than one period in', () => {
  const note = callable({ redemption: autocall({ firstReviewMonth: 6 }), payoff: { participations: [{ direction: 'downside', rate: 1 }] } })

  it('has reviews from that month to the end of the term, numbered from 1', () => {
    expect(callReviewCount(note)).toBe(7)
    expect(reviewDates(note).map(({ month, call }) => [month, call])).toEqual([[6, 1], [7, 2], [8, 3], [9, 4], [10, 5], [11, 6], [12, 7]])
    // A level on each review before the last: months 6 to 11.
    expect(() => redemptionOutcome(note, flat(11), levels)).toThrow(/6 reviews/)
  })

  it('calls on the first review when it is at the trigger', () => {
    const outcome = redemptionOutcome(note, [100, ...flat(5)], levels)
    expect(outcome.calledAtReview).toBe(1)
    expect(outcome.months).toBe(6)
    expect(outcome.payment).toBe(1080)
  })

  it('is the same as no first review month when it is one period in', () => {
    const early = [100, ...flat(10)]
    expect(redemptionOutcome(callable({ redemption: autocall({ firstReviewMonth: 1 }) }), early, levels)).toEqual(redemptionOutcome(callable(), early, levels))
  })

  it('can leave the final review as the only call', () => {
    const only = callable({ redemption: autocall({ firstReviewMonth: 12, callOnFinalReview: true }), payoff: { participations: [{ direction: 'downside', rate: 1 }] } })
    const outcome = redemptionOutcome(only, [], { initial: 100, final: 100 })
    expect(outcome.calledAtReview).toBe(1)
    expect(outcome.tests).toHaveLength(1)
  })

  it('moves the trigger from the first review', () => {
    const stepped = callable({ redemption: autocall({ trigger: 0.9, triggerStep: -0.05, firstReviewMonth: 3 }) })
    const outcome = redemptionOutcome(stepped, [89, 86, ...flat(7)], levels)
    expect(outcome.tests.map(({ month, triggerLevel }) => [month, triggerLevel])).toEqual([[3, 90], [4, 85]])
    expect(outcome.calledAtReview).toBe(2)
    expect(outcome.months).toBe(4)
  })

  it('pays a call amount for each year from the start of the term, not from the first review', () => {
    // Synthetic: ten years, quarterly from month 12, 17% a year, called at or above the initial level, including on the last review.
    const long = callable({ term: { months: 120 }, redemption: autocall({ schedule: { frequency: 'quarterly' }, firstReviewMonth: 12, callAmount: 0.17, callAmountBasis: 'per-year', callOnFinalReview: true }) })
    expect(callReviewCount(long)).toBe(37)
    const calledOn = (review: number) => redemptionOutcome(long, Array.from({ length: 36 }, (_, index) => (index + 1 === review ? 100 : 90)), levels)
    expect(calledOn(1)).toMatchObject({ calledAtReview: 1, months: 12 })
    expect(calledOn(1).payment).toBeCloseTo(1170, 9)
    expect(calledOn(36)).toMatchObject({ calledAtReview: 36, months: 117 })
    expect(calledOn(36).payment).toBeCloseTo(2657.5, 9)
  })
})

describe('the mechanisms of an early redemption', () => {
  const withMechanisms = (mechanisms: EarlyMechanism[]): Product => ({ ...startingProduct, term: { months: 12 }, redemption: { kind: 'early-redemption', mechanisms } })
  const issuer: IssuerCall = { kind: 'issuer-call', schedule: { frequency: 'monthly' }, callAmount: 0 }

  it('needs at least one', () => {
    expect(fieldsOf(withMechanisms([]))).toEqual(['mechanisms'])
  })

  it('allows each kind once', () => {
    expect(fieldsOf(withMechanisms([issuer, issuer]))).toEqual(['mechanisms'])
  })
})

// Each keeps its own rule and schedule, and the earlier of the two ends the product: docs/early-redemption-rights.md.
describe('an autocall and an issuer call on one product', () => {
  const quarterly: Autocall = { kind: 'autocall', schedule: { frequency: 'quarterly' }, trigger: 1, callAmount: 0.08 }
  const semiAnnual: IssuerCall = { kind: 'issuer-call', schedule: { frequency: 'semi-annual' }, callAmount: 0.02 }
  const both = (overrides: Partial<Product> = {}, mechanisms: EarlyMechanism[] = [quarterly, semiAnnual]): Product => ({ ...startingProduct, term: { months: 12 }, redemption: { kind: 'early-redemption', mechanisms }, ...overrides })
  const outcomeOf = (reviewLevels: number[], issuerCallsOnReview?: number, product = both()) => redemptionOutcome(product, reviewLevels, levels, { issuerCallsOnReview })

  it('is valid, in either order', () => {
    expect(fieldsOf(both())).toEqual([])
    expect(fieldsOf(both({}, [semiAnnual, quarterly]))).toEqual([])
  })

  it('tells apart the same term of each mechanism in an issue', () => {
    const issues = productIssues(both({}, [quarterly, { ...semiAnnual, callAmount: -1 }]))
    expect(issues).toMatchObject([{ field: 'callAmount', mechanism: 'issuer-call' }])
  })

  it('runs to maturity when neither ends it', () => {
    expect(outcomeOf([90, 90, 90])).toMatchObject({ calledAtReview: undefined, endedBy: undefined, months: 12 })
  })

  it('ends on the autocall when the issuer does not call', () => {
    expect(outcomeOf([90, 105, 90])).toMatchObject({ calledAtReview: 2, endedBy: 'autocall', months: 6, payment: 1080, issuerCallNotReached: undefined })
  })

  it('ends on the issuer’s call when it is earlier, with the issuer’s call amount and no level read after it', () => {
    const outcome = outcomeOf([90, 90, 105], 1)
    expect(outcome).toMatchObject({ calledAtReview: 1, endedBy: 'issuer-call', months: 6, payment: 1020 })
    expect(outcome.tests.map(({ month }) => month)).toEqual([3])
  })

  it('ends on the autocall when it is earlier than the issuer’s choice, which is recorded as not reached', () => {
    expect(outcomeOf([105, 90, 90], 1)).toMatchObject({ calledAtReview: 1, endedBy: 'autocall', months: 3, payment: 1080, issuerCallNotReached: 1 })
  })

  it('gives the issuer’s call precedence on a date on both schedules, even at or above the trigger', () => {
    const outcome = outcomeOf([90, 120, 90], 1)
    expect(outcome).toMatchObject({ endedBy: 'issuer-call', months: 6, payment: 1020 })
    expect(outcome.tests.map(({ month }) => month)).toEqual([3])
  })

  it('counts the issuer’s reviews on its own schedule', () => {
    expect(() => outcomeOf([90, 90, 90], 2)).toThrow('The issuer can call on reviews 1 to 1.')
  })

  it('keeps the first month of each mechanism its own', () => {
    const later = both({}, [{ ...quarterly, firstReviewMonth: 9 }, semiAnnual])
    expect(reviewDates(later).map(({ month }) => month)).toEqual([9, 12])
    expect(outcomeOf([105], 1, later)).toMatchObject({ endedBy: 'issuer-call', months: 6 })
  })

  it('pays a coupon up to the date the earlier mechanism ends it', () => {
    const coupon = { schedule: { frequency: 'quarterly' as const }, rate: 0.12 }
    const outcome = outcomeOf([90, 90, 90], 1, both({ coupon }))
    expect(outcome.coupons.map(({ month }) => month)).toEqual([3, 6])
    expect(outcome.payment).toBeCloseTo(1020 + 30, 9)
  })
})

describe('the autocall and issuer call example in the book', () => {
  const note: Product = {
    ...startingProduct,
    term: { months: 12 },
    redemption: { kind: 'early-redemption', mechanisms: [
      { kind: 'autocall', schedule: { frequency: 'quarterly' }, trigger: 1, callAmount: 0.08 },
      { kind: 'issuer-call', schedule: { frequency: 'semi-annual' }, callAmount: 0.02 },
    ] },
    payoff: { participations: [{ direction: 'downside', rate: 1 }] },
  }

  it.each<[string, number[], number | undefined, number, number, number]>([
    ['the autocall comes first', [105, 90, 90], 1, 100, 3, 1080],
    ['the issuer calls in month 6', [90, 90, 90], 1, 100, 6, 1020],
    ['both fall on month 6', [90, 120, 90], 1, 100, 6, 1020],
    ['the autocall in month 9', [90, 90, 105], undefined, 100, 9, 1080],
    ['neither ends it', [90, 90, 90], undefined, 70, 12, 700],
  ])('%s', (_, reviewLevels, issuerCallsOnReview, final, months, payment) => {
    expect(redemptionOutcome(note, reviewLevels, { initial: 100, final }, { issuerCallsOnReview })).toMatchObject({ months, payment })
  })
})

// An issuer call: the issuer may redeem on a review that can call, whatever the level. Whether it does is a scenario input.
describe('an issuer call', () => {
  const issuerCall = (terms: Partial<IssuerCall> = {}, overrides: Overrides = {}): Product =>
    callable({ redemption: { kind: 'issuer-call', callAmount: 0.02, ...terms }, payoff: { participations: [{ direction: 'downside', rate: 1 }] }, ...overrides })

  it('is valid with a schedule, and needs one', () => {
    expect(validateProduct(issuerCall())).toEqual([])
    expect(fieldsOf(issuerCall({}, { schedule: undefined }))).toEqual(['schedule'])
  })

  it('needs a term that holds whole periods and at least two reviews', () => {
    expect(fieldsOf(issuerCall({}, { term: { months: 10 }, schedule: { frequency: 'quarterly' } }))).toEqual(['schedule'])
    expect(fieldsOf(issuerCall({}, { schedule: { frequency: 'annual' } }))).toEqual(['schedule'])
  })

  it.each([[1, true], [6, true], [11, true], [12, false], [0, false], [1.5, false]])('a first review in month %s is accepted: %s', (firstReviewMonth, ok) => {
    // Twelve monthly periods: the issuer can call before the last, so in month 11 at the latest.
    expect(fieldsOf(issuerCall({ firstReviewMonth }))).toEqual(ok ? [] : ['firstReviewMonth'])
  })

  it.each([[0, true], [0.05, true], [-0.01, false], [Number.NaN, false]])('a call amount of %s is accepted: %s', (callAmount, ok) => {
    expect(fieldsOf(issuerCall({ callAmount }))).toEqual(ok ? [] : ['callAmount'])
  })

  it('cannot be combined with a barrier observed on every close, but can with lookback, which reads no review', () => {
    const daily: Product['payoff'] = { participations: [{ direction: 'downside', barrier: { level: 0.7, observation: 'daily-close' }, rate: 1 }] }
    expect(fieldsOf(issuerCall({}, { payoff: daily }))).toEqual(['schedule'])
    const lookback = { ...startingProduct.underlier, determination: { initial: { kind: 'lookback', observationCount: 3 }, final: { kind: 'final-date' } } } as Product['underlier']
    expect(validateProduct(issuerCall({}, { underlier: lookback }))).toEqual([])
  })

  it('runs to maturity when the issuer does not call, and pays the payoff', () => {
    const outcome = redemptionOutcome(issuerCall(), [], { initial: 100, final: 70 })
    expect(outcome.calledAtReview).toBeUndefined()
    expect(outcome.months).toBe(12)
    expect(outcome.payment).toBe(700)
    expect(outcome.tests).toEqual([])
  })

  it('pays principal plus the call amount on the review the issuer calls, whatever the level', () => {
    const outcome = redemptionOutcome(issuerCall(), [], { initial: 100, final: 70 }, { issuerCallsOnReview: 5 })
    expect(outcome.calledAtReview).toBe(5)
    expect(outcome.months).toBe(5)
    expect(outcome.payment).toBe(1020)
    // What the payoff would have paid at maturity is kept, as for an autocall.
    expect(outcome.maturity?.payment).toBe(700)
  })

  it('pays principal only on a call with no call amount', () => {
    expect(redemptionOutcome(issuerCall({ callAmount: 0 }), [], levels, { issuerCallsOnReview: 3 }).payment).toBe(1000)
  })

  it('pays a call amount for each year elapsed when it accrues', () => {
    const accruing = issuerCall({ callAmount: 0.1, callAmountBasis: 'per-year' })
    expect(redemptionOutcome(accruing, [], levels, { issuerCallsOnReview: 6 }).payment).toBeCloseTo(1050, 9)
    expect(redemptionOutcome(accruing, [], levels, { issuerCallsOnReview: 11 }).payment).toBeCloseTo(1000 * (1 + (0.1 * 11) / 12), 9)
  })

  it('is called from its first review, in its month, and not on the last review', () => {
    const delayed = issuerCall({ firstReviewMonth: 6 })
    expect(redemptionOutcome(delayed, [], levels, { issuerCallsOnReview: 1 })).toMatchObject({ calledAtReview: 1, months: 6 })
    expect(redemptionOutcome(delayed, [], levels, { issuerCallsOnReview: 6 })).toMatchObject({ calledAtReview: 6, months: 11 })
    expect(() => redemptionOutcome(delayed, [], levels, { issuerCallsOnReview: 7 })).toThrow(/reviews 1 to 6/)
  })

  it('reads no review levels, and only an issuer call takes the issuer\'s choice', () => {
    expect(() => redemptionOutcome(issuerCall(), flat(11), levels)).toThrow(/no review levels/)
    expect(() => redemptionOutcome(callable(), flat(11), levels, { issuerCallsOnReview: 3 })).toThrow(/issuer call/)
    expect(() => redemptionOutcome(startingProduct, [], levels, { issuerCallsOnReview: 3 })).toThrow()
  })

  it('draws the same payment at the end of the term as the payoff does', () => {
    for (const final of [40, 100, 130]) expect(paymentAtEnd(issuerCall(), { initial: 100, final })).toBe(redemptionOutcome(issuerCall(), [], { initial: 100, final }).maturity?.payment)
  })

  it('has no final-review call level', () => {
    expect(finalCallLevel(issuerCall(), 100)).toBeUndefined()
  })
})

describe('the issuer call example in the book', () => {
  const note = callable({ redemption: { kind: 'issuer-call', firstReviewMonth: 3, callAmount: 0.02 }, payoff: { participations: [{ direction: 'downside', rate: 1 }] } })

  it.each<[string, number | undefined, number, number, number]>([
    ['does not call, ends at 110', undefined, 110, 12, 1000],
    ['does not call, ends at 70', undefined, 70, 12, 700],
    ['calls on review 3, in month 5, level 70', 3, 70, 5, 1020],
  ])('%s', (_, review, final, months, payment) => {
    const outcome = redemptionOutcome(note, [], { initial: 100, final }, { issuerCallsOnReview: review })
    expect(outcome.months).toBe(months)
    expect(outcome.payment).toBeCloseTo(payment, 9)
  })

  it('can be called on reviews 1 to 9, in months 3 to 11', () => {
    expect(() => redemptionOutcome(note, [], levels, { issuerCallsOnReview: 10 })).toThrow(/reviews 1 to 9/)
    expect(redemptionOutcome(note, [], levels, { issuerCallsOnReview: 1 }).months).toBe(3)
    expect(redemptionOutcome(note, [], levels, { issuerCallsOnReview: 9 }).months).toBe(11)
  })

  it('annualises a call after 5 months at 2% to 4.87% a year', () => {
    expect(annualisedReturn(1020, 1000, 5)).toBeCloseTo(0.0487, 4)
  })
})

describe('a worst-of basket as the underlier of an autocall', () => {
  const worstOf: BasketUnderlier = {
    kind: 'basket',
    components: [{ asset: { kind: 'equity-index', name: 'Index A' } }, { asset: { kind: 'equity-index', name: 'Index B' } }],
    determination: {
      initial: { kind: 'given', levels: [{ asset: 'Index A', level: 200 }, { asset: 'Index B', level: 50 }] },
      final: { kind: 'final-date' },
      basketReturn: { kind: 'worst-of' },
    },
  }

  it('reads the lowest return of the assets, so one asset below the trigger holds the call back', () => {
    // A is +20% and B is −10%: the basket level is that of the worse asset, 90.
    expect(basketLevelFrom(worstOf, [240, 45])).toBeCloseTo(90, 9)
    // Both at or above their initial levels: 100.
    expect(basketLevelFrom(worstOf, [200, 50])).toBeCloseTo(100, 9)
  })

  it('is called on the first review where every asset is at or above the trigger', () => {
    const note = callable({ underlier: worstOf })
    const reviews = [basketLevelFrom(worstOf, [240, 45]), basketLevelFrom(worstOf, [210, 55]), ...flat(9)]
    const outcome = redemptionOutcome(note, reviews, { initial: 100, final: 100 })
    expect(outcome.calledAtReview).toBe(2)
  })

  it('rejects a level count that does not match the assets', () => {
    expect(() => basketLevelFrom(worstOf, [240])).toThrow()
  })
})

// The worked example of the book chapter on reviews and early redemption.
describe('the first review example in the book', () => {
  const note = callable({ redemption: autocall({ firstReviewMonth: 6 }), payoff: { participations: [{ direction: 'downside', rate: 1 }] } })

  it.each<[string, number[], number, number | undefined, number, number]>([
    ['below 100 on every review, ends at 110', flat(6, 99), 110, undefined, 12, 1000],
    ['100 on the first review, in month 6', [100, ...flat(5, 99)], 110, 1, 6, 1080],
    ['100 on the third review, in month 8', [99, 99, 100, ...flat(3, 99)], 110, 3, 8, 1080],
  ])('%s', (_, reviews, final, calledAt, months, payment) => {
    const outcome = redemptionOutcome(note, reviews, { initial: 100, final })
    expect(outcome.calledAtReview).toBe(calledAt)
    expect(outcome.months).toBe(months)
    expect(outcome.payment).toBeCloseTo(payment, 9)
  })
})

describe('the second book example', () => {
  const note = callable({
    term: { months: 36 },
    schedule: { frequency: 'semi-annual' },
    redemption: autocall({ trigger: 1, triggerStep: -0.05, callAmount: 0.1, callAmountBasis: 'per-year', callOnFinalReview: true }),
    payoff: { participations: [{ direction: 'downside', barrier: { level: 0.5, observation: 'final' }, rate: 1 }] },
  })

  it.each<[string, number[], number, number | undefined, number, number]>([
    ['called on review 1', [100, 90, 85, 80, 75], 100, 1, 6, 1050],
    ['called on review 3', [95, 89, 90, 80, 75], 100, 3, 18, 1150],
    ['called on review 6', [95, 90, 85, 79, 75], 75, 6, 36, 1300],
    ['not called, final level 70', [95, 90, 85, 79, 75], 70, undefined, 36, 1000],
    ['not called, final level 40', [95, 90, 85, 79, 75], 40, undefined, 36, 400],
  ])('%s', (_, reviews, final, calledAt, months, payment) => {
    const outcome = redemptionOutcome(note, reviews, { initial: 100, final })
    expect(outcome.calledAtReview).toBe(calledAt)
    expect(outcome.months).toBe(months)
    expect(outcome.payment).toBeCloseTo(payment, 9)
  })
})

describe('the book example', () => {
  const note = callable({ payoff: { participations: [{ direction: 'downside', rate: 1 }] } })

  it('annualises a call over the months it lasted', () => {
    expect(annualisedReturn(1080, 1000, 7)).toBeCloseTo(0.141, 3)
    expect(annualisedReturn(1080, 1000, 1)).toBeCloseTo(1.518, 3)
  })
  const below = flat(11, 99)

  it.each<[string, number[], number, number | undefined, number, number]>([
    ['called on review 1', [100, ...flat(10)], 100, 1, 1, 1080],
    ['called on review 7', [99, 99, 99, 99, 99, 99, 102, ...flat(4)], 100, 7, 7, 1080],
    ['never called, ends at 110', below, 110, undefined, 12, 1000],
    ['never called, ends at 70', below, 70, undefined, 12, 700],
  ])('%s', (_, reviews, final, calledAt, months, payment) => {
    const outcome = redemptionOutcome(note, reviews, { initial: 100, final })
    expect(outcome.calledAtReview).toBe(calledAt)
    expect(outcome.months).toBe(months)
    expect(outcome.payment).toBeCloseTo(payment, 9)
  })
})

// docs/autocall-observation-schedule.md: an autocall reviewed on stated months, after which the end of the term is the final review.
describe('an autocall on stated months', () => {
  const stated = (months: number[], terms: Partial<Autocall> = {}, term = 36) =>
    callable({ term: { months: term }, schedule: { months }, redemption: autocall({ callAmount: 0.14, ...terms }) })

  it('reviews on the listed months, then on the final review at the end of the term', () => {
    const note = stated([12])
    expect(validateProduct(note)).toEqual([])
    expect(reviewDates(note)).toEqual([{ month: 12, call: 1 }, { month: 36, call: 2 }])
    expect(callReviewCount(note)).toBe(2)
  })

  it('calls on the one stated month at or above the trigger', () => {
    const outcome = redemptionOutcome(stated([12]), [100], { initial: 100, final: 60 })
    expect(outcome).toMatchObject({ calledAtReview: 1, endedBy: 'autocall', months: 12 })
    expect(outcome.payment).toBeCloseTo(1140, 9)
  })

  it('runs to maturity when the stated month is below the trigger, with no review in month 24', () => {
    const outcome = redemptionOutcome(stated([12]), [95], { initial: 100, final: 120 })
    expect(outcome).toMatchObject({ calledAtReview: undefined, months: 36, payment: 1000 })
    expect(outcome.tests.map(({ month }) => month)).toEqual([12])
    // An annual schedule from month 12 has a review in month 24 as well, which calls the same path there.
    const annual = callable({ term: { months: 36 }, schedule: { frequency: 'annual' }, redemption: autocall({ callAmount: 0.14, firstReviewMonth: 12 }) })
    const called = redemptionOutcome(annual, [95, 120], { initial: 100, final: 120 })
    expect(called).toMatchObject({ calledAtReview: 2, months: 24 })
    expect(called.payment).toBeCloseTo(1140, 9)
  })

  describe('an irregular schedule whose final review is a call too', () => {
    // Reviews 1 to 3 in months 6, 12 and 30, and the final review, review 4, in month 36.
    const note = stated([6, 12, 30], { trigger: 1, triggerStep: -0.05, callAmount: 0.1, callAmountBasis: 'per-year', callOnFinalReview: true })
    const notCalled = [80, 80, 80]

    it('steps the trigger once per review, additively, onto the final review', () => {
      const round = (value: number) => Math.round(value * 1e9) / 1e9
      expect(redemptionOutcome(note, [99, 94, 89], { initial: 100, final: 50 }).tests.map(({ month, triggerLevel, callAmount }) => [month, triggerLevel, round(callAmount)]))
        .toEqual([[6, 100, 0.05], [12, 95, 0.1], [30, 90, 0.25], [36, 85, 0.3]])
      expect(finalCallLevel(note, 100)).toBe(85)
    })

    it.each([[86, 1300], [85, 1300], [84, 1000]])('a final level of %i pays %i', (final, payment) => {
      const outcome = redemptionOutcome(note, notCalled, { initial: 100, final })
      expect(outcome.months).toBe(36)
      expect(outcome.payment).toBeCloseTo(payment, 9)
    })
  })

  it.each<[string, unknown, Partial<Autocall>?]>([
    ['no month', { months: [] }],
    ['months that fall', { months: [24, 12] }],
    ['a month twice', { months: [12, 12] }],
    ['month 0', { months: [0, 12] }],
    ['a month that is not whole', { months: [6.5, 12] }],
    ['the end of the term', { months: [12, 36] }],
    ['a month after the end of the term', { months: [40] }],
    ['a frequency as well', { frequency: 'annual', months: [12] }],
  ])('rejects %s', (_, schedule) => {
    expect(fieldsOf(callable({ term: { months: 36 }, schedule: schedule as CallSchedule, redemption: autocall() }))).toEqual(['schedule'])
  })

  it('rejects a first review month beside stated months', () => {
    expect(fieldsOf(stated([12], { firstReviewMonth: 6 }))).toEqual(['firstReviewMonth'])
  })

  it('accepts an irregular schedule, and a call on month 1', () => {
    expect(validateProduct(stated([6, 12, 30]))).toEqual([])
    expect(validateProduct(stated([1]))).toEqual([])
  })

  it('is not for a holder put', () => {
    const put: Product = { ...startingProduct, term: { months: 36 }, redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'holder-put', schedule: { months: [12] } as unknown as Schedule }] } }
    expect(validateProduct(put)).toContain('Only an autocall or an issuer call can be reviewed on stated months.')
  })

  it('keeps the trigger within its limits on every review, counted by review', () => {
    expect(fieldsOf(stated([6, 12, 30], { trigger: 0.1, triggerStep: -0.05 }))).toEqual(['triggerStep'])
    expect(fieldsOf(stated([6, 12, 30], { trigger: 0.15, triggerStep: -0.05 }))).toEqual([])
  })
})
