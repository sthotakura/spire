import { describe, expect, it } from 'vitest'
import { paymentAtEnd, redemptionOutcome, type RedemptionOutcome } from '../domain/autocall'
import { amortizationOf, floatingRateOf, inInitialFixedPeriod, issuerCallOf, maturityPayment, paymentBreakdown, productIssues, scheduleReviews, underlierReaders, validateProduct, type NoLevels, type Product } from '../domain/note'
import { startingProduct } from '../domain/starting-note'
import { amortizationFormula, amortizationInWords, amortizationSteps, explainAmortization } from './amortization'
import { couponClosingSteps, couponFormula, explainCoupons, explainRedemption, redemptionFormula, redemptionSteps } from './autocall'
import { repaymentSteps } from './calculation'
import { sampleBySlug } from './examples'
import { paymentFormula, paymentInWords, type FormulaLine } from './formula'
import { marketingNames, productCategory } from './names'
import { readingNoUnderlier, readingUnderlier, readingUnderlierAlone, withoutUnderlier } from './no-underlier.fixtures'
import { explainRepayment } from './outcome'
import { summarize } from './summary'

// What a coupon reads in a scenario: 4% a year, or 80% of days in range, on every review that reads one.
const couponInputs = (note: Product): { last: NoLevels; choices: { referenceRates?: number[]; accrualShares?: number[] } } => {
  const { coupon } = note
  if (coupon === undefined) return { last: {}, choices: {} }
  const before = scheduleReviews(note.term, coupon.schedule)!.filter(({ month }) => !inInitialFixedPeriod(coupon, month)).length - 1
  if (floatingRateOf(coupon) !== undefined) return { last: { lastReferenceRate: 0.04 }, choices: { referenceRates: Array<number>(before).fill(0.04) } }
  if (coupon.accrual !== undefined) return { last: { lastAccrualShare: 0.8 }, choices: { accrualShares: Array<number>(before).fill(0.8) } }
  return { last: {}, choices: {} }
}
const outcomeOf = (note: Product, issuerCallsOnReview?: number) => {
  const { last, choices } = couponInputs(note)
  return redemptionOutcome(note, [], last, { ...choices, issuerCallsOnReview })
}

describe('a product with a term that reads the underlier', () => {
  it.each(readingUnderlier)('%s needs one', (_, product) => {
    expect(validateProduct(product)).toEqual([])
    const issues = productIssues(withoutUnderlier(product))
    expect(issues.map(({ field }) => field)).toEqual(['underlier'])
  })

  it.each(readingUnderlierAlone)('%s reads it with no participation beside it', (name, product) => {
    expect(underlierReaders(product)).toEqual([name])
  })

  it('names every term that reads it, in one message', () => {
    const product: Product = { ...startingProduct, term: { months: 12 }, redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'quarterly' }, trigger: 1, callAmount: 0.08 }] }, payoff: { participations: [{ direction: 'upside', rate: 1 }] } }
    expect(validateProduct(withoutUnderlier(product))).toEqual(['Upside participation and the autocall read an underlier, so the product needs one.'])
  })
})

describe('a product with no term that reads an underlier', () => {
  it.each(readingNoUnderlier)('%s can have none', (_, product) => {
    expect(validateProduct(product)).toEqual([])
  })

  it.each(readingNoUnderlier)('%s can have one that nothing reads, and pays the same', (_, product) => {
    const withIndex: Product = { ...product, underlier: startingProduct.underlier }
    expect(validateProduct(withIndex)).toEqual([])
    const { last } = couponInputs(product)
    for (const final of [1, 50, 100, 250]) {
      expect(paymentAtEnd(product, last)).toBe(paymentAtEnd(withIndex, { initial: 100, final, ...last }))
      expect(maturityPayment(product, last)).toBe(maturityPayment(withIndex, { initial: 100, final, ...last }))
    }
  })
})

// The five samples with no underlier, and the same terms with the synthetic index they had before one could be left out.
const slugs = ['callable-fixed-to-floating-rate-note', 'callable-range-accrual-note', 'callable-range-accrual-note-from-year-three', 'range-accrual-note-on-an-overnight-rate', 'level-pay-amortizing-note']
describe('the samples with no underlier', () => {
  it.each(slugs)('%s pays what it paid with an index', (slug) => {
    const { product } = sampleBySlug(slug)!
    expect(product.underlier).toBeUndefined()
    const withIndex: Product = { ...product, underlier: startingProduct.underlier }
    const { last, choices } = couponInputs(product)
    for (const issuerCallsOnReview of issuerCallOf(product.redemption) ? [undefined, 1, 3] : [undefined]) {
      const none = redemptionOutcome(product, [], last, { ...choices, issuerCallsOnReview })
      expect(none.maturity).toBeUndefined()
      for (const final of [1, 50, 100, 250]) {
        const { maturity: _maturity, ...indexed } = redemptionOutcome(withIndex, [], { initial: 100, final, ...last }, { ...choices, issuerCallsOnReview })
        expect(none).toEqual(indexed)
      }
    }
  })
})

// An underlier that nothing reads stays valid, and the words say that it is not read.
describe('the words of a product with an underlier that nothing reads', () => {
  const indexed = (slug: string): Product => ({ ...sampleBySlug(slug)!.product, underlier: startingProduct.underlier })
  const reasonFor = (note: Product, name: string) => marketingNames(note).find((entry) => entry.name === name)?.reason

  it('say that no payment depends on it', () => {
    const amortizing = indexed('level-pay-amortizing-note')
    expect(amortizationInWords(amortizing)).toContain('No payment depends on the underlier.')
    expect(reasonFor(amortizing, 'Amortizing note')).toContain('No payment reads the underlier, so the note is fixed-rate debt')
  })

  it('say that an issuer call does not test it', () => {
    expect(reasonFor(indexed('callable-range-accrual-note'), 'Callable note')).toContain('not a test of the underlier')
  })
})

