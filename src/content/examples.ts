import type { Product, SingleUnderlier, Underlier } from '../domain/note'

// Sample products the builder can open, each with an address of its own (?example=slug). Each is modelled on a public product
// recorded in docs/sample-products.md, with synthetic names and levels, and uses only concepts the reference already explains.
// The public product a sample is modelled on, and how the sample differs from it beyond its synthetic underliers.
export interface SampleSource { title: string; url: string; note?: string }
// The final level of each basket asset the scenario opens with, where every asset up 10% would hide what the product does.
export interface SampleProduct { slug: string; name: string; source: SampleSource; product: Product; finalLevels?: number[] }
export interface SampleGroup { label: string; samples: SampleProduct[] }

const index = (name: string) => ({ kind: 'equity-index' as const, name })
const single = (determination: SingleUnderlier['determination'] = { initial: { kind: 'given', level: 100 }, final: { kind: 'final-date' } }): SingleUnderlier => ({
  kind: 'single',
  components: [{ asset: index('Synthetic Index') }],
  determination,
})
// A worst-of basket of synthetic indices, each starting at 100.
const worstOf = (...names: string[]): Underlier => ({
  kind: 'basket',
  components: names.map((name) => ({ asset: index(name) })),
  determination: { initial: { kind: 'given', levels: names.map((asset) => ({ asset, level: 100 })) }, final: { kind: 'final-date' }, basketReturn: { kind: 'worst-of' } },
})
// A worst-of basket of synthetic stocks, each starting at 100, as a product that delivers one of them needs.
const worstOfStocks = (...names: string[]): Underlier => ({
  kind: 'basket',
  components: names.map((name) => ({ asset: { kind: 'equity' as const, name } })),
  determination: { initial: { kind: 'given', levels: names.map((asset) => ({ asset, level: 100 })) }, final: { kind: 'final-date' }, basketReturn: { kind: 'worst-of' } },
})
// A worst-of basket of synthetic exchange-traded funds, each starting at 100.
const worstOfFunds = (...names: string[]): Underlier => ({
  kind: 'basket',
  components: names.map((name) => ({ asset: { kind: 'fund' as const, name } })),
  determination: { initial: { kind: 'given', levels: names.map((asset) => ({ asset, level: 100 })) }, final: { kind: 'final-date' }, basketReturn: { kind: 'worst-of' } },
})
// An equally weighted basket of synthetic stocks, each starting at 100, with its final level on the final date.
const weightedBasket = (names: string[]): Underlier => ({
  kind: 'basket',
  components: names.map((name) => ({ asset: { kind: 'equity' as const, name }, weight: 1 / names.length })),
  determination: { initial: { kind: 'given', levels: names.map((asset) => ({ asset, level: 100 })) }, final: { kind: 'final-date' }, basketReturn: { kind: 'weighted' } },
})
// An equally weighted basket of synthetic stocks, each starting at 100, whose final level is the average of several observed levels.
const averagedBasket = (names: string[], observationCount: number): Underlier => ({
  kind: 'basket',
  components: names.map((name) => ({ asset: { kind: 'equity' as const, name }, weight: 1 / names.length })),
  determination: { initial: { kind: 'given', levels: names.map((asset) => ({ asset, level: 100 })) }, final: { kind: 'averaging', observationCount }, basketReturn: { kind: 'weighted' } },
})
const product = (months: number, payoff: Product['payoff'], terms: Partial<Product> = {}): Product => ({
  wrapper: 'note',
  principalAmount: 1000,
  term: { months },
  redemption: { kind: 'bullet' },
  underlier: single(),
  payoff,
  ...terms,
})
// A product none of whose terms reads an underlier, so it has none.
const withoutUnderlier = (months: number, terms: Partial<Product>): Product => {
  const { underlier: _underlier, ...rest } = product(months, { participations: [] }, terms)
  return rest
}

