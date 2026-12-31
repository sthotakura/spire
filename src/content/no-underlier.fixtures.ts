import type { Coupon, Product, Redemption } from '../domain/note'
import { startingProduct } from '../domain/starting-note'

// Products for the tests of a missing underlier (docs/no-underlier.md): one for each term that reads the underlier, and one for each
// combination of terms that reads none.
export const withoutUnderlier = ({ underlier: _underlier, ...rest }: Product): Product => rest

const quarterly = { frequency: 'quarterly' } as const
const note = (overrides: Partial<Product> = {}): Product => ({ ...startingProduct, term: { months: 36 }, ...overrides })
const paying = (payoff: Partial<Product['payoff']>, overrides: Partial<Product> = {}) => note({ payoff: { participations: [], ...payoff }, ...overrides })
const callable: Redemption = { kind: 'early-redemption', mechanisms: [{ kind: 'issuer-call', schedule: quarterly, firstReviewMonth: 12, callAmount: 0 }] }

// Each term that reads the underlier, valid while the product has one. Delivery and a holder put need participation beside them.
export const readingUnderlier: Array<[string, Product]> = [
  ['upside participation', paying({ participations: [{ direction: 'upside', rate: 1 }] })],
  ['downside participation', paying({ participations: [{ direction: 'downside', rate: 1 }] })],
  ['absolute return in both directions', paying({ barrierAbsoluteReturn: { rate: 1, lowerBarrier: { level: 0.8, observation: 'final' }, upperBarrier: { level: 1.25, observation: 'final' } } })],
  ['a digital return', paying({ digitalReturn: { amount: 0.1, barrier: { level: 1, observation: 'final' } } })],
  ['a tiered range return', paying({ tieredRange: { tiers: [{ lowerBound: 0.9, upperBound: 1.1, amount: 0.1 }] } })],
  ['an autocall', note({ redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: quarterly, trigger: 1, callAmount: 0.08 }] } })],
  ['a holder put', paying({ participations: [{ direction: 'downside', rate: 1 }, { direction: 'upside', rate: 1 }] }, { redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'holder-put', schedule: quarterly }] } })],
  ['a contingent coupon', note({ coupon: { schedule: quarterly, rate: 0.08, barrier: 0.7 } })],
  ['delivery', paying({ participations: [{ direction: 'downside', rate: 1 }] }, { settlement: 'delivery', underlier: { kind: 'single', components: [{ asset: { kind: 'equity', name: 'Synthetic Stock' } }], determination: { initial: { kind: 'given', level: 100 }, final: { kind: 'final-date' } } } })],
  ['an adjustment factor of 0.99', note({ redemption: { kind: 'bullet', adjustmentFactor: 0.99 } })],
]

// Delivery and a holder put without the participation they need, so that nothing else reads the underlier. Neither is a valid product:
// they check that each is a reader of its own.
export const readingUnderlierAlone: Array<[string, Product]> = [
  ['the holder put', note({ redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'holder-put', schedule: quarterly }] } })],
  ['delivery', note({ settlement: 'delivery' })],
]

const coupons: Array<[string, Coupon]> = [
  ['a fixed coupon', { schedule: quarterly, rate: 0.045 }],
  ['a floating coupon', { schedule: quarterly, rate: { reference: 'Synthetic overnight rate', spread: 0.0075, floor: 0 } }],
  ['a fixed to floating coupon', { schedule: quarterly, initialFixedPeriod: { rate: 0.041, months: 12 }, rate: { reference: 'Synthetic overnight rate', spread: 0.0075, floor: 0 } }],
  ['a range accrual coupon', { schedule: quarterly, rate: 0.08, accrual: { reference: 'Synthetic 10-year rate', upperBound: 0.05 } }],
]

export const readingNoUnderlier: Array<[string, Product]> = ([
  ['principal only', note()],
  ...coupons.flatMap(([name, coupon]): Array<[string, Product]> => [[`${name}, as a bullet`, note({ coupon })], [`${name}, with an issuer call`, note({ coupon, redemption: callable })]]),
  ['an issuer call and no coupon', note({ redemption: callable })],
  ['amortization', note({ coupon: { schedule: quarterly, rate: 0.06 }, redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'amortization', schedule: quarterly, method: 'level-payment' }] } })],
  ['a deposit with a fixed coupon and an issuer call', note({ wrapper: 'deposit', coupon: { schedule: quarterly, rate: 0.045 }, redemption: callable })],
  ['principal protection of 90%', paying({ principalProtection: 0.9 })],
  ['a deposit with a minimum return', paying({ minimumReturn: 0.05 }, { wrapper: 'deposit' })],
  ['an adjustment factor of 1', note({ redemption: { kind: 'bullet', adjustmentFactor: 1 } })],
] as Array<[string, Product]>).map(([name, product]) => [name, withoutUnderlier(product)])
