import { readFileSync } from 'node:fs'
import Ajv, { type ValidateFunction } from 'ajv'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { productIssues, type Autocall, type CallSchedule, type BarrierAbsoluteReturn, type IssuerCall, type DownsideParticipation, type FloatingRate, type Product, type RangeAccrual, type UpsideParticipation } from '../src/domain/note'
import { startingProduct } from '../src/domain/starting-note'
import { sampleProducts } from '../src/content/examples'
import { productExamples } from './product-examples'
import { readingNoUnderlier, readingUnderlier, readingUnderlierAlone, withoutUnderlier } from '../src/content/no-underlier.fixtures'
import { productSchemaText, schemaId } from './product-schema'

// The schema is generated from the domain types. These tests keep it current, check it accepts the products the model supports, check
// its numeric limits and its four conditions agree with validateProduct, which states them a second time, and keep it readable.
type Json = Record<string, any>
let generated = ''
let schema: Json
let validate: ValidateFunction
let compileWarnings = 0

beforeAll(() => {
  generated = productSchemaText()
  schema = JSON.parse(generated)
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  validate = new Ajv().compile(schema)
  compileWarnings = warn.mock.calls.length
  warn.mockRestore()
}, 60_000)

// A product as JSON carries it: no undefined keys.
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value))
const schemaAccepts = (product: unknown) => validate(clone(product)) as boolean
const validatorAccepts = (product: Product) => productIssues(product).length === 0
// Visits every object and array in the schema, with its path.
const walk = (node: unknown, visit: (value: Json, path: string) => void, path = '#') => {
  if (Array.isArray(node)) node.forEach((item, i) => walk(item, visit, `${path}/${i}`))
  else if (node !== null && typeof node === 'object') {
    visit(node as Json, path)
    for (const [key, value] of Object.entries(node)) walk(value, visit, `${path}/${key}`)
  }
}

