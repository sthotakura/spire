import type { Product, SingleUnderlier } from '../src/domain/note'
import { startingProduct } from '../src/domain/starting-note'

// Products the model supports, one for each family of features. The schema publishes them as its examples and the tests check that
// every one passes both the schema and validateProduct, so a feature added to the structure should get an example here.
const asset = (name: string) => ({ kind: 'equity-index' as const, name })
const single = (determination: SingleUnderlier['determination'] = { initial: { kind: 'given', level: 100 }, final: { kind: 'final-date' } }): SingleUnderlier => ({
  kind: 'single',
  components: [{ asset: asset('Synthetic Index') }],
  determination,
})
const note = (payoff: Product['payoff'], overrides: Partial<Product> = {}): Product => ({
  wrapper: 'note',
  principalAmount: 1000,
  term: { months: 36 },
  redemption: { kind: 'bullet' },
  underlier: single(),
  payoff,
  ...overrides,
})

// A product none of whose terms reads an underlier, so it has none.
const withoutUnderlier = (overrides: Partial<Product>): Product => {
  const { underlier: _underlier, ...rest } = note({ participations: [] }, overrides)
  return rest
}

const stocks = (...names: string[]): Product['underlier'] => ({
  kind: 'basket',
  components: names.map((name) => ({ asset: { kind: 'equity' as const, name } })),
  determination: { initial: { kind: 'given', levels: names.map((name) => ({ asset: name, level: 100 })) }, final: { kind: 'final-date' }, basketReturn: { kind: 'worst-of' } },
})

