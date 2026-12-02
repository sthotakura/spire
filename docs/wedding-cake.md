# Wedding cake

Research into a payoff of fixed returns in nested ranges, called a wedding cake. **Nothing is built and no model is agreed.** The sources below were found on 2 December 2026. Work resumes from the open questions.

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
- one payment at maturity, with no coupon and no early redemption.

They differ on observation, on whether a range's edges count, and on how ranges are stated.

## What fits the reference and what does not

- **Underlier.** The underlier model ([underlier-model.md](underlier-model.md)) covers single equities, equity indices, strategy indices and funds. None of the three underliers fits: a rolling futures contract, an exchange rate and an interest rate.
- **Observation.** The single-date version (3) needs only the final level. The path versions (1, 2) need a range observed daily or continuously, which is the open question of daily observation ([daily-observation.md](daily-observation.md)).
- **Ranges.** Source 1 states its ranges as a share of the strike, as every level in this reference is stated. Source 3's absolute rates have no direct counterpart.
- **Principal.** Fully protected, the same floor as principal protection at 100% with no participation.

## A possible model, not agreed

Teaching the shape on a synthetic equity index would combine the **single-date observation of source 3** with the **percentage ranges of source 1**. No single filing shows that combination. A payoff feature listing the tiers, observed on the final date:

```json
"rangeTiers": [
  { "lower": 0.85, "upper": 1.20, "amount": 0.15 },
  { "lower": 0.80, "upper": 1.25, "amount": 0.075 },
  { "lower": 0.75, "upper": 1.35, "amount": 0.05 }
]
```

Payment: principal × (1 + the amount of the narrowest tier that contains the final level), or principal outside every tier.

Synthetic example, principal 1,000, final level observed once, edges included as in source 3:

| Final level (% of initial) | Tier | Payment |
| --- | --- | --- |
| 100 | first | 1,150 |
| 120 | first (edge) | 1,150 |
| 122 | second | 1,075 |
| 78 | third | 1,050 |
| 140 | none | 1,000 |
| 60 | none | 1,000 |

## Open questions

1. **Is a combination of sources enough?** Teaching the shape on an equity index rests on two non-equity filings, each supplying a different half. Should we accept that, stated as an assumption, or wait for an equity filing?
2. **Final date or path?** The final-date version is the simplest and is backed by source 3. The path version is what the market literature describes, and sources 1 and 2 use it. Should it wait for daily observation?
3. **Edges.** Included in source 3 and excluded in sources 1 and 2. Should the rule be fixed (and which way), or made a term?
4. **Nesting and order.** All three sources nest their ranges and lower the amount outwards. Should the model require that, or accept any list of ranges?
5. **Principal at risk.** All three protect principal fully. No source combines the tiers with downside participation or a barrier, so the model should refuse that combination until one does.
6. **Wrapper.** Source 2 and the market literature present it as a deposit. All three sources are notes. Which wrappers should allow it?
7. **Name.** "Wedding cake" is Lehman's marketing title and market slang. Should the book use a descriptive name ("tiered range return") and mention the nickname, as for other marketing names ([marketing-names.md](marketing-names.md))?
