import { describe, expect, it } from 'vitest'
import { paymentBreakdown, type Product, type SingleProduct } from '../domain/note'
import { calculationSteps } from './calculation'
import { payoffLabels } from './chart-labels'
import { sampleBySlug } from './examples'
import { paymentFormula, paymentInWords } from './formula'
import { marketingNames, productCategory } from './names'
import { explainOutcome } from './outcome'
import { structureLines } from './structure-json'
import { summarize } from './summary'

// Synthetic: the equity index example in docs/wedding-cake.md, and the Wedding cake note sample on a synthetic rate.
const onIndex: SingleProduct = {
  wrapper: 'note',
  redemption: { kind: 'bullet' },
  term: { months: 12 },
  underlier: { kind: 'single', components: [{ asset: { kind: 'equity-index', name: 'Synthetic Index' } }], determination: { initial: { kind: 'given', level: 100 }, final: { kind: 'final-date' } } },
  payoff: { participations: [], tieredRange: { tiers: [{ lowerBound: 0.85, upperBound: 1.2, amount: 0.15 }, { lowerBound: 0.7, upperBound: 1.35, amount: 0.075 }, { lowerBound: 0.55, upperBound: 1.5, amount: 0.05 }] } },
  principalAmount: 1000,
}
const onRate = sampleBySlug('wedding-cake-note')!.product
const sentence = (product: Product) => summarize(product).map(({ text }) => text).join('')
const indexAt = (final: number) => paymentBreakdown(onIndex, { initial: 100, final })
const rateAt = (finalRate: number) => paymentBreakdown(onRate, { initial: Number.NaN, final: Number.NaN, finalRate })

describe('a tiered range return in words', () => {
  it('states the ranges as a share of the initial level on an index', () => {
    expect(sentence(onIndex)).toBe('A 1-year note that redeems at maturity and pays a tiered range return on Synthetic Index, measured point-to-point from 100, with fixed returns of 15% from 85% to 120%, 7.5% from 70% to 135% and 5% from 55% to 150% of the initial level, and principal alone outside them.')
  })

  it('states the ranges as rates on a rate, read on the final date', () => {
    expect(sentence(onRate)).toBe('A 1-year note that redeems at maturity and pays a tiered range return on Synthetic 6-month rate, read on the final date, with fixed returns of 10% for a rate from 5.25% to 5.5%, 8% from 5.125% to 5.625% and 6% from 4.75% to 5.75%, and principal alone outside them.')
    expect(summarize(onRate).find(({ text }) => text === 'tiered range return')?.concept).toBe('tiered-range')
  })

  it('states an issuer call and a coupon beside the ranges on a rate', () => {
    const callable: Product = { ...onRate, redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'issuer-call', schedule: { frequency: 'quarterly' }, callAmount: 0 }] }, coupon: { schedule: { frequency: 'quarterly' }, rate: 0.04 } }
    expect(sentence(callable)).toBe('A 1-year note that the issuer may call early on any quarterly review before maturity, repaying principal, and otherwise redeems at maturity and pays a tiered range return on Synthetic 6-month rate, read on the final date, with fixed returns of 10% for a rate from 5.25% to 5.5%, 8% from 5.125% to 5.625% and 6% from 4.75% to 5.75%, and principal alone outside them. It pays a fixed coupon of 4% a year (1% a review) on each quarterly review, whatever the underlier does.')
  })

  it('reads the rate itself in the formula and the words', () => {
    expect(paymentFormula(onRate)[0].segments.map(({ text }) => text).join('')).toBe('Rate on the final date')
    expect(paymentInWords(onRate)).toBe('If Synthetic 6-month rate is from 5.25% to 5.5% on the final date, both included, the payment is 1,100, principal plus a fixed 10%. Otherwise, from 5.125% to 5.625%, it is 1,080, principal plus a fixed 8%. Otherwise, from 4.75% to 5.75%, it is 1,060, principal plus a fixed 6%. Outside every range it is principal, 1,000, so the payment never goes below principal.')
  })
})

describe('a tiered range return in the calculation', () => {
  it('lists each range, marking the one that pays, on an index', () => {
    const steps = calculationSteps(onIndex, indexAt(122), [122], [])
    const ranges = steps.filter(({ title }) => title.startsWith('Range'))
    expect(ranges.map(({ muted }) => muted)).toEqual([true, false, true])
    expect(ranges[0].how).toContain('is outside it')
    expect(ranges[2].how).toContain('inside it, but range 2 is narrower')
    expect(steps.find(({ title }) => title === 'Payment at maturity')?.value).toBe('1,075')
  })

  it('reads the rate on the final date, with ranges as rates', () => {
    const steps = calculationSteps(onRate, rateAt(0.056), [], [])
    expect(steps.map(({ title }) => title)).toEqual(['Synthetic 6-month rate on the final date', 'Range 1', 'Range 2', 'Range 3', 'Tiered range return', 'Payment at maturity', 'Annualised return'])
    expect(steps[0].value).toBe('5.6%')
    expect(steps[1].how).toBe('5.25% to 5.5% · the rate 5.6% is outside it')
    expect(steps[2].how).toBe('5.125% to 5.625% · the rate 5.6% is inside it, the narrowest range that holds it, so it pays')
    expect(steps[5].value).toBe('1,080')
  })

  it('explains the outcome', () => {
    expect(explainOutcome(onRate, rateAt(0.0505))).toBe('Synthetic 6-month rate was 5.05% on the final date, inside range 3, from 4.75% to 5.75%, so a fixed 6% is added to principal. The contractual payment is 1,060, 60 more than principal.')
    expect(explainOutcome(onRate, rateAt(0.04625))).toBe('Synthetic 6-month rate was 4.625% on the final date, outside every range, so nothing is added to principal. The contractual payment is 1,000, the same as principal.')
  })
})

describe('a tiered range return elsewhere', () => {
  it('is named a Wedding cake note on any underlier', () => {
    expect(marketingNames(onIndex).map(({ name }) => name)).toContain('Wedding cake note')
    expect(marketingNames(onRate).map(({ name }) => name)).toContain('Wedding cake note')
    expect(() => productCategory(onRate)).not.toThrow()
  })

  it('labels the steps on the chart', () => {
    expect(payoffLabels(onIndex)['tiered-range']).toBe('Pays 1,150, 1,075 or 1,050 by range')
  })

  it('tags the rate underlier’s final date as the final level in the JSON', () => {
    const lines = structureLines(onRate)
    expect(lines.find(({ text }) => text.includes('"final-date"'))?.concept).toBe('final-level')
    expect(lines.find(({ text }) => text.includes('"tiers"'))?.concept).toBe('tiered-range')
  })
})
