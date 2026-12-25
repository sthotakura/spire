import { describe, expect, it } from 'vitest'
import { sampleBySlug } from '../content/examples'
import { cliquetBreakdown, paymentBreakdown, productIssues, validateProduct, type Participation, type Product } from './note'

// The worked examples in docs/fixed-payment.md. The underlier is synthetic.
const index: Product['underlier'] = { kind: 'single', components: [{ asset: { kind: 'equity-index', name: 'Synthetic Index' } }], determination: { initial: { kind: 'given', level: 100 }, final: { kind: 'final-date' } } }
const product = (participations: Participation[], fixedPayment: number | undefined, over: Partial<Product> = {}): Product => ({ wrapper: 'note', principalAmount: 1000, term: { months: 13 }, redemption: { kind: 'bullet' }, underlier: index, payoff: { participations, fixedPayment }, ...over })
const buffered = (buffer: number, fixedPayment?: number) => product([{ direction: 'downside', rate: 1, buffer }], fixedPayment)
const cliquet: Product['underlier'] = { ...index, determination: { initial: { kind: 'given', level: 100 }, final: { kind: 'cliquet', resets: { frequency: 'monthly' }, periodicCap: 0.0315 } } } as Product['underlier']
// The samples, so the filings' amounts are tests of what the builder opens.
const creditSuisse = sampleBySlug('buffered-cliquet-note-with-a-fixed-payment')!.product
const k1971 = sampleBySlug('buffered-note-with-a-fixed-payment')!.product
const pays = (note: Product, final: number) => paymentBreakdown(note, { initial: 100, final }).payment

describe('fixed payment', () => {
  it.each([[130, 1000, 1050], [80, 1000, 1050], [75, 950, 1000], [60, 800, 850], [0, 200, 250]])('pays the synthetic example at %i: %i without it, %i with it', (final, without, payment) => {
    expect(pays(buffered(0.2), final)).toBeCloseTo(without, 6)
    expect(pays(buffered(0.2, 0.05), final)).toBeCloseTo(payment, 6)
  })

  // The monthly returns of the 2008 filing's four scenarios; it rounds the index return first, so its last two are 1,026.70 and 798.30.
  it.each([
    [[3, 6, 1, -1, -1, 0.5, 0.75, 3, 2.78, -1.5, 1.5, 0.8, 0], 1219.8],
    [[3, -6, 1, -1, -1, -0.5, 0.75, 3, 2.78, -1.5, -1.5, 0.8, -0.75], 1090],
    [[-3, -6, 1, -1, -1, -0.5, 0.75, -1.9, -1.1, -1.5, -1.5, 0.8, -0.75], 1026.67],
    [[-3, -6, 1, -2.1, -2.75, -3.7, 0.5, -4.1, -4.25, -3.8, -4.4, 0.1, -3.75], 798.34],
  ])('pays the 2008 filing scenario %#', (percents, payment) => {
    const levels = percents.reduce<number[]>((path, percent) => [...path, (path.at(-1) ?? 100) * (1 + percent / 100)], [])
    expect(paymentBreakdown(creditSuisse, cliquetBreakdown(creditSuisse, levels).levels).payment).toBeCloseTo(payment, 2)
  })

  // Derived from the $55.50 the 2022 filing states; its own table uses $54.50.
  it.each([[200, 1055.5], [80, 1055.5], [70, 955.5], [30, 555.5], [0, 255.5]])('pays K1971 at %i', (final, payment) => {
    expect(pays(k1971, final)).toBeCloseTo(payment, 6)
  })

  // Every row of the 2010 JPMorgan filing's table, which adds $5.86 and deducts $5.50 at each level.
  it.each([[80, 1800.36], [70, 1700.36], [60, 1600.36], [50, 1500.36], [40, 1400.36], [30, 1300.36], [20, 1200.36], [10, 1100.36], [5, 1050.36], [0.5, 1005.36], [0, 1000.36], [-10, 900.36], [-20, 800.36], [-30, 700.36], [-40, 600.36], [-50, 500.36], [-60, 400.36], [-70, 300.36], [-80, 200.36], [-90, 100.36], [-100, 0.36]])('pays the 2010 filing at a return of %f%%', (percent, payment) => {
    expect(pays(sampleBySlug('return-note-with-a-fixed-payment')!.product, 100 + percent)).toBeCloseTo(payment, 6)
  })

  it('is added after the floor of zero, so a loss of more than principal does not reach it', () => {
    const summed = { ...buffered(0.1, 0.09), underlier: cliquet }
    expect(paymentBreakdown(summed, { initial: 100, final: -30 })).toMatchObject({ floor: 0, floorApplies: true, fixedPayment: 90, payment: 90 })
    expect(paymentBreakdown(summed, { initial: 100, final: -30 }).unflooredPayment).toBeCloseTo(-200, 6)
    expect(pays(product([{ direction: 'downside', rate: 1.5 }], 0.05), 0)).toBeCloseTo(50, 6)
  })
})

