import { describe, expect, it } from 'vitest'
import { cliquetBreakdown, paymentBreakdown, type Product } from '../domain/note'
import { calculationSteps } from './calculation'
import { payoffLabels } from './chart-labels'
import { sampleBySlug } from './examples'
import { paymentFormula, paymentInWords } from './formula'
import { marketingNames, productCategory } from './names'
import { explainOutcome } from './outcome'
import { lineStages } from './path'
import { summarize } from './summary'

const sample = sampleBySlug('principal-protected-cliquet-note')!.product
// The synthetic note in docs/cliquet.md: four quarters, a 5% periodic cap and a 10% buffer.
const buffered: Product = {
  ...sample,
  term: { months: 12 },
  coupon: undefined,
  underlier: { kind: 'single', components: [{ asset: { kind: 'equity-index', name: 'Synthetic Index' } }], determination: { initial: { kind: 'given', level: 100 }, final: { kind: 'cliquet', resets: { frequency: 'quarterly' }, periodicCap: 0.05 } } },
  payoff: { participations: [{ direction: 'downside', rate: 1, buffer: 0.1 }, { direction: 'upside', rate: 1.5 }] },
}
const swings = [120, 96, 115.2, 92.16]
const paths = [swings, [104, 108.16, 112.4864, 116.985856], [95, 95, 95, 95], [100, 100, 100, 100]]
const read = (note: Product, levels: number[]) => {
  const { levels: determined } = cliquetBreakdown(note, levels)
  const breakdown = paymentBreakdown(note, determined)
  return { steps: calculationSteps(note, breakdown, levels, []), outcome: explainOutcome(note, breakdown), stages: lineStages(note, breakdown, determined) }
}

describe('a cliquet in words', () => {
  it('says what the periodic returns add up to, not that the underlier moved by it', () => {
    expect(read(buffered, swings).outcome).toBe('The quarterly returns, each counted up to 5%, add up to −30%. The buffer absorbs the first 10% of the negative return, and downside participation of 100% deducts 20% from principal. There is no principal protection, so the contractual payment is 800, 200 less than principal.')
  })

  // The payoff's texts speak of rises and falls of the underlier, which a cliquet's sum is not.
  it('never says the return is a rise or a fall', () => {
    const upsideOnly = { ...buffered, payoff: sample.payoff }
    const downsideOnly = { ...buffered, payoff: { participations: buffered.payoff.participations.slice(0, 1) } }
    for (const note of [buffered, upsideOnly, downsideOnly, { ...buffered, payoff: { participations: [] } }]) {
      const texts = [paymentInWords(note), ...Object.values(payoffLabels(note)), ...paths.flatMap((levels) => {
        const { steps, outcome, stages } = read(note, levels)
        return [outcome, ...steps.map(({ how }) => how), ...stages.map(({ detail }) => detail)]
      })]
      for (const text of texts) expect(text).not.toMatch(/\b(rise|fall|rose|fell)s?\b/i)
    }
  })

  it('adds up the counted returns, and opens the path on the same step', () => {
    const { steps, stages } = read(buffered, swings)
    expect(steps[0]).toMatchObject({ title: 'Cliquet return', how: '+5% − 20% + 5% − 20%', value: '−30%' })
    expect(stages[0]).toMatchObject({ step: 'Cliquet return', detail: 'A payment that moves 1:1 with the cliquet return' })
    expect(stages[0].amount).toBeCloseTo(700, 6)
    expect(stages.at(-1)!.amount).toBeCloseTo(800, 6)
  })

  it('states the resets and the periodic cap in the rule and the summary', () => {
    expect(paymentFormula(buffered).slice(0, 2).map(({ lead, segments }) => `${lead} = ${segments.map(({ text }) => text).join('')}`)).toEqual([
      'Periodic return = Level at the end of the period ÷ Level at its start − 1',
      'Return = Sum of min(Periodic return, Periodic cap)',
    ])
    expect(paymentInWords(buffered)).toMatch(/^The cliquet return adds up the quarterly returns of Synthetic Index, each measured from the level at the start of its period and counted up to 5%\. Each 1% of positive cliquet return adds 1\.5% of principal, and each 1% of negative return beyond the first 10% takes 1% away\./)
    expect(summarize(sample).map(({ text }) => text).join('')).toContain('measured as the sum of its quarterly returns from 100, each counted up to 4.25%, with 100% principal protection.')
  })

  it('leaves out the lowest payment, which a sum below −100% can go under', () => {
    expect(payoffLabels(buffered).lowest).toBeUndefined()
  })

  it('takes no name that describes the underlier’s return over the term', () => {
    expect(marketingNames(buffered)).toEqual([])
    expect(marketingNames(sample).map(({ name }) => name)).toEqual(['Principal-protected note'])
    expect(productCategory(sample)).toBe('Capital Protection')
  })
})
