import { describe, expect, it } from 'vitest'
import { basketBreakdown, paymentBreakdown, validateProduct, type BasketUnderlier, type Product } from '../domain/note'
import { calculationSteps } from './calculation'
import { paymentFormula, paymentInWords } from './formula'
import { explainOutcome } from './outcome'
import { isHighlighted } from './selection'
import { structureLines } from './structure-json'
import { sampleBySlug } from './examples'
import { marketingNames } from './names'
import { rankNames, summarize } from './summary'

// The worked example in docs/basket.md: Synthetic Index A starts at 100 and Synthetic Co at 40, each weighted 50%.
const basket: BasketUnderlier = {
  kind: 'basket',
  components: [
    { asset: { kind: 'equity-index', name: 'Synthetic Index A' }, weight: 0.5 },
    { asset: { kind: 'equity', name: 'Synthetic Co' }, weight: 0.5 },
  ],
  determination: {
    initial: { kind: 'given', levels: [{ asset: 'Synthetic Index A', level: 100 }, { asset: 'Synthetic Co', level: 40 }] },
    final: { kind: 'final-date' },
    basketReturn: { kind: 'weighted' },
  },
}
const note: Product = {
  wrapper: 'note',
  redemption: { kind: 'bullet' },
  term: { months: 36 },
  underlier: basket,
  payoff: { participations: [{ direction: 'downside', barrier: { level: 0.7, observation: 'final' }, rate: 1 }, { direction: 'upside', rate: 1 }] },
  principalAmount: 1000,
}
const weighted = (a: number, b: number): Product => ({ ...note, underlier: { ...basket, components: [{ ...basket.components[0], weight: a }, { ...basket.components[1], weight: b }] } })
const sentence = (n: Product) => summarize(n).map(({ text }) => text).join('')
// Index A +30% and Co −10% make a basket level of 110.
const measured = basketBreakdown(basket, [[130], [36]])
const breakdown = paymentBreakdown(note, measured.levels)

describe('a basket in words', () => {
  it('names an equally weighted basket and its assets', () => {
    expect(sentence(note)).toBe('A 3-year note that redeems at maturity and pays 100% of the upside and 100% of the downside of an equally weighted basket of Synthetic Index A and Synthetic Co, measured point-to-point from each asset’s initial level, with a downside barrier at 70% of the initial basket level.')
    expect(summarize(note).find(({ text }) => text === 'equally weighted basket')?.concept).toBe('basket-return')
    expect(summarize(note).find(({ text }) => text === 'Synthetic Co')?.concept).toBe('asset')
  })

  it('states unequal weights beside each asset, to two decimal places of a percent', () => {
    expect(sentence(weighted(0.6667, 0.3333))).toContain('of a weighted basket of Synthetic Index A (66.67%) and Synthetic Co (33.33%),')
    expect(summarize(weighted(0.6667, 0.3333)).find(({ text }) => text === '(66.67%)')?.concept).toBe('asset')
  })

  it('writes the payment rule for the basket level', () => {
    const lines = paymentFormula(note).map(({ lead, segments }) => `${lead ? `${lead} = ` : ''}${segments.map((segment) => segment.text).join('')}`)
    expect(lines).toEqual([
      'Asset return = Final level ÷ Initial level − 1, for each asset',
      'Return = Sum of Weight × Asset return',
      'Basket level = 100 × (1 + Return)',
      'Payment = Principal × (1 + Upside × max(Return, 0) + Downside × min(Return, 0))',
      'downside only when Basket level < Downside barrier × 100',
      'floored at 0',
    ])
    expect(paymentInWords(note)).toBe('Each 1% rise in the basket adds 1% of principal, and each 1% fall takes 1% away, but only if the basket ends below 70% of its initial level. The payment never goes below zero.')
  })

  it('explains the outcome for the basket', () => {
    expect(explainOutcome(note, breakdown)).toBe('The basket rose 10%. Upside participation of 100% adds 10% to principal. The contractual payment is 1,100, 100 more than principal.')
  })
})