const base: Product = {
  wrapper: 'note',
  principalAmount: 1000,
  term: { months: 36 },
  redemption: { kind: 'bullet' },
  underlier: {
    kind: 'single',
    components: [{ asset: { kind: 'equity-index', name: 'Synthetic Index' } }],
    determination: { initial: { kind: 'given', level: 100 }, final: { kind: 'final-date' } },
  },
  payoff: { participations: [] },
}
const withPayoff = (payoff: Product['payoff'], overrides: Partial<Product> = {}): Product => ({ ...base, ...overrides, payoff })
// A tiered range return of one range, on the base's single underlier or on a rate.
const tiered = (lowerBound: number, upperBound: number, amount = 0.1, onRate = false) => withPayoff({ participations: [], tieredRange: { tiers: [{ lowerBound, upperBound, amount }] } }, onRate ? { underlier: { kind: 'rate', name: 'Synthetic rate', final: { kind: 'final-date' } } } : {})
const downside = (terms: Partial<DownsideParticipation>) => withPayoff({ participations: [{ direction: 'downside', rate: 1, ...terms }] })
const upside = (terms: Partial<UpsideParticipation>) => withPayoff({ participations: [{ direction: 'upside', rate: 1, ...terms }] })
const bothWays = (terms: Partial<BarrierAbsoluteReturn>, payoff: Partial<Product['payoff']> = {}, overrides: Partial<Product> = {}) => withPayoff({
  participations: [],
  barrierAbsoluteReturn: { rate: 1, lowerBarrier: { level: 0.8, observation: 'final' }, upperBarrier: { level: 1.25, observation: 'final' }, ...terms },
  ...payoff,
}, overrides)
const deposit = (minimumReturn: number) => withPayoff({ participations: [{ direction: 'upside', rate: 1 }], minimumReturn }, { wrapper: 'deposit' })
const digital = (amount: number, level: number, payoff: Partial<Product['payoff']> = {}, overrides: Partial<Product> = {}) => withPayoff({ participations: [], digitalReturn: { amount, barrier: { level, observation: 'final' } }, ...payoff }, overrides)
const issuerCallable =(terms: Partial<IssuerCall>): Product => ({ ...base, term: { months: 12 }, redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'issuer-call', schedule: { frequency: 'monthly' }, callAmount: 0.02, ...terms }] } })
const callable = (terms: Partial<Autocall>): Product => ({ ...base, term: { months: 12 }, redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'monthly' }, trigger: 1, callAmount: 0.08, ...terms }] } })
const withCoupon = (terms: { rate?: number; barrier?: number }): Product => ({ ...base, term: { months: 12 }, coupon: { schedule: { frequency: 'quarterly' }, rate: 0.1, barrier: 0.7, ...terms } })
const withAccrual = (terms: Partial<RangeAccrual>, coupon: { barrier?: number } = {}): Product => ({ ...base, term: { months: 12 }, coupon: { schedule: { frequency: 'quarterly' }, rate: 0.08, accrual: { reference: 'Synthetic 10-year rate', upperBound: 0.05, ...terms }, ...coupon } })
const withFloating = (terms: Partial<FloatingRate>, coupon: { barrier?: number; memory?: boolean } = {}): Product => ({ ...base, term: { months: 12 }, coupon: { schedule: { frequency: 'quarterly' }, rate: { reference: 'Synthetic overnight rate', spread: 0.0275, floor: 0, ...terms }, ...coupon } })
const withInitialFixed = (terms: { rate?: number; months?: number }, coupon: { barrier?: number } = {}): Product => ({ ...withFloating({}, coupon), coupon: { ...withFloating({}, coupon).coupon!, initialFixedPeriod: { rate: 0.05, months: 6, ...terms } } })
const determined = (determination: Extract<Product['underlier'], { kind: 'single' }>['determination']) => ({ ...base, underlier: { ...(base.underlier as object), determination } }) as Product
const basket = (levels: number[], names = ['Index A', 'Index B'], weights?: number[]): Product => ({
  ...base,
  underlier: {
    kind: 'basket',
    components: names.map((name, i) => ({ asset: { kind: 'equity-index' as const, name }, weight: weights?.[i] ?? 1 / names.length })),
    determination: { initial: { kind: 'given', levels: names.map((asset, i) => ({ asset, level: levels[i] })) }, final: { kind: 'final-date' }, basketReturn: { kind: 'weighted' } },
  },
})
const ranked = (weights: number[], names = ['Index A', 'Index B']): Product => ({
  ...base,
  underlier: {
    kind: 'basket',
    components: names.map((name) => ({ asset: { kind: 'equity-index' as const, name } })),
    determination: { initial: { kind: 'given', levels: names.map((asset) => ({ asset, level: 100 })) }, final: { kind: 'final-date' }, basketReturn: { kind: 'rank-weighted', weights } },
  },
})
const averagedRanked = (): Product => {
  const product = clone(ranked([0.7, 0.3])) as Json
  product.underlier.determination.final = { kind: 'averaging', observationCount: 2 }
  return product as Product
}

