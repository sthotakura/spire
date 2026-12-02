import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { startingProduct } from '../domain/starting-note'
import { redemptionOutcome } from '../domain/autocall'
import { deliveryFrom, paymentBreakdown, reviewDates } from '../domain/note'
import { sameProduct, sampleBySlug, sampleGroups, sampleProducts } from './examples'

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
  const instalments = redemptionOutcome(product, [], { initial: 100, final: 100 }).instalments!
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