describe('a basket in the calculation', () => {
  it('measures each asset, then weights the returns into the basket level the payoff reads', () => {
    const steps = calculationSteps(note, breakdown, [], [], measured)
    expect(steps.slice(0, 5).map(({ title, how, value, concept }) => [title, how, value, concept])).toEqual([
      ['Synthetic Index A return', '130 ÷ 100 − 1', '+30%', 'determination'],
      ['Synthetic Co return', '36 ÷ 40 − 1', '−10%', 'determination'],
      ['Basket return', '50% × +30% + 50% × −10%', '+10%', 'basket-return'],
      ['Basket level', '100 × (1 + 10%)', '110', 'basket-return'],
      ['Downside barrier', '70% × 100 · basket level 110 is not below it, so a fall does not reduce principal', '70', 'barrier'],
    ])
    expect(steps.find(({ title }) => title === 'Payment at maturity')?.value).toBe('1,100')
  })

  it('says the basket level, not a final level, is not below the downside barrier', () => {
    // Index A −10% and Co −10% leave the basket at 90, above a downside barrier at 70.
    const fall = basketBreakdown(basket, [[90], [36]])
    const steps = calculationSteps(note, paymentBreakdown(note, fall.levels), [], [], fall)
    expect(steps.find(({ title }) => title === 'Downside participation')?.how).toBe('100% × min(−10%, 0) · the basket level is not below the downside barrier')
    expect(steps.find(({ title }) => title === 'Upside participation')?.how).toBe('100% × max(−10%, 0) · applies only when the return is positive')
  })

  it('averages each asset before measuring its return', () => {
    const averaged: BasketUnderlier = { ...basket, determination: { ...basket.determination, final: { kind: 'averaging', observationCount: 2 } } }
    const averagedNote: Product = { ...note, underlier: averaged }
    const levels = basketBreakdown(averaged, [[110, 130], [44, 36]])
    const titles = calculationSteps(averagedNote, paymentBreakdown(averagedNote, levels.levels), [], [], levels).slice(0, 4).map(({ title, how, value }) => `${title}: ${how} = ${value}`)
    expect(titles).toEqual(['Final level of Synthetic Index A: (110 + 130) ÷ 2 = 120', 'Synthetic Index A return: 120 ÷ 100 − 1 = +20%', 'Final level of Synthetic Co: (44 + 36) ÷ 2 = 40', 'Synthetic Co return: 40 ÷ 40 − 1 = +0%'])
  })
})

describe('a basket in the structure JSON', () => {
  it('puts each weight on its asset and the basket return in the determination', () => {
    const lines = structureLines(note)
    expect(lines.filter(({ concept }) => concept === 'asset').map(({ text }) => text.trim())).toContain('"weight": 0.5')
    expect(lines.find(({ text }) => text.includes('"level": 40'))?.concept).toBe('initial-level')
    expect(lines.filter(({ concept }) => concept === 'basket-return').map(({ text }) => text.trim())).toEqual(['"basketReturn": {', '"kind": "weighted"', '}'])
  })

  it('highlights the basket return with the determination and the underlier', () => {
    expect(isHighlighted('determination', 'basket-return')).toBe(true)
    expect(isHighlighted('underlier', 'basket-return')).toBe(true)
    expect(isHighlighted('asset', 'basket-return')).toBe(false)
  })
})

// The worked example in docs/worst-of.md: Synthetic Index A starts at 100 and Synthetic Index B at 50, and nothing is weighted.
const ranked = (kind: 'worst-of' | 'best-of', final: BasketUnderlier['determination']['final'] = { kind: 'final-date' }): BasketUnderlier => ({
  kind: 'basket',
  components: [{ asset: { kind: 'equity-index', name: 'Synthetic Index A' } }, { asset: { kind: 'equity-index', name: 'Synthetic Index B' } }],
  determination: {
    initial: { kind: 'given', levels: [{ asset: 'Synthetic Index A', level: 100 }, { asset: 'Synthetic Index B', level: 50 }] },
    final,
    basketReturn: { kind },
  },
})
const rankedNote = (kind: 'worst-of' | 'best-of', payoff: Product['payoff'] = { participations: [{ direction: 'downside', rate: 1 }, { direction: 'upside', rate: 1 }] }): Product =>
  ({ ...note, underlier: ranked(kind), payoff })
const paid = (product: Product, a: number, b: number) => {
  const measure = basketBreakdown(product.underlier as BasketUnderlier, [[a], [b]])
  return { measure, payment: paymentBreakdown(product, measure.levels).payment }
}

