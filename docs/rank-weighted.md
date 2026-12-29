# Rank-weighted basket

A fourth way to make a basket's return, beside weighted, worst-of and best-of: a weighted sum whose weights belong to ranks, not to assets. **Agreed and built on 29 December 2026,** as described below; PLAN.md section 71 lists what was built. It takes up open question 5 of [worst-of.md](worst-of.md).

## Established concepts

- **The rule.** Each asset's return is measured from its own initial level to its own final level. The returns are then ranked, and each rank has a stated weight. The weights are fixed when the note is priced. Which asset gets which weight is known only on the final date.
- **The payoff is separate.** The basket level starts at 100 and ends at 100 × (1 + basket return). The payoff reads it as it reads any basket's.

Six pricing supplements from three issuers were read for it, the December 2026 one in full and the others for their payment terms. All have three indices and one final date, and none pays interest or can be called early on a schedule.

| Note | Best / second / worst | Payoff on the basket return |
| --- | --- | --- |
| [JPMorgan return notes, December 2026](https://www.sec.gov/Archives/edgar/data/19617/000121390026132556/ea0316490-01_424b2.htm) | 86% / 14% / 0% | One for one, up and down |
| [JPMorgan, October 2026](https://www.sec.gov/Archives/edgar/data/19617/000121390026110342/ea0308899-01_424b2.htm) | 85% / 15% / 0% | One for one, up and down |
| [JPMorgan, June 2026](https://www.sec.gov/Archives/edgar/data/19617/000121390026074910/ea0296924-01_424b2.htm) | 80% / 20% / 0% | One for one, up and down |
| [JPMorgan, 2022, preliminary](https://www.sec.gov/Archives/edgar/data/1665650/000121390022048495/s140754_424b2.htm) | At least 90% / at most 10% / 0% | One for one, up and down |
| [Barclays Weighted Allocation Barrier Notes, July 2026](https://www.sec.gov/Archives/edgar/data/312070/000095010326010362/dp249783_424b2-9186barc.htm) | 50% / 30% / 20% | 96% of a rise; a 75% barrier on the final date |
| [Morgan Stanley Trigger PLUS No. 7,849, 2025](https://www.sec.gov/Archives/edgar/data/895421/000183988225026738/ms7849_424b2-14175.htm) | 50% / 35% / 15% | 124% of a rise; a fall of more than 25% is borne in full |

- **The formula.** The December 2026 note states "100 × [1 + (Best Performing Index Weighting × Index Return of Best Performing Index) + (Second Best Performing Index Weighting × Index Return of Second Best Performing Index) + (0.00% × Index Return of Least Performing Index)]". Barclays states the same formula with its own weights.
- **A weight can be zero.** JPMorgan: "Because the Least Performing Index will have a 0.00% weighting in the Basket, its Index Return will have no effect on the Final Basket Value."
- **The names issuers use.** Morgan Stanley's title says "Performance-Allocation Basket" and Barclays' says "Weighted Allocation". JPMorgan says only "unequally weighted", which also describes fixed weights.
- **One reading date, in every note.** The 2022 JPMorgan filing defines a "Closing Level of the Basket", which could look like a daily level, but its index returns read the Observation Date only.
- **The ranking favours the holder, but does not protect.** In all six notes a better rank never has a smaller weight. When every asset falls, the basket still falls.

## Why it is not already expressible

- **Weighted** puts each weight on a named asset and refuses a weight of 0%.
- **Worst-of and best-of** read one asset. Best-of overpays by the second weight times the gap between the top two.

The three examples in the December 2026 supplement, per 1,000, with SPIRe's existing rules beside them:

| Index returns | Contract | Best-of | Worst-of | Weighted 86/7/7 by name |
| --- | ---: | ---: | ---: | ---: |
| +5%, +10%, +15% | 1,143.00 | 1,150.00 | 1,050.00 | 1,060.50 |
| −30%, −40%, −50% | 686.00 | 700.00 | 500.00 | 679.00 |
| +1%, −90%, −80% | 896.60 | 1,010.00 | 100.00 | 889.60 |

The supplement states the basket returns (14.30%, −31.40% and −10.34%). The contract payments apply its formula to them.

## Proposal

One more variant of `BasketReturn`, with a weight for each rank, best first:

```json
"components": [
  { "asset": { "kind": "equity-index", "name": "Synthetic Index A" } },
  { "asset": { "kind": "equity-index", "name": "Synthetic Index B" } },
  { "asset": { "kind": "equity-index", "name": "Synthetic Index C" } }
],
"determination": {
  "initial": { "kind": "given", "levels": [
    { "asset": "Synthetic Index A", "level": 100 },
    { "asset": "Synthetic Index B", "level": 50 },
    { "asset": "Synthetic Index C", "level": 200 }
  ] },
  "final": { "kind": "final-date" },
  "basketReturn": { "kind": "rank-weighted", "weights": [0.6, 0.3, 0.1] }
}
```

```text
ranked returns      = the component returns, highest first
basket return       = Σ weight of rank × return at that rank
basket final level  = 100 × (1 + basket return)
```

- **Validation.** One weight for each asset; each from 0% to 100%; together 100%, within the tolerance a weighted basket uses. The components have no weights of their own, as for worst-of.
- **Ties.** Tied assets have equal returns, so either order gives the same sum. The calculation never says which of two tied assets holds a rank.
- **Bounds.** The weights are not negative and add up to 100%, so the basket return lies between the worst and the best return, and the basket level cannot fall below zero.
- **The tolerance must not break that bound.** Weights are accepted when their total is within 0.000000001 of 100%, so a total slightly above 100% would put the basket slightly below zero when every asset falls to zero. The ranked sum is therefore never less than −100%. The weights are used as stated and are not rescaled.

### Only on the final date

Every source reads the basket once, on the final date. So a rank-weighted basket is refused with anything that reads the basket on another date or needs one asset or a straight line:

| Not with | Why |
| --- | --- |
| Averaging | Averaging each asset and then ranking is not the same as ranking on each date and averaging. With weights of 70% and 30%, both assets starting at 100, A at 80 then 140 and B at 120 then 100: each averages 110, so the return is +10%. Ranked on each date it is +8% and +28%, which averages +18%. No source settles which. |
| An autocall or a contingent coupon | Each review would rank the assets again. No source does this, or says that it would. |
| A downside or digital barrier observed on every close | The ranking could change every day. No source states a daily basket level. |
| A holder put | The put needs a payment that is a straight line in the underlier. Ranking bends it, as worst-of and best-of do. |
| Delivery | No single asset sets the return, so none can be delivered. |

Already refused on any basket, and unchanged: lookback, a cliquet, a daily upside barrier and barrier absolute return.

Allowed, because each reads the basket's final level or does not read the basket at all: participation, a cap, a buffer, a barrier or digital return on the final date, absolute return on a fall, protection, a minimum return, a fixed payment, a tiered range return, an adjustment factor, a fixed or floating coupon that is not contingent, a range accrual and an issuer call. Amortization is allowed too, and reads no underlier at all. Each keeps its own existing rules. The sources show only participation and a final-date barrier; the rest follow from the payoff reading one level.

### Worked example

Principal 1,000, 100% participation up and down, weights of 60%, 30% and 10%. A starts at 100, B at 50 and C at 200.

| A, B, C final | A, B, C returns | Basket return | Payment |
| --- | --- | --- | ---: |
| 130, 55, 180 | +30%, +10%, −10% | 60% × 30% + 30% × 10% − 10% × 10% = +20% | 1,200 |
| 110, 65, 180 | +10%, +30%, −10% | the same returns, ranked: +20% | 1,200 |
| 90, 40, 100 | −10%, −20%, −50% | −6% − 6% − 5% = −17% | 830 |
| 120, 60, 100 | +20%, +20%, −50% | 12% + 6% − 5% = +13% | 1,130 |

The second row swaps A's and B's returns and pays the same. A weighted basket with 60% on A, 30% on B and 10% on C would pay 1,140.

## Alternatives considered

1. **Weights on the components, with a flag that they are ranks.** Rejected: a weight on an asset would look as if it belonged to that asset, which is the reading this rule must prevent.
2. **Fields named best, second best and worst.** Rejected: it fixes the basket at three assets, where a list works for any number.
3. **One rule for all.** Best-of is 100% on the first rank, and worst-of 100% on the last. Rejected: it would change existing products and their JSON, and lose the names readers know. The two equalities are useful as tests instead.
4. **Choosing the two best assets by hand and weighting them 86/14.** This gives the right amount only after the final levels are known, so it does not describe the product.

## What changes

**Domain** (`src/domain/note.ts`)

- `BasketReturn` gains the variant. `basketReturnFrom` takes the whole rule, not only its kind, because the weights are on it. For this rule it returns the ranked sum or −100%, whichever is higher. Both its callers change: `basketBreakdown` and `basketLevelFrom`.
- `BasketBreakdown` gains the rank weights, so the calculation can show them.
- `basketIssues` checks the weights. New issues refuse averaging, an autocall and a contingent coupon.
- Each issue has a field, which decides where the builder shows it: `weights` for the weights; a new `basketReturn`, shown in the Return combination row, for averaging and for an autocall, since no row shows an autocall's `mechanisms` issue; `coupon` for a contingent coupon. Averaging does not use `observationCount`, because the builder reads an issue there as a count that cannot be used and stops fitting the observed levels to it.
- `lowestCloseAllowedOn` accepts every basket that is not best-of, so it would let this one take a daily barrier. It must name the rules it accepts. The two messages that rest on it, for a downside and a digital barrier, name only lookback and best-of, and must name this rule too. So must the message for a weight placed on an asset of an unweighted basket.
- The holder put and delivery already refuse any rule but the ones they accept. Only the put's message changes.
- The descriptions of `BasketComponent`, its `weight`, `BasketReturn` and `BasketUnderlier` name the three rules, and the schema publishes them. They gain the fourth.

**Text that would be wrong without an error.** Each treats a rule it does not know as one it does:

- `src/content/summary.ts` would say "the best performing of". It should say "a rank-weighted basket of A, B and C (60% best, 30% 2nd best, 10% worst)".
- `src/content/calculation.ts` would show `max(…)`. It should show the ranked sum: `60% × +30% + 30% × +10% + 10% × −10%`.
- `src/content/formula.ts`, in two places, would show "Sum of Weight × Asset return". It should read "Sum of Rank weight × Ranked asset return".

**Builder** (`src/App.vue`)

- Return combination offers Rank-weighted: "Adds up the assets' returns, ranked from best to worst, each times the weight of its rank."
- That row then shows a weight for each rank (Best, 2nd best, … Worst) and their total. The assets show no weight.
- The weights start at 70% and 30%, with 0% for any further rank. Adding an asset adds a last rank at 0%. Removing one adds the last rank's weight to the rank above. The total stays as it was.
- **Weight errors** appear in the Return combination row, beside the rank weights, not under the assets. The row has no error list today.
- **Hints.** The hint for Return combination explains the fourth rule. The rank weights have a hint of their own, because the present one calls a weight "the asset's share of the basket".
- **Refusals work in both directions,** as they do for a rate. With Rank-weighted chosen, the options in the table above are unavailable, with the reason. With one of them chosen first, Rank-weighted is unavailable, with the reason. The Return combination options have only a fixed `available` flag today, so they need a computed reason, as Rate has. The daily barrier's reason tests for best-of only and must change.
- **A remembered rule cannot bring back a refused pair.** The builder keeps the rule when the underlier changes to Single and back. If a refused option was chosen meanwhile, choosing Basket falls back to Weighted.
- **Early redemption starts with an issuer call** on this basket, as it does on a rate, because it otherwise starts with an autocall. Unticking amortization falls back to an autocall today, and must fall back to an issuer call here.
- Opening a sample reads the rank weights.
- **The chart** needs no new rule. Its handle moves every return by the same amount, which keeps the ranking, and the weights add up to 100%, so the basket level moves by that amount. As for a weighted basket today, asset levels are kept to two decimals and stop at zero, so the basket can stop short of the level the handle asks for.

**Schema**

- The variant, its description and its title in `variantTitles`.
- A named, described `RankWeight` type with the limits 0 and 1, as `ReviewMonth` is for stated months, because a limit written on the list would not reach each weight. The list has at least two.
- In `scripts/product-schema.ts`, the list of rules only the validator checks gains the count, the total and the refusals. Its holder put entry changes. Its daily barrier entry names the rules it accepts and stays correct.
- In `scripts/product-schema.test.ts`, the boundary table gains each weight's limits, in lists that add up to 100% where they can, such as `[1, 0]`, so that the total does not hide the limit. The table of rules left to `validateProduct` gains a wrong count, a wrong total, averaging, an autocall and a contingent coupon.
- An example in `scripts/product-examples.ts`, then `npm run schema`.

**Book and documents**

- Chapter 5 gains a section after worst-of and best-of, with the example above. Its closing assumption that weights are fixed needs a qualification.
- Chapters 6, 12, 16 and 23 list the basket rules or their limits. Chapter 14 says what a tiered range return reads on a basket. Chapter 17 says which baskets a holder put refuses and how a basket is read on a review, and chapter 18 how a contingent coupon reads one.
- `docs/book-outline.md`, [basket.md](basket.md), [worst-of.md](worst-of.md), [underlier-model.md](underlier-model.md), [holder-put.md](holder-put.md), [settlement.md](settlement.md), [digital-return.md](digital-return.md), [wedding-cake.md](wedding-cake.md), [sample-products.md](sample-products.md), `README.md` and `PLAN.md`.
- Chapter 5 gives the issuers' names for the rule. The marketing names and their document do not change (decision 4).

**Sample.** "Rank-weighted basket return note", from the December 2026 JPMorgan note: 60 months, one synthetic strategy index and two synthetic equity indices, each from 100, 86% / 14% / 0%, one for one up and down. It opens on the filing's first example, final levels of 105, 110 and 115, because three equal returns would hide the ranking. Its note says that the issuer's right to accelerate after a change in law is not modelled, as for the [2011 return note](fixed-payment.md).

No existing product, sample or JSON changes.

## Tests

1. **The December 2026 examples:** 1,143.00, 686.00 and 896.60.
2. **Barclays' examples,** 96% participation and a 75% barrier. Returns of +10%, +22%, −20% pay 1,096.00; −40%, −30%, −6% pay 1,000.00; −60%, −72.5%, −35% pay 500.00.
3. **Morgan Stanley's examples,** 124% participation and a 75% barrier. Returns of −5%, +50%, +100% pay 1,827.70; +10%, −30%, −25% pay 1,000.00; −65%, +10%, −60% pay 742.50.
4. **Order does not matter:** every order of the same three returns pays the same.
5. **Change of rank:** just below, at and just above a tie, for the top two and the bottom two.
6. **Break-even:** just below, at and just above a basket level of 100. A basket level exactly on a barrier has not reached it.
7. **Ranked by return, not level:** the note's actual initial levels, 577.26, 2,969.745559 and 1,459.278197.
8. **Limits:** all assets at zero pay 0; a rank at 0% has no effect.
   - **At the tolerance.** With every asset at zero, weights that total 100%, just under and just over it, and close to both ends of the tolerance, give a basket level that is never negative and a payment that does not throw. At or above 100% both are exactly 0; below it, both are 0 or positive and far smaller than a cent. A total just outside either end is refused.
   - **Both callers.** The same holds for the level from `basketBreakdown` and from `basketLevelFrom`.
9. **Equalities:** weights of 100% / 0% / 0% match best-of, and 0% / 0% / 100% match worst-of.
10. **Validation:** too few or too many weights, a negative one, one above 100%, a total other than 100%, a weight on a component, and each refusal in the table above.
11. **Allowed combinations:** a fixed coupon with an issuer call, which reads no basket level on any review, and a buffer or a digital return read on the final date.
12. **Wording:** the summary, calculation and formula, and that the sample shows Tracker and Delta One, as any one for one note does.
13. **The 26 independent scenarios,** Q01 to Q23 and E1 to E3, each run from the final levels of the three indices to the payment through this rule. See below.

Tests 1 to 3 use the filings' figures on synthetic indices. The payment stage of the Barclays and Morgan Stanley notes was run in SPIRe from the basket levels the filings state, and gives these six amounts.

### Contractual verification

Before this was designed, an independent reading of the December 2026 supplement set expected payments for 26 scenarios: 23 of its own and the supplement's three examples. When the rule is built, all 26 run end to end.

- The expected amounts stay as they were first written. A difference is investigated and reported, not settled by changing the expectation.
- The product is the note's: 86% / 14% / 0%, one for one, 60 months. SPIRe does the ranking; the test does not.
- Each is compared to 0.000001, except Q23, whose expectation is stated as about 1,185.99702 and is compared to 0.00001.
- Q21 differs from Q01 only in levels before the final date. SPIRe has no input for them, so it runs with Q01's final levels.
- They become committed tests with their inputs and amounts written out, so that no test reads the local assessment files.

## Assumptions and limits

- The assets are in one currency, as for every basket.
- Any number of assets from two is allowed, though every source has three.
- The payment is a contractual amount under stated assumptions, not a valuation, and depends on the issuer's and guarantor's ability to pay.
- **Disruption, discontinuation and rounding are not modelled.** The JPMorgan notes leave the postponement rules to a product supplement that was not read, and Barclays leaves its own to a prospectus supplement and lets the calculation agent choose a successor index. The December 2026 JPMorgan note states no rounding rule. Morgan Stanley states its own: only the disrupted index's date is postponed, the calculation agent may choose a successor to a discontinued index, and calculations are rounded to one billionth and the amount per security to one ten-thousandth of a dollar.

## Decisions

Agreed on 29 December 2026.

1. **The name is "Rank-weighted".** The closest public term is Morgan Stanley's "Performance-Allocation Basket", which is one issuer's title and does not say that ranks decide the weights. "Rank-weighted" says what the rule does and sits beside Weighted, Worst of and Best of.
2. **Final date only,** with the refusals above. Each can be lifted when a public note shows how it works. Worst-of allows averaging and reviews, so this is stricter.
3. **The weights need not fall with rank.** Every source gives a better rank at least the weight of a worse one, but the rule is well defined either way.
4. **Marketing names do not change.** The proposal was to withhold Tracker and Delta One, because the holder does not know which assets count for most until the final date. The owner kept today's behaviour: both are shown on a one for one note whatever the basket's rule, as on a worst-of or best-of basket. Any change to the names is left to a separate review.
5. **One sample,** the December 2026 note. The Barclays and Morgan Stanley notes are tests only.
6. **The basket level is never negative,** at any accepted total of the weights, with tests at the boundary. A weighted basket had the same flaw: weights of 86%, 7% and 7.00000009% were accepted, and with every asset at zero the basket level was −0.00000009 and the payment threw. The owner had it fixed in the same change, so both sums stop at −100%.
7. **All 26 independent scenarios run end to end** on the built rule, against their original expectations.

## Open questions

- Does any public note rank a basket on several dates, average it, or call it early? One would settle a refusal above.
