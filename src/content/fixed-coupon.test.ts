import { describe, expect, it } from 'vitest'
import { redemptionOutcome } from '../domain/autocall'
import type { Coupon, Product } from '../domain/note'
import { startingProduct } from '../domain/starting-note'
import { payoffLabels } from './chart-labels'
import { couponCell, couponClosingSteps, couponFormula, explainCoupons, pathScenarios, redemptionSteps } from './autocall'
import { marketingNames, productCategory } from './names'
import { summarize } from './summary'

// Synthetic: the worked example in docs/coupon.md. An 18-month note of 1,000, a fixed coupon of 12% a year paid quarterly (30 a review),
// a quarterly autocall from month 6 with a trigger of 95% stepping −5%, and a 60% downside barrier.
const product = (coupon: Partial<Coupon> = {}): Product => ({
  ...startingProduct,
  term: { months: 18 },
  redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'quarterly' }, trigger: 0.95, triggerStep: -0.05, firstReviewMonth: 6, callAmount: 0 }] },
  coupon: { schedule: { frequency: 'quarterly' }, rate: 0.12, ...coupon },
  payoff: { participations: [{ direction: 'downside', rate: 1, barrier: { level: 0.6, observation: 'final' } }] },
})
const bullet: Product = { ...product({ schedule: { frequency: 'monthly' }, rate: 0.06 }), term: { months: 12 }, redemption: { kind: 'bullet' } }
// A level on each call review before the last, in months 6 to 15.
const called = [92, 91, 90, 90]
const neverCalled = [90, 85, 80, 75]
const text = (segments: Array<{ text: string }>) => segments.map((segment) => segment.text).join('')

describe('a fixed coupon in the summary', () => {
  it('names it fixed and says it is paid whatever the underlier does, with no barrier or memory', () => {
    const segments = summarize(product())
    expect(text(segments)).toMatch(/\. It pays a fixed coupon of 12% a year \(3% a review\) on each quarterly review, whatever the underlier does\.$/)
    expect(segments.some((segment) => segment.concept === 'coupon-barrier' || segment.concept === 'memory')).toBe(false)
  })
})

describe('a fixed coupon in the rule', () => {
  it('pays on each coupon review with no test', () => {
    expect(text(couponFormula(product())[0].segments)).toBe('On each coupon review until it ends, pay Principal × Rate × Months between coupon reviews ÷ 12, whatever the level. A coupon review on the date the product ends pays with it')
  })
})

describe('a fixed coupon in the calculation', () => {
  it('lists a coupon step on each review up to the call, then the call with its coupon and the total paid', () => {
    const steps = redemptionSteps(product(), redemptionOutcome(product(), called, { initial: 100, final: 90 }))
    const couponSteps = steps.filter((step) => step.title.startsWith('Coupon on'))
    expect(couponSteps.map(({ title, how, value }) => [title, how, value])).toEqual([1, 2, 3].map((review) => [`Coupon on review ${review} of 6, month ${review * 3}`, 'Fixed, paid whatever the level: 1,000 × 12% × 3/12 = 30', '30']))
    expect(steps.find((step) => step.title === 'Redemption')).toMatchObject({ how: 'Called on review 2, after 9 months: principal × (1 + 0%) + coupon 30', value: '1,030' })
    expect(steps.find((step) => step.title === 'Total paid')).toMatchObject({ value: '1,090' })
  })

  it('closes a product that ran to the end with the payoff, the last coupon, the total and the total return', () => {
    const outcome = redemptionOutcome(product(), neverCalled, { initial: 100, final: 50 })
    expect(couponClosingSteps(product(), outcome)).toMatchObject([
      { title: 'Paid at maturity', how: '500 from the payoff + coupon 30 on the last review', value: '530' },
      { title: 'Total paid', value: '680' },
      { title: 'Total return', value: '−32%' },
      { title: 'Annualised return', value: '−24.83% a year' },
    ])
  })

  it('groups the coupons of a bullet note, which reads no level, and keeps the last on its own', () => {
    const steps = redemptionSteps(bullet, redemptionOutcome(bullet, [], { initial: 100, final: 90 }))
    expect(steps.map(({ title, value }) => [title, value])).toEqual([['Coupons on reviews 1–11 of 12, months 1–11', '55'], ['Coupon on review 12 of 12, month 12', '5']])
    expect(steps[0].how).toBe('Fixed, paid whatever the level: 11 × 1,000 × 6% × 1/12 = 55')
  })

  it('shows the working in the review table', () => {
    const outcome = redemptionOutcome(product(), called, { initial: 100, final: 90 })
    expect(couponCell(product(), outcome.coupons[0])).toBe('1,000 × 12% × 3/12 = 30')
  })
})

