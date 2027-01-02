import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { startingProduct } from '../domain/starting-note'
import { redemptionOutcome } from '../domain/autocall'
import { basketLevelFrom, deliveryFrom, paymentBreakdown, reviewDates, type BasketUnderlier } from '../domain/note'
import { sameProduct, sampleBySlug, sampleGroups, sampleProducts } from './examples'
import { marketingNames, productCategory } from './names'
import { summarize } from './summary'

describe('sample products', () => {
  it('gives each sample its own address', () => {
    const slugs = sampleProducts.map(({ slug }) => slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  })

  it('gives each sample its own name, and each group at least one sample', () => {
    expect(new Set(sampleProducts.map(({ name }) => name)).size).toBe(sampleProducts.length)
    for (const { samples } of sampleGroups) expect(samples.length).toBeGreaterThan(0)
  })

  it('finds a sample by its slug, and nothing for another value', () => {
    expect(sampleBySlug('barrier-absolute-return-note')?.name).toBe('Barrier absolute return note')
    expect(sampleBySlug('no-such-sample')).toBeUndefined()
    expect(sampleBySlug(undefined)).toBeUndefined()
    expect(sampleBySlug(['barrier-absolute-return-note'])).toBeUndefined()
  })

  it('compares products by their terms, not their key order or undefined keys', () => {
    expect(sameProduct({ a: 1, b: { c: [1, 2] } }, { b: { c: [1, 2] }, a: 1, d: undefined })).toBe(true)
    expect(sameProduct({ a: 1 }, { a: 2 })).toBe(false)
    expect(sameProduct({ a: [1, 2] }, { a: [2, 1] })).toBe(false)
    expect(sameProduct({ a: 1 }, { a: 1, b: 0 })).toBe(false)
    expect(sameProduct({ a: 1 / 0.85 }, { a: 1.17647059 })).toBe(true)
    expect(sameProduct({ a: 1.1 }, { a: 1.10001 })).toBe(false)
    expect(sameProduct(startingProduct, JSON.parse(JSON.stringify(startingProduct)))).toBe(true)
  })

  it('names the same public product and link as the table in docs/sample-products.md', () => {
    const table = readFileSync('docs/sample-products.md', 'utf8')
    for (const { name, source } of sampleProducts) {
      const row = table.split('\n').find((line) => line.startsWith(`| ${name} | `))
      expect(row, name).toContain(`| ${source.title} ([`)
      expect(row, name).toContain(`](${source.url})) |`)
    }
  })

  it('opens no sample as the starting note', () => {
    expect(sampleProducts.some(({ product }) => sameProduct(product, startingProduct))).toBe(false)
  })
})

// The synthetic worst-of autocall certificate: the wrapper names its form, and its terms pay as a note's would.
describe('the worst-of autocall certificate', () => {
  const { product } = sampleBySlug('worst-of-autocall-certificate')!
  const sentence = (terms: typeof product) => summarize(terms).map(({ text }) => text).join('')

  it('is a certificate, and comes back as one from its JSON', () => {
    expect(product.wrapper).toBe('certificate')
    const roundTrip = JSON.parse(JSON.stringify(product))
    expect(roundTrip.wrapper).toBe('certificate')
    expect(sameProduct(roundTrip, product)).toBe(true)
  })

  it('is called a certificate in the summary, and a note on the same terms is called a note', () => {
    expect(sentence(product)).toMatch(/^A 2-year certificate /)
    expect(summarize(product)[1]).toMatchObject({ text: '2-year certificate', concept: 'wrapper' })
    expect(sentence({ ...product, wrapper: 'note' })).toBe(sentence(product).replace('2-year certificate', '2-year note'))
  })

  it('is placed and named as a note on the same terms is', () => {
    expect(productCategory(product)).toBe('Yield Enhancement')
    expect(marketingNames(product)).toEqual(marketingNames({ ...product, wrapper: 'note' }))
  })

  it('pays 1,048 when called in month 6 with its stocks at 100 and 105', () => {
    const level = (a: number, b: number) => basketLevelFrom(product.underlier as BasketUnderlier, [a, b])
    const outcome = redemptionOutcome(product, [level(100, 105), 90, 90, 90, 90, 90], { initial: 100, final: 90 })
    expect(outcome.payment).toBeCloseTo(1008, 9)
    expect(outcome.totalPaid).toBeCloseTo(1048, 9)
  })
})

// The 2036 Citigroup note's own examples and call table, on a hypothetical initial level of 100.
describe('the long-dated snowball autocallable buffered note', () => {
  const { product } = sampleBySlug('long-dated-snowball-autocallable-buffered-note')!
  const notCalled = Array.from({ length: 36 }, () => 90)

  it('has 37 reviews, quarterly from month 12', () => {
    expect(reviewDates(product).map(({ month }) => month)).toEqual(Array.from({ length: 37 }, (_, index) => 12 + 3 * index))
  })

  it.each([[370, 2700], [80, 1000], [30, 700], [0, 400]])('a final level of %s pays %s at maturity', (final, payment) => {
    expect(redemptionOutcome(product, notCalled, { initial: 100, final }).payment).toBeCloseTo(payment, 9)
  })

  it.each([[1, 12, 1170], [36, 117, 2657.5]])('pays the filing\'s call price on review %s, in month %s: %s', (review, months, payment) => {
    const outcome = redemptionOutcome(product, notCalled.map((level, index) => (index + 1 === review ? 100 : level)), { initial: 100, final: 90 })
    expect(outcome).toMatchObject({ calledAtReview: review, months })
    expect(outcome.payment).toBeCloseTo(payment, 9)
  })
})

// The Barclays level-pay amortizing note's pricing supplement: its last 120 payments of $100.00, which end on the rows it prints.
describe('the level-pay amortizing note', () => {
  const { product } = sampleBySlug('level-pay-amortizing-note')!
  const instalments = redemptionOutcome(product, [], {}).instalments!
  const cents = (value: number) => Math.round(value * 100) / 100

  it('pays 100.00 a month for 120 months', () => {
    expect(instalments).toHaveLength(120)
    expect(instalments.every(({ amount }) => cents(amount) === 100)).toBe(true)
  })

  it('ends on the filing\'s last four rows', () => {
    expect(instalments.slice(-4).map(({ outstanding, coupon, principal, remaining }) => [outstanding, coupon, principal, remaining].map(cents))).toEqual([
      [397.02, 1.19, 98.81, 298.21],
      [298.21, 0.89, 99.11, 199.11],
      [199.11, 0.6, 99.4, 99.7],
      [99.7, 0.3, 99.7, 0],
    ])
  })
})

// The TD note on a fund, as published: the digital return at or above 90% of the initial level, and below it fund shares for principal ÷
// the buffer price. These read the sample itself, so a change to it that moved the switch between cash and shares would show here.
describe('the buffered digital note delivering fund shares', () => {
  const { product } = sampleBySlug('buffered-digital-note-delivering-fund-shares')!
  const settle = (final: number) => {
    const breakdown = paymentBreakdown(product, { initial: 100, final })
    return { payment: breakdown.payment, delivery: deliveryFrom(product, breakdown, final) }
  }

  it('delivers 1,000 ÷ 90 fund shares and no cash just below 90%', () => {
    const { payment, delivery } = settle(89.99)
    expect(delivery).toEqual({ asset: 'Synthetic Fund', shares: expect.closeTo(11.1111, 4), cash: 0, initialLevel: 100, finalLevel: 89.99 })
    expect(payment).toBeCloseTo(delivery!.shares * 89.99, 9)
  })

  it('pays 1,080 in cash at and just above 90%', () => {
    for (const final of [90, 90.01]) expect(settle(final)).toEqual({ payment: expect.closeTo(1080, 9), delivery: undefined })
  })
})

// The GS Finance note on one stock, as published: twelve quarterly coupon reviews, call reviews in months 6 to 33, and a coupon barrier
// and a downside barrier both at 60%. These read the sample itself.
describe('the quarterly autocallable contingent coupon note without memory', () => {
  const { product } = sampleBySlug('quarterly-autocallable-contingent-coupon-note-without-memory')!
  // Each review below 60%, so no coupon is paid before the last and the note is never called.
  const uncalled = Array.from({ length: 11 }, () => 50)

  it('tests a coupon on months 3 to 36, and a call on months 6 to 33 only', () => {
    const outcome = redemptionOutcome(product, uncalled, { initial: 100, final: 100 })
    expect(outcome.coupons.map(({ month }) => month)).toEqual([3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36])
    expect(outcome.tests.map(({ month }) => month)).toEqual([6, 9, 12, 15, 18, 21, 24, 27, 30, 33])
  })

  it('pays 1,038.25 at maturity at 60%, and 599.90 just below it, with no coupon', () => {
    expect(redemptionOutcome(product, uncalled, { initial: 100, final: 60 }).payment).toBeCloseTo(1038.25, 9)
    expect(redemptionOutcome(product, uncalled, { initial: 100, final: 59.99 }).payment).toBeCloseTo(599.9, 9)
  })

  it('pays 1,038.25 when called on the first call review, in month 6', () => {
    const outcome = redemptionOutcome(product, [50, 100, ...uncalled.slice(2)], { initial: 100, final: 100 })
    expect(outcome).toMatchObject({ calledAtReview: 1, months: 6 })
    expect(outcome.payment).toBeCloseTo(1038.25, 9)
  })
})

// Morgan Stanley's Dual Directional Buffered Jump Securities, No. 19,075, at the 53% upside payment of its examples. These read the sample.
describe('the dual directional buffered note with an upside payment', () => {
  const { product } = sampleBySlug('dual-directional-buffered-jump-note')!

  it.each([[120, 1530], [180, 1800], [100, 1530], [95, 1050], [80, 1200], [79.99, 999.9], [5, 250], [0, 200]])('at a final level of %s pays %s', (final, payment) => {
    expect(paymentBreakdown(product, { initial: 100, final }).payment).toBeCloseTo(payment, 9)
  })
})

// The Citigroup note due 2031, as published: 60 monthly coupon reviews at 70% with memory, call reviews in months 6 to 59, and an 85%
// buffer threshold, on the filing's hypothetical initial level of 100. These read the sample itself and the filing's Examples 3 to 6.
describe('the autocallable contingent coupon note with a coupon barrier below the buffer', () => {
  const { product } = sampleBySlug('autocallable-contingent-coupon-note-with-a-coupon-barrier-below-the-buffer')!
  // Each review between the coupon barrier and the trigger, so every coupon is paid on its own date and the note is never called.
  const uncalled = Array.from({ length: 59 }, () => 80)

  it('tests a coupon on months 1 to 60, and a call on months 6 to 59 only', () => {
    const outcome = redemptionOutcome(product, uncalled, { initial: 100, final: 100 })
    expect(outcome.coupons.map(({ month }) => month)).toEqual(Array.from({ length: 60 }, (_, index) => index + 1))
    expect(outcome.tests.map(({ month }) => month)).toEqual(Array.from({ length: 54 }, (_, index) => index + 6))
  })

  it.each([[110, 1011.667], [78, 941.667], [20, 350]])('pays the filing\'s amount at maturity at a final level of %s: %s', (final, payment) => {
    expect(redemptionOutcome(product, uncalled, { initial: 100, final }).payment).toBeCloseTo(payment, 3)
  })

  it('pays principal, the coupon and one remembered coupon, 1,023.334, when called in month 6 after missing month 5', () => {
    const outcome = redemptionOutcome(product, [80, 80, 80, 80, 45, 110, ...uncalled.slice(6)], { initial: 100, final: 100 })
    expect(outcome).toMatchObject({ calledAtReview: 1, months: 6 })
    expect(outcome.payment).toBeCloseTo(1023.334, 3)
  })

  it('pays all 60 coupons, 700.02, and a loss at maturity when every level is between 70% and 85%', () => {
    const outcome = redemptionOutcome(product, Array.from({ length: 59 }, () => 75), { initial: 100, final: 78 })
    expect(outcome.coupons.reduce((sum, { paid }) => sum + paid, 0)).toBeCloseTo(700.02, 6)
    expect(outcome.payment).toBeCloseTo(941.667, 3)
  })
})

// The Citigroup Global Markets Funding Luxembourg notes, CGMFL213839: a five-year tracker the holder may put. The pricing supplement's
// Schedule 1 pays CA × Max[0, 1 + Index(t) × (1 − 0.80%) ÷ Strike Level − 1], with Strike Level = Index(0) × (1 + 0.80%), at maturity and
// on a put alike. These read the sample itself, and the worked examples of docs/holder-put.md.
describe('the tracker with a holder put', () => {
  const { product } = sampleBySlug('tracker-with-a-holder-put')!
  const withFactor = { ...product, redemption: { ...product.redemption, adjustmentFactor: 0.992 / 1.008 } }

  it('can be put on any monthly review from month 1 to month 59', () => {
    expect(redemptionOutcome(product, [], { initial: 100, final: 110 }, { holderPut: { review: 59, level: 100 } }).months).toBe(59)
    expect(() => redemptionOutcome(product, [], { initial: 100, final: 110 }, { holderPut: { review: 60, level: 100 } })).toThrow('reviews 1 to 59')
  })

  it.each([
    ['puts in month 24 at 130', product, { review: 24, level: 130 }, 24, 1300],
    ['puts in month 7 at 80', product, { review: 7, level: 80 }, 7, 800],
    ['does not put, and the level ends at 110', product, undefined, 60, 1100],
    ['puts in month 24 at 130 with the filing\'s adjustment factor', withFactor, { review: 24, level: 130 }, 24, 1279.37],
  ])('pays what docs/holder-put.md works out when the holder %s', (_, note, holderPut, months, payment) => {
    const outcome = redemptionOutcome(note, [], { initial: 100, final: 110 }, { holderPut })
    expect(outcome.months).toBe(months)
    expect(outcome.payment).toBeCloseTo(payment, 2)
  })

  it('pays the filing\'s formula at its own strike level', () => {
    const strike = 1565.7466
    const index0 = strike / 1.008
    for (const level of [782.8733, 1553.32, 2000]) {
      const filing = 100000 * Math.max(0, 1 + (level * (1 - 0.008) / strike - 1))
      expect(redemptionOutcome(withFactor, [], { initial: index0, final: level }, { holderPut: { review: 12, level } }).payment * 100).toBeCloseTo(filing, 6)
    }
  })
})

// The JPMorgan callable range accrual note's examples of the interest rate for a 90-day period: 81, 90 and 0 days in range give 9.225%,
// 10.25% and 0.00% a year, paid for a quarter on 1,000 under 30/360.
describe('the callable range accrual note', () => {
  const { product } = sampleBySlug('callable-range-accrual-note')!
  const coupons = (share: number) => redemptionOutcome(product, [], { lastAccrualShare: share }, { accrualShares: Array<number>(39).fill(share) }).coupons

  it('has 40 quarterly coupon reviews, and reads no level', () => {
    expect(coupons(1)).toHaveLength(40)
    expect(reviewDates(product)).toEqual([])
  })

  it.each([[81, 23.0625], [90, 25.625], [0, 0]])('%s of 90 days in range pays %s a quarter', (days, coupon) => {
    expect(coupons(days / 90).every(({ paid }) => Math.abs(paid - coupon) < 1e-9)).toBe(true)
  })

  it('pays principal plus that quarter\'s coupon when the issuer calls, from month 12', () => {
    const called = redemptionOutcome(product, [], { lastAccrualShare: 1 }, { issuerCallsOnReview: 1, accrualShares: Array<number>(39).fill(1) })
    expect(called).toMatchObject({ months: 12, endedBy: 'issuer-call' })
    expect(called.payment).toBeCloseTo(1025.625, 9)
  })
})

// The BofA callable range accrual note's table for a period of 66 U.S. Government Securities Business Days: 0, 15, 30, 45, 60 and 66
// accrual days give 0%, 2%, 4%, 6%, 8% and 8.8% a year, here paid for a quarter on 1,000 under 30/360.
describe('the callable range accrual note from year three', () => {
  const { product } = sampleBySlug('callable-range-accrual-note-from-year-three')!
  const coupons = (share: number) => redemptionOutcome(product, [], { lastAccrualShare: share }, { accrualShares: Array<number>(39).fill(share) }).coupons

  it.each([[0, 0], [15, 0.02], [30, 0.04], [45, 0.06], [60, 0.08], [66, 0.088]])('%s of 66 accrual days pays %s a year', (days, annualRate) => {
    expect(coupons(days / 66).every(({ paid }) => Math.abs(paid - (1000 * annualRate) / 4) < 1e-9)).toBe(true)
  })

  it('can be called first in month 36, at principal plus that quarter\'s coupon', () => {
    const called = redemptionOutcome(product, [], { lastAccrualShare: 1 }, { issuerCallsOnReview: 1, accrualShares: Array<number>(39).fill(1) })
    expect(called.months).toBe(36)
    expect(called.payment).toBeCloseTo(1022, 9)
  })
})

// The Bank of Nova Scotia CORRA range accrual deposit notes' examples on $100: 92 of 92 days pays $0.9750, 58 of 93 pays $0.6080 and 0 of
// 91 pays $0.00, at 3.90% a year for 90/360 of a year. The sample takes 1,000, so ten times each. The filing prints the second rounded down
// to four decimals: 100 × 3.90% × 58/93 × 90/360 is 0.60806.
describe('the range accrual note on an overnight rate', () => {
  const { product } = sampleBySlug('range-accrual-note-on-an-overnight-rate')!
  const paid = (share: number) => redemptionOutcome(product, [], { lastAccrualShare: share }, { accrualShares: Array<number>(7).fill(share) })

  it.each([[92, 92, 9.75], [58, 93, 6.080645], [0, 91, 0]])('%s of %s days in range pays %s a quarter on 1,000', (days, of, coupon) => {
    expect(paid(days / of).coupons.every(({ paid: amount }) => Math.abs(amount - coupon) < 1e-6)).toBe(true)
  })

  it('pays eight quarterly coupons and principal at maturity, with no call', () => {
    const outcome = paid(1)
    expect(outcome.coupons).toHaveLength(8)
    expect(outcome.payment).toBeCloseTo(1009.75, 9)
    expect(outcome.totalPaid).toBeCloseTo(1078, 9)
  })
})

// The Marex notes' table of payments at maturity, on a hypothetical initial value of 1,000 taken here as 100, with every earlier coupon
// paid. The memory and call cases follow the filing's terms: $9.75 a month, and a call every third month at or above 100%.
describe('the worst-of autocallable contingent coupon note with memory and a barrier', () => {
  const { product } = sampleBySlug('worst-of-autocallable-contingent-coupon-note-with-memory-and-a-barrier')!
  // Monthly levels before the final date: 90 pays each coupon and calls nothing, except where a month is given its own level.
  const outcome = (final: number, levels: Record<number, number> = {}) =>
    redemptionOutcome(product, Array.from({ length: 35 }, (_, index) => levels[index + 1] ?? 90), { initial: 100, final })

  it.each([
    [200, 1009.75], [175, 1009.75], [150, 1009.75], [125, 1009.75], [100, 1009.75], [90, 1009.75], [80, 1009.75],
    [70, 1000], [60, 1000], [59.9, 599], [50, 500], [25, 250], [10, 100], [0, 0],
  ])('a final level of %s pays %s at maturity', (final, payment) => {
    const result = outcome(final)
    expect(result.months).toBe(36)
    expect(result.payment).toBeCloseTo(payment, 9)
  })

  it('is not called at 100 in months 1 and 2, and is in month 3, paying principal and that month\'s coupon', () => {
    const result = outcome(50, { 1: 100, 2: 100, 3: 100 })
    expect(result.months).toBe(3)
    expect(result.payment).toBeCloseTo(1009.75, 9)
    expect(result.totalPaid).toBeCloseTo(1029.25, 9)
  })

  it('pays missed coupons once, on the next month at or above 80', () => {
    const { coupons } = outcome(90, { 1: 79.99, 2: 70, 3: 80 })
    expect(coupons).toHaveLength(36)
    for (const [index, paid] of [0, 0, 29.25, 9.75].entries()) expect(coupons[index].paid).toBeCloseTo(paid, 9)
  })
})

// The Barclays auto-callable dual directional trigger PLUS on one stock, due 2028, on an initial level of 100. Called at or above the
// initial level on the one call date, it pays $1,265. Not called, its examples read: a 5% fall is a 5% gain, and a 55% fall pays $450.
// The others are its formula: 150% of a rise, the fall paid as a gain at or above the 70% trigger, one for one below it.
describe('the autocallable dual directional barrier note', () => {
  const { product } = sampleBySlug('autocallable-dual-directional-barrier-note')!
  const outcome = (callLevel: number, final: number) => redemptionOutcome(product, [callLevel], { initial: 100, final })

  it('reviews once, in month 12, before the end of the term in month 24', () => {
    expect(reviewDates(product).map(({ month }) => month)).toEqual([12, 24])
  })

  it.each([[100], [140]])('is called at a level of %s on the call date, paying 1,265 whatever comes later', (callLevel) => {
    for (const final of [0, 50, 130]) {
      const called = outcome(callLevel, final)
      expect(called.months).toBe(12)
      expect(called.payment).toBeCloseTo(1265, 9)
      expect(called.payments).toHaveLength(1)
    }
  })

  it.each([[130, 1450], [100, 1000], [95, 1050], [70, 1300], [69.99, 699.9], [50, 500], [45, 450]])(
    'is not called just below the initial level, and a final level of %s pays %s at maturity', (final, payment) => {
      const notCalled = outcome(99.99, final)
      expect(notCalled.months).toBe(24)
      expect(notCalled.payment).toBeCloseTo(payment, 9)
      expect(paymentBreakdown(product, { initial: 100, final }).payment).toBeCloseTo(payment, 9)
    })
})

// The JPMorgan auto callable accelerated barrier notes on three stocks, due 2029, at the least call premium, 61.5%. The payments at maturity
// are the filing's table, by the least performing stock's final level on an initial level of 100.
describe('the worst-of autocallable accelerated barrier note', () => {
  const { product } = sampleBySlug('worst-of-autocallable-accelerated-barrier-note')!
  const level = (...levels: number[]) => basketLevelFrom(product.underlier as BasketUnderlier, levels)
  const outcome = (review: number[], final: number[]) => redemptionOutcome(product, [level(...review)], { initial: 100, final: level(...final) })

  it('reviews once, in month 12, before the end of the term in month 36', () => {
    expect(reviewDates(product).map(({ month }) => month)).toEqual([12, 36])
  })

  it.each([[[95, 95, 95]], [[200, 210, 220]]])('is called with stocks at %j on the review, paying 1,615', (review) => {
    const called = outcome(review, [10, 10, 10])
    expect(called.months).toBe(12)
    expect(called.payment).toBeCloseTo(1615, 9)
  })

  it.each([[165, 2300], [150, 2000], [110, 1200], [105, 1100], [101, 1020], [100, 1000], [95, 1000], [50, 1000], [49.99, 499.9], [40, 400], [0, 0]])(
    'is not called with one stock below 95%%, and a least performing stock at %s pays %s at maturity', (final, payment) => {
      const notCalled = outcome([300, 94.99, 300], [170, final, 180])
      expect(notCalled.months).toBe(36)
      expect(notCalled.payment).toBeCloseTo(payment, 9)
    })
})

// The Barclays Phoenix AutoCallable Notes' examples, on initial prices of $100 for both funds and a reference rate of 2.00% on every date,
// so a coupon of 0.50 × (2.00% + 2.75%) × $1,000 = $23.75. Each date gives both funds' closes; the lesser decides the coupon and the call.
describe('the worst-of autocallable floating contingent coupon note', () => {
  const { product } = sampleBySlug('worst-of-autocallable-floating-contingent-coupon-note')!
  const level = (a: number, b: number) => basketLevelFrom(product.underlier as BasketUnderlier, [a, b])
  // Ten dates of two closes each; the last pair is the final level.
  const outcome = (dates: Array<[number, number]>) => redemptionOutcome(
    product,
    dates.slice(0, -1).map(([a, b]) => level(a, b)),
    { initial: 100, final: level(...dates.at(-1)!), lastReferenceRate: 0.02 },
    { referenceRates: Array<number>(9).fill(0.02) },
  )
  const after = (dates: Array<[number, number]>) => [...dates, ...Array.from({ length: 10 - dates.length }, (): [number, number] => [100, 100])]

  it('reviews every six months, the coupon from month 6 and the call from month 12', () => {
    expect(reviewDates(product).map(({ month }) => month)).toEqual([6, 12, 18, 24, 30, 36, 42, 48, 54, 60])
  })

  // Single-date examples: the lesser fund at or above 65% pays $23.75, and below it nothing.
  it.each<[number, number, number]>([[85, 105, 23.75], [105, 55, 0], [50, 55, 0]])('pays %s and %s on a date with a coupon of %s', (a, b, paid) => {
    expect(outcome(after([[a, b]])).coupons[0].paid).toBeCloseTo(paid, 9)
  })

  it.each<[string, Array<[number, number]>, number, number]>([
    ['Example 1: called on the second date', after([[102, 110], [105, 115]]), 12, 1047.5],
    ['Example 2: called on the fifth date', after([[103, 120], [48, 80], [45, 55], [75, 105], [105, 103]]), 30, 1071.25],
    ['Example 3: not called, the lesser fund at 70% at the end', [[66, 75], [40, 50], [45, 105], [70, 90], [72, 110], [35, 65], [45, 75], [65, 72], [66, 53], [80, 70]], 60, 1118.75],
    ['Example 4: not called, the lesser fund at 40% at the end', [[60, 60], [60, 60], [60, 60], [60, 60], [60, 60], [60, 60], [60, 60], [60, 60], [60, 60], [105, 40]], 60, 400],
  ])('%s', (_, dates, months, total) => {
    const result = outcome(dates)
    expect(result.months).toBe(months)
    expect(result.totalPaid).toBeCloseTo(total, 9)
  })

  it('pays a coupon on a date where the lesser fund is exactly at the coupon barrier, as Example 3’s eighth date does', () => {
    const result = outcome([[66, 75], [40, 50], [45, 105], [70, 90], [72, 110], [35, 65], [45, 75], [65, 72], [66, 53], [80, 70]])
    expect(result.coupons.map(({ met }) => met)).toEqual([true, false, false, true, true, false, false, true, false, true])
  })
})

// The JPMorgan capped buffered note's table of hypothetical payments, as percentages of the initial level and of principal. Its cap level,
// 122.05%, is an index level; the sample's cap is the return there, after 140% participation.
describe('the capped buffered note', () => {
  const { product } = sampleBySlug('capped-buffered-note')!

  it.each([
    [150, 130.87], [140, 130.87], [130, 130.87], [122.05, 130.87],
    [120, 128], [110, 114], [105, 107], [102.5, 103.5], [100, 100],
    [95, 100], [90, 100], [85, 100],
    [75, 88.235], [50, 58.824], [25, 29.412], [0, 0],
  ])('at a final level of %s pays the filing\'s %s per 100 of principal', (final, percent) => {
    expect(paymentBreakdown(product, { initial: 100, final }).payment / product.principalAmount * 100).toBeCloseTo(percent, 3)
  })
})

// Samples that pay once, at maturity, against the payments their filings state. A final level given as a list is each asset's, in the
// basket's order where the filing names them; one number is the level of the single asset, or of the one that decides a worst-of basket.
// Every filing's hypothetical initial level is 100, except the trend index CD's, 200, whose levels are halved.
describe('payments at maturity stated in the filings', () => {
  interface Row { final: number | number[]; lowestClose?: number; highestClose?: number; pays: number }
  const rows = (pairs: Array<[number | number[], number]>, closes: Pick<Row, 'lowestClose' | 'highestClose'> = {}): Row[] =>
    pairs.map(([final, pays]) => ({ final, ...closes, pays }))

  const filings: Record<string, Row[]> = {
    // The summary's table, at the 30% maximum.
    'capped-market-linked-deposit': rows([[160, 1300], [130, 1300], [120, 1200], [110, 1100], [105, 1050], [100, 1000], [90, 1000], [50, 1000]]),
    // The disclosure supplement's table, at 265%.
    'leveraged-market-linked-deposit': rows([[170, 2855], [150, 2325], [120, 1530], [110, 1265], [100, 1000], [90, 1000], [30, 1000]]),
    // Examples 1 to 3, at the least maximum return.
    'capped-principal-protected-note': rows([[105, 1050], [150, 1200], [95, 1000]]),
    // Examples 1 to 4, at the least maximum return.
    'capped-barrier-note': rows([[105, 1050], [150, 1112.5], [95, 1000], [30, 300]]),
    // The term sheet's table, without and then with a knock-out event.
    'capped-basket-note-with-a-daily-barrier': [
      ...rows([[190, 1200], [120, 1200], [115, 1150], [102.5, 1025], [100, 1000], [95, 1000], [74.43, 1000]], { lowestClose: 74.43 }),
      ...rows([[190, 1200], [120, 1200], [115, 1150], [100, 1000], [95, 950], [74.43, 744.3]], { lowestClose: 74.42 }),
      ...rows([[74.42, 744.2], [50, 500], [0, 0]]),
    ],
    // The table of payments, from a lookback value of 100.
    'lookback-barrier-note': rows([[165, 2105], [150, 1850], [110, 1170], [101, 1017], [100, 1000], [80, 1000], [70, 1000], [69.99, 699.9], [50, 500], [0, 0]]),
    // Examples 1 to 3.
    'worst-of-leveraged-barrier-note': rows([[[105, 120, 130], 1070.75], [[110, 95, 110], 1000], [[90, 105, 30], 300]]),
    // The scenarios, and the 15% the terms say a fall can earn at most.
    'dual-directional-buffered-note': rows([[105, 1050], [200, 1690], [95, 1050], [85, 1150], [5, 200]]),
    // The scenarios, and the 20% the terms say a fall can earn at most.
    'worst-of-dual-directional-buffered-note': rows([[105, 1069.5], [95, 1050], [80, 1200], [5, 250]]),
    // The scenarios, and the 15% the terms say a fall can earn at most.
    'worst-of-dual-directional-barrier-note': rows([[105, 1062.5], [95, 1025], [70, 1150], [15, 150]]),
    // Examples 1 to 4.
    'worst-of-barrier-digital-note': rows([[[105, 120, 120], 1260], [[160, 150, 170], 1500], [[120, 105, 90], 1260], [[30, 180, 120], 300]]),
    // The table's three columns: no digital barrier event, one without a trigger event, and a trigger event.
    'worst-of-daily-digital-barrier-note': [
      ...rows([[180, 1162.5], [116.25, 1162.5], [100, 1162.5], [70, 1162.5]], { lowestClose: 70 }),
      ...rows([[180, 1000], [100, 1000], [95, 1000], [69.99, 1000], [60, 1000]], { lowestClose: 60 }),
      ...rows([[180, 1000], [100, 1000], [95, 950], [70, 700], [60, 600], [59.99, 599.9]], { lowestClose: 59.99 }),
      ...rows([[50, 500], [0, 0]]),
    ],
    // The table of payments.
    'worst-of-fixed-return-barrier-note': rows([[200, 1080.8], [100, 1080.8], [90, 1080.8], [71, 1080.8], [70.99, 709.9], [40, 400], [0, 0]]),
    // The table of payments without a barrier event. After one it pays principal and the conditional return: the table assumes 1.00%, so
    // the payment is from the formula and the final term, 2.00%. The barriers are 23.75% either side.
    'barrier-absolute-return-note': [
      ...rows([[115, 1150], [102, 1020], [100, 1000], [99, 1010], [95, 1050], [85, 1150]], { lowestClose: 76.25, highestClose: 123.75 }),
      ...rows([[115, 1020], [100, 1020], [85, 1020]], { lowestClose: 76.24, highestClose: 123.75 }),
      ...rows([[115, 1020], [85, 1020], [200, 1020]], { lowestClose: 76.25, highestClose: 200 }),
    ],
    // The table of payments, without and then with a barrier event.
    'barrier-absolute-return-note-without-conditional-return': [
      ...rows([[116, 1160], [110, 1100], [100, 1000], [95, 1050], [84, 1160]], { lowestClose: 84, highestClose: 116 }),
      ...rows([[116, 1000], [95, 1000], [84, 1000]], { lowestClose: 83.99, highestClose: 116 }),
      ...rows([[180, 1000], [110, 1000], [90, 1000]], { lowestClose: 84, highestClose: 180 }),
      ...rows([[50, 1000], [0, 1000]]),
    ],
  }

  it.each(Object.entries(filings).flatMap(([slug, list]) => list.map((row) => [slug, row] as const)))('%s: %o', (slug, { final, pays, ...closes }) => {
    const { product } = sampleBySlug(slug)!
    const level = Array.isArray(final) ? basketLevelFrom(product.underlier as BasketUnderlier, final) : final
    expect(paymentBreakdown(product, { initial: 100, final: level, ...closes }).payment).toBeCloseTo(pays, 6)
  })
})

// Samples with reviews, against the filings' examples on an initial level of 100. Where an example only says a review was below the coupon
// barrier, or between it and the trigger, the level here is one that is. Filings round a coupon to four decimals, so amounts are to a cent.
describe('payments with reviews stated in the filings', () => {
  const run = (slug: string, reviews: number[], final: number, choices = {}) =>
    redemptionOutcome(sampleBySlug(slug)!.product, reviews, { initial: 100, final }, choices)
  const times = (count: number, level: number) => Array<number>(count).fill(level)

  it.each<[string, string, number[], number, number, number, number]>([
    // Slug, example, review levels before the last, final level, month it ends, last payment, total.
    ['autocallable-contingent-coupon-note', '1', [105, 110, 105, 105, 105, 115, ...times(29, 100)], 100, 6, 1014.4583, 1086.75],
    ['autocallable-contingent-coupon-note', '2', [90, 85, ...times(33, 45)], 90, 36, 1491.5833, 1520.5],
    ['autocallable-contingent-coupon-note', '3', [95, 80, ...times(33, 45)], 45, 36, 1000, 1028.9167],
    ['autocallable-contingent-coupon-note', '4', [40, 45, ...times(33, 45)], 30, 36, 300, 300],
    ['worst-of-autocallable-contingent-coupon-note', '1', [105, 110, 105, 105, 105, 115, ...times(5, 100)], 100, 6, 1011.7917, 1070.75],
    ['worst-of-autocallable-contingent-coupon-note', '2', [95, 85, ...times(9, 75)], 90, 12, 1117.9167, 1141.5],
    ['worst-of-autocallable-contingent-coupon-note', '3', [40, 45, ...times(9, 75)], 40, 12, 500, 500],
    ['worst-of-autocallable-contingent-coupon-note-without-memory', '1', [105, 115, ...times(3, 100)], 100, 2, 1010, 1020],
    ['worst-of-autocallable-contingent-coupon-note-without-memory', '2', [95, 85, ...times(3, 80)], 90, 6, 1010, 1030],
    ['worst-of-autocallable-contingent-coupon-note-without-memory', '3', [40, 45, ...times(3, 80)], 40, 6, 479.0397, 479.0397],
    ['autocallable-contingent-coupon-note-with-a-daily-barrier', '1', [105, 110, 100, 100], 100, 6, 1015.875, 1031.75],
    ['autocallable-contingent-coupon-note-with-a-daily-barrier', '2', [95, 85, 65, 65], 105, 15, 1015.875, 1047.625],
    ['autocallable-contingent-coupon-note-with-a-daily-barrier', '3', [95, 95, 90, 90], 70, 15, 1015.875, 1079.375],
    ['autocallable-contingent-coupon-note-with-a-daily-barrier', '4', [65, 60, 65, 65], 50, 15, 500, 500],
    ['worst-of-callable-contingent-coupon-note', '1', [95, 85, ...times(21, 72)], 90, 24, 1009.4167, 1028.25],
    ['worst-of-callable-contingent-coupon-note', '2', [95, 85, ...times(21, 72)], 70, 24, 1000, 1018.8333],
    ['worst-of-callable-contingent-coupon-note', '3', [55, 60, ...times(21, 72)], 40, 24, 400, 400],
  ])('%s, example %s', (slug, _, reviews, final, months, payment, total) => {
    const outcome = run(slug, reviews, final)
    expect(outcome.months).toBe(months)
    expect(outcome.payment).toBeCloseTo(payment, 2)
    expect(outcome.totalPaid).toBeCloseTo(total, 2)
  })

  // The call dates run from October 2024, month 6, to January 2027, month 33; the last payment is from the table.
  it.each([[160, 1006.834], [100, 1006.834], [70, 1006.834], [69.99, 699.9], [50, 500], [0, 0]])('callable-contingent-coupon-note: a final level of %s pays %s', (final, pays) => {
    expect(run('callable-contingent-coupon-note', times(35, 60), final).payment).toBeCloseTo(pays, 2)
  })

  // Called on its first call date, it pays principal and that month's coupon.
  it.each([['callable-contingent-coupon-note', 35, 1006.834], ['worst-of-callable-contingent-coupon-note', 23, 1009.4167]])('%s: the issuer can call first in month 6', (slug, count, pays) => {
    const outcome = run(slug, times(count, 80), 100, { issuerCallsOnReview: 1 })
    expect(outcome.months).toBe(6)
    expect(outcome.payment).toBeCloseTo(pays, 2)
  })

  // The examples in 2019's filing add the $29.30 coupon to the amounts they state. Levels are the worst stock's, as percentages.
  it('worst-of-fixed-coupon-autocallable-note: its two hypothetical determination dates and five examples', () => {
    const slug = 'worst-of-fixed-coupon-autocallable-note'
    const { product } = sampleBySlug(slug)!
    const worst = (...levels: number[]) => basketLevelFrom(product.underlier as BasketUnderlier, levels)
    // The redemption threshold of each date calls it, and a hair below does not.
    for (const [date, threshold] of [[1, 95], [2, 90], [3, 85], [4, 80]]) {
      const at = (level: number) => run(slug, [...times(date - 1, 70), level, ...times(4 - date, 70)], 100).months
      expect(at(threshold)).toBe(3 + 3 * date)
      expect(at(threshold - 0.01)).toBe(18)
    }
    const called = run(slug, [worst(97.5, 295 / 3, 85), worst(92.75, 280 / 3, 95), 70, 70], 100)
    expect(called.months).toBe(9)
    expect(called.payment).toBeCloseTo(1029.3, 6)
    for (const [levels, pays] of [[[125, 350 / 3, 150], 1000], [[55, 200 / 3, 75], 550], [[86.25, 55, 50], 500], [[50, 55, 85], 500], [[40, 55, 50], 400]] as Array<[number[], number]>) {
      expect(run(slug, times(4, 70), worst(...levels)).payment).toBeCloseTo(pays + 29.3, 6)
    }
  })

  it.each([[160, 1012.084], [100, 1012.084], [50, 1012.084], [49.99, 511.984], [0, 12.084]])('monthly-worst-of-fixed-coupon-autocallable-note: a final level of %s pays %s', (final, pays) => {
    const { product } = sampleBySlug('monthly-worst-of-fixed-coupon-autocallable-note')!
    const reviews = times(reviewDates(product).length - 1, 60)
    expect(run('monthly-worst-of-fixed-coupon-autocallable-note', reviews, final).payment).toBeCloseTo(pays, 2)
  })

  // The filing's own call table, at the final rate of 37.50% a year: call threshold, and call price.
  it.each([[1, 100, 1187.5], [2, 95, 1375], [3, 90, 1562.5], [4, 85, 1750], [5, 80, 1937.5], [6, 75, 2125]])('worst-of-step-down-autocallable-note: on date %s, %s calls it at %s', (date, threshold, price) => {
    const levels = [...times(date - 1, 60), threshold, ...times(6 - date, 60)]
    const outcome = run('worst-of-step-down-autocallable-note', levels.slice(0, 5), levels[5])
    expect(outcome.months).toBe(date * 6)
    expect(outcome.payment).toBeCloseTo(price, 6)
    const below = levels.map((level) => (level === threshold ? threshold - 0.01 : level))
    expect(run('worst-of-step-down-autocallable-note', below.slice(0, 5), below[5]).payment).toBeCloseTo(1000, 6)
  })

  // Examples 4 and 5: never called, the worst asset ending at 50% and at 40%.
  it.each([[50, 1000], [40, 400]])('worst-of-step-down-autocallable-note: not called, a final level of %s pays %s', (final, pays) => {
    expect(run('worst-of-step-down-autocallable-note', times(5, 60), final).payment).toBeCloseTo(pays, 6)
  })

  // The table of coupons, for $10.00 of principal to four decimals, and Examples 2 and 3: 70% repays principal, and 30% pays $3.00 of it.
  it('worst-of-callable-floating-coupon-note: its table of coupons and examples', () => {
    const { product } = sampleBySlug('worst-of-callable-floating-coupon-note')!
    const at = (final: number, lastReferenceRate: number, choices = {}) =>
      redemptionOutcome(product, [], { initial: 100, final, lastReferenceRate }, { referenceRates: times(7, lastReferenceRate), ...choices })
    for (const [reference, coupon] of [[0.05, 0.1938], [0.03, 0.1438], [0, 0.0688], [-0.02, 0.0188], [-0.03, 0], [-0.05, 0]]) {
      const paid = at(70, reference).coupons[0].paid / 100
      expect(Math.abs(paid - coupon)).toBeLessThan(0.000051)
      expect(at(70, reference).payment / 100).toBeCloseTo(10 + paid, 9)
      expect(at(30, reference).payment / 100).toBeCloseTo(3 + paid, 9)
    }
    expect(at(70, 0.03, { issuerCallsOnReview: 1 })).toMatchObject({ months: 3, payment: expect.closeTo(1014.375, 6) })
  })
})