describe('fixed payment validation', () => {
  it.each([buffered(0.2, 0.05), creditSuisse, product([{ direction: 'upside', rate: 1 }], 0.05), product([{ direction: 'downside', rate: 1 }], 0.05), { ...buffered(0.2, 0.05), wrapper: 'certificate' as const }])('accepts example %#', (note) => expect(validateProduct(note)).toEqual([]))

  it.each([0, -0.01, Number.NaN, Infinity])('refuses an amount of %f', (value) => {
    expect(validateProduct(buffered(0.2, value))).toContain('Fixed payment must be greater than zero.')
  })

  it('needs a participation', () => {
    expect(productIssues(product([], 0.05)).map(({ message }) => message)).toEqual(['A fixed payment needs upside or downside participation: without one the note pays the same amount whatever the underlier does.'])
  })

  const base = buffered(0.2, 0.05)
  const withPayoff = (payoff: Partial<Product['payoff']>): Product => ({ ...base, payoff: { ...base.payoff, ...payoff } })
  it.each<[string, Product]>([
    ['a deposit', { ...base, wrapper: 'deposit' }],
    ['a rate underlier', { ...base, underlier: { kind: 'rate', name: 'Synthetic rate', final: { kind: 'final-date' } } }],
    ['early redemption', { ...base, redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'issuer-call', schedule: { frequency: 'monthly' }, callAmount: 0 }] } }],
    ['an adjustment factor other than 100%', { ...base, redemption: { kind: 'bullet', adjustmentFactor: 0.99 } }],
    ['delivery', { ...base, settlement: 'delivery' }],
    ['a coupon', { ...base, coupon: { schedule: { frequency: 'monthly' }, rate: 0.05 } }],
    ['principal protection', withPayoff({ principalProtection: 0 })],
    ['a barrier', withPayoff({ participations: [{ direction: 'downside', rate: 1, barrier: { level: 0.7, observation: 'final' } }] })],
    ['a barrier', withPayoff({ participations: [{ direction: 'upside', rate: 1, barrier: { level: 1.3, observation: 'final' } }] })],
    ['a cap', withPayoff({ participations: [{ direction: 'upside', rate: 1, cap: 0.2 }] })],
    ['absolute return', withPayoff({ participations: [{ direction: 'downside', rate: 1, buffer: 0.2, absoluteReturn: { rate: 1 } }] })],
    ['absolute return', withPayoff({ barrierAbsoluteReturn: { rate: 1, lowerBarrier: { level: 0.8, observation: 'final' }, upperBarrier: { level: 1.25, observation: 'final' } } })],
    ['a digital return', withPayoff({ digitalReturn: { amount: 0.1, barrier: { level: 0.8, observation: 'final' } } })],
    ['a digital return', withPayoff({ participations: [{ direction: 'upside', rate: 1, measuredFrom: 'digital-return' }] })],
    ['a tiered range return', withPayoff({ tieredRange: { tiers: [{ lowerBound: 0.8, upperBound: 1.2, amount: 0.1 }] } })],
    ['a minimum return', withPayoff({ minimumReturn: 0.02 })],
  ])('refuses %s beside it', (name, note) => {
    expect(productIssues(note)).toContainEqual({ field: 'fixedPayment', message: `A fixed payment cannot be combined with ${name}.` })
  })
})
