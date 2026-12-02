import { describe, expect, it } from 'vitest'
import { redemptionOutcome } from '../domain/autocall'
import { paymentBreakdown, type Product } from '../domain/note'
import { explainRedemption, pathScenarios, redemptionFormula, redemptionSteps, reviewTableRows } from './autocall'
import { sampleBySlug } from './examples'
import { summarize } from './summary'

// docs/autocall-observation-schedule.md: the GS Finance note on the Nasdaq-100, due 2029, with one call date and a 36-month term.
const note = sampleBySlug('autocallable-barrier-note-with-a-single-call')!.product
const text = (segments: Array<{ text: string }>) => segments.map(({ text }) => text).join('')

describe('the single-call autocall sample', () => {
  // The filing's return table if the securities are not called, at its 150% participation: ending level and payment per $1,000.
  it.each([[200, 2500], [175, 2125], [150, 1750], [125, 1375], [110, 1150], [100, 1000], [95, 1000], [92, 1000], [90, 1000], [75, 1000], [74.99, 749.9], [70, 700], [50, 500], [25, 250], [0, 0]])(
    'pays %s at maturity for an ending level of %s, as the filing’s table does', (final, payment) => {
      expect(paymentBreakdown(note, { initial: 100, final }).payment).toBeCloseTo(payment, 6)
    })

  // The filing's four worked examples: the level on the call date, the ending level, and what is paid.
  it.each<[string, number, number, number, number]>([
    ['Example 1: called on the call date', 125, 100, 12, 1140],
    ['Example 2: not called, a rise at maturity', 75, 120, 36, 1300],
    ['Example 3: not called, a fall above the threshold', 75, 95, 36, 1000],
    ['Example 4: not called, a fall below the threshold', 75, 50, 36, 500],
  ])('%s', (_, callLevel, final, months, payment) => {
    const outcome = redemptionOutcome(note, [callLevel], { initial: 100, final })
    expect(outcome.months).toBe(months)
    expect(outcome.payment).toBeCloseTo(payment, 6)
  })

  it('has no review between the call date and the final review', () => {
    expect(reviewTableRows(note).map(({ date }) => date)).toEqual([{ month: 12, call: 1 }, { month: 36, call: 2 }])
  })

  it('names the stated month in the sentence and the rule', () => {
    expect(text(summarize(note))).toContain('on the review in month 12 only, paying 14% above principal,')
    expect(text(redemptionFormula(note)[0].segments)).toBe('On the review in month 12, if Level ≥ Trigger × Initial level, pay Principal × (1 + Call amount) and end')
  })

  it('says the month of each review in the calculation', () => {
    const outcome = redemptionOutcome(note, [75], { initial: 100, final: 120 })
    expect(redemptionSteps(note, outcome)[0].title).toBe('Review 1 of 1, month 12')
    expect(explainRedemption(note, outcome)).not.toBe('')
  })

  it('offers paths for a call on the stated month and for none', () => {
    expect(pathScenarios(note, 100).map(({ name }) => name)).toContain('Called on the first review')
  })
})

describe('several stated months with a call on the final review', () => {
  const several: Product = {
    ...note,
    redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { months: [6, 12, 30] }, trigger: 1, triggerStep: -0.05, callAmount: 0.1, callAmountBasis: 'per-year', callOnFinalReview: true }] },
  }

  it('lists the months and the final review', () => {
    expect(text(summarize(several))).toContain('on the reviews in months 6, 12 and 30 and the final review')
    expect(text(redemptionFormula(several)[0].segments)).toMatch(/^On the reviews in months 6, 12 and 30 and the final review, if /)
  })
})

// Calls in months 12 to 72 of an 84-month term. The final review pays the maturity payoff, so the note has six call dates, not seven,
// unless the final review calls too.
describe('the count of call reviews on stated months', () => {
  const stated = (callOnFinalReview: boolean): Product => ({
    ...note,
    term: { months: 84 },
    redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { months: [12, 24, 36, 48, 60, 72] }, trigger: 1, triggerStep: 0, callAmount: 0.23, callAmountBasis: 'flat', callOnFinalReview }] },
  })
  const notCalled = [90, 90, 90, 90, 90, 90]

  it('counts six when the final review pays the maturity payoff', () => {
    const product = stated(false)
    const titles = redemptionSteps(product, redemptionOutcome(product, notCalled, { initial: 100, final: 110 })).map(({ title }) => title)
    expect(titles.slice(0, 2)).toEqual(['Reviews 1–5 of 6, months 12–60', 'Review 6 of 6, month 72'])
    expect(explainRedemption(product, redemptionOutcome(product, [90, 105, 90, 90, 90, 90], { initial: 100, final: 110 }))).toMatch(/^The level was 105 on review 2 of 6,/)
  })

  it('counts seven when the final review calls too', () => {
    const product = stated(true)
    const titles = redemptionSteps(product, redemptionOutcome(product, notCalled, { initial: 100, final: 90 })).map(({ title }) => title)
    expect(titles.slice(0, 2)).toEqual(['Reviews 1–6 of 7, months 12–72', 'Review 7 of 7, month 84'])
  })
})
