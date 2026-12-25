import { describe, expect, it } from 'vitest'
import { redemptionOutcome } from './autocall'
import { cliquetBreakdown, highestCliquetReturn, paymentBreakdown, productIssues, validateProduct, type Product, type SingleUnderlier } from './note'

// The worked examples in docs/cliquet.md. The underlier is synthetic; the returns of the last two groups are the examples in the two filings.
const underlier = (periodicCap: number, frequency: 'monthly' | 'quarterly'): SingleUnderlier => ({
  kind: 'single',
  components: [{ asset: { kind: 'equity-index', name: 'Synthetic Index' } }],
  determination: { initial: { kind: 'given', level: 100 }, final: { kind: 'cliquet', resets: { frequency }, periodicCap } },
})
const product = (months: number, over: Partial<Product>): Product => ({ wrapper: 'note', principalAmount: 1000, term: { months }, redemption: { kind: 'bullet' }, payoff: { participations: [] }, underlier: underlier(0.05, 'quarterly'), ...over })
const both = (buffer: number, rate = 1): Product['payoff'] => ({ participations: [{ direction: 'downside', rate, buffer }, { direction: 'upside', rate: 1 }] })
const buffered = product(12, { payoff: both(0.1) })
const barclays = product(60, { underlier: underlier(0.0425, 'quarterly'), payoff: { participations: [{ direction: 'upside', rate: 1 }], principalProtection: 1 }, coupon: { schedule: { frequency: 'annual' }, rate: 0.01 } })
const creditSuisse = product(13, { underlier: underlier(0.0315, 'monthly'), payoff: both(0.1, 1.1111) })

const pathOf = (percents: number[]) => percents.reduce<number[]>((levels, percent) => [...levels, (levels.at(-1) ?? 100) * (1 + percent / 100)], [])
const pays = (note: Product, levels: number[]) => paymentBreakdown(note, cliquetBreakdown(note, levels).levels).payment