// The worked examples in docs/no-underlier.md.
describe('the worked examples', () => {
  it('pays 1,136 in all on the fixed to floating note at 4% throughout, not called', () => {
    expect(outcomeOf(sampleBySlug('callable-fixed-to-floating-rate-note')!.product).totalPaid).toBeCloseTo(1136, 8)
  })

  it('pays 1,135 on the callable deposit held to maturity, and 1,045 called in month 12', () => {
    const deposit = readingNoUnderlier.find(([name]) => name.startsWith('a deposit with a fixed coupon'))![1]
    expect(outcomeOf(deposit).totalPaid).toBeCloseTo(1135, 8)
    expect(outcomeOf(deposit, 1)).toMatchObject({ months: 12, endedBy: 'issuer-call' })
    expect(outcomeOf(deposit, 1).totalPaid).toBeCloseTo(1045, 8)
  })

  it('repays 1,050 on a deposit with a 5% minimum return', () => {
    const deposit = readingNoUnderlier.find(([name]) => name === 'a deposit with a minimum return')![1]
    expect(maturityPayment(deposit, {})).toBe(1050)
  })
})

describe('the levels of a scenario', () => {
  const plain = withoutUnderlier(startingProduct)
  const amortizing = readingNoUnderlier.find(([name]) => name === 'amortization')![1]
  const refused = 'A product with no underlier reads no level.'

  it.each(['initial', 'final', 'lowestClose', 'highestClose', 'finalRate'])('refuses %s with no underlier', (field) => {
    // A caller outside TypeScript can still pass one.
    const levels = { [field]: 100 } as NoLevels
    for (const product of [plain, amortizing]) {
      expect(() => maturityPayment(product, levels)).toThrow(refused)
      expect(() => paymentAtEnd(product, levels)).toThrow(refused)
      expect(() => redemptionOutcome(product, [], levels)).toThrow(refused)
    }
  })

  it('refuses a review level, and has no breakdown', () => {
    expect(() => redemptionOutcome(plain, [100], {})).toThrow()
    expect(() => paymentBreakdown(plain, { initial: 100, final: 100 })).toThrow('no payoff to break down')
  })

  it('refuses a scenario with no levels when the product has an underlier, except an amortizing one', () => {
    for (const price of [maturityPayment, paymentAtEnd]) expect(() => price(startingProduct, {})).toThrow()
    expect(() => redemptionOutcome(startingProduct, [], {})).toThrow()
    const indexed: Product = { ...amortizing, underlier: startingProduct.underlier }
    expect(redemptionOutcome(indexed, [], {}).totalPaid).toBeCloseTo(redemptionOutcome(amortizing, [], {}).totalPaid, 12)
    expect(paymentAtEnd(indexed, {})).toBeCloseTo(paymentAtEnd(amortizing, {}), 12)
    expect(() => maturityPayment(indexed, {})).toThrow()
  })
})

describe('the words of a product with no underlier', () => {
  const textOf = (lines: FormulaLine[]) => lines.map(({ lead, segments }) => `${lead ?? ''} ${segments.map(({ text }) => text).join('')}`)
  // Every sentence, rule and step the panel shows for the product in one scenario, built as the app builds them.
  const words = (note: Product, outcome: RedemptionOutcome): string[] => {
    const steps = amortizationOf(note.redemption) !== undefined
      ? amortizationSteps(note, outcome)
      : [...redemptionSteps(note, outcome), ...repaymentSteps(note), ...couponClosingSteps(note, outcome)]
    const rules = amortizationOf(note.redemption) !== undefined
      ? [...textOf(amortizationFormula()), amortizationInWords(note), explainAmortization(note, outcome)]
      : [...textOf([...paymentFormula(note), ...couponFormula(note), ...redemptionFormula(note)]), paymentInWords(note), explainRepayment(note), explainRedemption(note, outcome), ...(note.coupon ? [explainCoupons(note, outcome)] : [])]
    return [summarize(note).map(({ text }) => text).join(''), ...rules, ...steps.flatMap((step) => [step.title, step.how, step.value].map(String)), ...marketingNames(note).map(({ reason }) => reason)]
  }

  it.each(readingNoUnderlier)('%s: name no underlier and no level of one', (_, product) => {
    expect(productCategory(product)).toBeUndefined()
    for (const call of issuerCallOf(product.redemption) ? [undefined, 1, 4] : [undefined]) {
      for (const text of words(product, outcomeOf(product, call))) expect(text).not.toMatch(/underlier|final level|initial level|whatever the level|Synthetic Index|NaN|undefined/i)
    }
  })

  it('say what it repays', () => {
    const [plain] = readingNoUnderlier
    expect(explainRepayment(plain[1])).toBe('It repays its principal of 1,000 at maturity.')
    expect(repaymentSteps(plain[1]).map(({ title, value }) => [title, value])).toEqual([['Payment at maturity', '1,000'], ['Annualised return', '0% a year']])
  })

  it('end the steps with the total paid and the returns when there is a coupon', () => {
    const fixed = readingNoUnderlier.find(([name]) => name === 'a fixed coupon, as a bullet')![1]
    expect(couponClosingSteps(fixed, outcomeOf(fixed)).map(({ title }) => title)).toEqual(expect.arrayContaining(['Total paid', 'Total return', 'Annualised return']))
  })
})
