# Wedding cake

Research into a payoff of fixed returns in nested ranges, called a wedding cake. **Built on 7 December 2026** (PLAN §60), as planned below ([Plan](#plan), [As built](#as-built)). The sources were found on 2 December 2026, and on 7 December 2026 a plan was recorded to model source 3, the LIBOR note, as written, with the rate as its underlier.

## Domain meaning

A wedding cake pays a fixed return on principal that depends on which of several **nested ranges** the underlier stays within. The narrowest range pays the most. Each wider range pays less, and outside the widest range nothing extra is paid. Principal is returned in every case in all three sources. Plotted against the underlier's level, the payment steps up towards the middle and down again, like the tiers of a cake seen from the side.

It is a view that the underlier will stay put. Most notes in this reference reward a rise (participation) or a large move either way (absolute return). The market also calls it an *onion*, *tower*, *multiple range deposit* or *tetris bond* ([Wystup, MathFinance FX column](https://mathfinance.com/wp-content/uploads/2024/08/FX-Column-KIKO-double-touch_03-2025.pdf); [Fincyclopedia](https://fincyclopedia.net/derivatives/w-derivatives/wedding-cake/)). Both describe it as a set of nested double-no-touch digitals, each tier lost the first time the underlier touches its range. The third source below shows a version observed on one date only.

### How it differs from what is built

- **Digital return** ([digital-return.md](digital-return.md)): one fixed amount, met at or above one barrier. Several one-sided digital returns stacked make a staircase that only rises. A wedding cake rises and then falls, so stacking the existing feature cannot express it.
- **Barrier absolute return** ([barrier-absolute-return.md](barrier-absolute-return.md)): a lower and an upper barrier around the initial level, so the idea of a range exists. But it pays in proportion to the move, where a wedding cake pays a fixed amount for each range.

## Sources

All three are Lehman Brothers Holdings Inc. Medium-Term Notes, Series I, filed with the SEC in 2006 and 2007. They were found with a full-text search of US offering documents (424B2, 424B3 and FWP). The phrase "wedding cake" returned only Lehman filings and unrelated loan listings. "Tiered range", "multi-range" and "range digital" returned no other issuer's product of this kind. **No source is on an equity or an equity index.**

1. **Wedding Cake Crude Oil-Linked Notes due 1 May 2008**, pricing supplement no. 163, CUSIP 52517PX30, dated 19 April 2007 ([SEC 424B2](https://www.sec.gov/Archives/edgar/data/806085/000110465907030442/a07-9677_32424b2.htm)). Lehman priced others in the same form, for example due 30 November 2007 ([424B3](https://www.sec.gov/Archives/edgar/data/806085/000110465906077009/a06-23170_20424b3.htm)) and due 28 July 2008 ([424B2](https://www.sec.gov/Archives/edgar/data/806085/000110465907055449/a07-17853_50424b2.htm)).
   - Underlier: the first nearby month NYMEX light sweet crude oil futures contract. Crude Oil Strike $61.83, its price on the pricing date.
   - "The note is 100% principal protected if held to maturity." No interest. At maturity, principal plus the Supplemental Redemption Amount, which is principal multiplied by:
     - "15.0%, if Crude Oil REF is strictly within the First Barrier Range on each Exchange Business Day during the Observation Period";
     - 7.5% if outside the first range on any such day "but strictly within the Second Barrier Range on each Exchange Business Day";
     - 5.0% if outside the first and second ranges but strictly within the third;
     - 0% if outside all three on any day.
   - Each range runs "from (but not including) the Lower Barrier to (but not including) the Upper Barrier":

     | Range | Lower | Upper | Pays |
     | --- | --- | --- | --- |
     | First | 85.0% of strike ($52.556) | 120.0% ($74.196) | 15.0% |
     | Second | 80.0% ($49.464) | 125.0% ($77.288) | 7.5% |
     | Third | 75.0% ($46.373) | 135.0% ($83.471) | 5.0% |

   - Observation Period: from the pricing date to the Valuation Date, five exchange business days before maturity. Each day's official settlement price counts.

2. **FX Tiered Range Note ("Wedding Cake")**, preliminary terms and conditions, 29 September 2006 ([SEC FWP](https://www.sec.gov/Archives/edgar/data/806085/000110465906064099/a06-19160_26fwp.htm)). The amounts are in square brackets, so this is indicative, not a priced note.
   - Underlier: EUR/USD spot, observed continuously on the EBS Spot Dealing System from the start date to the end date, six months later.
   - "The note is 100% Principal Protected if held to maturity." Additional Amount of 7%, 5% or 3% if the rate "trades strictly within" Reference Range 1, 2 or 3 for the whole period, and zero if it trades outside all three "at any point".
   - Ranges are set in rate points around the initial fixing: ±0.0300, ±0.0500 and ±0.0700. They are symmetric.

3. **1yr "Wedding Cake" Range Note**, final terms and conditions, CUSIP 52517PU58, trade date 22 March 2007, maturity 28 March 2008, USD 1,360,000 issued ([SEC FWP](https://www.sec.gov/Archives/edgar/data/806085/000110465907022941/a07-6969_52fwp.htm)).
   - Underlier: 6-month USD LIBOR, which has since been discontinued, read **once**, on the Observation Date, "5 Business Days prior to the Maturity Date".
   - Titled "100% Principal Protected". The Redemption Amount is "USD 1,000 plus the Supplemental Redemption Amount, if any", which is principal multiplied by:
     - 10.00% if LIBOR is within the First Barrier Range;
     - 8.00% if outside the first but within the second;
     - 6.00% if outside the first and second but within the third;
     - 0.00% if outside all three.
   - Each range runs "From and including the … Lower Barrier to and including the … Upper Barrier". The ranges are absolute rate levels:

     | Range | Lower | Upper | Pays |
     | --- | --- | --- | --- |
     | First | 5.25% | 5.50% | 10% |
     | Second | 5.125% | 5.625% | 8% |
     | Third | 4.75% | 5.75% | 6% |

   - The filing's examples: LIBOR of 5.375% pays $1,100; 5.60% pays $1,080; 5.05% pays $1,060; 4.625% pays $1,000.
   - **Drafting error, settled from the filing itself.** The Third Barrier Range is defined "From and including the First Lower Barrier to and including the First Upper Barrier", which would make it equal to the first range. The separately stated Third Lower Barrier (4.75%) and Third Upper Barrier (5.75%), and Example 3 (5.05%, below the first and second ranges, pays 6%), show that the third range is 4.75% to 5.75%.

### Issuer programmes

Found by the user on 7 December 2026. Both are base prospectuses: an issuer's menu of payoff formulas, which the Final Terms of each issue choose from and combine. They are not issued notes, so they define the formulas and how they combine, not the terms of a product sold.

4. **Natixis, Euro Medium Term Note Programme, base prospectus, 2019** ([PDF](https://equityderivatives.natixis.com/wp-content/uploads/2019/04/EMTN-2019-Base-Prospectus.pdf)). Lists "Multi-Ladder (Wedding Cake) Redemption" and "Multi-Ladder (Wedding Cake) Coupon" among the payoffs for rate, currency, inflation and hybrid notes (page 25); not for equity notes.
   - The redemption (page 893): the Redemption Price is "Min(Cap; Max(Reference + ∑ Valid(k) × Ladder(k); Floor))", where Valid(k) is 1 when the final condition of Trigger(k) is true. Ladders are added, so nested ranges each adding an increment pay the same as the narrowest range paying the sum.
   - The coupon (page 902): the same formula for each interest period's rate.
   - **How the parts combine.** "In addition to the specified Redemption Provision, the Interest Provision … is specified in the Final Terms", and "Additional Provisions can be specified" too (page 884). A note has a redemption formula and a coupon formula of its own, chosen separately, so a wedding cake redemption with a coupon beside it is part of the programme's design.
5. **Mediobanca, Euro Medium Term Note Programme, base prospectus update, 2025** ([PDF](https://www.mediobanca.com/static/upload_new/med/0001/mediobanca-snp-update-2025---base-prospectus.pdf)).
   - "Continuous FX Wedding Cake Notes" (page 432): a final payout of Nominal Amount × FXR_n for the narrowest range the level stayed within on each Observation Date, and Nominal Amount outside them all: source 2's shape.
   - "FX Wedding Cake Interest" (page 477): the same nested ranges set each interest period's coupon, observed on every date of the period, and zero outside them all.
   - Automatic Early Redemption is a condition of the programme; neither formula says what a note called early pays in its place.

### A near miss

Merrill Lynch's 100% Principal Protected Absolute Return Range Notes on the S&P 500, due 6 April 2010 ([SEC 424B3](https://www.sec.gov/Archives/edgar/data/65100/000119312508203205/d424b3.htm)), are on an equity index and use one range, 29% either side of the starting value, observed on each business day of the valuation period. Inside the range they pay the absolute percentage change, and outside it a fixed Out-of-Range Payment. That is a relative of barrier absolute return with daily observation, not a wedding cake: one range, and a proportional amount, not fixed tiers.

## What the sources agree on, and where they differ

| | Crude oil (1) | EUR/USD (2) | LIBOR (3) |
| --- | --- | --- | --- |
| Observation | every exchange business day | continuous | one date |
| Range edges | excluded | excluded | included |
| Ranges set as | % of strike | ± points from the fixing | absolute levels |
| Symmetric about the start | no (85–120%) | yes | no fixing stated |
| Tiers | 15% / 7.5% / 5% | 7% / 5% / 3% | 10% / 8% / 6% |
| Status | priced | preliminary | final terms |

All three agree on these:

- three nested ranges, with the highest amount in the innermost range;
- 0% outside the widest range;
- full principal in every outcome;
- one payment at maturity, with no coupon and no early redemption. Sources 4 and 5 show the payoff beside a coupon in an issuer's programme, and as a coupon itself.

They differ on observation, on whether a range's edges count, and on how ranges are stated.

## What fits the reference and what does not

- **Underlier.** The underlier model ([underlier-model.md](underlier-model.md)) covers single equities, equity indices, strategy indices and funds. None of the three underliers fits: a rolling futures contract, an exchange rate and an interest rate. The plan below adds an interest rate as a third kind of underlier, beside single and basket, for source 3, and lets the payoff read any underlier.
- **Observation.** The single-date version (3) needs only the final level. Daily close observation is built for barriers ([daily-observation.md](daily-observation.md)): a scenario states the lowest and highest close from pricing to the final date. Those two numbers would also settle a range observed daily, since the closes stayed within a range exactly when the lowest is at or above its lower bound and the highest at or below its upper bound. What remains for source 1 is applying that to nested tiers, and an underlier this reference supports. Continuous monitoring (source 2) will not be modelled: decided on 7 December 2026.
- **Ranges.** Source 1 states its ranges as a share of the strike, as every level in this reference is stated. Source 3's absolute rates have no direct counterpart, so the plan reads them on the rate underlier.
- **Principal.** Fully protected, the same floor as principal protection at 100% with no participation.

## Plan

Recorded on 7 December 2026. It supersedes an earlier possible model, which taught the shape on a synthetic equity index by combining source 3's single date with source 1's percentage ranges. The sample now follows source 3 alone. The equity form comes back as a stated assumption: the payoff accepts any underlier (see *Any underlier* below).

### Decided

- **Model source 3 as written, from that one filing.** No combination of sources.
- **The rate is the underlier.** In the filing, 6-month USD LIBOR is the only thing the payoff reads, so it is the note's underlier, not a reference label beside a placeholder index. Range accrual keeps its separate reference: there the rate decides only the coupon ([range-accrual.md](range-accrual.md)).
- **A rate underlier variant, alone for now.** The underlier union gains a third variant, `kind: 'rate'`, beside `single` and `basket`, for any interest rate. `AssetKind` is unchanged. An exchange rate or a commodity (sources 1 and 2) waits for a source that can be modelled; whether they later share one variant measured in absolute levels is not decided.
- **Any underlier.** The payoff reads the one level the underlier and its determination produce, as every other payoff feature does, so it accepts a rate, a single underlier of any asset kind and a basket of any kind. That a range applies to an equity or index level the way it applies to a rate is an assumption, not a filing: no source found is on an equity. It rests on source 1, whose ranges are percentages of its strike, and on the market literature, which describes the payoff on an exchange rate. Wedding cakes are rarely issued, which does not make the shape any less well defined.
- **Names.** The payoff is called a **tiered range return** in the model, the interface and the book. **Wedding cake note** is a marketing name, shown as a chip, and the name of the sample. The chip's vocabulary is `Issuer title`, from Lehman's "Wedding Cake" Range Note and Wedding Cake Crude Oil-Linked Notes; its reason says the payoff is a tiered range return, that the market also uses the name, and that the title is Lehman's.
- **Observed on the final level only.** The payoff reads the final level the determination produces: the rate on the final date, or a single underlier's or basket's final level, on one date or averaged, as a barrier observed on the final level reads it. No range is observed on every close, although the lowest and highest close a single underlier's scenario already carries would settle one; source 1 does so, and it stays out of scope for now. Continuous monitoring, as in source 2, will not be modelled.
- **Edges included**, as in source 3, and fixed, not a term. A term waits for a source that excludes them and can be modelled.
- **No limit on the number of tiers, and an amount need only be above 0.** The rules already bound each tier; a limit would only keep the tier table short.
- **A note only.** All three sources are notes. The market literature calls the payoff a *multiple range deposit*; a deposit waits for a source.

### A rate underlier

- **Its levels are absolute rates, not fractions of an initial level.** Every other level in this reference is a share of the initial level. A rate can be zero or negative, so its percentage change means nothing, and source 3 states no initial fixing: its ranges are levels.
- **Its own variant, not an asset kind.** A single underlier requires a determination with an initial level, the scenario's levels require an initial level, and every return is measured as final ÷ initial − 1. Adding `'rate'` to `AssetKind` would either break that or make the initial level optional for every existing underlier. A separate variant keeps the initial level required for `single` and `basket`, and says in the type that a rate has none:

  ```ts
  export interface RateUnderlier {
    kind: 'rate'
    name: string                    // not blank
    final: { kind: 'final-date' }   // read once, on the final observation date
  }
  ```

- **No initial determination.** The final determination is the final date: the Observation Date, five business days before maturity. A scenario states the final level as a rate, in a field of its own beside the existing levels, as a floating coupon's last reference rate is; it is not a return.
- **Never in a basket**, since a basket's components are assets with initial levels.
- **Code that reads a return** switches on the underlier's kind, so each such place gains a branch for the rate variant, which refuses or does not apply. This is the largest part of the work.
- **Features measured against an initial level refuse it.** Participation, buffer, cap, barriers, digital return, absolute return, autocall and a contingent coupon. The tiered range is the only payoff that accepts it.
- **The payoff chart** plots payment against the final rate, on an axis of absolute levels, which shows the stepped shape.

### The tiered range payoff

A payoff of its own, listing the tiers, read on the final level. On the rate of source 3:

```ts
underlier: { kind: 'rate', name: 'Synthetic 6-month rate', final: { kind: 'final-date' } },
payoff: {
  participations: [],
  tieredRange: {
    tiers: [
      { lowerBound: 0.0525,  upperBound: 0.055,   amount: 0.10 },
      { lowerBound: 0.05125, upperBound: 0.05625, amount: 0.08 },
      { lowerBound: 0.0475,  upperBound: 0.0575,  amount: 0.06 },
    ],
  },
}
```

Payment: principal × (1 + the amount of the narrowest tier that contains the final level), or principal outside every tier. A level on a bound is inside the tier, as in source 3 ("from and including … to and including").

**The unit of the bounds follows the underlier.** The rule is the same; what the numbers mean differs:

- **A rate:** absolute levels, a rate a year. 0.0525 is 5.25%.
- **A single underlier or a basket:** fractions of the initial level, as every other level in this reference is, and as source 1 states its ranges. The level read is the final level ÷ the initial level (for a basket, 1 + the basket return), so 0.85 is 85% of the initial level.

On a synthetic equity index, read on the final date, with a first range from source 1 and wider outer ranges, spread so that each step shows on a payoff chart:

```ts
underlier: { kind: 'single', components: [{ asset: { kind: 'equity-index', name: 'Synthetic Index' } }], determination: { initial: { kind: 'given', level: 100 }, final: { kind: 'final-date' } } },
payoff: {
  participations: [],
  tieredRange: {
    tiers: [
      { lowerBound: 0.85, upperBound: 1.20, amount: 0.15 },
      { lowerBound: 0.70, upperBound: 1.35, amount: 0.075 },
      { lowerBound: 0.55, upperBound: 1.50, amount: 0.05 },
    ],
  },
}
```

| Final level (% of initial) | Tier | Payment |
| ---: | --- | ---: |
| 100 | first | 1,150 |
| 120 | first (edge) | 1,150 |
| 122 | second | 1,075 |
| 60 | third | 1,050 |
| 160 | none | 1,000 |
| 50 | none | 1,000 |

**Baskets.** A basket comes with no extra rule, since it already reduces to one return. For a weighted basket that is the weighted return, which raises no question. For a worst-of or best-of basket it is the lowest or highest component return, so a worst-of note pays a tier's amount when the worst performer is in range, even if another component has risen past the upper bound. For a rank-weighted basket it is the sum of the ranked returns. That reading is an assumption of this reference; no filing shows a tiered range on a basket.

Rules, all checked by `validateProduct`:

1. At least one tier, and each lower bound is below its upper bound. On a rate each bound is from −5% to 20%, the limits this reference already sets on a reference rate. On a single underlier or a basket each bound is above 0 and at most 2, the limits this reference sets on a barrier's level. Both are limits of this reference, not of the product type.
2. The tiers are nested, each inside the next, and the amounts fall outwards, as in all three sources.
3. Each amount is above 0, with no maximum. The number of tiers has no limit.
4. A payoff of its own: no participations, digital return, barrier absolute return, minimum return or delivery. Principal is always repaid in full at maturity, since no source puts it at risk. A coupon and early redemption are allowed beside it (see *Coupons and calls* under As built); amortization is not, since it leaves nothing at maturity.
5. No adjustment factor other than 100%. Each tier tests the final level, as a buffer, barrier or digital return does, and those already refuse one, since whether a factor applies before the test is not settled; on a rate a factor has no meaning at all.
6. A note only, as in all three sources.
7. Any underlier: a rate, a single underlier or a basket.

The sample, named **Wedding cake note**, follows source 3 on a synthetic rate, since LIBOR is discontinued, at 1,000 a note over 12 months. It reads the third range as 4.75% to 5.75%, from the separately stated barriers and Example 3 (see the drafting error above), and says so in its source note. The filing's examples become tests:

| Final rate | Tier | Payment |
| ---: | --- | ---: |
| 5.375% | first | 1,100 |
| 5.25% | first (edge) | 1,100 |
| 5.60% | second | 1,080 |
| 5.05% | third | 1,060 |
| 5.75% | third (edge) | 1,060 |
| 4.625% | none | 1,000 |

### Steps

1. **Underlier.** The `RateUnderlier` variant, the final rate in the scenario's levels, a rate branch wherever code switches on the underlier's kind, and the refusals in `src/domain/note.ts`, with tests for each refusal; [underlier-model.md](underlier-model.md), and book chapters 5 (Underliers) and 6 (Determination).
2. **Payoff.** The `TieredRange` type, its validation and the maturity payment. Tier matching is one function of a level and the tiers, which knows nothing of the underlier; the level it is given, and the bound limits, follow the underlier's kind. Tested with both tables above, a weighted and a worst-of basket, averaging, and a test for each rule.
3. **Schema.** JSDoc for both, `npm run schema`, two examples in `scripts/product-examples.ts` (the rate and the synthetic index), the table of boundary cases for both sets of bound limits, and rule 2 in the validator-only list of `scripts/product-schema.ts`.
4. **Interface.** Rate as an underlier choice beside single and basket, the final rate as a scenario input, a tier table (lower bound, upper bound, amount), labelled as rates or as a percentage of the initial level by the underlier, the summary, calculation, formula and JSON views, and a "not with a rate underlier" label on each feature that refuses one. The Wedding cake note chip, with its rule in [marketing-names.md](marketing-names.md) and `src/content/names.ts`.
5. **Chart.** On a single underlier or a basket, the usual axis of the final level as a percentage of the initial level. On a rate, payment against the final rate, on absolute levels.
6. **Sample**, Wedding cake note, in its own group, with a source note on the synthetic rate, the drafting error and the 12-month term.
7. **Book.** A section in chapter 14 (Digital return), since both pay fixed amounts, to avoid renumbering chapters 15 to 23; a chart in `scripts/book-charts.ts`; `docs/book-outline.md`; a PLAN section.

### As built

The steps above were followed. Choices the plan left to the build:

- **Bound limits in the schema.** The tier bounds have one range on a rate and another on any other underlier, so the schema states the union on the fields (−0.05 to 2) and narrows it with a third `if/then` condition on the underlier's kind. The boundary-case table checks both sets of limits against `validateProduct`. Rules 2, 4 and 6 and the rate's need for a tiered range return are in the validator-only list.
- **Reaching a rate in the builder.** Rate is offered as an underlier once a tiered range return is selected, labelled "needs a tiered range return" until then; every other feature is labelled "Not with a rate underlier". Removing the tiered range return on a rate returns the underlier to the single asset, whose terms a rate keeps. The ranges on a rate are kept apart from the ranges on a level, so switching does not read a rate as a share of the initial level, and start from source 3's.
- **Views on a rate.** The determination node is hidden, and a Rate node with its name stands in for the asset. The payoff chart is replaced by a step chart of the payment against the rate, with a filled dot where a bound pays the inner range, and every step raised by the last coupon when the note pays one, as the index chart adds it; the path through the payoff, built from a 1:1 move, is not offered. Rates in the summary, steps and chart are written to three decimal places of a percent, as 5.125% needs.
- **Coupons and calls**, added on 7 December 2026 (PLAN §61). Rule 4 first refused a coupon and early redemption, since none of sources 1 to 3 has either. Source 4 pairs a wedding cake redemption with a coupon of its own in an issuer's programme, so a coupon is allowed beside a tiered range return: fixed, contingent, floating or range accrual. Early redemption is allowed as an assumption, since no source says what a called wedding cake note pays: as for every other payoff here, a note called by an autocall or the issuer pays its call amount, and the ranges are never read. Amortization is refused, since it leaves nothing at maturity, and a holder put already needs a tracker. On a rate an autocall and a contingent coupon are refused, since the trigger and the barrier are shares of an initial level the rate does not have; a coupon that reads no level of the rate and an issuer call are allowed. In the builder, early redemption on a rate starts with the issuer call.
- **A wedding cake coupon**, the nested ranges setting each period's coupon (sources 4 and 5), is not modelled: no issued note with one was found, and source 5 observes every date of the period.
- **Adding a range** widens the widest by 5 points of the initial level each side, or a quarter of a point on a rate, and pays half its return, so the ranges still nest and fall outwards.
