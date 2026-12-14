import { describe, expect, it } from 'vitest'
import { paymentAtEnd, redemptionOutcome } from './autocall'
import { basketLevelFrom, productIssues, reviewDates, validateProduct, type BasketUnderlier, type Product } from './note'

// Synthetic: the worst-of autocall certificate in docs/certificate.md. A 24-month certificate of 1,000 on the worst of two stocks, each
// with an initial level of 100; a fixed coupon of 9.6% a year paid monthly, 8 a month; a call at principal on the first review in months
// 6, 9, ..., 21 where both stocks are at or above 100%; and, if never called, a 60% downside barrier read on the final date, below which
// the payment is 1,000 times the worst ratio.
const underlier: BasketUnderlier = {
  kind: 'basket',
  components: [{ asset: { kind: 'equity', name: 'Synthetic Equity A' } }, { asset: { kind: 'equity', name: 'Synthetic Equity B' } }],
  determination: { initial: { kind: 'given', levels: [{ asset: 'Synthetic Equity A', level: 100 }, { asset: 'Synthetic Equity B', level: 100 }] }, final: { kind: 'final-date' }, basketReturn: { kind: 'worst-of' } },
}
const certificate: Product = {
  wrapper: 'certificate',
  principalAmount: 1000,
  term: { months: 24 },
  redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'quarterly' }, trigger: 1, firstReviewMonth: 6, triggerStep: 0, callAmount: 0, callAmountBasis: 'flat', callOnFinalReview: false }] },
  coupon: { schedule: { frequency: 'monthly' }, rate: 0.096 },
  underlier,
  payoff: { participations: [{ direction: 'downside', barrier: { level: 0.6, observation: 'final' }, rate: 1 }] },
}
const asNote: Product = { ...certificate, wrapper: 'note' }
// The basket level is the worst of the two stocks' ratios to their initial levels, times 100.
const level = (a: number, b: number) => basketLevelFrom(underlier, [a, b])
// Below 100% on the six call reviews, months 6 to 21, so the certificate is never called.
const neverCalled = [level(99, 105), level(90, 110), level(95, 95), level(80, 120), level(98, 101), level(70, 130)]

describe('a certificate wrapper', () => {
  it('accepts the worst-of autocall certificate', () => {
    expect(validateProduct(certificate)).toEqual([])
  })

  it('refuses a minimum return, which only a deposit has, as a note does', () => {
    const withMinimum: Product = { ...certificate, payoff: { ...certificate.payoff, minimumReturn: 0.05 } }
    expect(productIssues(withMinimum)).toEqual([{ field: 'minimumReturn', message: 'A minimum return is available on deposits only.' }])
    expect(productIssues({ ...withMinimum, wrapper: 'note' })).toEqual(productIssues(withMinimum))
  })

  it('reads a level on the call reviews alone, in months 6 to 21, and the final level in month 24', () => {
    expect(reviewDates(certificate).map(({ month }) => month)).toEqual([6, 9, 12, 15, 18, 21, 24])
  })
})

describe('the worst-of autocall certificate', () => {
  it('is called in month 6 with levels of 100 and 105: 1,000 + 8 that month, 1,048 in all, and no coupon after', () => {
    const outcome = redemptionOutcome(certificate, [level(100, 105), ...neverCalled.slice(1)], { initial: 100, final: 100 })
    expect(outcome).toMatchObject({ calledAtReview: 1, endedBy: 'autocall', months: 6 })
    expect(outcome.payment).toBeCloseTo(1008, 9)
    expect(outcome.totalPaid).toBeCloseTo(1048, 9)
    expect(outcome.coupons.map(({ month }) => month)).toEqual([1, 2, 3, 4, 5, 6])
    expect(outcome.payments.map(({ month, coupon, redemption }) => [month, coupon, redemption])).toEqual([
      ...[1, 2, 3, 4, 5].map((month) => [month, expect.closeTo(8, 9), 0]),
      [6, expect.closeTo(8, 9), expect.closeTo(1000, 9)],
    ])
  })

  it('stays outstanding in month 6 with levels of 99 and 105', () => {
    const outcome = redemptionOutcome(certificate, neverCalled, { initial: 100, final: 100 })
    expect(outcome.tests[0]).toMatchObject({ month: 6, level: 99, called: false })
    expect(outcome.calledAtReview).toBeUndefined()
    expect(outcome.months).toBe(24)
  })

  // Never called, so the 24 monthly coupons are paid: 23 before the end and the last with the final payment.
  it.each([
    ['exactly 60%', 60, 1000],
    ['45%', 45, 450],
    ['zero', 0, 0],
  ])('with a worst final ratio of %s, redeems %s and pays the final coupon of 8 beside it', (_, worst, redemption) => {
    const outcome = redemptionOutcome(certificate, neverCalled, { initial: 100, final: level(worst, 150) })
    expect(outcome.maturity!.payment).toBeCloseTo(redemption, 9)
    expect(outcome.payment).toBeCloseTo(redemption + 8, 9)
    expect(outcome.coupons).toHaveLength(24)
    expect(outcome.totalPaid).toBeCloseTo(redemption + 24 * 8, 9)
    expect(outcome.payments.at(-1)).toMatchObject({ month: 24, coupon: expect.closeTo(8, 9), redemption: expect.closeTo(redemption, 9) })
  })
})

describe('a certificate and a note on the same terms', () => {
  const scenarios: Array<[string, number[], number]> = [
    ['called in month 6', [level(100, 105), ...neverCalled.slice(1)], 100],
    ['called in month 15', [...neverCalled.slice(0, 3), level(101, 100), ...neverCalled.slice(4)], 100],
    ['never called, above the barrier', neverCalled, level(75, 140)],
    ['never called, below the barrier', neverCalled, level(45, 140)],
  ]

  it.each(scenarios)('pay the same cash flows: %s', (_, reviewLevels, final) => {
    const ofCertificate = redemptionOutcome(certificate, reviewLevels, { initial: 100, final })
    const ofNote = redemptionOutcome(asNote, reviewLevels, { initial: 100, final })
    expect(ofCertificate.payments).toEqual(ofNote.payments)
    expect(ofCertificate.totalPaid).toBe(ofNote.totalPaid)
  })

  it.each([0, 45, 59.99, 60, 100, 150])('pay the same at the end of the term for a final level of %s', (final) => {
    expect(paymentAtEnd(certificate, { initial: 100, final })).toBe(paymentAtEnd(asNote, { initial: 100, final }))
  })
})