describe('a worst-of or best-of basket', () => {
  it.each([
    [120, 55, 110, 1100, 120, 1200],
    [130, 40, 80, 800, 130, 1300],
    [60, 60, 60, 600, 120, 1200],
  ])('reads one asset’s return: A at %d and B at %d', (a, b, worstLevel, worstPayment, bestLevel, bestPayment) => {
    const worst = paid(rankedNote('worst-of'), a, b)
    const best = paid(rankedNote('best-of'), a, b)
    // Levels are 100 × (1 + return), which is not exact in floating point.
    expect([worst.measure.levels.final, worst.payment, best.measure.levels.final, best.payment].map((value) => Math.round(value * 1e6) / 1e6)).toEqual([worstLevel, worstPayment, bestLevel, bestPayment])
    expect(worst.measure.components.every(({ weight }) => weight === undefined)).toBe(true)
  })

  it('pays the maturity payment of a buffered worst-of note, losing 100% when the worst asset goes to zero', () => {
    const buffered = rankedNote('worst-of', { participations: [{ direction: 'downside', buffer: 0.2, rate: 1.25 }] })
    // The worst return is −60%: (−60% + 20%) × 1.25 = −50%.
    expect(paid(buffered, 40, 60).payment).toBeCloseTo(500, 9)
    expect(paid(buffered, 90, 50).payment).toBe(1000)
    expect(paid(buffered, 0, 55).payment).toBeCloseTo(0, 9)
  })

  it('reads a barrier on the basket level as any asset below its own barrier', () => {
    const barrier = rankedNote('worst-of', { participations: [{ direction: 'downside', barrier: { level: 0.7, observation: 'final' }, rate: 1 }] })
    // B ends at 34 of 50, 68%, while A rises: the worst-of basket level is 68, below 70.
    expect(paid(barrier, 130, 34).payment).toBe(680)
    expect(paid(barrier, 130, 36).payment).toBe(1000)
  })

  it('averages each asset before comparing returns', () => {
    const averaged = { ...ranked('worst-of', { kind: 'averaging', observationCount: 2 }), determination: { ...ranked('worst-of').determination, initial: { kind: 'given' as const, levels: [{ asset: 'Synthetic Index A', level: 100 }, { asset: 'Synthetic Index B', level: 100 }] }, final: { kind: 'averaging' as const, observationCount: 2 } } }
    // A: 80 then 140, B: 120 then 100. Averages are 110 and 110; the worst asset on each date would average −10%.
    expect(basketBreakdown(averaged, [[80, 140], [120, 100]]).basketReturn).toBeCloseTo(0.1, 9)
  })

  it('has no weights, and a weighted basket still needs them', () => {
    const withWeight: BasketUnderlier = { ...ranked('worst-of'), components: [{ asset: { kind: 'equity-index', name: 'Synthetic Index A' }, weight: 0.5 }, { asset: { kind: 'equity-index', name: 'Synthetic Index B' }, weight: 0.5 }] }
    expect(validateProduct({ ...note, underlier: withWeight })).toContain('A worst-of or best-of basket has no weights.')
    expect(validateProduct({ ...note, underlier: { ...basket, components: [{ asset: basket.components[0].asset }, { asset: basket.components[1].asset }] } })).toContain('Weight of Synthetic Index A must be greater than zero.')
    expect(validateProduct(rankedNote('worst-of'))).toEqual([])
    expect(validateProduct(rankedNote('best-of'))).toEqual([])
  })

  it('names the rule in the summary, the formula and the calculation', () => {
    expect(sentence(rankedNote('worst-of'))).toBe('A 3-year note that redeems at maturity and pays 100% of the upside and 100% of the downside of the worst performing of Synthetic Index A and Synthetic Index B, measured point-to-point from each asset’s initial level.')
    expect(sentence(rankedNote('best-of'))).toContain('of the best performing of Synthetic Index A and Synthetic Index B,')
    expect(summarize(rankedNote('worst-of')).find(({ text }) => text === 'worst performing')?.concept).toBe('basket-return')
    expect(paymentFormula(rankedNote('worst-of')).find(({ lead }) => lead === 'Return')?.segments.map(({ text }) => text).join('')).toBe('Lowest Asset return')
    expect(paymentFormula(rankedNote('best-of')).find(({ lead }) => lead === 'Return')?.segments.map(({ text }) => text).join('')).toBe('Highest Asset return')
    const { measure } = paid(rankedNote('worst-of'), 130, 40)
    const steps = calculationSteps(rankedNote('worst-of'), paymentBreakdown(rankedNote('worst-of'), measure.levels), [], [], measure)
    expect(steps.slice(0, 4).map(({ title, how, value }) => `${title}: ${how} = ${value}`)).toEqual([
      'Synthetic Index A return: 130 ÷ 100 − 1 = +30%',
      'Synthetic Index B return: 40 ÷ 50 − 1 = −20%',
      'Basket return: min(+30%, −20%) = −20%',
      'Basket level: 100 × (1 − 20%) = 80',
    ])
  })

  it('states a worst-of downside barrier for each asset, and a best-of one for the basket level', () => {
    const barrier: Product['payoff'] = { participations: [{ direction: 'downside', barrier: { level: 0.7, observation: 'final' }, rate: 1 }] }
    expect(sentence(rankedNote('worst-of', barrier))).toContain('a downside barrier at 70% of the initial level of each asset.')
    expect(sentence(rankedNote('best-of', barrier))).toContain('a downside barrier at 70% of the initial basket level.')
  })

  it('writes the rule in the structure JSON and no weights', () => {
    const lines = structureLines(rankedNote('worst-of'))
    expect(lines.filter(({ concept }) => concept === 'basket-return').map(({ text }) => text.trim())).toEqual(['"basketReturn": {', '"kind": "worst-of"', '}'])
    expect(lines.some(({ text }) => text.includes('"weight"'))).toBe(false)
  })
})