describe('cliquet', () => {
  it.each([
    [[104, 108.16, 112.4864, 116.985856], 0.16, 1160],
    [[130, 130, 130, 130], 0.05, 1050],
    [[120, 96, 115.2, 92.16], -0.3, 800],
    [[90, 81, 72.9, 65.61], -0.4, 700],
  ])('pays the synthetic example %j', (levels, cliquetReturn, payment) => {
    expect(cliquetBreakdown(buffered, levels).cliquetReturn).toBeCloseTo(cliquetReturn, 9)
    expect(pays(buffered, levels)).toBeCloseTo(payment, 6)
  })

  it.each([
    [[8, 0, 8, -7, 8, -7, 8, -7, 8, 0, 8, -3.5, 8, -7, 8, -7, 8, -7, 8, -7], -0.1, 1000],
    [[4, 1, -5, 2, -3, 3, 2, -1, 2, 1, -2, 1, 4, -3, 1, 2, -2, 2, 2, -1], 0.1, 1100],
    [[5, 6, 8, 7, 6.6, 4.5, 5, 8, 8, 6.5, 9, 6, 5.5, 7.5, 4.25, 7, 6.8, 5.75, 6, 7.5], 0.85, 1850],
    [[-3.22, -2.47, -1.27, -1.41, -2.74, -2.82, -2.9, -2.97, -3.94, -2.17, -2.64, -1.89, -1.92, 3.67, 4.1, 1.82, -5.71, -2, -3.17, -1.35], -0.35, 1000],
  ])('pays the Barclays example %#', (percents, cliquetReturn, payment) => {
    expect(cliquetBreakdown(barclays, pathOf(percents)).cliquetReturn).toBeCloseTo(cliquetReturn, 9)
    expect(pays(barclays, pathOf(percents))).toBeCloseTo(payment, 6)
  })

  // The filing's payments less the 9.00% it pays in every case, which is not modelled, and without its rounding of the index return.
  it.each([
    [[3, 6, 1, -1, -1, 0.5, 0.75, 3, 2.78, -1.5, 1.5, 0.8, 0], 0.1298, 1129.8],
    [[3, -6, 1, -1, -1, -0.5, 0.75, 3, 2.78, -1.5, -1.5, 0.8, -0.75], -0.0092, 1000],
    [[-3, -6, 1, -1, -1, -0.5, 0.75, -1.9, -1.1, -1.5, -1.5, 0.8, -0.75], -0.157, 936.67],
    [[-3, -6, 1, -2.1, -2.75, -3.7, 0.5, -4.1, -4.25, -3.8, -4.4, 0.1, -3.75], -0.3625, 708.34],
  ])('pays the Credit Suisse scenario %# without its fixed payment', (percents, cliquetReturn, payment) => {
    expect(cliquetBreakdown(creditSuisse, pathOf(percents)).cliquetReturn).toBeCloseTo(cliquetReturn, 9)
    expect(pays(creditSuisse, pathOf(percents))).toBeCloseTo(payment, 2)
  })

  it('counts each period from the level before it, up to the cap, and a fall in full', () => {
    const { periods } = cliquetBreakdown(buffered, [120, 96, 100.8, 100.8])
    expect(periods.map(({ start, end }) => [start, end])).toEqual([[100, 120], [120, 96], [96, 100.8], [100.8, 100.8]])
    const counted = periods.map(({ countedReturn }) => countedReturn)
    for (const [index, value] of [0.05, -0.2, 0.05, 0].entries()) expect(counted[index]).toBeCloseTo(value, 9)
  })

  it('floors the payment, not the sum, when the periodic falls add up to more than 100%', () => {
    const thirteenFalls = pathOf(Array<number>(13).fill(-10))
    const note = { ...creditSuisse, payoff: both(0.1) }
    expect(cliquetBreakdown(note, thirteenFalls).cliquetReturn).toBeCloseTo(-1.3, 9)
    expect(pays(note, thirteenFalls)).toBe(0)
    expect(pays({ ...note, payoff: barclays.payoff }, thirteenFalls)).toBe(1000)
  })

  it('keeps a sum at the buffer inside it', () => {
    expect(pays(buffered, pathOf([-10, 0, 0, 0]))).toBeCloseTo(1000, 6)
  })

  it('takes a level of zero on the last date only', () => {
    expect(pays(buffered, [100, 100, 100, 0])).toBeCloseTo(100, 6)
    expect(() => cliquetBreakdown(buffered, [100, 0, 100, 100])).toThrow('greater than zero')
    expect(() => cliquetBreakdown(buffered, [100, 100])).toThrow('Expected 4 observed levels')
  })

  it('pays principal and the fixed coupon when the sum is negative', () => {
    const { levels } = cliquetBreakdown(barclays, pathOf([-10, ...Array<number>(19).fill(0)]))
    const outcome = redemptionOutcome(barclays, [], levels)
    expect(outcome.payment).toBeCloseTo(1010, 6)
    expect(outcome.totalPaid).toBeCloseTo(1050, 6)
  })

  it('returns at most every period at its cap', () => {
    expect(highestCliquetReturn(barclays)).toBeCloseTo(0.85, 9)
  })
})

