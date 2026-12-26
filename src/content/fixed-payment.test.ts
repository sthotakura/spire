import { describe, expect, it } from 'vitest'
import { paymentBreakdown, type Participation, type Product } from '../domain/note'
import { startingProduct } from '../domain/starting-note'
import { calculationSteps } from './calculation'
import { payoffLabels } from './chart-labels'
import { paymentFormula, paymentInWords } from './formula'
import { marketingNames, productCategory } from './names'
import { explainOutcome } from './outcome'
import { lineStages } from './path'
import { summarize } from './summary'

const down = (buffer?: number, rate = 1): Participation => ({ direction: 'downside', rate, buffer })
const up = (rate = 1): Participation => ({ direction: 'upside', rate })
const noteWith = (participations: Participation[], over: Partial<Product> = {}): Product => ({ ...startingProduct, term: { months: 13 }, payoff: { participations, fixedPayment: 0.05 }, ...over })
const buffered = noteWith([down(0.2)])
const at = (note: Product, final: number) => {
  const levels = { initial: 100, final }
  const b = paymentBreakdown(note, levels)
  return { steps: calculationSteps(note, b, [final], []), outcome: explainOutcome(note, b), stages: lineStages(note, b, levels) }
}
const cliquet = noteWith([down(0.1), up()], { underlier: { ...startingProduct.underlier, determination: { initial: { kind: 'given', level: 100 }, final: { kind: 'cliquet', resets: { frequency: 'monthly' }, periodicCap: 0.03 } } } as Product['underlier'] })

describe('a fixed payment in words', () => {
  it('says what the rest of the payoff pays, then adds it', () => {
    expect(at(buffered, 75).outcome).toMatch(/There is no principal protection, so the rest of the payoff pays 950\. The fixed payment adds 50, so the contractual payment is 1,000, the same as principal\.$/)
    expect(at(buffered, 130).outcome).toMatch(/The rest of the payoff pays 1,000\. The fixed payment adds 50, so the contractual payment is 1,050, 50 more than principal\.$/)
    expect(at(noteWith([down(undefined, 1.5)]), 0).outcome).toMatch(/The rest of the payoff cannot fall below zero, so it pays 0\. The fixed payment adds 50, so the contractual payment is 50, 950 less than principal\.$/)
  })

  it.each([
    ['downside only', [down(0.2)], ' A rise adds nothing. This part of the payment never goes below zero. The note also pays a fixed 50 at maturity, whatever the underlier does.'],
    ['upside only', [up()], ' A fall takes nothing away. The note also pays a fixed 50 at maturity, whatever the underlier does.'],
    ['both', [down(), up()], ' This part of the payment never goes below zero. The note also pays a fixed 50 at maturity, whatever the underlier does.'],
  ])('states the rule in words with %s', (_, participations, ending) => {
    expect(paymentInWords(noteWith(participations as Participation[])).endsWith(ending)).toBe(true)
  })

  it('adds it after the floor in the payment rule, or after the payment when nothing reduces principal', () => {
    const lines = (note: Product) => paymentFormula(note).map(({ segments }) => segments.map(({ text }) => text).join(''))
    expect(lines(buffered).slice(-2)).toEqual(['floored at 0', '+ Principal × Fixed payment'])
    expect(lines(noteWith([up()])).slice(-2)).toEqual(['Principal × (1 + Upside × max(Return, 0))', '+ Principal × Fixed payment'])
  })

  it('is the last clause of the summary', () => {
    const text = (note: Product) => summarize(note).map((segment) => segment.text).join('')
    expect(text(noteWith([up()]))).toContain(', with a fixed 5% of principal at maturity, whatever the underlier does.')
    expect(text(buffered)).toContain(' and a fixed 5% of principal at maturity, whatever the underlier does.')
  })

  it('shows the payment before it, not below zero, in the calculation and on the path', () => {
    for (const [note, final, rest, total] of [[buffered, 75, 950, 1000], [noteWith([down(undefined, 1.5)]), 0, 0, 50], [noteWith([up()]), 120, 1200, 1250]] as Array<[Product, number, number, number]>) {
      const { steps, stages } = at(note, final)
      const titles = ['Payment before the fixed payment', 'Fixed payment', 'Payment at maturity']
      const amounts = [rest, total, total]
      expect(stages.slice(-3).map(({ step }) => step)).toEqual(titles)
      stages.slice(-3).forEach(({ amount }, i) => expect(amount).toBeCloseTo(amounts[i], 6))
      expect(steps.filter(({ title }) => titles.includes(title)).map(({ title, value }) => [title, value])).toEqual([[titles[0], rest.toLocaleString('en-US')], [titles[1], '+50'], [titles[2], total.toLocaleString('en-US')]])
      for (const { step } of stages) expect(steps.map(({ title }) => title)).toContain(step)
    }
    expect(at(buffered, 75).steps.find(({ title }) => title === 'Protection floor')?.how).toBe('Not added, so some or all of the principal can be lost, but not the fixed payment')
  })

  it('states a payment of a few hundredths of a percent in full, so it agrees with its amount', () => {
    const small = noteWith([down(), up()], { payoff: { participations: [down(), up()], fixedPayment: 0.00036 } })
    expect(at(small, 95).steps.find(({ title }) => title === 'Fixed payment')).toMatchObject({ how: '0.036% × 1,000, whatever the underlier does', value: '+0.36' })
    expect(summarize(small).map(({ text }) => text).join('')).toContain('a fixed 0.036% of principal')
  })

  it('labels what the line pays, with the fixed payment in it', () => {
    expect(payoffLabels(buffered)).toMatchObject({ payoff: 'Pays 1,050', buffer: 'A fall of up to 20% pays 1,050', lowest: 'Lowest payment 250' })
    expect(payoffLabels(noteWith([down(undefined, 1.5)])).lowest).toBe('Lowest payment 50')
    expect(payoffLabels(cliquet)).toMatchObject({ buffer: 'A negative return of up to 10% pays 1,050' })
    expect(payoffLabels(cliquet).lowest).toBeUndefined()
  })

  it('keeps the names of its parts, says they do not cover it, and offers no name or title for the whole payment', () => {
    const names = (note: Product) => marketingNames(note).map(({ name }) => name)
    expect(names(buffered)).toEqual(['Buffered note'])
    expect(marketingNames(buffered)[0].reason).toContain('The name does not cover the fixed payment')
    expect(names(noteWith([down(), up()]))).toEqual([])
    expect(names(noteWith([up()]))).toEqual([])
    expect(names(noteWith([down(0.2), up(1.5)]))).toEqual(['Buffered note', 'Leveraged participation note', 'Accelerated note'])
    expect(names(cliquet)).toEqual([])
  })

  it('is placed as a coupon in place of upside is', () => {
    expect(productCategory(buffered)).toBe('Yield Enhancement')
    expect(productCategory(cliquet)).toBe('Participation')
    expect(productCategory(noteWith([up()]))).toBe('Participation')
  })
})