export const sampleGroups: SampleGroup[] = [
  {
    label: 'Market-linked deposits',
    samples: [
      { slug: 'capped-market-linked-deposit', name: 'Capped market-linked deposit', source: { title: 'Morgan Stanley capped market-linked CD', url: 'https://www.morganstanley.com/structuredinvestments/docs/summarysheets/61773TBB8_Summary_Sheet_Only.pdf', note: 'The maximum payment was set at pricing between 130% and 135%; this takes 130%.' }, product: product(60, { participations: [{ direction: 'upside', rate: 1, cap: 0.3 }] }, { wrapper: 'deposit' }) },
      { slug: 'leveraged-market-linked-deposit', name: 'Leveraged market-linked deposit', source: { title: 'Morgan Stanley trend index CD', url: 'https://www.morganstanley.com/structuredinvestments/docs/prospectus/prelim/ProspectusRed61773TAM5.pdf', note: 'The participation rate was set at pricing between 265% and 280%; this takes 265%. The CD’s underlier is a trend index.' }, product: product(60, { participations: [{ direction: 'upside', rate: 2.65 }] }, { wrapper: 'deposit' }) },
    ],
  },
  {
    label: 'Participation notes',
    samples: [
      {
        slug: 'delta-one-note',
        name: 'Delta one note',
        source: { title: 'Morgan Stanley Delta-One Notes linked to the TOPIX Index, due 2015', url: 'https://www.sec.gov/Archives/edgar/data/895421/000095010314003449/dp46435_424b2-ps1411.htm', note: 'The filing multiplies the final level by an adjustment factor of 99.35%. This starts at 100%, so the payment moves one for one from the initial level; set the factor under Redemption to read the filing\u2019s payments. The final level averages five dates, and about 12 months run from pricing to the last of them.' },
        product: product(12, { participations: [{ direction: 'downside', rate: 1 }, { direction: 'upside', rate: 1 }] }, { underlier: single({ initial: { kind: 'given', level: 100 }, final: { kind: 'averaging', observationCount: 5 } }) }),
      },
      {
        slug: 'return-note-with-a-fixed-payment',
        name: 'Return note with a fixed payment',
        source: { title: 'JPMorgan Return Notes linked to the J.P. Morgan Contag Beta Alternate Benchmark Class A Excess Return Index, due May 20, 2011', url: 'https://www.sec.gov/Archives/edgar/data/19617/000089109210001948/e38740_424b2.htm', note: 'The filing adds $5.86 per $1,000 at maturity and deducts $5.50, an index fee. This takes the difference, which the filing calls the Net Additional Amount: $0.36, or 0.036% of principal. About 12 months run from pricing to the observation date.' },
        product: product(12, { participations: [{ direction: 'downside', rate: 1 }, { direction: 'upside', rate: 1 }], fixedPayment: 0.00036 }, {
          underlier: { kind: 'single', components: [{ asset: { kind: 'strategy-index', name: 'Synthetic Strategy Index' } }], determination: { initial: { kind: 'given', level: 100 }, final: { kind: 'final-date' } } },
        }),
      },
      // The weights belong to ranks, decided by each index's return on the final date, so no index has a weight of its own (docs/rank-weighted.md).
      {
        slug: 'rank-weighted-basket-return-note',
        name: 'Rank-weighted basket return note',
        source: { title: 'JPMorgan Return Notes linked to an unequally weighted basket of three indices, due December 2031', url: 'https://www.sec.gov/Archives/edgar/data/19617/000121390026132556/ea0316490-01_424b2.htm', note: 'The filing’s underliers are an index of S&P 500 futures and two share indices, shown here as synthetic ones. The 60 months run from pricing to the observation date. The issuer may accelerate the notes after certain legal or regulatory changes, on terms this does not show: it is held to its scheduled maturity.' },
        product: product(60, { participations: [{ direction: 'downside', rate: 1 }, { direction: 'upside', rate: 1 }] }, {
          underlier: {
            kind: 'basket',
            components: [{ asset: { kind: 'strategy-index', name: 'Strategy Index A' } }, { asset: index('Index B') }, { asset: index('Index C') }],
            determination: { initial: { kind: 'given', levels: ['Strategy Index A', 'Index B', 'Index C'].map((asset) => ({ asset, level: 100 })) }, final: { kind: 'final-date' }, basketReturn: { kind: 'rank-weighted', weights: [0.86, 0.14, 0] } },
          },
        }),
        // The filing's first example: +5%, +10% and +15% take weights of 0%, 14% and 86%, a basket return of +14.3%.
        finalLevels: [105, 110, 115],
      },
      {
        slug: 'capped-principal-protected-note',
        name: 'Capped principal-protected note',
        source: { title: 'Citigroup Global Markets market-linked securities on the Dow Jones Industrial Average, due 2029', url: 'https://www.sec.gov/Archives/edgar/data/200245/000191870426029060/form424b2.htm', note: 'The cap was set at pricing at 20% or more; this takes 20%. The 33 months run from pricing to valuation.' },
        product: product(33, { participations: [{ direction: 'upside', rate: 1, cap: 0.2 }], principalProtection: 1 }),
      },
      {
        slug: 'capped-barrier-note',
        name: 'Capped barrier note',
        source: { title: 'Citigroup Global Markets barrier securities on the S&P 500, due 2027', url: 'https://www.sec.gov/Archives/edgar/data/200245/000191870426029728/form424b2.htm', note: 'The cap was set at pricing at 11.25% or more; this takes 11.25%.' },
        product: product(12, { participations: [{ direction: 'downside', barrier: { level: 0.8, observation: 'final' }, rate: 1 }, { direction: 'upside', rate: 1, cap: 0.1125 }] }),
      },
      // The filing's knock-out is a basket closing level more than 25.57% below the start on any day, which takes away a contingent minimum
      // return of 0%: a downside barrier at 74.43% observed on every close of the weighted basket.
      {
        slug: 'capped-basket-note-with-a-daily-barrier',
        name: 'Capped basket note with a daily barrier',
        source: { title: 'JPMorgan capped daily observation knock-out notes on an equally weighted basket of 12 stocks, due 2012', url: 'https://www.sec.gov/Archives/edgar/data/19617/000089109211002007/e42858fwp.pdf', note: 'A preliminary term sheet: the maximum return was to be set at pricing at 20% or more, and the contingent minimum return at 0% or more; this takes 20% and 0%, as the filing’s table does. Its term, from pricing to the observation date in April 2012, is taken as 12 months. The basket level’s lowest close is set in the scenario.' },
        product: product(12, { participations: [{ direction: 'downside', rate: 1, barrier: { level: 0.7443, observation: 'daily-close' } }, { direction: 'upside', rate: 1, cap: 0.2 }] }, {
          underlier: weightedBasket(['Stock A', 'Stock B', 'Stock C', 'Stock D', 'Stock E', 'Stock F', 'Stock G', 'Stock H', 'Stock I', 'Stock J', 'Stock K', 'Stock L']),
        }),
      },
      // The buffer rate is the initial level divided by the buffer level, which reaches a 100% loss when the underlier falls to zero.
      {
        slug: 'capped-buffered-note',
        name: 'Capped buffered note',
        source: { title: 'JPMorgan Chase Financial capped buffered enhanced participation equity notes on the S&P 500, due 2028', url: 'https://www.sec.gov/Archives/edgar/data/1665650/000121390026110256/ea0308893-01_424b2.htm', note: 'The filing states a cap level of 122.05% of the initial level, which at 140% participation is a maximum return of 30.87%. The 26 months are about the time from trade date to determination date.' },
        product: product(26, { participations: [{ direction: 'downside', buffer: 0.15, rate: 1 / 0.85 }, { direction: 'upside', rate: 1.4, cap: 0.3087 }] }),
      },
      {
        slug: 'lookback-barrier-note',
        name: 'Lookback barrier note',
        source: { title: 'JPMorgan uncapped lookback accelerated barrier note', url: 'https://www.sec.gov/Archives/edgar/data/19617/000121390026049358/ea0288297-01_424b2.htm', note: 'The leverage factor was set at pricing at 1.70 or more; this takes 1.70. The filing’s lookback reads every close for about six weeks; this reads six dates.' },
        product: product(60, { participations: [{ direction: 'downside', barrier: { level: 0.7, observation: 'final' }, rate: 1 }, { direction: 'upside', rate: 1.7 }] }, {
          underlier: single({ initial: { kind: 'lookback', observationCount: 6 }, final: { kind: 'final-date' } }),
        }),
      },
      {
        slug: 'worst-of-leveraged-barrier-note',
        name: 'Worst-of leveraged barrier note',
        source: { title: 'Citigroup Global Markets barrier securities on the worst performing of three indices, due 2025', url: 'https://www.sec.gov/Archives/edgar/data/200245/000095010321020057/dp163912_424b2-us2176334.htm', note: 'The 42 months run from pricing to valuation.' },
        product: product(42, { participations: [{ direction: 'downside', barrier: { level: 0.8, observation: 'final' }, rate: 1 }, { direction: 'upside', rate: 1.415 }] }, { underlier: worstOf('Index A', 'Index B', 'Index C') }),
      },
      {
        slug: 'dual-directional-buffered-note',
        name: 'Dual directional buffered note',
        source: { title: 'Morgan Stanley Dual Directional Buffered Participation Securities, No. 19,026', url: 'https://www.sec.gov/Archives/edgar/data/895421/000183988226048469/ms19026_424b2-32381.htm', note: 'The maximum payment was set at pricing between 169% and 171%; this takes 169%.' },
        product: product(60, { participations: [{ direction: 'downside', buffer: 0.15, absoluteReturn: { rate: 1 }, rate: 1 }, { direction: 'upside', rate: 1, cap: 0.69 }] }),
      },
      {
        slug: 'worst-of-dual-directional-buffered-note',
        name: 'Worst-of dual directional buffered note',
        source: { title: 'Morgan Stanley Dual Directional Buffered PLUS, No. 19,021', url: 'https://www.sec.gov/Archives/edgar/data/895421/000183988226048464/ms19021_424b2-32988.htm', note: 'The leverage factor was set at pricing between 139% and 154%; this takes 139%.' },
        product: product(60, { participations: [{ direction: 'downside', buffer: 0.2, absoluteReturn: { rate: 1 }, rate: 1 }, { direction: 'upside', rate: 1.39 }] }, { underlier: worstOf('Index A', 'Index B', 'Index C') }),
      },
      {
        slug: 'worst-of-dual-directional-barrier-note',
        name: 'Worst-of dual directional barrier note',
        source: { title: 'Morgan Stanley Dual Directional Trigger PLUS, No. 18,961', url: 'https://www.sec.gov/Archives/edgar/data/895421/000183988226048190/ms18961_424b2-32321.htm', note: 'The leverage factor was set at pricing between 125% and 140%; this takes 125%.' },
        product: product(48, { participations: [{ direction: 'downside', barrier: { level: 0.7, observation: 'final' }, absoluteReturn: { rate: 0.5 }, rate: 1 }, { direction: 'upside', rate: 1.25 }] }, { underlier: worstOf('Index A', 'Index B') }),
      },
      {
        slug: 'buffered-note-with-a-fixed-payment',
        name: 'Buffered note with a fixed payment',
        source: { title: 'Credit Suisse Buffered Securities linked to the S&P 500 Index, due May 2023', url: 'https://www.sec.gov/Archives/edgar/data/1053092/000095010322006469/dp171088_424b2-k1971.htm', note: 'The filing states a fixed payment of $55.50 per $1,000 in its terms, which this takes, and $54.50 in its table of hypothetical payments. The 13 months run from the trade date to the valuation date.' },
        product: product(13, { participations: [{ direction: 'downside', rate: 1, buffer: 0.2 }], fixedPayment: 0.0555 }),
      },
    ],
  },
  {
    label: 'Digital return notes',
    samples: [
      {
        slug: 'autocallable-basket-note-with-buffer-and-digital-return',
        name: 'Autocallable basket note with a buffer and a digital return',
        source: { title: 'The Bank of Nova Scotia autocallable digital buffer notes on an equally weighted basket of four stocks, due 2028', url: 'https://www.sec.gov/Archives/edgar/data/9631/000183988226019286/bns_424b3-12372.htm', note: 'The filing is an amended preliminary pricing supplement. Its one review date, 12 months after the strike date, is read as an annual review, and the final level averages five dates. The 24 months run from the strike date.' },
        product: product(24, { participations: [{ direction: 'downside', buffer: 0.15, rate: 1 / 0.85 }, { direction: 'upside', rate: 1.5 }], digitalReturn: { amount: 0.4744, barrier: { level: 1, observation: 'final' } } }, {
          redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'annual' }, trigger: 1, firstReviewMonth: 12, triggerStep: 0, callAmount: 0.2372, callAmountBasis: 'flat', callOnFinalReview: false }] },
          underlier: averagedBasket(['Stock A', 'Stock B', 'Stock C', 'Stock D'], 5),
        }),
      },
      {
        slug: 'worst-of-barrier-digital-note',
        name: 'Worst-of barrier digital note',
        source: { title: 'Citigroup Global Markets enhanced barrier digital plus securities on the worst performing of three indices, due 2025', url: 'https://www.sec.gov/Archives/edgar/data/200245/000095010322019230/dp183917_424b2us2209155.htm', note: 'The filing is a preliminary pricing supplement. The 36 months run from pricing to valuation.' },
        product: product(36, { participations: [{ direction: 'downside', rate: 1 }, { direction: 'upside', rate: 1 }], digitalReturn: { amount: 0.26, barrier: { level: 0.7, observation: 'final' } } }, { underlier: worstOf('Index A', 'Index B', 'Index C') }),
      },
      // The filing pays the greater of 150% of the rise and the digital return. Its final table is the preliminary table's amounts
      // moved down one row, so the sample follows the formula and the preliminary table (docs/digital-return.md, source 5).
      {
        slug: 'leveraged-barrier-digital-note',
        name: 'Leveraged barrier digital note',
        source: { title: 'BofA Finance digital return plus notes on the S&P 500 Futures Excess Return Index, due 2031', url: 'https://www.sec.gov/Archives/edgar/data/70858/000191870426007286/form424b2.htm', note: 'The 60 months run from pricing to valuation. The filing’s underlier is an index of S&P 500 futures. Its formula pays the greater of 150% of the rise and the 30% digital return; its illustrative table pays less above a 20% rise, but both preliminary supplements print a table that follows the formula, as this does.' },
        product: product(60, { participations: [{ direction: 'downside', rate: 1 }, { direction: 'upside', rate: 1.5 }], digitalReturn: { amount: 0.3, barrier: { level: 0.6, observation: 'final' } } }),
      },
      // Above 156% the filing pays the digital return and 150% of the rise beyond it, so the rise is measured from the digital return.
      {
        slug: 'worst-of-digital-note-with-leverage-above-the-digital-return',
        name: 'Worst-of digital note with leverage above the digital return',
        source: { title: 'JPMorgan uncapped digital barrier notes on the lesser performing of two indices, due 2030', url: 'https://www.sec.gov/Archives/edgar/data/19617/000121390025027653/ea0236742-01_424b2.htm' },
        product: product(60, { participations: [{ direction: 'downside', rate: 1, barrier: { level: 0.7, observation: 'final' } }, { direction: 'upside', rate: 1.5, measuredFrom: 'digital-return' }], digitalReturn: { amount: 0.56, barrier: { level: 1, observation: 'final' } } }, { underlier: worstOf('Index A', 'Index B') }),
      },
      // The same form on two funds: above 196.5% the filing pays the 96.5% digital return and 150% of the rise beyond it.
      {
        slug: 'worst-of-fund-digital-note-with-leverage-above-the-digital-return',
        name: 'Worst-of fund digital note with leverage above the digital return',
        source: { title: 'BofA Finance digital return plus notes on the least performing of the SPDR Gold Shares and the iShares Silver Trust, due 2031', url: 'https://www.sec.gov/Archives/edgar/data/1682472/000191870426018506/form424b2.htm', note: 'The filing’s underliers are a gold fund and a silver fund. Its formulas are printed as images; the sample follows its conditions, its cover wording and its table, which agree. The 60 months run from pricing to valuation.' },
        product: product(60, { participations: [{ direction: 'downside', rate: 1, barrier: { level: 0.8, observation: 'final' } }, { direction: 'upside', rate: 1.5, measuredFrom: 'digital-return' }], digitalReturn: { amount: 0.965, barrier: { level: 1, observation: 'final' } } }, { underlier: worstOfFunds('Fund A', 'Fund B') }),
      },
      // The filing loses the digital return if any index closes below 70% of its initial level on any day, and bears the worst return if any
      // closes below 60% and one ends below its initial level: both barriers are observed on every close, and there is no upside participation.
      {
        slug: 'worst-of-daily-digital-barrier-note',
        name: 'Worst-of daily digital barrier note',
        source: { title: 'JPMorgan digital barrier notes on the least performing of the S&P 500, the Russell 2000 and the EURO STOXX 50, due 2026', url: 'https://www.sec.gov/Archives/edgar/data/19617/000121390025033399/ea0238775-01_424b2.htm', note: 'The 15 months run from pricing to the observation date. The basket level’s lowest close, the worst index’s lowest close, is set in the scenario.' },
        product: product(15, { participations: [{ direction: 'downside', rate: 1, barrier: { level: 0.6, observation: 'daily-close' } }], digitalReturn: { amount: 0.1625, barrier: { level: 0.7, observation: 'daily-close' } } }, { underlier: worstOf('Index A', 'Index B', 'Index C') }),
      },
      // The filing pays the digital return and nothing more on a rise, so there is no upside participation.
      {
        slug: 'worst-of-fixed-return-barrier-note',
        name: 'Worst-of fixed-return barrier note',
        source: { title: 'Bank of Montreal digital return barrier notes on the least performing of two indices, due 2027', url: 'https://www.sec.gov/Archives/edgar/data/927971/000183988226013810/bmo5560_424b2-08699.htm', note: 'The 13 months run from pricing to valuation.' },
        product: product(13, { participations: [{ direction: 'downside', rate: 1 }], digitalReturn: { amount: 0.0808, barrier: { level: 0.71, observation: 'final' } } }, { underlier: worstOf('Index A', 'Index B') }),
      },
      // The filing pays the digital return at or above its buffer price of 90%, and below it delivers principal ÷ the buffer price in fund
      // shares, which is a 10% buffer at a rate of 1 ÷ 0.9.
      {
        slug: 'buffered-digital-note-delivering-fund-shares',
        name: 'Buffered digital note delivering fund shares',
        source: { title: 'TD digital notes linked to the shares of the SPDR S&P 500 ETF Trust, due 2026', url: 'https://www.sec.gov/Archives/edgar/data/947263/000114036125006567/ef20044740_424b2.htm', note: 'The filing’s underlier is an exchange-traded fund on the S&P 500, and its principal is $10,000; this takes 1,000. Its 12.4 months from pricing to valuation are taken as 12.' },
        product: product(12, { participations: [{ direction: 'downside', buffer: 0.1, rate: 1 / 0.9 }], digitalReturn: { amount: 0.08, barrier: { level: 0.9, observation: 'final' } } }, {
          settlement: 'delivery',
          underlier: { ...single(), components: [{ asset: { kind: 'fund', name: 'Synthetic Fund' } }] },
        }),
      },
      // The filing's upside payment, paid at or above the initial level as the least a rise pays, is a digital return at a 100% barrier
      // beside a rise shared one for one. Within its 20% buffer a fall is paid as a gain, and past it lost one for one.
      {
        slug: 'dual-directional-buffered-jump-note',
        name: 'Dual directional buffered note with an upside payment',
        source: { title: 'Morgan Stanley Dual Directional Buffered Jump Securities, No. 19,075', url: 'https://www.morganstanley.com/structuredinvestments/docs/prospectus/prelim/ProspectusRed61781LYB0.pdf', note: 'The filing is a preliminary pricing supplement, and its upside payment was to be set at pricing between 53% and 55%; this takes 53%, as its examples do. Its underlier, an S&P 500 futures excess return index, stands as a synthetic index.' },
        product: product(60, { participations: [{ direction: 'downside', buffer: 0.2, absoluteReturn: { rate: 1 }, rate: 1 }, { direction: 'upside', rate: 1 }], digitalReturn: { amount: 0.53, barrier: { level: 1, observation: 'final' } } }),
      },
    ],
  },
  {
    label: 'Barrier absolute return',
    samples: [
      {
        slug: 'barrier-absolute-return-note',
        name: 'Barrier absolute return note',
        source: { title: 'JPMorgan Financial barrier absolute return market linked notes, 2018', url: 'https://www.sec.gov/Archives/edgar/data/19617/000161577418007603/s111907_424b2.htm' },
        product: product(24, { participations: [], barrierAbsoluteReturn: { rate: 1, lowerBarrier: { level: 0.7625, observation: 'daily-close' }, upperBarrier: { level: 1.2375, observation: 'daily-close' }, conditionalReturn: 0.02 } }),
      },
      {
        slug: 'barrier-absolute-return-note-without-conditional-return',
        name: 'Barrier absolute return note without a conditional return',
        source: { title: 'Barclays Bank PLC barrier absolute return market linked notes, 2025', url: 'https://www.sec.gov/Archives/edgar/data/312070/000095010325010558/dp233273_424b2-7706ubs.htm', note: 'The filing’s term is approximately 13 months; this takes 13.' },
        product: product(13, { participations: [], barrierAbsoluteReturn: { rate: 1, lowerBarrier: { level: 0.84, observation: 'daily-close' }, upperBarrier: { level: 1.16, observation: 'daily-close' } } }),
      },
    ],
  },
  // A tiered range return on a rate, read as a level on the final date: the narrowest of three nested ranges that holds the rate pays.
  {
    label: 'Wedding cake notes',
    samples: [
      {
        slug: 'wedding-cake-note',
        name: 'Wedding cake note',
        source: {
          title: 'Lehman Brothers 1yr “Wedding Cake” Range Note linked to 6-month USD LIBOR, 2007',
          url: 'https://www.sec.gov/Archives/edgar/data/806085/000110465907022941/a07-6969_52fwp.htm',
          note: 'The filing reads 6-month USD LIBOR, since discontinued; this reads a synthetic rate. The filing defines its third range with the first range’s barriers, a drafting error; its separately stated barriers and its third example give 4.75% to 5.75%, which this takes. Its term of a year and six days is taken as 12 months.',
        },
        product: product(12, {
          participations: [],
          tieredRange: { tiers: [{ lowerBound: 0.0525, upperBound: 0.055, amount: 0.1 }, { lowerBound: 0.05125, upperBound: 0.05625, amount: 0.08 }, { lowerBound: 0.0475, upperBound: 0.0575, amount: 0.06 }] },
        }, { underlier: { kind: 'rate', name: 'Synthetic 6-month rate', final: { kind: 'final-date' } } }),
      },
    ],
  },
  {
    label: 'Autocallable notes',
    samples: [
      {
        slug: 'autocallable-contingent-coupon-note',
        name: 'Autocallable contingent coupon note with memory',
        source: { title: 'JPMorgan auto callable contingent interest note on one stock, 2026', url: 'https://www.sec.gov/Archives/edgar/data/19617/000121390026045661/ea0286921-01_424b2.htm' },
        product: product(36, { participations: [{ direction: 'downside', barrier: { level: 0.4, observation: 'final' }, rate: 1 }] }, {
          redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'monthly' }, trigger: 1, firstReviewMonth: 6, triggerStep: 0, callAmount: 0, callAmountBasis: 'flat', callOnFinalReview: false }] },
          coupon: { schedule: { frequency: 'monthly' }, rate: 0.1735, barrier: 0.5, memory: true },
        }),
      },
      // The 1.25 rate makes the loss reach 100% when the worst asset falls to zero.
      {
        slug: 'worst-of-autocallable-contingent-coupon-note',
        name: 'Worst-of autocallable contingent coupon note with memory and a buffer',
        source: { title: 'JPMorgan auto callable contingent interest note on two funds, 2026', url: 'https://www.sec.gov/Archives/edgar/data/19617/000121390026108339/ea0308243-01_424b2.htm', note: 'The filing’s underliers are two funds.' },
        product: product(12, { participations: [{ direction: 'downside', buffer: 0.2, rate: 1.25 }] }, {
          redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'monthly' }, trigger: 1, firstReviewMonth: 6, triggerStep: 0, callAmount: 0, callAmountBasis: 'flat', callOnFinalReview: false }] },
          coupon: { schedule: { frequency: 'monthly' }, rate: 0.1415, barrier: 0.8, memory: true },
          underlier: worstOf('Index A', 'Index B'),
        }),
      },
      // The coupon is reviewed every month and the call only every third, from month 3 to month 33, so month 36 is not a call. The coupon
      // barrier, 80%, is above the downside barrier, 60%: a final level between them pays principal without the last coupon.
      {
        slug: 'worst-of-autocallable-contingent-coupon-note-with-memory-and-a-barrier',
        name: 'Worst-of autocallable contingent coupon note with memory and a barrier',
        source: { title: 'Marex Group autocallable contingent income (with memory) barrier notes on the worst performing of two funds and an index, due 2029', url: 'https://www.sec.gov/Archives/edgar/data/1997464/000110465926116500/tm2626797d18_424b2.pdf', note: 'The filing’s underliers are two exchange-traded funds and an index, shown here as synthetic ones. Its coupon is stated as 0.975% a month. The 36 months run from pricing to valuation.' },
        product: product(36, { participations: [{ direction: 'downside', barrier: { level: 0.6, observation: 'final' }, rate: 1 }] }, {
          redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'quarterly' }, trigger: 1, firstReviewMonth: 3, triggerStep: 0, callAmount: 0, callAmountBasis: 'flat', callOnFinalReview: false }] },
          coupon: { schedule: { frequency: 'monthly' }, rate: 0.117, barrier: 0.8, memory: true },
          underlier: {
            kind: 'basket',
            components: [{ asset: { kind: 'fund', name: 'Fund A' } }, { asset: { kind: 'fund', name: 'Fund B' } }, { asset: index('Index C') }],
            determination: { initial: { kind: 'given', levels: ['Fund A', 'Fund B', 'Index C'].map((asset) => ({ asset, level: 100 })) }, final: { kind: 'final-date' }, basketReturn: { kind: 'worst-of' } },
          },
        }),
      },
      // The filing defines its downside leverage factor as 1 / (1 - 16.5%) and prints it as 1.19761; this takes the definition.
      {
        slug: 'worst-of-autocallable-contingent-coupon-note-without-memory',
        name: 'Worst-of autocallable contingent coupon note without memory',
        source: { title: 'JPMorgan auto callable contingent interest note on three indices, 2026', url: 'https://www.sec.gov/Archives/edgar/data/19617/000121390026112963/ea0309828-01_424b2.htm', note: 'The filing’s downside leverage factor is printed as 1.19761; this takes its definition, 1 ÷ 0.835.' },
        product: product(6, { participations: [{ direction: 'downside', buffer: 0.165, rate: 1 / 0.835 }] }, {
          redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'monthly' }, trigger: 1, firstReviewMonth: 2, triggerStep: 0, callAmount: 0, callAmountBasis: 'flat', callOnFinalReview: false }] },
          coupon: { schedule: { frequency: 'monthly' }, rate: 0.12, barrier: 0.835, memory: false },
          underlier: worstOf('Index A', 'Index B', 'Index C'),
        }),
      },
      // The filing's call dates are its coupon dates from month 6 to month 33, so the call's reviews run quarterly from month 6 and the
      // last, month 36, is not a call. Its "trigger buffer level" pays principal at or above 60% and loses one for one below it: a barrier.
      {
        slug: 'quarterly-autocallable-contingent-coupon-note-without-memory',
        name: 'Quarterly autocallable contingent coupon note without memory',
        source: { title: 'GS Finance autocallable contingent coupon equity-linked notes on one stock, due 2029', url: 'https://www.sec.gov/Archives/edgar/data/1419828/000119312526463082/nvdac322_prelim.htm', note: 'The filing is a preliminary pricing supplement, and its stock stands as a synthetic index. Its 60% “trigger buffer level” works as a barrier, not a buffer.' },
        product: product(36, { participations: [{ direction: 'downside', barrier: { level: 0.6, observation: 'final' }, rate: 1 }] }, {
          redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'quarterly' }, trigger: 1, firstReviewMonth: 6, triggerStep: 0, callAmount: 0, callAmountBasis: 'flat', callOnFinalReview: false }] },
          coupon: { schedule: { frequency: 'quarterly' }, rate: 0.153, barrier: 0.6, memory: false },
        }),
      },
      // The filing's "trigger value" is read on every close, and its call dates are its coupon dates but the first and the last, so the call
      // is reviewed from month 6 and the end of the term is not one.
      {
        slug: 'autocallable-contingent-coupon-note-with-a-daily-barrier',
        name: 'Autocallable contingent coupon note with a daily barrier',
        source: { title: 'JPMorgan auto callable contingent interest notes on one stock, due 2019', url: 'https://www.sec.gov/Archives/edgar/data/19617/000089109217007413/e76088_424b2.htm' },
        product: product(15, { participations: [{ direction: 'downside', barrier: { level: 0.7, observation: 'daily-close' }, rate: 1 }] }, {
          redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'quarterly' }, trigger: 1, firstReviewMonth: 6, triggerStep: 0, callAmount: 0, callAmountBasis: 'flat', callOnFinalReview: false }] },
          coupon: { schedule: { frequency: 'quarterly' }, rate: 0.0635, barrier: 0.7, memory: false },
          underlier: { kind: 'single', components: [{ asset: { kind: 'equity', name: 'Synthetic Stock' } }], determination: { initial: { kind: 'given', level: 100 }, final: { kind: 'final-date' } } },
        }),
      },
      // The filing's coupon barrier, 70%, is below its buffer threshold, 85%, so a final level between them pays the last coupon beside a
      // loss. Its call dates are its valuation dates from month 6 to month 59, so month 60 is not a call. Its coupon is 1.1667% a month,
      // which this takes as 12 × 1.1667% a year, so that its examples are paid to the cent.
      {
        slug: 'autocallable-contingent-coupon-note-with-a-coupon-barrier-below-the-buffer',
        name: 'Autocallable contingent coupon note with a coupon barrier below the buffer',
        source: { title: 'Citigroup Global Markets Holdings autocallable contingent coupon equity linked securities on a futures volatility-targeted index, due 2031', url: 'https://www.sec.gov/Archives/edgar/data/200245/000191870426037010/form424b2.htm', note: 'The filing is a preliminary pricing supplement. Its underlier is an index of equity futures that targets a volatility of 40% and deducts 6% a year, shown here as a synthetic strategy index. Its coupon is 1.1667% a month, about 14% a year.' },
        product: product(60, { participations: [{ direction: 'downside', buffer: 0.15, rate: 1 }] }, {
          redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'monthly' }, trigger: 1, firstReviewMonth: 6, triggerStep: 0, callAmount: 0, callAmountBasis: 'flat', callOnFinalReview: false }] },
          coupon: { schedule: { frequency: 'monthly' }, rate: 0.140004, barrier: 0.7, memory: true },
          underlier: { kind: 'single', components: [{ asset: { kind: 'strategy-index', name: 'Synthetic Strategy Index' } }], determination: { initial: { kind: 'given', level: 100 }, final: { kind: 'final-date' } } },
        }),
      },
      // The filing has one call date, about a year after the strike date, and none after it, so the call is reviewed on one stated month.
      // Its "threshold level" pays principal at or above 75% and loses one for one below it: a barrier.
      {
        slug: 'autocallable-barrier-note-with-a-single-call',
        name: 'Autocallable barrier note with leveraged upside and a single call',
        source: { title: 'GS Finance auto-callable market linked securities with leveraged upside participation on the Nasdaq-100 Index, due 2029', url: 'https://www.sec.gov/Archives/edgar/data/886982/000119312526482043/gs-20261130.htm', note: 'The index stands as a synthetic index. The starting level is the close on a strike date two days before pricing, and the 36 months run from it. Its 75% “threshold level” works as a barrier, not a buffer.' },
        product: product(36, { participations: [{ direction: 'downside', barrier: { level: 0.75, observation: 'final' }, rate: 1 }, { direction: 'upside', rate: 1.5 }] }, {
          redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { months: [12] }, trigger: 1, triggerStep: 0, callAmount: 0.14, callAmountBasis: 'flat', callOnFinalReview: false }] },
        }),
      },
      // The filing has one review date, about a year after pricing, and none after it. Its call value is below the initial value, so a call
      // can follow a small fall.
      {
        slug: 'worst-of-autocallable-accelerated-barrier-note',
        name: 'Worst-of autocallable accelerated barrier note',
        source: { title: 'JPMorgan auto callable accelerated barrier notes on the least performing of three stocks, due 2029', url: 'https://www.sec.gov/Archives/edgar/data/19617/000121390026131856/ea0316329-01_424b2.htm', note: 'The filing is a preliminary pricing supplement, and its call premium is set at pricing at 61.5% or more; this takes 61.5%. Its one review date, about 12 months after pricing, is a call in month 12 of a 36-month term.' },
        product: product(36, { participations: [{ direction: 'downside', barrier: { level: 0.5, observation: 'final' }, rate: 1 }, { direction: 'upside', rate: 2 }] }, {
          redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { months: [12] }, trigger: 0.95, triggerStep: 0, callAmount: 0.615, callAmountBasis: 'flat', callOnFinalReview: false }] },
          underlier: worstOfStocks('Stock A', 'Stock B', 'Stock C'),
        }),
      },
      // Its "trigger value" pays a fall at or above 70% as a gain and loses one for one below it: a barrier read on the final date with
      // absolute return. The filing's limit of $300 on that gain is the 30% fall to the barrier, so it needs no cap of its own.
      {
        slug: 'autocallable-dual-directional-barrier-note',
        name: 'Autocallable dual directional barrier note',
        source: { title: 'Barclays Bank PLC auto-callable dual directional trigger PLUS on one stock, due 2028', url: 'https://www.sec.gov/Archives/edgar/data/312070/000095010326018695/dp258019_424b2-10234ms.htm', note: 'The stock stands as a synthetic index. Its one call observation date, about 12 months after pricing, is a call in month 12 of a 24-month term.' },
        product: product(24, { participations: [{ direction: 'downside', barrier: { level: 0.7, observation: 'final' }, absoluteReturn: { rate: 1 }, rate: 1 }, { direction: 'upside', rate: 1.5 }] }, {
          redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { months: [12] }, trigger: 1, triggerStep: 0, callAmount: 0.265, callAmountBasis: 'flat', callOnFinalReview: false }] },
        }),
      },
      // The coupon is "0.50 times" 10-year CMS plus 2.75%, which its examples read as half a year at the rate plus the spread. The rate is
      // fixed on the observation date before; the reference rate for each review is a scenario input here, under a synthetic name. The
      // filing states no floor, and this reference requires one: a 0% floor applies only below a rate of −2.75%.
      {
        slug: 'worst-of-autocallable-floating-contingent-coupon-note',
        name: 'Worst-of autocallable floating contingent coupon note',
        source: { title: 'Barclays Bank PLC Phoenix AutoCallable Notes on the lesser of two exchange-traded funds, due 2019', url: 'https://www.sec.gov/Archives/edgar/data/312070/000119312514270787/d758304d424b2.htm', note: 'The filing is a preliminary pricing supplement, and its additional percentage was set at pricing at 2.75% or more; this takes 2.75%, as its examples do. Its coupon is 10-year CMS plus 2.75% a year, each rate fixed on the observation date before: the reference rate for each review is set in the review table. The filing states no floor; this takes 0%, which applies only below a rate of −2.75%. The funds stand as synthetic funds.' },
        product: product(60, { participations: [{ direction: 'downside', barrier: { level: 0.65, observation: 'final' }, rate: 1 }] }, {
          redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'semi-annual' }, trigger: 1, firstReviewMonth: 12, triggerStep: 0, callAmount: 0, callAmountBasis: 'flat', callOnFinalReview: false }] },
          coupon: { schedule: { frequency: 'semi-annual' }, rate: { reference: 'Synthetic 10-year swap rate', spread: 0.0275, floor: 0 }, barrier: 0.65, memory: false },
          underlier: worstOfFunds('Fund A', 'Fund B'),
        }),
      },
      // The filing's first call test is in month 6, so the call's first review is in month 6; its triggers of 95% to 80% are a trigger
      // of 95% there stepping down 5% a review.
      {
        slug: 'worst-of-fixed-coupon-autocallable-note',
        name: 'Worst-of fixed coupon autocallable note',
        source: { title: 'Morgan Stanley Finance worst of fixed coupon auto-callable securities on three stocks, 2019', url: 'https://www.sec.gov/Archives/edgar/data/1666268/000095010319017010/dp117426_424b2-ps2983.htm', note: 'The filing’s underliers are three stocks. Its coupon is about $29.30 a quarter, set on a 30/360 basis.' },
        product: product(18, { participations: [{ direction: 'downside', barrier: { level: 0.6, observation: 'final' }, rate: 1 }] }, {
          redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'quarterly' }, trigger: 0.95, firstReviewMonth: 6, triggerStep: -0.05, callAmount: 0, callAmountBasis: 'flat', callOnFinalReview: false }] },
          coupon: { schedule: { frequency: 'quarterly' }, rate: 0.1172 },
          underlier: worstOf('Index A', 'Index B', 'Index C'),
        }),
      },
      // The filing's first call observation is in month 6, and its valuation date, in month 36, is not a call.
      {
        slug: 'monthly-worst-of-fixed-coupon-autocallable-note',
        name: 'Monthly worst-of fixed coupon autocallable note',
        source: { title: 'BofA Finance fixed income auto-callable yield notes on three stocks, 2023', url: 'https://www.sec.gov/Archives/edgar/data/70858/000148105723007689/form424b2.htm', note: 'The filing’s underliers are three stocks. Its coupon is stated as $12.084 a month, 14.50% a year rounded up. Its payment below the threshold is read from its table, as the formula is printed as an image.' },
        product: product(36, { participations: [{ direction: 'downside', barrier: { level: 0.5, observation: 'final' }, rate: 1 }] }, {
          redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'monthly' }, trigger: 1, firstReviewMonth: 6, triggerStep: 0, callAmount: 0, callAmountBasis: 'flat', callOnFinalReview: false }] },
          coupon: { schedule: { frequency: 'monthly' }, rate: 0.145 },
          underlier: worstOf('Index A', 'Index B', 'Index C'),
        }),
      },
      {
        slug: 'worst-of-step-down-autocallable-note',
        name: 'Worst-of step-down autocallable note',
        source: { title: 'UBS trigger autocallable note, 2025', url: 'https://www.sec.gov/Archives/edgar/data/1114446/000183988225047092/ubs_424b2-26373.htm', note: 'The filing’s call prices, $1,187.50 to $2,125, are what this pays on a call.' },
        product: product(36, { participations: [{ direction: 'downside', barrier: { level: 0.5, observation: 'final' }, rate: 1 }] }, {
          redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'semi-annual' }, trigger: 1, firstReviewMonth: 6, triggerStep: -0.05, callAmount: 0.375, callAmountBasis: 'per-year', callOnFinalReview: true }] },
          underlier: worstOf('Index A', 'Index B', 'Index C'),
        }),
      },
      // Ten years with no review in the first: quarterly from month 12, 37 reviews. The premium of 17% a year is 4.25% a quarter, so
      // a call pays 17% after a year and 170% on the last review. A 40% buffer at a rate of 1 limits the loss to 60%.
      {
        slug: 'long-dated-snowball-autocallable-buffered-note',
        name: 'Long-dated snowball autocallable buffered note',
        source: { title: 'Citigroup Global Markets Holdings autocallable securities linked to a futures volatility-targeted index, due 2036', url: 'https://www.sec.gov/Archives/edgar/data/200245/000191870426031411/form424b2.htm', note: 'The filing is a preliminary pricing supplement, and its premium was to be set at pricing at 17% a year or more; this takes 17%. Its underlier is an index of equity futures that targets a volatility of 35% and deducts 6% a year, shown here as a synthetic strategy index.' },
        product: product(120, { participations: [{ direction: 'downside', buffer: 0.4, rate: 1 }] }, {
          redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'quarterly' }, trigger: 1, firstReviewMonth: 12, triggerStep: 0, callAmount: 0.17, callAmountBasis: 'per-year', callOnFinalReview: true }] },
          underlier: { kind: 'single', components: [{ asset: { kind: 'strategy-index', name: 'Synthetic Strategy Index' } }], determination: { initial: { kind: 'given', level: 100 }, final: { kind: 'final-date' } } },
        }),
      },
    ],
  },
  {
    label: 'Certificates',
    samples: [
      // The terms are this reference's own, not the filing's: the certificate is shown for its instrument form, a certificate per
      // denomination whose exercise is automatic, so the holder does nothing to be paid. A 9.6% fixed coupon pays 8 a month on 1,000.
      {
        slug: 'worst-of-autocall-certificate',
        name: 'Worst-of autocall certificate',
        source: { title: 'Citigroup Global Markets Funding Luxembourg worst of fixed coupon autocall certificates linked to a basket of shares, 2024', url: 'https://ise-prodnr-eu-west-1-data-integration.s3-eu-west-1.amazonaws.com/202402/2561de08-dbc5-4b09-b1b1-90ddb7a4bd96.pdf', note: 'The pricing supplement is shown for the instrument form: certificates of USD 10,000 each, whose exercise is automatic. The terms here are synthetic, chosen independently of it: it pays 0.7083% a month, reviews its call every month at a level stepping down from 100%, counts a share that has reached its call level on an earlier review, and delivers shares of the worst performer below 69.28%.' },
        product: product(24, { participations: [{ direction: 'downside', barrier: { level: 0.6, observation: 'final' }, rate: 1 }] }, {
          wrapper: 'certificate',
          redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'quarterly' }, trigger: 1, firstReviewMonth: 6, triggerStep: 0, callAmount: 0, callAmountBasis: 'flat', callOnFinalReview: false }] },
          coupon: { schedule: { frequency: 'monthly' }, rate: 0.096 },
          underlier: worstOfStocks('Synthetic Equity A', 'Synthetic Equity B'),
        }),
      },
    ],
  },
  {
    label: 'Reverse convertibles',
    samples: [
      // A strike of 80% is a buffer of 20% at a rate of 1 ÷ 0.8, so the holder bears the fall below the strike, and from it is delivered 1,000 ÷ 80.
      {
        slug: 'worst-of-reverse-convertible',
        name: 'Worst-of reverse convertible',
        source: { title: 'Vontobel reverse convertible on three stocks, SSPA 1220, 2024', url: 'https://data.payoff.ch/termsheets/CH1400444175_en_20250617_193023.pdf', note: 'The filing’s underliers are three stocks. It rounds each strike to the penny, and its first coupon is 2.5278% for a slightly longer first period. It may pay cash instead of shares.' },
        product: product(33, { participations: [{ direction: 'downside', buffer: 0.2, rate: 1.25 }] }, {
          coupon: { schedule: { frequency: 'quarterly' }, rate: 0.1 },
          settlement: 'delivery',
          underlier: worstOfStocks('Stock A', 'Stock B', 'Stock C'),
        }),
      },
      // The filing's first call observation is in month 6, and its valuation date, in month 24, is not a call.
      {
        slug: 'autocallable-worst-of-barrier-reverse-convertible',
        name: 'Autocallable worst-of barrier reverse convertible',
        source: { title: 'Credit Suisse autocallable reverse convertible on two stocks, 2022', url: 'https://www.sec.gov/Archives/edgar/data/1053092/000095010322016505/dp181209_424b2-f2006.htm', note: 'The filing’s underliers are two stocks. Its coupon is stated as $11.667 a month, 14% a year rounded up. It may pay cash instead of shares.' },
        product: product(24, { participations: [{ direction: 'downside', barrier: { level: 0.45, observation: 'final' }, rate: 1 }] }, {
          redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'monthly' }, trigger: 1, firstReviewMonth: 6, triggerStep: 0, callAmount: 0, callAmountBasis: 'flat', callOnFinalReview: false }] },
          coupon: { schedule: { frequency: 'monthly' }, rate: 0.14 },
          settlement: 'delivery',
          underlier: worstOfStocks('Stock A', 'Stock B'),
        }),
      },
    ],
  },
  {
    label: 'Issuer callable notes',
    samples: [
      {
        slug: 'callable-contingent-coupon-note',
        name: 'Callable contingent coupon note',
        source: { title: 'BofA Finance issuer callable yield note, 2024', url: 'https://www.sec.gov/Archives/edgar/data/1682472/000148105724004907/form424b2.htm', note: 'Issued 10 April 2024 and first callable 10 October 2024, read here as a first quarterly review in month 6.' },
        product: product(36, { participations: [{ direction: 'downside', barrier: { level: 0.7, observation: 'final' }, rate: 1 }] }, {
          redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'issuer-call', schedule: { frequency: 'quarterly' }, firstReviewMonth: 6, callAmount: 0, callAmountBasis: 'flat' }] },
          coupon: { schedule: { frequency: 'monthly' }, rate: 0.082, barrier: 0.7, memory: false },
        }),
      },
      {
        slug: 'worst-of-callable-contingent-coupon-note',
        name: 'Worst-of callable contingent coupon note',
        source: { title: 'JPMorgan callable contingent interest note on three indices, 2023', url: 'https://www.sec.gov/Archives/edgar/data/19617/000121390023083784/ea165015_424b2.htm', note: 'The coupon rate was set at pricing at 11.30% a year or more; this takes 11.30%.' },
        product: product(24, { participations: [{ direction: 'downside', barrier: { level: 0.7, observation: 'final' }, rate: 1 }] }, {
          redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'issuer-call', schedule: { frequency: 'monthly' }, firstReviewMonth: 6, callAmount: 0, callAmountBasis: 'flat' }] },
          coupon: { schedule: { frequency: 'monthly' }, rate: 0.113, barrier: 0.75, memory: false },
          underlier: worstOf('Index A', 'Index B', 'Index C'),
        }),
      },
      // The coupon floats on SOFR compounded daily, set at the end of each quarter; the reference rate is a scenario input here, under a
      // synthetic name. The filing's examples take a quarter of the annual rate on each date, as the evenly spaced reviews do.
      {
        slug: 'worst-of-callable-floating-coupon-note',
        name: 'Worst-of callable floating coupon note',
        source: { title: 'Citigroup Global Markets Holdings floating rate trigger callable yield notes on the least performing of two indices, due 2025', url: 'https://www.sec.gov/Archives/edgar/data/831001/000095010323006091/dp192618_424b2-us2327427.htm', note: 'The filing is a preliminary pricing supplement, and its principal is $10; this takes 1,000. Its coupon is SOFR compounded daily plus 2.75% a year, at least 0%: the reference rate for each quarter is set in the review table. Its first period runs from settlement on 28 April 2023, two days longer than a quarter; its examples take a quarter.' },
        product: product(24, { participations: [{ direction: 'downside', barrier: { level: 0.6, observation: 'final' }, rate: 1 }] }, {
          redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'issuer-call', schedule: { frequency: 'quarterly' }, firstReviewMonth: 3, callAmount: 0, callAmountBasis: 'flat' }] },
          coupon: { schedule: { frequency: 'quarterly' }, rate: { reference: 'Synthetic overnight rate', spread: 0.0275, floor: 0 } },
          underlier: worstOf('Index A', 'Index B'),
        }),
      },
      // A fixed first year, then SOFR compounded daily plus a spread.
      {
        slug: 'callable-fixed-to-floating-rate-note',
        name: 'Callable fixed to floating rate note',
        source: { title: 'JPMorgan Chase callable fixed to floating rate notes, due 2029', url: 'https://www.sec.gov/Archives/edgar/data/19617/000121390026045560/ea0286836-01_424b2.htm', note: 'The note pays a fixed 4.10% a year for its first year, then SOFR compounded daily over each quarter plus 0.75%, at least 0.00%. The compounded rate for each quarter is a scenario input here. The note repays principal in full at maturity or on a call, whatever rates do.' },
        product: withoutUnderlier(36, {
          redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'issuer-call', schedule: { frequency: 'quarterly' }, firstReviewMonth: 24, callAmount: 0, callAmountBasis: 'flat' }] },
          coupon: { schedule: { frequency: 'quarterly' }, initialFixedPeriod: { rate: 0.041, months: 12 }, rate: { reference: 'Synthetic overnight rate', spread: 0.0075, floor: 0 } },
        }),
      },
      // The filing has one redemption date, two years in, and none after it, so the call is reviewed on one stated month.
      {
        slug: 'callable-fixed-rate-note',
        name: 'Callable fixed rate note',
        source: { title: 'JPMorgan Chase callable fixed rate notes, due 2030', url: 'https://www.sec.gov/Archives/edgar/data/19617/000121390026089327/ea0301996-01_424b2.htm', note: 'The issuer may redeem the note on one date only, two years in, at principal plus accrued interest. That date is also an interest payment date, so a call pays principal and that year’s coupon.' },
        product: withoutUnderlier(48, {
          redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'issuer-call', schedule: { months: [24] }, callAmount: 0, callAmountBasis: 'flat' }] },
          coupon: { schedule: { frequency: 'annual' }, rate: 0.05 },
        }),
      },
    ],
  },
  {
    label: 'Range accrual notes',
    samples: [
      // The coupon accrues on each day the 10-Year CMT Rate is at or below 5.00%; the share of days in range is a scenario input here,
      // under a synthetic name.
      {
        slug: 'callable-range-accrual-note',
        name: 'Callable range accrual note',
        source: { title: 'JPMorgan Chase Financial callable range accrual notes linked to the 10-Year CMT Rate, due 2046', url: 'https://www.sec.gov/Archives/edgar/data/1665650/000121390026006269/ea0273634-01_424b2.htm', note: 'The note runs 20 years; the reference accepts terms up to 120 months, so this sample runs ten, with the same quarterly coupon and issuer call. Its first year pays a fixed 10.25% a year, and the range accrual starts after it; this accrues from the first quarter. A day is in range when the 10-Year CMT Rate is at or below 5.00%, read on business days, carried over other days and frozen five business days before each payment: the share of each quarter’s days in range is set in the review table. Maturity pays principal.' },
        product: withoutUnderlier(120, {
          redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'issuer-call', schedule: { frequency: 'quarterly' }, firstReviewMonth: 12, callAmount: 0, callAmountBasis: 'flat' }] },
          coupon: { schedule: { frequency: 'quarterly' }, rate: 0.1025, accrual: { reference: 'Synthetic 10-year rate', upperBound: 0.05 } },
        }),
      },
      // The same 10-Year CMT Rate, accruing on business days within 0.00% to 5.20%; the share of days in range is a scenario input here.
      {
        slug: 'callable-range-accrual-note-from-year-three',
        name: 'Callable range accrual note from year three',
        source: { title: 'BofA Finance callable range accrual notes linked to the 10-Year CMT Rate, due 2036', url: 'https://www.sec.gov/Archives/edgar/data/70858/000191870426013583/form424b2.htm', note: 'A day is in range when the 10-Year CMT Rate is at or above 0.00% and at or below 5.20%; the share of each quarter’s days in range is set in the review table. The note counts U.S. Government Securities Business Days, not calendar days, and fixes the rate from the third such day before each payment. One passage of the filing gives the upper bound as 5.00%; every other gives 5.20%, which this takes. Maturity pays principal.' },
        product: withoutUnderlier(120, {
          redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'issuer-call', schedule: { frequency: 'quarterly' }, firstReviewMonth: 36, callAmount: 0, callAmountBasis: 'flat' }] },
          coupon: { schedule: { frequency: 'quarterly' }, rate: 0.088, accrual: { reference: 'Synthetic 10-year rate', upperBound: 0.052, lowerBound: 0 } },
        }),
      },
      // CORRA, an overnight rate, accruing on calendar days within 2.00% to 3.30%; the share of days in range is a scenario input here.
      {
        slug: 'range-accrual-note-on-an-overnight-rate',
        name: 'Range accrual note on an overnight rate',
        source: { title: 'The Bank of Nova Scotia CORRA linked range accrual deposit notes (CAD), due 2027', url: 'https://www.scotiabank.com/content/dam/scotiabank/canada/en/documents/about/investors-shareholders/funding-programs/CA06418Y6F08.pdf', note: 'Final terms of 18 June 2025, at $100 a note; this takes 1,000. A day is in range when CORRA is at or above 2.00% and at or below 3.30%; the share of each quarter’s days in range is set in the review table. Every calendar day counts, a day that is not a business day takes the rate of the business day before, and each day reads CORRA from two business days earlier. The notes are not insured deposits, so they are a note here. No call; principal is repaid at maturity.' },
        product: withoutUnderlier(24, {
          coupon: { schedule: { frequency: 'quarterly' }, rate: 0.039, accrual: { reference: 'Synthetic overnight rate', upperBound: 0.033, lowerBound: 0.02 } },
        }),
      },
    ],
  },
  {
    label: 'Puttable notes',
    samples: [
      {
        slug: 'tracker-with-a-holder-put',
        name: 'Tracker with a holder put',
        source: {
          title: 'Citigroup Global Markets Funding Luxembourg notes on the Citi US Equity Put Ratio Series 6 EUR TR Index, due 2031',
          url: 'https://www.luxse.com/pdf-viewer/105692613',
          note: 'The holder may put on any index business day; the sample puts on monthly reviews, the finest schedule this reference has. The filing deducts an execution cost of 0.80% on the way in and on the way out, an adjustment factor of 0.992 ÷ 1.008, about 98.41%; this starts at 100%, so the payment moves one for one from the initial level, and the factor can be set under Redemption. The filing also lets the issuer call at the same formula, and elect to redeem if the index closes at or below 50% of its strike level; neither is modelled, since an issuer call here pays principal plus a call amount. The underlier, a proprietary equity strategy index, stands as a synthetic strategy index. Read on 27 November 2026 as text extracted from the pricing supplement.',
        },
        product: product(60, { participations: [{ direction: 'downside', rate: 1 }, { direction: 'upside', rate: 1 }] }, {
          redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'holder-put', schedule: { frequency: 'monthly' }, firstReviewMonth: 1 }] },
          underlier: { kind: 'single', components: [{ asset: { kind: 'strategy-index', name: 'Synthetic Strategy Index' } }], determination: { initial: { kind: 'given', level: 100 }, final: { kind: 'final-date' } } },
        }),
      },
    ],
  },
  {
    label: 'Cliquet notes',
    samples: [
      {
        slug: 'principal-protected-cliquet-note',
        name: 'Principal-protected cliquet note',
        source: { title: 'Barclays notes linked to the capped quarterly performance of the S&P 500 Index, due 2016', url: 'https://www.sec.gov/Archives/edgar/data/312070/000119312511020240/d424b2.htm', note: 'The filing calls the periodic cap the Local Cap, and uses the word cliquet only in its header.' },
        product: product(60, { participations: [{ direction: 'upside', rate: 1 }], principalProtection: 1 }, {
          underlier: single({ initial: { kind: 'given', level: 100 }, final: { kind: 'cliquet', resets: { frequency: 'quarterly' }, periodicCap: 0.0425 } }),
          coupon: { schedule: { frequency: 'annual' }, rate: 0.01 },
        }),
      },
      {
        slug: 'buffered-cliquet-note-with-a-fixed-payment',
        name: 'Buffered cliquet note with a fixed payment',
        source: { title: 'Credit Suisse Buffered Cliquets linked to the S&P 500 Index, due 2009', url: 'https://www.sec.gov/Archives/edgar/data/1053092/000104746908009542/a2187588z424b2.htm', note: 'The filing rounds the return to two decimals before paying, so two of its four example payments differ from this by a few cents.' },
        product: product(13, { participations: [{ direction: 'downside', rate: 1.1111, buffer: 0.1 }, { direction: 'upside', rate: 1 }], fixedPayment: 0.09 }, {
          underlier: single({ initial: { kind: 'given', level: 100 }, final: { kind: 'cliquet', resets: { frequency: 'monthly' }, periodicCap: 0.0315 } }),
        }),
      },
    ],
  },
  {
    label: 'Amortizing notes',
    samples: [
      {
        slug: 'level-pay-amortizing-note',
        name: 'Level-pay amortizing note',
        source: { title: 'Barclays level-pay amortizing notes, due 2025', url: 'https://www.sec.gov/Archives/edgar/data/0000312070/000119312510201959/d424b2.htm', note: 'The note repays $13,900 in 180 monthly payments of $100.00. Its pricing supplement refers to redemption at the company\u2019s option but states no call terms, and the documents it points to give only a template for one and a redemption for tax reasons, so no call is modelled. The reference accepts terms up to 120 months, so this sample is its last 120 payments, from the 10,068.58 outstanding after the 60th: they pay 100.00 a month, as the filing does, and end on its last rows.' },
        // Principal is what the note has outstanding after 60 payments, not 1,000, so that the payments are the filing's own.
        product: withoutUnderlier(120, {
          principalAmount: 10068.58,
          redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'amortization', schedule: { frequency: 'monthly' }, method: 'level-payment' }] },
          coupon: { schedule: { frequency: 'monthly' }, rate: 0.0359231 },
        }),
      },
    ],
  },
]

export const sampleProducts: SampleProduct[] = sampleGroups.flatMap(({ samples }) => samples)

// A sample's address on the published site. The book links to samples this way, so a chapter read outside the app still opens one;
// the book view turns these links into links within the app.
export const sampleLink = (slug: string) => `https://sthotakura.github.io/spire/?example=${slug}`
export const sampleSlugIn = (href: string) => href.match(/^https:\/\/sthotakura\.github\.io\/spire\/\?example=([\w-]+)$/)?.[1]

export const sampleBySlug = (slug: unknown): SampleProduct | undefined => sampleProducts.find((sample) => sample.slug === slug)

// Whether two products state the same terms. A key whose value is undefined is the same as a missing one, as in JSON, and numbers
// agree to the eight decimals the builder keeps: it holds a rate as a percent to six, so 1 / 0.85 comes back as 1.17647059.
export function sameProduct(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) || Array.isArray(b)) return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((item, i) => sameProduct(item, b[i]))
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) < 1e-8
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return a === b
  const keys = (value: object) => Object.entries(value).filter(([, item]) => item !== undefined).map(([key]) => key)
  const [aKeys, bKeys] = [keys(a), keys(b)]
  return aKeys.length === bKeys.length && aKeys.every((key) => sameProduct((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]))
}
