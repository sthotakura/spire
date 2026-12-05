import { describe, expect, it } from 'vitest'
import { redemptionOutcome } from '../domain/autocall'
import { type Product } from '../domain/note'
import { startingProduct } from '../domain/starting-note'
import { couponCell, couponFormula, explainCoupons, redemptionSteps, reviewTableRows } from './autocall'
import { marketingNames, productCategory } from './names'
import { summarize } from './summary'

// Shaped like the worked example in docs/range-accrual.md, over two years: 8% a year quarterly, accruing on each day a synthetic 10-year
// rate is at or below 5%, an issuer call on any quarterly review from month 12, and principal at maturity.
const note = (overrides: Partial<Product> = {}): Product => ({
  ...startingProduct,
  term: { months: 24 },
  redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'issuer-call', schedule: { frequency: 'quarterly' }, firstReviewMonth: 12, callAmount: 0 }] },
  coupon: { schedule: { frequency: 'quarterly' }, rate: 0.08, accrual: { reference: 'Synthetic 10-year rate', upperBound: 0.05 } },
  payoff: { participations: [] },
  ...overrides,
})
const shares = [1, 0.9, 0.5, 0, 1, 1, 1]
const outcomeOf = (product: Product, issuerCallsOnReview?: number) => redemptionOutcome(product, [], { initial: 100, final: 100, lastAccrualShare: 1 }, { issuerCallsOnReview, accrualShares: shares })
const sentence = (product: Product) => summarize(product).map(({ text }) => text).join('')

describe('the words for a range accrual', () => {
  it('states its rate, reference and bound in the summary', () => {
    expect(sentence(note())).toContain('It pays a range accrual coupon of 8% a year (2% a review) on each quarterly review, in proportion to the days Synthetic 10-year rate is at or below 5%.')
  })

  it('states a lower bound beside the upper one, in the summary, the payment rule, the explanation and the name', () => {
    const banded = note({ coupon: { schedule: { frequency: 'quarterly' }, rate: 0.08, accrual: { reference: 'Synthetic overnight rate', upperBound: 0.033, lowerBound: 0.02 } } })
    expect(sentence(banded)).toContain('in proportion to the days Synthetic overnight rate is at or above 2% and at or below 3.3%.')
    expect(couponFormula(banded)[0].segments.map((segment) => segment.text).join('')).toContain('a day is in range when 2% ≤ Synthetic overnight rate ≤ 3.3%')
    expect(explainCoupons(banded, outcomeOf(banded))).toContain('in proportion to the days Synthetic overnight rate was at or above 2% and at or below 3.3%')
    expect(marketingNames(banded).find(({ name }) => name === 'Range accrual note')?.reason).toContain('is in range, at or above 2% and at or below 3.3%:')
  })

  it('gives the share of days in range in the payment rule', () => {
    const text = couponFormula(note())[0].segments.map((segment) => segment.text).join('')
    expect(text).toContain('Principal × Rate × Days in range ÷ Days in the period × Months between coupon reviews ÷ 12')
    expect(text).toContain('a day is in range when Synthetic 10-year rate ≤ 5%')
  })

  it('works out each review with its share', () => {
    const outcome = outcomeOf(note())
    expect(couponCell(note(), outcome.coupons[1])).toBe('1,000 × 8% × 90% × 3/12 = 18')
    expect(couponCell(note(), outcome.coupons[3])).toBe('1,000 × 8% × 0% × 3/12 = 0')
    const how = redemptionSteps(note(), outcome).map((step) => step.how)
    expect(how).toContain('Range accrual, 90% of the days in range, paid whatever the level: 1,000 × 8% × 90% × 3/12 = 18')
  })

  // The last review always stands alone: it pays with the payment at the end.
  it('groups reviews only while the share stays the same', () => {
    const steps = redemptionSteps(note(), outcomeOf(note()))
    expect(steps.filter(({ title }) => title.startsWith('Coupon')).map(({ title }) => title)).toEqual([
      'Coupon on review 1 of 8, month 3', 'Coupon on review 2 of 8, month 6', 'Coupon on review 3 of 8, month 9', 'Coupon on review 4 of 8, month 12',
      'Coupons on reviews 5–7 of 8, months 15–21', 'Coupon on review 8 of 8, month 24',
    ])
  })

  it('says how the coupons went: how many paid in full and how many paid nothing', () => {
    expect(explainCoupons(note(), outcomeOf(note()))).toMatch(/^It paid its range accrual coupon on each of the 8 coupon reviews it lasted for, whatever the underlier did, in proportion to the days Synthetic 10-year rate was at or below 5%; 5 paid in full, every day in range, and 1 paid nothing, no day in range: 128 in coupons\./)
  })

  it('lists every coupon review in the review table, even where no level is read', () => {
    const rows = reviewTableRows(note({ redemption: { kind: 'bullet' } }))
    expect(rows.map(({ date }) => date.month)).toEqual([3, 6, 9, 12, 15, 18, 21, 24])
    expect(rows.at(-1)).toMatchObject({ final: true })
  })

  it('places a note that only repays principal in no Swiss category, and names the range accrual in a name\'s reason', () => {
    expect(productCategory(note())).toBeUndefined()
    expect(productCategory(note({ coupon: { schedule: { frequency: 'quarterly' }, rate: 0.08 } }))).toBe('Yield Enhancement')
    expect(marketingNames(note()).map(({ name }) => name)).toContain('Callable note')
    expect(marketingNames(note()).find(({ name }) => name === 'Range accrual note')?.reason).toContain('Synthetic 10-year rate is in range, at or below 5%')
    const delivering = note({
      redemption: { kind: 'bullet' },
      settlement: 'delivery',
      payoff: { participations: [{ direction: 'downside', rate: 1, barrier: { level: 0.6, observation: 'final' } }] },
      underlier: { kind: 'single', components: [{ asset: { kind: 'equity', name: 'Synthetic Co' } }], determination: { initial: { kind: 'given', level: 100 }, final: { kind: 'final-date' } } },
    })
    expect(marketingNames(delivering).map(({ name }) => name)).not.toContain('Barrier reverse convertible')
  })
})
