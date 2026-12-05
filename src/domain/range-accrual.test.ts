import { describe, expect, it } from 'vitest'
import { amortizationSchedule } from './amortization'
import { paymentAtEnd, redemptionOutcome } from './autocall'
import { couponPerReview, productIssues, reviewDates, validateProduct, type Coupon, type Product, type RangeAccrual } from './note'
import { startingProduct } from './starting-note'

// A range accrual coupon: each review pays the coupon in proportion to the share of its period's days on which the reference was at or
// below the upper bound (docs/range-accrual.md).
const accrual = (terms: Partial<RangeAccrual> = {}): RangeAccrual => ({ reference: 'Synthetic 10-year rate', upperBound: 0.05, ...terms })
const coupon = (terms: Partial<Coupon> = {}): Coupon => ({ schedule: { frequency: 'quarterly' }, rate: 0.08, accrual: accrual(), ...terms })
const issuerCall: Product['redemption'] = { kind: 'early-redemption', mechanisms: [{ kind: 'issuer-call', schedule: { frequency: 'quarterly' }, firstReviewMonth: 12, callAmount: 0 }] }
// Synthetic: shaped like the worked example in docs/range-accrual.md, over two years so the shares stay short. Principal 1,000, 8% a year
// quarterly, accruing while the reference is at or below 5%, an issuer call on any quarterly review from month 12, and principal at maturity.
const note = (overrides: Partial<Product> = {}): Product => ({
  ...startingProduct,
  term: { months: 24 },
  redemption: issuerCall,
  coupon: coupon(),
  payoff: { participations: [] },
  ...overrides,
})
const fieldsOf = (product: Product) => productIssues(product).map(({ field }) => field)
const messagesOf = (product: Product) => productIssues(product).map(({ message }) => message)
// The share of days in range for reviews 1 to 7; the last is read with the final level.
const shares = [1, 0.9, 0.5, 0, 1, 1, 0.25]
const lastShare = 0.75

describe('validation of a range accrual', () => {
  it('accepts it on a coupon at a fixed rate, with any redemption', () => {
    expect(validateProduct(note())).toEqual([])
    expect(validateProduct(note({ redemption: { kind: 'bullet' } }))).toEqual([])
  })

  it('needs a reference name and an upper bound from −5% to 20% a year', () => {
    expect(fieldsOf(note({ coupon: coupon({ accrual: accrual({ reference: ' ' }) }) }))).toEqual(['coupon'])
    for (const upperBound of [-0.05, 0, 0.2]) expect(validateProduct(note({ coupon: coupon({ accrual: accrual({ upperBound }) }) }))).toEqual([])
    for (const upperBound of [-0.051, 0.201, Number.NaN]) expect(fieldsOf(note({ coupon: coupon({ accrual: accrual({ upperBound }) }) }))).toEqual(['coupon'])
  })

  it('takes a lower bound from −5% to 20% a year, below the upper bound', () => {
    for (const lowerBound of [-0.05, 0, 0.02, 0.0499]) expect(validateProduct(note({ coupon: coupon({ accrual: accrual({ lowerBound }) }) }))).toEqual([])
    for (const lowerBound of [-0.051, 0.201, Number.NaN]) expect(messagesOf(note({ coupon: coupon({ accrual: accrual({ lowerBound }) }) }))).toEqual(['The lower bound of a range accrual must be between −5% and 20% a year.'])
    for (const lowerBound of [0.05, 0.06]) expect(messagesOf(note({ coupon: coupon({ accrual: accrual({ lowerBound }) }) }))).toEqual(['The lower bound of a range accrual must be below its upper bound.'])
  })

  it('has no barrier, and so no memory', () => {
    expect(messagesOf(note({ coupon: coupon({ barrier: 0.7 }) }))).toEqual(['A range accrual coupon has no barrier: it is paid in proportion to the days in range, not on a review that meets a level.'])
    expect(fieldsOf(note({ coupon: coupon({ memory: true }) }))).toEqual(['coupon'])
  })

  it('is not available on a floating rate, which is the scope of this reference', () => {
    expect(messagesOf(note({ coupon: coupon({ rate: { reference: 'Synthetic overnight rate', spread: 0, floor: 0 } }) }))).toEqual(['A range accrual is available only at a fixed rate in this reference.'])
  })

  it('cannot carry amortization, whose level instalments need the same coupon on every review', () => {
    const amortizing = note({ redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'amortization', schedule: { frequency: 'quarterly' }, method: 'level-payment' }] } })
    expect(fieldsOf(amortizing)).toEqual(['coupon'])
    expect(amortizationSchedule(amortizing)).toEqual([])
  })

  it('reads no level of the underlier, so a bullet note with one has no dates a level is read on', () => {
    expect(reviewDates(note({ redemption: { kind: 'bullet' } }))).toEqual([])
  })
})