// The worked example in docs/rank-weighted.md: three indices starting at 100, 50 and 200, with weights of 60%, 30% and 10% by rank.
describe('a rank-weighted basket', () => {
  const names = ['Synthetic Index A', 'Synthetic Index B', 'Synthetic Index C']
  const byRank: BasketUnderlier = {
    kind: 'basket',
    components: names.map((name) => ({ asset: { kind: 'equity-index', name } })),
    determination: { initial: { kind: 'given', levels: names.map((asset, i) => ({ asset, level: [100, 50, 200][i] })) }, final: { kind: 'final-date' }, basketReturn: { kind: 'rank-weighted', weights: [0.6, 0.3, 0.1] } },
  }
  const product: Product = { ...note, underlier: byRank, payoff: { participations: [{ direction: 'downside', rate: 1 }, { direction: 'upside', rate: 1 }] } }

  it('names each rank', () => {
    expect(rankNames(2)).toEqual(['best', 'worst'])
    expect(rankNames(3)).toEqual(['best', '2nd best', 'worst'])
    expect(rankNames(24).slice(2)).toEqual(['3rd best', ...[4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map((n) => `${n}th best`), '21st best', '22nd best', '23rd best', 'worst'])
  })

  it('states the weights after the assets, since none belongs to an asset', () => {
    expect(sentence(product)).toContain('of a rank-weighted basket of Synthetic Index A, Synthetic Index B and Synthetic Index C (60% best, 30% 2nd best, 10% worst),')
    expect(summarize(product).find(({ text }) => text === 'rank-weighted basket')?.concept).toBe('basket-return')
  })

  it('writes the rule as a sum of ranked returns, for a payoff on the return and for a tiered range return', () => {
    const returnLine = (n: Product) => paymentFormula(n).find(({ lead }) => lead === 'Return')?.segments.map(({ text }) => text).join('')
    expect(returnLine(product)).toBe('Sum of Rank weight × Ranked asset return')
    expect(returnLine({ ...product, payoff: { participations: [], tieredRange: { tiers: [{ lowerBound: 0.9, upperBound: 1.1, amount: 0.1 }] } } })).toBe('Sum of Rank weight × Ranked asset return')
  })

  it('shows the ranked sum in the calculation, best first, whatever the order of the assets', () => {
    // B rises most, then A, then C.
    const measure = basketBreakdown(byRank, [[110], [65], [180]])
    const steps = calculationSteps(product, paymentBreakdown(product, measure.levels), [], [], measure)
    expect(steps.find(({ title }) => title === 'Basket return')).toMatchObject({ how: '60% × +30% + 30% × +10% + 10% × −10%', value: '+20%', concept: 'basket-return' })
    expect(steps.find(({ title }) => title === 'Basket level')?.value).toBe('120')
  })

  it('puts the weights on the rule in the Structure JSON', () => {
    expect(structureLines(product).filter(({ concept }) => concept === 'basket-return').map(({ text }) => text.trim()).join(' ')).toMatch(/"kind": "rank-weighted",? "weights": \[.*0\.6.*0\.3.*0\.1.*\]/)
  })

  it('keeps the names of a one for one note on the sample, as any basket does', () => {
    expect(marketingNames(sampleBySlug('rank-weighted-basket-return-note')!.product).map(({ name }) => name)).toEqual(['Tracker', 'Delta One'])
  })
})