describe('cliquet validation', () => {
  it.each([buffered, barclays, creditSuisse, { ...buffered, wrapper: 'certificate' as const }])('accepts example %#', (note) => expect(validateProduct(note)).toEqual([]))

  it.each([[1, false], [2, true], [24, true], [25, false]])('with %i monthly periods is accepted: %s', (months, accepted) => {
    expect(productIssues(product(months, { underlier: underlier(0.05, 'monthly'), payoff: both(0.1) })).some(({ field }) => field === 'resets')).toBe(!accepted)
  })

  it('needs a whole number of periods and a cap above zero', () => {
    expect(productIssues({ ...buffered, term: { months: 13 } }).map(({ field }) => field)).toEqual(['resets'])
    expect(productIssues({ ...buffered, underlier: underlier(0, 'quarterly') }).map(({ field }) => field)).toEqual(['periodicCap'])
  })

  const up = { direction: 'upside' as const, rate: 1 }
  const coupon = { schedule: { frequency: 'quarterly' as const }, rate: 0.08 }
  const digitalReturn = { amount: 0.1, barrier: { level: 1, observation: 'final' as const } }
  const { determination } = underlier(0.05, 'quarterly')
  it.each<[string, Partial<Product>]>([
    ['a deposit', { wrapper: 'deposit', payoff: { participations: [up] } }],
    ['a lookback initial level', { underlier: { ...underlier(0.05, 'quarterly'), determination: { ...determination, initial: { kind: 'lookback', observationCount: 3 } } } }],
    ['early redemption', { redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'issuer-call', schedule: { frequency: 'quarterly' }, callAmount: 0.05 }] } }],
    ['early redemption', { redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'quarterly' }, trigger: 1, callAmount: 0.05 }] } }],
    ['early redemption', { redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'holder-put', schedule: { frequency: 'quarterly' } }] } }],
    ['early redemption', { redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'amortization', schedule: { frequency: 'quarterly' }, method: 'level-payment' }] } }],
    ['an adjustment factor other than 100%', { redemption: { kind: 'bullet', adjustmentFactor: 0.98 } }],
    ['delivery', { settlement: 'delivery' }],
    ['a contingent, floating or range accrual coupon', { coupon: { ...coupon, barrier: 0.7 } }],
    ['a contingent, floating or range accrual coupon', { coupon: { ...coupon, rate: { reference: 'Synthetic rate', spread: 0.01, floor: 0 } } }],
    ['a contingent, floating or range accrual coupon', { coupon: { ...coupon, accrual: { reference: 'Synthetic rate', upperBound: 0.05 } } }],
    ['a barrier', { payoff: { participations: [{ direction: 'downside', rate: 1, barrier: { level: 0.7, observation: 'final' } }] } }],
    ['a barrier', { payoff: { participations: [{ ...up, barrier: { level: 1.3, observation: 'final' } }] } }],
    ['a cap on the whole return', { payoff: { participations: [{ ...up, cap: 0.15 }] } }],
    ['absolute return', { payoff: { participations: [{ direction: 'downside', rate: 1, buffer: 0.1, absoluteReturn: { rate: 1 } }] } }],
    ['absolute return', { payoff: { participations: [], barrierAbsoluteReturn: { rate: 1, lowerBarrier: { level: 0.8, observation: 'final' }, upperBarrier: { level: 1.2, observation: 'final' } } } }],
    ['a digital return', { payoff: { participations: [up], digitalReturn } }],
    ['a digital return', { payoff: { participations: [{ ...up, measuredFrom: 'digital-return' }], digitalReturn } }],
    ['a tiered range return', { payoff: { participations: [], tieredRange: { tiers: [{ lowerBound: 0.9, upperBound: 1.1, amount: 0.1 }] } } }],
    ['a minimum return', { wrapper: 'deposit', payoff: { participations: [up], minimumReturn: 0.02 } }],
  ])('refuses %s (%#)', (name, over) => {
    expect(validateProduct({ ...buffered, ...over })).toContain(`A cliquet cannot be combined with ${name}.`)
  })

  it('refuses a basket that states one', () => {
    const basket = {
      kind: 'basket', components: ['A', 'B'].map((name) => ({ asset: { kind: 'equity-index', name } })),
      determination: { initial: { kind: 'given', levels: ['A', 'B'].map((asset) => ({ asset, level: 100 })) }, final: determination.final, basketReturn: { kind: 'worst-of' } },
    } as unknown as Product['underlier']
    expect(validateProduct({ ...buffered, underlier: basket })).toContain('A cliquet needs a single underlier.')
  })
})