describe('a fixed coupon in the outcome sentence', () => {
  it('says every review it lasted for paid, whatever the underlier did', () => {
    expect(explainCoupons(product(), redemptionOutcome(product(), called, { initial: 100, final: 90 }))).toBe('It paid its fixed coupon on each of the 3 coupon reviews it lasted for, whatever the underlier did: 90 in coupons. In all it paid 1,090, a total return of +9% over 9 months, or 12.55% a year.')
  })
})

describe('the paths with a fixed coupon', () => {
  it('has the autocall paths only, since a fixed coupon reads no level', () => {
    const names = pathScenarios(product(), 100).map(({ name }) => name)
    expect(names.some((name) => /coupon/i.test(name))).toBe(false)
    expect(names.length).toBeGreaterThan(0)
  })

  it('has none for a bullet note', () => {
    expect(pathScenarios(bullet, 100)).toEqual([])
  })
})

describe('a fixed coupon in the chart labels', () => {
  it('adds the last coupon to the pieces that repay principal, at every level', () => {
    expect(payoffLabels(product()).payoff).toBe('Repays principal 1,000, plus the last coupon 30')
  })
})

describe('the names of a note with a fixed coupon', () => {
  it('gives no contingent coupon or coupon barrier name, no Express certificate, and keeps the autocall and Yield Enhancement', () => {
    const names = marketingNames(product()).map(({ name }) => name)
    expect(names).toContain('Autocallable note')
    expect(names).not.toContain('Contingent coupon note')
    expect(names).not.toContain('Coupon barrier note')
    expect(names).not.toContain('Express certificate')
    expect(productCategory(product())).toBe('Yield Enhancement')
  })

  it('calls it a Fixed coupon note, in cash or delivery and with or without a call, where a fall can cost principal', () => {
    const name = marketingNames(product()).find((entry) => entry.name === 'Fixed coupon note')
    expect(name).toMatchObject({ vocabulary: 'Market usage', concepts: ['coupon'] })
    expect(name?.reason).toContain('not an ordinary bond')
    const stock: Product = { ...product(), settlement: 'delivery', underlier: { kind: 'single', components: [{ asset: { kind: 'equity', name: 'Synthetic Co' } }], determination: { initial: { kind: 'given', level: 100 }, final: { kind: 'final-date' } } } }
    expect(marketingNames(stock).map((entry) => entry.name)).toEqual(['Autocallable note', 'Fixed coupon note', 'Barrier reverse convertible'])
    expect(marketingNames({ ...bullet, payoff: product().payoff }).map((entry) => entry.name)).toEqual(['Fixed coupon note'])
  })

  it.each<[string, Product]>([
    ['a contingent coupon', product({ barrier: 0.6 })],
    ['a floating coupon', product({ rate: { reference: 'Synthetic rate', spread: 0.02 } as Coupon['rate'] })],
    ['a share in a rise', { ...product(), payoff: { participations: [{ direction: 'downside', rate: 1 }, { direction: 'upside', rate: 1 }] } }],
    ['protection', { ...bullet, payoff: { participations: [{ direction: 'downside', rate: 1 }], principalProtection: 0.9 } }],
    ['no downside participation', { ...bullet, payoff: { participations: [] } }],
    ['no coupon', { ...product(), coupon: undefined }],
    ['a deposit', { ...bullet, wrapper: 'deposit' }],
  ])('does not call a product with %s a Fixed coupon note', (_, other) => {
    expect(marketingNames(other).map(({ name }) => name)).not.toContain('Fixed coupon note')
  })

  it('does not call a protected note with a fixed coupon a Capital Protection Certificate with Coupon, whose coupon depends on the underlier', () => {
    const protectedNote: Product = { ...bullet, payoff: { participations: [], principalProtection: 1 } }
    expect(marketingNames(protectedNote).find(({ name }) => name === 'Principal-protected note')?.reason).not.toContain('Certificate with Coupon')
  })
})