describe('the coupon of a range accrual', () => {
  it('is principal × rate × share of days in range × months ÷ 12, and needs the share', () => {
    expect(couponPerReview(note(), undefined, 0.9)).toBeCloseTo(18, 12)
    expect(couponPerReview(note(), undefined, 1)).toBe(20)
    expect(couponPerReview(note(), undefined, 0)).toBe(0)
    expect(() => couponPerReview(note())).toThrow('share of days in range')
    // A share is of the period's days, so it is from 0 to 1 at both ends, here as in redemptionOutcome.
    expect(couponPerReview(note(), undefined, 0)).toBe(0)
    expect(couponPerReview(note(), undefined, 1)).toBe(20)
    for (const share of [-0.5, -1e-9, 1 + 1e-9, 2]) expect(() => couponPerReview(note(), undefined, share)).toThrow('between 0% and 100%')
    // Any other coupon pays in full and ignores a share.
    expect(couponPerReview(note({ coupon: { schedule: { frequency: 'quarterly' }, rate: 0.08 } }))).toBe(20)
  })

  // JPMorgan Callable Range Accrual Notes linked to the 10-Year CMT Rate due 2046 (CUSIP 48136JF74), pricing supplement of 20 January 2026:
  // examples of the interest rate for a 90-day interest period at an interest factor of 10.25%, "10.25% × (81/90) = 9.225% per annum",
  // 90 of 90 days 10.25%, and 0 days 0.00%. The coupon is that rate for a quarter of a year on $1,000, under 30/360.
  it.each([
    [81, 0.09225],
    [90, 0.1025],
    [0, 0],
  ])('reproduces the JPMorgan example of %s days in range of 90', (days, annualRate) => {
    const jpm = note({ coupon: coupon({ rate: 0.1025 }) })
    expect(couponPerReview(jpm, undefined, days / 90)).toBeCloseTo((1000 * annualRate) / 4, 9)
  })
})

describe('the outcome of a range accrual', () => {
  it('pays each review in proportion to its share, and principal at maturity', () => {
    const outcome = redemptionOutcome(note(), [], { initial: 100, final: 40, lastAccrualShare: lastShare }, { accrualShares: shares })
    expect(outcome.coupons.map(({ paid }) => paid)).toEqual([20, 18, 10, 0, 20, 20, 5, 15].map((amount) => expect.closeTo(amount, 9)))
    expect(outcome.coupons[1]).toMatchObject({ accrualShare: 0.9, rate: 0.08 })
    expect(outcome.payment).toBeCloseTo(1015, 9)
    expect(outcome.totalPaid).toBeCloseTo(1108, 9)
    // A review with no day in range pays nothing, so it is not a payment date.
    expect(outcome.payments.map(({ month }) => month)).toEqual([3, 6, 9, 15, 18, 21, 24])
  })

  it('stops at an issuer call, which pays that review\'s coupon, and reads no share after it, as in the worked example', () => {
    // The issuer's reviews start in month 12, so its second review is month 15.
    const called = redemptionOutcome(note(), [], { initial: 100, final: 100, lastAccrualShare: lastShare }, { issuerCallsOnReview: 2, accrualShares: shares })
    expect(called.months).toBe(15)
    expect(called.payment).toBeCloseTo(1020, 9)
    expect(called.totalPaid).toBeCloseTo(1068, 9)
    const later = redemptionOutcome(note(), [], { initial: 100, final: 100, lastAccrualShare: 0 }, { issuerCallsOnReview: 2, accrualShares: [...shares.slice(0, 5), 0, 0] })
    expect(later).toEqual(called)
  })

  it('needs a share for every coupon review, each from 0 to 1, and only for a range accrual', () => {
    const levels = { initial: 100, final: 100, lastAccrualShare: lastShare }
    expect(() => redemptionOutcome(note(), [], levels, { accrualShares: shares.slice(1) })).toThrow('each of the 8 coupon reviews')
    expect(() => redemptionOutcome(note(), [], { initial: 100, final: 100 }, { accrualShares: shares })).toThrow('each of the 8 coupon reviews')
    expect(() => redemptionOutcome(note(), [], levels, { accrualShares: [...shares.slice(0, 6), 1.01] })).toThrow('between 0% and 100%')
    expect(() => redemptionOutcome(note(), [], levels, { accrualShares: [...shares.slice(0, 6), -0.01] })).toThrow('between 0% and 100%')
    const fixed = note({ coupon: { schedule: { frequency: 'quarterly' }, rate: 0.08 } })
    expect(() => redemptionOutcome(fixed, [], levels, { accrualShares: shares })).toThrow('Only a range accrual coupon')
  })

  it('adds the last review\'s coupon, at its share, to the payment the chart draws at the end of the term', () => {
    expect(paymentAtEnd(note(), { initial: 100, final: 40, lastAccrualShare: lastShare })).toBeCloseTo(1015, 9)
    expect(paymentAtEnd(note(), { initial: 100, final: 40, lastAccrualShare: 0 })).toBe(1000)
    expect(() => paymentAtEnd(note(), { initial: 100, final: 40 })).toThrow('share of days in range')
    for (const lastAccrualShare of [-0.5, 2]) expect(() => paymentAtEnd(note(), { initial: 100, final: 40, lastAccrualShare })).toThrow('between 0% and 100%')
  })
})