export const productExamples: ReadonlyArray<readonly [string, Product]> = [
  ['the starting note, which only repays principal', startingProduct],
  [
    'settled by delivery: a fixed coupon, and shares of the worst of three stocks below a strike of 80%',
    note({ participations: [{ direction: 'downside', buffer: 0.2, rate: 1.25 }] }, { term: { months: 33 }, coupon: { schedule: { frequency: 'quarterly' }, rate: 0.1 }, settlement: 'delivery', underlier: stocks('Stock A', 'Stock B', 'Stock C') }),
  ],
  [
    'settled by delivery of fund shares: a 10% buffer at a rate of 1 ÷ 0.9 and an 8% digital return at or above 90%, on one exchange-traded fund',
    note(
      { participations: [{ direction: 'downside', buffer: 0.1, rate: 1 / 0.9 }], digitalReturn: { amount: 0.08, barrier: { level: 0.9, observation: 'final' } } },
      { term: { months: 12 }, settlement: 'delivery', underlier: { ...single(), components: [{ asset: { kind: 'fund', name: 'Synthetic Fund' } }] } },
    ),
  ],
  [
    'delta one: the holder takes the whole move both ways, with the final level multiplied by an adjustment factor',
    note({ participations: [{ direction: 'downside', rate: 1 }, { direction: 'upside', rate: 1 }] }, { term: { months: 12 }, redemption: { kind: 'bullet', adjustmentFactor: 0.9935 }, underlier: single({ initial: { kind: 'given', level: 100 }, final: { kind: 'averaging', observationCount: 5 } }) }),
  ],
  ['both participations with principal protection', note({ participations: [{ direction: 'downside', rate: 1 }, { direction: 'upside', rate: 1.5 }], principalProtection: 0.9 })],
  ['a buffer on the downside and a cap on the upside', note({ participations: [{ direction: 'downside', buffer: 0.1, rate: 1 }, { direction: 'upside', rate: 1, cap: 0.2 }] })],
  [
    'a barrier on each side, observed on every close, with a rebate',
    note({ participations: [{ direction: 'downside', barrier: { level: 0.7, observation: 'daily-close' }, rate: 1 }, { direction: 'upside', barrier: { level: 1.3, observation: 'daily-close', rebate: 0.02 }, rate: 0.8 }] }),
  ],
  ['absolute return on a fall within a buffer', note({ participations: [{ direction: 'downside', buffer: 0.15, absoluteReturn: { rate: 1 }, rate: 1 }, { direction: 'upside', rate: 1.25 }] })],
  [
    'barrier absolute return with a conditional return',
    note({ participations: [], barrierAbsoluteReturn: { rate: 1, lowerBarrier: { level: 0.8, observation: 'daily-close' }, upperBarrier: { level: 1.25, observation: 'daily-close' }, conditionalReturn: 0.02 } }),
  ],
  [
    'barrier absolute return with no conditional return, read on the final date',
    note({ participations: [], barrierAbsoluteReturn: { rate: 1, lowerBarrier: { level: 0.8, observation: 'final' }, upperBarrier: { level: 1.25, observation: 'final' } } }),
  ],
  [
    'upside participation measured from the digital return: a 56% digital return from the initial level, and 150% of the rise beyond 156%, with a downside barrier at 70%',
    note({ participations: [{ direction: 'downside', rate: 1, barrier: { level: 0.7, observation: 'final' } }, { direction: 'upside', rate: 1.5, measuredFrom: 'digital-return' }], digitalReturn: { amount: 0.56, barrier: { level: 1, observation: 'final' } } }),
  ],
  [
    'a digital return of 26% paid while the worst of three assets is at or above 70% of its initial level, beside 1:1 participation both ways',
    note({ participations: [{ direction: 'downside', rate: 1 }, { direction: 'upside', rate: 1 }], digitalReturn: { amount: 0.26, barrier: { level: 0.7, observation: 'final' } } }, {
      underlier: {
        kind: 'basket',
        components: [{ asset: asset('Index A') }, { asset: asset('Index B') }, { asset: asset('Index C') }],
        determination: { initial: { kind: 'given', levels: [{ asset: 'Index A', level: 100 }, { asset: 'Index B', level: 50 }, { asset: 'Index C', level: 200 }] }, final: { kind: 'final-date' }, basketReturn: { kind: 'worst-of' } },
      },
    }),
  ],
  [
    'a digital return that is the most the note pays, with downside participation and no upside participation, on a worst-of basket',
    note({ participations: [{ direction: 'downside', rate: 1 }], digitalReturn: { amount: 0.0808, barrier: { level: 0.71, observation: 'final' } } }, {
      term: { months: 13 },
      underlier: {
        kind: 'basket',
        components: [{ asset: asset('Index A') }, { asset: asset('Index B') }],
        determination: { initial: { kind: 'given', levels: [{ asset: 'Index A', level: 100 }, { asset: 'Index B', level: 50 }] }, final: { kind: 'final-date' }, basketReturn: { kind: 'worst-of' } },
      },
    }),
  ],
  [
    'a digital return lost if any of three assets closes below 70% of its initial level on any day, and a 1:1 loss if any closes below 60%, with no upside participation',
    note({ participations: [{ direction: 'downside', rate: 1, barrier: { level: 0.6, observation: 'daily-close' } }], digitalReturn: { amount: 0.1625, barrier: { level: 0.7, observation: 'daily-close' } } }, {
      term: { months: 15 },
      underlier: {
        kind: 'basket',
        components: [{ asset: asset('Index A') }, { asset: asset('Index B') }, { asset: asset('Index C') }],
        determination: { initial: { kind: 'given', levels: [{ asset: 'Index A', level: 100 }, { asset: 'Index B', level: 50 }, { asset: 'Index C', level: 200 }] }, final: { kind: 'final-date' }, basketReturn: { kind: 'worst-of' } },
      },
    }),
  ],
  [
    'a contingent coupon and an autocall beside a downside barrier observed on every close, on one stock',
    note({ participations: [{ direction: 'downside', rate: 1, barrier: { level: 0.7, observation: 'daily-close' } }] }, {
      term: { months: 15 },
      redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'quarterly' }, trigger: 1, firstReviewMonth: 6, callAmount: 0 }] },
      coupon: { schedule: { frequency: 'quarterly' }, rate: 0.0635, barrier: 0.7 },
      underlier: { kind: 'single', components: [{ asset: { kind: 'equity', name: 'Synthetic Stock' } }], determination: { initial: { kind: 'given', level: 100 }, final: { kind: 'final-date' } } },
    }),
  ],
  [
    'a downside barrier observed on every close of an equally weighted basket, beside capped upside participation',
    note({ participations: [{ direction: 'downside', rate: 1, barrier: { level: 0.7443, observation: 'daily-close' } }, { direction: 'upside', rate: 1, cap: 0.2 }] }, {
      term: { months: 12 },
      underlier: {
        kind: 'basket',
        components: [{ asset: asset('Index A'), weight: 0.5 }, { asset: asset('Index B'), weight: 0.5 }],
        determination: { initial: { kind: 'given', levels: [{ asset: 'Index A', level: 100 }, { asset: 'Index B', level: 50 }] }, final: { kind: 'final-date' }, basketReturn: { kind: 'weighted' } },
      },
    }),
  ],
  ['a digital return whose barrier is the initial level itself, beside participation both ways', note({ participations: [{ direction: 'downside', rate: 1 }, { direction: 'upside', rate: 1 }], digitalReturn: { amount: 0.15, barrier: { level: 1, observation: 'final' } } })],
  [
    'a certificate of 1,000 on the worst of two stocks: a fixed coupon of 9.6% a year paid monthly, a quarterly autocall from month 6 at 100%, and a 60% downside barrier on the final date',
    note({ participations: [{ direction: 'downside', barrier: { level: 0.6, observation: 'final' }, rate: 1 }] }, {
      wrapper: 'certificate',
      term: { months: 24 },
      redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'quarterly' }, trigger: 1, firstReviewMonth: 6, triggerStep: 0, callAmount: 0, callAmountBasis: 'flat', callOnFinalReview: false }] },
      coupon: { schedule: { frequency: 'monthly' }, rate: 0.096 },
      underlier: stocks('Synthetic Equity A', 'Synthetic Equity B'),
    }),
  ],
  ['a deposit with upside participation and a minimum return', note({ participations: [{ direction: 'upside', rate: 1 }], minimumReturn: 0.05 }, { wrapper: 'deposit' })],
  [
    'lookback on the initial level and averaging on the final level',
    note({ participations: [{ direction: 'upside', rate: 1 }] }, { underlier: single({ initial: { kind: 'lookback', observationCount: 3 }, final: { kind: 'averaging', observationCount: 4 } }) }),
  ],
  [
    'a weighted basket of two assets',
    note({ participations: [{ direction: 'upside', rate: 1 }] }, {
      underlier: {
        kind: 'basket',
        components: [{ asset: asset('Index A'), weight: 0.5 }, { asset: asset('Index B'), weight: 0.5 }],
        determination: { initial: { kind: 'given', levels: [{ asset: 'Index A', level: 100 }, { asset: 'Index B', level: 100 }] }, final: { kind: 'final-date' }, basketReturn: { kind: 'weighted' } },
      },
    }),
  ],
  [
    'a worst-of basket with a buffer, whose loss reaches 100% when the worst asset falls to zero',
    note({ participations: [{ direction: 'downside', buffer: 0.2, rate: 1.25 }] }, {
      underlier: {
        kind: 'basket',
        components: [{ asset: asset('Index A') }, { asset: asset('Index B') }],
        determination: { initial: { kind: 'given', levels: [{ asset: 'Index A', level: 100 }, { asset: 'Index B', level: 50 }] }, final: { kind: 'final-date' }, basketReturn: { kind: 'worst-of' } },
      },
    }),
  ],
  [
    'a rank-weighted basket of three assets: 60% on the best performing, 30% on the second and 10% on the worst, ranked on the final date',
    note({ participations: [{ direction: 'downside', rate: 1 }, { direction: 'upside', rate: 1 }] }, {
      underlier: {
        kind: 'basket',
        components: [{ asset: asset('Index A') }, { asset: asset('Index B') }, { asset: asset('Index C') }],
        determination: { initial: { kind: 'given', levels: [{ asset: 'Index A', level: 100 }, { asset: 'Index B', level: 50 }, { asset: 'Index C', level: 200 }] }, final: { kind: 'final-date' }, basketReturn: { kind: 'rank-weighted', weights: [0.6, 0.3, 0.1] } },
      },
    }),
  ],
  [
    'a best-of basket with averaging',
    note({ participations: [{ direction: 'upside', rate: 1 }] }, {
      underlier: {
        kind: 'basket',
        components: [{ asset: asset('Index A') }, { asset: asset('Index B') }],
        determination: { initial: { kind: 'given', levels: [{ asset: 'Index A', level: 100 }, { asset: 'Index B', level: 100 }] }, final: { kind: 'averaging', observationCount: 4 }, basketReturn: { kind: 'best-of' } },
      },
    }),
  ],
  [
    'an autocall reviewed monthly from month 6 on a worst-of basket, with a buffer at the end of the term',
    note({ participations: [{ direction: 'downside', buffer: 0.2, rate: 1.25 }] }, {
      term: { months: 12 },
      redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'monthly' }, trigger: 1, firstReviewMonth: 6, callAmount: 0.08 }] },
      underlier: {
        kind: 'basket',
        components: [{ asset: asset('Index A') }, { asset: asset('Index B') }],
        determination: { initial: { kind: 'given', levels: [{ asset: 'Index A', level: 100 }, { asset: 'Index B', level: 50 }] }, final: { kind: 'final-date' }, basketReturn: { kind: 'worst-of' } },
      },
    }),
  ],
  [
    'an issuer call on a quarterly review from month 9, with a 2% call amount, on a worst-of basket with a barrier',
    note({ participations: [{ direction: 'downside', barrier: { level: 0.7, observation: 'final' }, rate: 1 }] }, {
      term: { months: 36 },
      redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'issuer-call', schedule: { frequency: 'quarterly' }, firstReviewMonth: 9, callAmount: 0.02 }] },
      underlier: {
        kind: 'basket',
        components: [{ asset: asset('Index A') }, { asset: asset('Index B') }],
        determination: { initial: { kind: 'given', levels: [{ asset: 'Index A', level: 100 }, { asset: 'Index B', level: 50 }] }, final: { kind: 'final-date' }, basketReturn: { kind: 'worst-of' } },
      },
    }),
  ],
  [
    'an autocall reviewed quarterly and an issuer call reviewed annually, each on its own schedule, on one note',
    note({ participations: [{ direction: 'downside', barrier: { level: 0.7, observation: 'final' }, rate: 1 }] }, {
      term: { months: 36 },
      redemption: { kind: 'early-redemption', mechanisms: [
        { kind: 'autocall', schedule: { frequency: 'quarterly' }, trigger: 1, callAmount: 0.08 },
        { kind: 'issuer-call', schedule: { frequency: 'annual' }, callAmount: 0 },
      ] },
    }),
  ],
  [
    'a tracker on a strategy index that the holder may put on any monthly review, at the maturity formula read at that review\'s level',
    note({ participations: [{ direction: 'downside', rate: 1 }, { direction: 'upside', rate: 1 }] }, {
      term: { months: 60 },
      redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'holder-put', schedule: { frequency: 'monthly' } }] },
      underlier: { kind: 'single', components: [{ asset: { kind: 'strategy-index', name: 'Synthetic Strategy Index' } }], determination: { initial: { kind: 'given', level: 100 }, final: { kind: 'final-date' } } },
    }),
  ],
  [
    'a ten-year autocall on a strategy index, reviewed quarterly from month 12, paying 17% for each year elapsed, with a call on the final review and a buffer',
    note({ participations: [{ direction: 'downside', buffer: 0.4, rate: 1 }] }, {
      term: { months: 120 },
      redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'quarterly' }, trigger: 1, firstReviewMonth: 12, callAmount: 0.17, callAmountBasis: 'per-year', callOnFinalReview: true }] },
      underlier: { kind: 'single', components: [{ asset: { kind: 'strategy-index', name: 'Synthetic Strategy Index' } }], determination: { initial: { kind: 'given', level: 100 }, final: { kind: 'final-date' } } },
    }),
  ],
  [
    'an autocall reviewed on one stated month, a year into a three-year term, with 150% of a rise at maturity and a 75% downside barrier',
    note({ participations: [{ direction: 'downside', barrier: { level: 0.75, observation: 'final' }, rate: 1 }, { direction: 'upside', rate: 1.5 }] }, {
      term: { months: 36 },
      redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { months: [12] }, trigger: 1, callAmount: 0.14 }] },
    }),
  ],
  [
    'an autocall reviewed every six months whose trigger steps down, whose call amount grows each year, and whose final review is also a call',
    note({ participations: [{ direction: 'downside', barrier: { level: 0.5, observation: 'final' }, rate: 1 }] }, {
      term: { months: 36 },
      redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'semi-annual' }, trigger: 1, triggerStep: -0.05, callAmount: 0.1, callAmountBasis: 'per-year', callOnFinalReview: true }] },
      underlier: {
        kind: 'basket',
        components: [{ asset: asset('Index A') }, { asset: asset('Index B') }, { asset: asset('Index C') }],
        determination: { initial: { kind: 'given', levels: [{ asset: 'Index A', level: 100 }, { asset: 'Index B', level: 50 }, { asset: 'Index C', level: 200 }] }, final: { kind: 'final-date' }, basketReturn: { kind: 'worst-of' } },
      },
    }),
  ],
  [
    'an autocall reviewed monthly with a contingent coupon of 17.35% a year at a 50% barrier, with memory, that cannot be called before the sixth review, and a 40% downside barrier at the end of the term',
    note({ participations: [{ direction: 'downside', barrier: { level: 0.4, observation: 'final' }, rate: 1 }] }, {
      term: { months: 36 },
      redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'monthly' }, trigger: 1, firstReviewMonth: 6, callAmount: 0 }] },
      coupon: { schedule: { frequency: 'monthly' }, rate: 0.1735, barrier: 0.5, memory: true },
    }),
  ],
  [
    'an autocall reviewed quarterly with a contingent coupon reviewed monthly, on its own schedule',
    note({ participations: [{ direction: 'downside', barrier: { level: 0.6, observation: 'final' }, rate: 1 }] }, {
      term: { months: 24 },
      redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'quarterly' }, trigger: 1, firstReviewMonth: 6, callAmount: 0 }] },
      coupon: { schedule: { frequency: 'monthly' }, rate: 0.12, barrier: 0.7 },
    }),
  ],
  [
    'a bullet note with a contingent coupon reviewed quarterly, at a 70% barrier, and a 70% downside barrier at the end of the term',
    note({ participations: [{ direction: 'downside', barrier: { level: 0.7, observation: 'final' }, rate: 1 }] }, {
      term: { months: 24 },
      coupon: { schedule: { frequency: 'quarterly' }, rate: 0.08, barrier: 0.7, memory: false },
    }),
  ],
  [
    'an autocall reviewed quarterly on a worst-of basket, with a fixed coupon of 11.72% a year paid on every review, a trigger stepping down from 95% and a 60% downside barrier at the end of the term',
    note({ participations: [{ direction: 'downside', barrier: { level: 0.6, observation: 'final' }, rate: 1 }] }, {
      term: { months: 18 },
      redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'quarterly' }, trigger: 0.95, triggerStep: -0.05, firstReviewMonth: 6, callAmount: 0 }] },
      coupon: { schedule: { frequency: 'quarterly' }, rate: 0.1172 },
      underlier: {
        kind: 'basket',
        components: [{ asset: asset('Index A') }, { asset: asset('Index B') }, { asset: asset('Index C') }],
        determination: { initial: { kind: 'given', levels: [{ asset: 'Index A', level: 100 }, { asset: 'Index B', level: 50 }, { asset: 'Index C', level: 200 }] }, final: { kind: 'final-date' }, basketReturn: { kind: 'worst-of' } },
      },
    }),
  ],
  [
    'a note that repays its principal in level quarterly instalments over a year, with a fixed coupon of 6% a year on what is outstanding',
    withoutUnderlier({
      term: { months: 12 },
      redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'amortization', schedule: { frequency: 'quarterly' }, method: 'level-payment' }] },
      coupon: { schedule: { frequency: 'quarterly' }, rate: 0.06 },
    }),
  ],
  [
    'an issuer call on any quarterly review of a worst-of basket of two indices, with a floating coupon at a reference rate plus 2.75% a year, at least 0%, and a 60% downside barrier at the end of the term',
    note({ participations: [{ direction: 'downside', barrier: { level: 0.6, observation: 'final' }, rate: 1 }] }, {
      term: { months: 24 },
      redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'issuer-call', schedule: { frequency: 'quarterly' }, callAmount: 0 }] },
      coupon: { schedule: { frequency: 'quarterly' }, rate: { reference: 'Synthetic overnight rate', spread: 0.0275, floor: 0 } },
      underlier: {
        kind: 'basket',
        components: [{ asset: asset('Index A') }, { asset: asset('Index B') }],
        determination: { initial: { kind: 'given', levels: [{ asset: 'Index A', level: 100 }, { asset: 'Index B', level: 100 }] }, final: { kind: 'final-date' }, basketReturn: { kind: 'worst-of' } },
      },
    }),
  ],
  [
    'an issuer call on any quarterly review from month 24, with a coupon of 4.1% a year for the first 12 months, then floating at a reference rate plus 0.75% a year, at least 0%, and principal at maturity',
    withoutUnderlier({
      term: { months: 36 },
      redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'issuer-call', schedule: { frequency: 'quarterly' }, firstReviewMonth: 24, callAmount: 0 }] },
      coupon: { schedule: { frequency: 'quarterly' }, initialFixedPeriod: { rate: 0.041, months: 12 }, rate: { reference: 'Synthetic overnight rate', spread: 0.0075, floor: 0 } },
    }),
  ],
  [
    'a three-year deposit with a fixed coupon of 4.5% a year paid quarterly, which the issuer may call at principal on any quarterly review from month 12',
    withoutUnderlier({
      wrapper: 'deposit',
      redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'issuer-call', schedule: { frequency: 'quarterly' }, firstReviewMonth: 12, callAmount: 0 }] },
      coupon: { schedule: { frequency: 'quarterly' }, rate: 0.045 },
    }),
  ],
  [
    'an autocall at 100% on any semiannual review from month 12, with a contingent coupon at a 65% barrier, floating at a reference rate plus 2.75% a year, at least 0%, and a 65% downside barrier at the end of the term',
    note({ participations: [{ direction: 'downside', barrier: { level: 0.65, observation: 'final' }, rate: 1 }] }, {
      term: { months: 60 },
      redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'semi-annual' }, trigger: 1, firstReviewMonth: 12, callAmount: 0 }] },
      coupon: { schedule: { frequency: 'semi-annual' }, barrier: 0.65, rate: { reference: 'Synthetic 10-year swap rate', spread: 0.0275, floor: 0 } },
    }),
  ],
  [
    'a four-year note with a fixed coupon of 5% a year paid yearly, which the issuer may call at principal in month 24 only',
    withoutUnderlier(note({ participations: [] }, {
      term: { months: 48 },
      redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'issuer-call', schedule: { months: [24] }, callAmount: 0 }] },
      coupon: { schedule: { frequency: 'annual' }, rate: 0.05 },
    })),
  ],
  [
    'an issuer call on any quarterly review from month 12, with a range accrual coupon of 8% a year that accrues on each day a reference rate is at or below 5%, and principal at maturity',
    withoutUnderlier({
      term: { months: 120 },
      redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'issuer-call', schedule: { frequency: 'quarterly' }, firstReviewMonth: 12, callAmount: 0 }] },
      coupon: { schedule: { frequency: 'quarterly' }, rate: 0.08, accrual: { reference: 'Synthetic 10-year rate', upperBound: 0.05 } },
    }),
  ],
  [
    'a range accrual coupon of 3.9% a year that accrues on each day a reference rate is from 2% to 3.3%, on a two-year note that repays principal',
    withoutUnderlier({
      term: { months: 24 },
      coupon: { schedule: { frequency: 'quarterly' }, rate: 0.039, accrual: { reference: 'Synthetic overnight rate', upperBound: 0.033, lowerBound: 0.02 } },
    }),
  ],
  [
    'a tiered range return on a rate read on the final date: 10% from 5.25% to 5.5%, 8% from 5.125% to 5.625%, 6% from 4.75% to 5.75%, and principal outside them',
    note({ participations: [], tieredRange: { tiers: [{ lowerBound: 0.0525, upperBound: 0.055, amount: 0.1 }, { lowerBound: 0.05125, upperBound: 0.05625, amount: 0.08 }, { lowerBound: 0.0475, upperBound: 0.0575, amount: 0.06 }] } }, {
      term: { months: 12 },
      underlier: { kind: 'rate', name: 'Synthetic 6-month rate', final: { kind: 'final-date' } },
    }),
  ],
  [
    'a tiered range return on an equity index: 15% from 85% to 120% of the initial level, 7.5% from 70% to 135%, 5% from 55% to 150%, and principal outside them',
    note({ participations: [], tieredRange: { tiers: [{ lowerBound: 0.85, upperBound: 1.2, amount: 0.15 }, { lowerBound: 0.7, upperBound: 1.35, amount: 0.075 }, { lowerBound: 0.55, upperBound: 1.5, amount: 0.05 }] } }, { term: { months: 12 } }),
  ],
  [
    'a tiered range return on a rate, on a note the issuer may call quarterly at principal, with a fixed coupon of 4% a year paid quarterly',
    note({ participations: [], tieredRange: { tiers: [{ lowerBound: 0.0525, upperBound: 0.055, amount: 0.1 }, { lowerBound: 0.0475, upperBound: 0.0575, amount: 0.06 }] } }, {
      term: { months: 12 },
      underlier: { kind: 'rate', name: 'Synthetic 6-month rate', final: { kind: 'final-date' } },
      redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'issuer-call', schedule: { frequency: 'quarterly' }, callAmount: 0 }] },
      coupon: { schedule: { frequency: 'quarterly' }, rate: 0.04 },
    }),
  ],
  [
    'a cliquet: the sum of 20 quarterly returns, each measured from the level at the start of its quarter and counted up to 4.25%, with principal protected and a fixed coupon of 1% a year',
    note({ participations: [{ direction: 'upside', rate: 1 }], principalProtection: 1 }, {
      term: { months: 60 },
      underlier: single({ initial: { kind: 'given', level: 100 }, final: { kind: 'cliquet', resets: { frequency: 'quarterly' }, periodicCap: 0.0425 } }),
      coupon: { schedule: { frequency: 'annual' }, rate: 0.01 },
    }),
  ],
  [
    'a fixed payment of 5% of principal at maturity, whatever the underlier does, on a note with 100% downside participation past a 20% buffer and no upside participation',
    note({ participations: [{ direction: 'downside', rate: 1, buffer: 0.2 }], fixedPayment: 0.05 }, { term: { months: 13 } }),
  ],
]