describe('product schema', () => {
  it('is up to date: run npm run schema after adding or changing a field of the structure', () => {
    const committed = readFileSync('docs/schema/product.schema.json', 'utf8').replace(/\r\n/g, '\n')
    expect(committed === generated, 'docs/schema/product.schema.json is stale; run npm run schema').toBe(true)
  })

  it('compiles without strict-mode warnings', () => {
    expect(compileWarnings).toBe(0)
  })

  describe('accepts the products the model supports', () => {
    it.each(productExamples.map(([title, product]) => [title, product] as const))('%s', (_, product) => {
      expect(validatorAccepts(product), 'validateProduct rejects the example').toBe(true)
      expect(schemaAccepts(product), JSON.stringify(validate.errors)).toBe(true)
    })

    it.each(sampleProducts.map(({ name, product }) => [name, product] as const))('a sample the builder opens: %s', (_, product) => {
      expect(validatorAccepts(product), 'validateProduct rejects the sample').toBe(true)
      expect(schemaAccepts(product), JSON.stringify(validate.errors)).toBe(true)
    })

    it('publishes exactly these examples', () => {
      expect(schema.examples).toEqual(productExamples.map(([, product]) => clone(product)))
    })
  })

  describe('rejects what is not a product', () => {
    it.each([
      ['a key it does not define', { ...clone(startingProduct), extra: 1 }],
      ['a misspelled key inside a feature', clone(withPayoff({ participations: [{ direction: 'upside', rate: 1, caps: 0.2 } as unknown as UpsideParticipation] }))],
      ['a wrapper it does not know', { ...clone(startingProduct), wrapper: 'warrant' }],
      ['an observation it does not know', clone(downside({ barrier: { level: 0.7, observation: 'daily' as never } }))],
      ['an underlier kind it does not know', { ...clone(startingProduct), underlier: { kind: 'worst-of' } }],
      ['a missing required key', (({ term: _term, ...rest }) => rest)(clone(startingProduct))],
    ])('%s', (_, product) => {
      expect(schemaAccepts(product)).toBe(false)
    })
  })

  // Each case changes one value across a limit, or breaks one of the four conditions. The schema and validateProduct state these
  // separately, so they must agree.
  describe('agrees with validateProduct on the numeric limits and the four conditions', () => {
    const cases: Array<[string, Product, boolean]> = [
      ...[[0, false], [-1, false], [0.01, true]].map(([value, ok]): [string, Product, boolean] => [`principal ${value}`, { ...base, principalAmount: value as number }, ok as boolean]),
      ...[[0, false], [-1, false], [0.01, true], [1, true], [1.5, true]].map(([value, ok]): [string, Product, boolean] => [`adjustment factor ${value}`, { ...base, redemption: { kind: 'bullet', adjustmentFactor: value as number } }, ok as boolean]),
      ...[[0, false], [1, true], [120, true], [121, false], [1.5, false]].map(([value, ok]): [string, Product, boolean] => [`term of ${value} months`, { ...base, term: { months: value as number } }, ok as boolean]),
      ['downside rate 0', downside({ rate: 0 }), false], ['downside rate 0.01', downside({ rate: 0.01 }), true],
      ['upside rate 0', upside({ rate: 0 }), false], ['upside rate 0.01', upside({ rate: 0.01 }), true],
      ['buffer 0', downside({ buffer: 0 }), false], ['buffer 0.01', downside({ buffer: 0.01 }), true], ['buffer 1', downside({ buffer: 1 }), true], ['buffer 1.01', downside({ buffer: 1.01 }), false],
      ...[[0, false], [0.01, true], [0.99, true], [1, false], [1.2, false]].map(([value, ok]): [string, Product, boolean] => [`downside barrier at ${value}`, downside({ barrier: { level: value as number, observation: 'final' } }), ok as boolean]),
      ['absolute return rate 0', downside({ buffer: 0.15, absoluteReturn: { rate: 0 } }), false], ['absolute return rate 0.5', downside({ buffer: 0.15, absoluteReturn: { rate: 0.5 } }), true],
      ...[[1, false], [1.01, true], [2, true], [2.01, false]].map(([value, ok]): [string, Product, boolean] => [`upside barrier at ${value}`, upside({ barrier: { level: value as number, observation: 'final' } }), ok as boolean]),
      ['rebate 0', upside({ barrier: { level: 1.3, observation: 'final', rebate: 0 } }), false], ['rebate 0.01', upside({ barrier: { level: 1.3, observation: 'final', rebate: 0.01 } }), true],
      ['cap 0', upside({ cap: 0 }), false], ['cap 0.01', upside({ cap: 0.01 }), true],
      ...[[-0.01, false], [0, true], [1, true], [1.01, false]].map(([value, ok]): [string, Product, boolean] => [`protection ${value}`, withPayoff({ participations: [], principalProtection: value as number }), ok as boolean]),
      ['digital return 0', digital(0, 0.7), false], ['digital return 0.01', digital(0.01, 0.7), true],
      ...[[0, false], [0.01, true], [1, true], [1.01, false]].map(([value, ok]): [string, Product, boolean] => [`digital barrier at ${value}`, digital(0.26, value as number), ok as boolean]),
      ['deposit minimum return 0', deposit(0), false], ['deposit minimum return 0.01', deposit(0.01), true],
      ...[[1, false], [2, true], [12, true], [13, false], [2.5, false]].flatMap(([value, ok]): Array<[string, Product, boolean]> => [
        [`lookback with ${value} observations`, determined({ initial: { kind: 'lookback', observationCount: value as number }, final: { kind: 'final-date' } }), ok as boolean],
        [`averaging over ${value} observations`, determined({ initial: { kind: 'given', level: 100 }, final: { kind: 'averaging', observationCount: value as number } }), ok as boolean],
      ]),
      ['initial level 0', determined({ initial: { kind: 'given', level: 0 }, final: { kind: 'final-date' } }), false],
      ['a basket of one asset', basket([100], ['Index A']), false], ['a basket with an initial level of 0', basket([100, 0]), false],
      // Each list adds up to 1, so only the limit on a weight decides.
      ['rank weights of 1 and 0', ranked([1, 0]), true], ['rank weights of 1.01 and -0.01', ranked([1.01, -0.01]), false],
      ['a rank weight of -0.01', ranked([0.51, 0.5, -0.01], ['Index A', 'Index B', 'Index C']), false],
      // Within the tolerance on the total, so only the maximum refuses it.
      ['a rank weight just above 1', ranked([1 + 5e-10, 0]), false], ['one rank weight', ranked([1]), false],
      ['a blank asset name', { ...base, underlier: { ...(base.underlier as object), components: [{ asset: { kind: 'equity', name: ' ' } }] } } as Product, false],
      ['an asset name', { ...base, underlier: { ...(base.underlier as object), components: [{ asset: { kind: 'equity', name: 'Synthetic Co' } }] } } as Product, true],
      ['barrier absolute return rate 0', bothWays({ rate: 0 }), false],
      ...[[0, false], [0.01, true], [0.99, true], [1, false]].map(([value, ok]): [string, Product, boolean] => [`lower barrier at ${value}`, bothWays({ lowerBarrier: { level: value as number, observation: 'final' } }), ok as boolean]),
      ...[[1, false], [1.01, true], [2, true], [2.01, false]].map(([value, ok]): [string, Product, boolean] => [`upper barrier at ${value}`, bothWays({ upperBarrier: { level: value as number, observation: 'final' } }), ok as boolean]),
      ['conditional return -0.01', bothWays({ conditionalReturn: -0.01 }), false], ['conditional return 0', bothWays({ conditionalReturn: 0 }), true],
      // Condition: barrier absolute return replaces participation and has no minimum return.
      ['barrier absolute return beside an upside participation', bothWays({}, { participations: [{ direction: 'upside', rate: 1 }] }), false],
      ['barrier absolute return with a minimum return', bothWays({}, { minimumReturn: 0.05 }, { wrapper: 'deposit' }), false],
      ['barrier absolute return alone', bothWays({}), true],
      // Condition: a deposit has no downside participation or protection, and a minimum return is for deposits only.
      ['a deposit with downside participation', withPayoff({ participations: [{ direction: 'downside', rate: 1 }] }, { wrapper: 'deposit' }), false],
      ['a deposit with principal protection', withPayoff({ participations: [], principalProtection: 1 }, { wrapper: 'deposit' }), false],
      ['a deposit with upside participation', withPayoff({ participations: [{ direction: 'upside', rate: 1 }] }, { wrapper: 'deposit' }), true],
      ['a note with a minimum return', withPayoff({ participations: [], minimumReturn: 0.05 }), false],
      ['a certificate with a minimum return', withPayoff({ participations: [], minimumReturn: 0.05 }, { wrapper: 'certificate' }), false],
      ['a certificate with downside participation and principal protection', withPayoff({ participations: [{ direction: 'downside', rate: 1 }], principalProtection: 0.9 }, { wrapper: 'certificate' }), true],
      ...[[0, false], [0.01, true], [2, true], [2.01, false]].map(([value, ok]): [string, Product, boolean] => [`autocall trigger ${value}`, callable({ trigger: value as number }), ok as boolean]),
      ...[[0, false], [1, true], [1.5, false]].map(([value, ok]): [string, Product, boolean] => [`autocall first review month ${value}`, callable({ firstReviewMonth: value as number }), ok as boolean]),
      ['issuer call call amount -0.01', issuerCallable({ callAmount: -0.01 }), false], ['issuer call call amount 0', issuerCallable({ callAmount: 0 }), true],
      ...[[0, false], [1, true], [1.5, false]].map(([value, ok]): [string, Product, boolean] => [`issuer call first review month ${value}`, issuerCallable({ firstReviewMonth: value as number }), ok as boolean]),
      ...[[0, false], [1, true], [1.5, false]].map(([value, ok]): [string, Product, boolean] => [`autocall stated month ${value}`, callable({ schedule: { months: [value as number] } }), ok as boolean]),
      ['autocall with no stated month', callable({ schedule: { months: [] } }), false],
      ['autocall with a frequency and stated months', callable({ schedule: { frequency: 'monthly', months: [1] } as unknown as CallSchedule }), false],
      ...[[0, false], [1, true], [1.5, false]].map(([value, ok]): [string, Product, boolean] => [`issuer call stated month ${value}`, issuerCallable({ schedule: { months: [value as number] } }), ok as boolean]),
      ['issuer call with no stated month', issuerCallable({ schedule: { months: [] } }), false],
      ['issuer call with a frequency and stated months', issuerCallable({ schedule: { frequency: 'monthly', months: [1] } as unknown as CallSchedule }), false],
      ['autocall trigger step -0.05', callable({ triggerStep: -0.05 }), true], ['autocall trigger step 0.05', callable({ triggerStep: 0.05 }), true],
      ['autocall call amount -0.01', callable({ callAmount: -0.01 }), false], ['autocall call amount 0', callable({ callAmount: 0 }), true],
      ...[[0, false], [0.0001, true]].map(([value, ok]): [string, Product, boolean] => [`coupon rate ${value}`, withCoupon({ rate: value as number }), ok as boolean]),
      ...[[0, false], [0.01, true], [2, true], [2.01, false]].map(([value, ok]): [string, Product, boolean] => [`coupon barrier ${value}`, withCoupon({ barrier: value as number }), ok as boolean]),
      ['a fixed coupon, with no barrier', { ...withCoupon({}), coupon: { schedule: { frequency: 'quarterly' }, rate: 0.1 } } as Product, true],
      ...[[-0.11, false], [-0.1, true], [0.1, true], [0.11, false]].map(([value, ok]): [string, Product, boolean] => [`floating spread ${value}`, withFloating({ spread: value as number }), ok as boolean]),
      ...[[-0.01, false], [0, true], [0.2, true], [0.21, false]].map(([value, ok]): [string, Product, boolean] => [`floating floor ${value}`, withFloating({ floor: value as number }), ok as boolean]),
      ...[[0, true], [0.2, true], [0.21, false]].map(([value, ok]): [string, Product, boolean] => [`floating cap ${value}`, withFloating({ cap: value as number }), ok as boolean]),
      ...[[0, false], [0.0001, true]].map(([value, ok]): [string, Product, boolean] => [`initial fixed rate ${value}`, withInitialFixed({ rate: value as number }), ok as boolean]),
      ...[[0, false], [4.5, false], [3, true]].map(([value, ok]): [string, Product, boolean] => [`initial fixed period of ${value} months`, withInitialFixed({ months: value as number }), ok as boolean]),
      ['a blank reference rate name', withFloating({ reference: ' ' }), false],
      ...[[-0.051, false], [-0.05, true], [0.2, true], [0.201, false]].map(([value, ok]): [string, Product, boolean] => [`range accrual upper bound ${value}`, withAccrual({ upperBound: value as number }), ok as boolean]),
      ...[[0, false], [0.0001, true]].map(([value, ok]): [string, Product, boolean] => [`cliquet periodic cap ${value}`, determined({ initial: { kind: 'given', level: 100 }, final: { kind: 'cliquet', resets: { frequency: 'quarterly' }, periodicCap: value as number } }), ok as boolean]),
      ...[[0, false], [0.0001, true], [2, true]].map(([value, ok]): [string, Product, boolean] => [`fixed payment ${value}`, withPayoff({ participations: [{ direction: 'downside', rate: 1 }], fixedPayment: value as number }), ok as boolean]),
      ['a blank range accrual reference name', withAccrual({ reference: ' ' }), false],
      ['tiered range return 0', tiered(0.9, 1.1, 0), false], ['tiered range return 0.01', tiered(0.9, 1.1, 0.01), true],
      ...[[0, false], [0.01, true], [-0.01, false]].map(([value, ok]): [string, Product, boolean] => [`tiered range lower bound ${value} of the initial level`, tiered(value as number, 1.1), ok as boolean]),
      ...[[2, true], [2.01, false]].map(([value, ok]): [string, Product, boolean] => [`tiered range upper bound ${value} of the initial level`, tiered(0.9, value as number), ok as boolean]),
      // Condition: on a rate the bounds are rates a year from −5% to 20%.
      ...[[-0.051, false], [-0.05, true], [0, true]].map(([value, ok]): [string, Product, boolean] => [`tiered range lower bound ${value} on a rate`, tiered(value as number, 0.1, 0.1, true), ok as boolean]),
      ...[[0.2, true], [0.201, false], [1.1, false]].map(([value, ok]): [string, Product, boolean] => [`tiered range upper bound ${value} on a rate`, tiered(0.01, value as number, 0.1, true), ok as boolean]),
      ['a blank rate name', { ...tiered(0.01, 0.1, 0.1, true), underlier: { kind: 'rate', name: ' ', final: { kind: 'final-date' } } }, false],
      // Condition: a product with a term that reads the underlier has one.
      ...readingUnderlier.map(([name, product]): [string, Product, boolean] => [`${name} with no underlier`, withoutUnderlier(product), false]),
      ...readingNoUnderlier.map(([name, product]): [string, Product, boolean] => [`${name} with no underlier`, product, true]),
      ...[[-0.051, false], [-0.05, true], [0.02, true], [0.201, false]].map(([value, ok]): [string, Product, boolean] => [`range accrual lower bound ${value}`, withAccrual({ lowerBound: value as number, upperBound: 0.2 }), ok as boolean]),
    ]

    it.each(cases)('%s', (_, product, expected) => {
      expect(validatorAccepts(product), 'validateProduct').toBe(expected)
      expect(schemaAccepts(product), `schema: ${JSON.stringify(validate.errors)}`).toBe(expected)
    })

    // Neither product is valid, since each lacks the participation it needs, so only the schema's condition is checked.
    it.each(readingUnderlierAlone)('%s needs an underlier with no participation beside it', (_, product) => {
      expect(schemaAccepts(product)).toBe(true)
      expect(schemaAccepts(withoutUnderlier(product))).toBe(false)
    })
  })

  // The schema's description says these rules are not in it. If one is written into the schema later, this fails: move it from the
  // list of rules validateProduct checks to the list of conditions in scripts/product-schema.ts.
  describe('leaves these rules to validateProduct', () => {
    it.each([
      ['two upside participations', withPayoff({ participations: [{ direction: 'upside', rate: 1 }, { direction: 'upside', rate: 2 }] })],
      ['a buffer and a downside barrier together', downside({ buffer: 0.1, barrier: { level: 0.7, observation: 'final' } })],
      ['a cap and an upside barrier together', upside({ cap: 0.2, barrier: { level: 1.3, observation: 'final' } })],
      ['a digital return on a deposit', digital(0.26, 0.7, { participations: [{ direction: 'upside', rate: 1 }] }, { wrapper: 'deposit' })],
      ['a digital return equal to the cap', withPayoff({ participations: [{ direction: 'upside', rate: 1, cap: 0.26 }], digitalReturn: { amount: 0.26, barrier: { level: 0.7, observation: 'final' } } })],
      ['a digital return and an upside barrier together', withPayoff({ participations: [{ direction: 'upside', rate: 1, barrier: { level: 1.3, observation: 'final' } }], digitalReturn: { amount: 0.26, barrier: { level: 0.7, observation: 'final' } } })],
      ['a digital return and barrier absolute return together', bothWays({}, { digitalReturn: { amount: 0.26, barrier: { level: 0.7, observation: 'final' } } })],
      ['basket weights that do not add up to 1', basket([100, 100], ['Index A', 'Index B'], [5, 5])],
      ['rank weights that do not add up to 1', ranked([0.7, 0.2])],
      ['fewer rank weights than assets', ranked([0.7, 0.3], ['Index A', 'Index B', 'Index C'])],
      ['a rank-weighted basket with averaging', averagedRanked()],
      ['a rank-weighted basket with an autocall', { ...callable({}), underlier: ranked([0.7, 0.3]).underlier }],
      ['a rank-weighted basket with a contingent coupon', { ...withCoupon({}), underlier: ranked([0.7, 0.3]).underlier }],
      ['a quarterly call schedule over a term of 10 months', { ...callable({ schedule: { frequency: 'quarterly' } }), term: { months: 10 } }],
      ['an annual coupon schedule over a term of 18 months', { ...withCoupon({}), term: { months: 18 }, coupon: { schedule: { frequency: 'annual' }, rate: 0.1, barrier: 0.7 } } as Product],
      ['a floating rate with its cap below its floor', withFloating({ floor: 0.03, cap: 0.02 })],
      ['memory on a floating rate', withFloating({}, { barrier: 0.7, memory: true })],
      ['an initial fixed period before a fixed rate', { ...withInitialFixed({}), coupon: { ...withInitialFixed({}).coupon!, rate: 0.05 } } as Product],
      ['an initial fixed period on a contingent coupon', withInitialFixed({}, { barrier: 0.7 })],
      ['an initial fixed period of 4 months on a quarterly coupon', withInitialFixed({ months: 4 })],
      ['an initial fixed period as long as the term', withInitialFixed({ months: 12 })],
      ['a range accrual on a contingent coupon', withAccrual({}, { barrier: 0.7 })],
      ['a range accrual with its lower bound at its upper bound', withAccrual({ lowerBound: 0.05 })],
      ['a range accrual at a floating rate', { ...withAccrual({}), coupon: { ...withAccrual({}).coupon!, rate: { reference: 'Synthetic overnight rate', spread: 0, floor: 0 } } } as Product],
      ['memory on a fixed coupon', { ...withCoupon({}), coupon: { schedule: { frequency: 'quarterly' }, rate: 0.1, memory: true } } as Product],
      ['barrier absolute return with lookback', { ...bothWays({}), underlier: determined({ initial: { kind: 'lookback', observationCount: 3 }, final: { kind: 'final-date' } }).underlier } as Product],
    ])('%s', (_, product) => {
      expect(schemaAccepts(product), 'schema').toBe(true)
      expect(validatorAccepts(product), 'validateProduct').toBe(false)
    })
  })

  it('refuses a cliquet on a basket or a rate', () => {
    const final = { kind: 'cliquet', resets: { frequency: 'quarterly' }, periodicCap: 0.05 }
    const basket = clone(productExamples.map(([, product]) => product).find(({ underlier }) => underlier?.kind === 'basket')!) as Json
    const rate = clone(productExamples.map(([, product]) => product).find(({ underlier }) => underlier?.kind === 'rate')!) as Json
    for (const product of [basket, rate]) expect(schemaAccepts(product)).toBe(true)
    basket.underlier.determination.final = final
    rate.underlier.final = final
    for (const product of [basket, rate]) expect(schemaAccepts(product)).toBe(false)
  })

  describe('reads well to someone outside the repository', () => {
    it('names its draft and its address', () => {
      expect(schema.$schema).toBe('http://json-schema.org/draft-07/schema#')
      expect(schema.$id).toBe(schemaId)
    })

    it('cites no repository file and uses no research wording in a description or a title', () => {
      const offending: string[] = []
      walk(schema, (node, path) => {
        for (const key of ['description', 'title']) {
          if (typeof node[key] === 'string' && /docs\/|\.md\b|verified/i.test(node[key])) offending.push(`${path}/${key}`)
        }
      })
      expect(offending).toEqual([])
    })

    it('has a description for every type it defines', () => {
      expect(Object.entries(schema.definitions).filter(([, definition]) => !(definition as Json).description).map(([name]) => name)).toEqual([])
    })

    it('keeps nothing beside a $ref, which draft-07 ignores', () => {
      const offending: string[] = []
      walk(schema, (node, path) => { if (node.$ref !== undefined && Object.keys(node).length > 1) offending.push(path) })
      expect(offending).toEqual([])
    })

    it('says oneOf for a union told apart by a constant key, and names each variant', () => {
      const unnamed: string[] = []
      let unions = 0
      walk(schema, (node, path) => {
        // A condition lists alternatives that can hold together, not variants.
        if (/\/if(\/|$)/.test(path)) return
        expect(node.anyOf, `anyOf at ${path}`).toBeUndefined()
        if (!Array.isArray(node.oneOf)) return
        unions++
        node.oneOf.forEach((member: Json, i: number) => { if (member.$ref === undefined && !member.title) unnamed.push(`${path}/oneOf/${i}`) })
      })
      expect(unions).toBeGreaterThan(0)
      expect(unnamed).toEqual([])
    })

    it('says which limits belong to this reference and not to the product type', () => {
      const { Term, InitialDetermination, LevelDetermination, Cliquet, UpperBarrier, UpsideBarrier } = schema.definitions
      const texts = [Term.properties.months, InitialDetermination.oneOf[1].properties.observationCount, LevelDetermination.oneOf[1].properties.observationCount, Cliquet.properties.resets, UpperBarrier.properties.level, UpsideBarrier.properties.level].map((p: Json) => p.description)
      for (const text of texts) expect(text).toMatch(/this reference/i)
    })
  })
})
