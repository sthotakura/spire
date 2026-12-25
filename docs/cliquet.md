# Cliquet

A proposal for a third way to measure how an underlier changes, beside point-to-point and averaging: a sum of capped periodic returns. **Agreed and built on 25 December 2026**, as proposed below except for the departures under *As built*.

## Established concepts

Two public notes on the S&P 500 were read, both through a fetch tool that extracts text. Check quoted wording against the filings before relying on it.

- **Credit Suisse 2008.** Buffered Cliquets due September 22, 2009, [pricing supplement of August 15, 2008](https://www.sec.gov/Archives/edgar/data/1053092/000104746908009542/a2187588z424b2.htm). Its tax and underwriting sections were not read.
- **Barclays 2011.** Notes due February 2, 2016, Linked to the Capped Quarterly Performance of the S&P 500 Index, [pricing supplement of January 28, 2011](https://www.sec.gov/Archives/edgar/data/312070/000119312511020240/d424b2.htm). Two of its formulas are images, so they were read from the text around them.

### The rule both share

- **Periodic return.** The term is divided into periods. Each period's return is measured from the level at the end of the period before, not from the initial level; only the first is measured from the initial level. The starting point resets every period.
- **Periodic cap.** Each periodic return counts up to a cap: 3.15% a month in the Credit Suisse note, and 4.25% a quarter in the Barclays note, which calls it the Local Cap. Neither has a periodic floor, so a fall counts in full.
- **Cliquet return.** The sum of the periodic returns after the cap. It is a sum and does not compound, so it is not the underlier's return over the term, even when no period reaches the cap.

### What each note pays on it

| | Credit Suisse 2008 | Barclays 2011 |
| --- | --- | --- |
| Periods | 13 monthly | 20 quarterly |
| Periodic cap | 3.15% | 4.25% |
| Highest cliquet return | 40.95% | 85% |
| A negative cliquet return | A 10% buffer, then losses at 111.11% | Principal is repaid in full |
| Beside it | 9.00% of principal, paid at maturity in every case | Interest of 1.00% a year, paid annually |
| Least paid at maturity, per 1,000 | 90 | 1,000, plus the last interest payment |

**Barclays.** At maturity the note pays principal "plus the greater of (a) zero and (b)" principal times the sum of the quarterly returns, in addition to the final interest payment. Neither note can be called or put.

**Credit Suisse.** There are 13 monthly reference dates, the 15th of each month from September 2008 to September 2009. The index return is then:

| Cliquet return | Index return |
| --- | --- |
| Zero or above | The cliquet return |
| Below zero, down to −10% | 0% |
| Below −10% | (cliquet return + 10%) × 111.11%, and "in no event" less than −100% |

The payment is "redemption amount = principal amount × (1 + index return + fixed payment percentage)", where the fixed payment percentage is 9.00%. It is paid once, at maturity, and there is no interest. The filing limits the return on the note to 49.95%. The holder can lose up to 91%, because the 9.00% is paid even when the index return is −100%.

## How it behaves

- **Large rises are cut and falls are not.** A volatile underlier that ends near where it started can give a large negative cliquet return. In the Barclays note's first example the quarterly returns compound to a rise of about 25%, and the cliquet return is −10%.
- **The path matters, the order does not.** Two paths with the same final level can pay differently. The same periodic returns in another order pay the same, because a sum has no order.
- **It can fall below −100%.** Thirteen monthly falls of 10% sum to −130%, while the underlier itself has fallen 74.6%.

## Why it is not already expressible

The payoff reads one return, final level ÷ initial level − 1. The nearest terms each measure something else:

| Existing term | Why it is not a cliquet |
| --- | --- |
| Averaging | Averages levels, all measured from one initial level. Nothing resets and nothing is capped per period. |
| `cap` on upside participation | Limits the whole payment once, not each period's return. |
| Autocall or coupon reviews | Test levels against the initial level, and do not feed the payment at maturity. |

A point-to-point note with the same buffer and leverage is a valid product, but a different one. Validation cannot tell the reader it is not a cliquet.

## Proposal

Add a kind to `FinalDetermination`:

```json
"determination": {
  "initial": { "kind": "given", "level": 100 },
  "final": { "kind": "cliquet", "resets": { "frequency": "monthly" }, "periodicCap": 0.0315 }
}
```

```text
periodic return i = level i / level (i - 1) - 1        (level 0 is the initial level)
cliquet return    = sum of min(periodic return i, periodic cap)
cliquet level     = initial level × (1 + cliquet return)
```

- **The payoff reads the cliquet level** as it reads an average or a basket level, so buffer and participation need no new rule. The Credit Suisse payoff is 100% upside participation, and downside participation at 1.1111 with a 10% buffer. The Barclays payoff is 100% upside participation with 100% principal protection. The cliquet level is a calculated number, not a level the underlier reached, and the interface must say so.
- **Resets** reuse `Schedule`: evenly spaced, the last at the end of the term. The term gives the number of periods, so no count is stated that could disagree with it. The published description of `Schedule` speaks only of reviews that test a condition, which a reset does not, so it is widened to dates spaced evenly through the term, and `resets` gets a description of its own.
- **Rounding.** The cliquet level is rounded to nine decimals, as a basket level is, to remove the noise of the sum. The payoff divides again, so this does not make a return of −10% exact. A difference that small does not change a payment in cents, and tests compare payments with a tolerance.
- **The floor comes last.** The Credit Suisse note applies its −100% limit after the buffer and leverage. Flooring the cliquet level at zero instead would change payments: with a 10% buffer and 100% downside participation, a cliquet return of −130% would pay 100 on 1,000 instead of 0. So the cliquet level may be negative, and the payment's existing floor applies: zero, or the protected principal. Two checks in `paymentBreakdown` refuse a negative level today: the one on the final level, and the one on the lowest close, which defaults to the final level when none is given. Both are relaxed for a cliquet only. A cliquet has no lowest or highest close, since nothing beside it reads one.
- **Validation.** The periodic cap is above 0 and is required. The term holds a whole number of periods, from 2 to 24, so that each level can be set by hand; the range is a limit of this reference, not of the product type.
- **Observed levels.** One per period, in date order. Every level but the last must be above zero, since the next return divides by it. The last can be zero.
- **Scope.** A note or certificate on a single underlier with a given initial level, bullet redemption and cash settlement. Beside the cliquet it can have participation in either direction, a buffer, principal protection and a fixed coupon. The two notes between them use all of these.
- **Sample.** The Barclays note, on a synthetic index: 60 months, quarterly resets, a 4.25% periodic cap, 100% upside participation, 100% principal protection, and a fixed coupon of 1% a year paid annually. The cliquet is its only missing term: the same note measured point-to-point already passes `validateProduct`, so the sample can reproduce every payment. It opens on the starting scenario every sample uses, one level repeated on each date, so only its first period moves until the reader edits the levels.
- **Breakdown.** The calculation lists each period's level, its return before and after the cap, and the sum.

### Refused beside a cliquet

No source read shows how these work with a cliquet. A basket and a rate cannot hold one in the types, so the schema refuses them. Each of the others is a validation issue with a test of its own.

| Part | Refused |
| --- | --- |
| Wrapper | Deposit |
| Underlier | Basket, rate, lookback on the initial level |
| Redemption | Autocall, issuer call, holder put, amortization, an adjustment factor other than 1 |
| Settlement | Delivery |
| Coupon | Contingent, floating, range accrual |
| Participation | Downside barrier, upside barrier, `cap`, absolute return on a fall, upside measured from the digital return |
| Other payoff | Barrier absolute return, digital return, tiered range return, minimum return |

A barrier is the clearest case: it could read either the underlier's level or the cliquet level.

### Types and functions

`finalLevelFrom` and `observationCountOf` receive only the final determination and the levels. A cliquet also needs the initial level and the term, so it gets a function of its own and theirs do not change.

- **Types.** Final-date and averaging become `LevelDetermination`, and `FinalDetermination` is `LevelDetermination` or a cliquet. `BasketDetermination.final`, `finalLevelFrom` and `observationCountOf` take `LevelDetermination`. A basket then cannot hold a cliquet in the type or the schema, and the compiler finds each caller that would otherwise average a cliquet's levels. `LevelDetermination` needs a description of its own, and the schema test that finds averaging's `observationCount` by its position in `FinalDetermination` is updated.
- **Switching to a basket.** The app shares one final determination between the two underliers. With a cliquet chosen, switching to a basket resets it to final-date, as it resets lookback to a given level.
- **Calculation.** `cliquetBreakdown(product, observedLevels)` returns the periods, the cliquet return, and the initial and cliquet levels that `paymentBreakdown` reads, as `basketBreakdown` does for a basket.
- **Validation.** `productIssues` checks the periods against the term, since `finalIssues` does not receive it, and makes the refusals above.

### Wording

Text that tests for averaging treats every other kind as final-date, so it would be wrong for a cliquet without failing. The rule for all of it: never say that the underlier rose or fell by the cliquet return.

| File | What it must do for a cliquet |
| --- | --- |
| `src/content/formula.ts` | State the periodic return, the cap and the sum. `paymentInWords` speaks of each 1% of the cliquet return, not of the underlier. |
| `src/content/summary.ts` | State the resets and the periodic cap. |
| `src/content/outcome.ts` | Say what the periodic returns sum to. In the third synthetic row the outcome is a cliquet return of −30%, not an underlier that fell 30%. |
| `src/content/calculation.ts` | List the periods. Work out the final level once, from `cliquetBreakdown` for a cliquet, rather than at each step that reads it. |
| `src/content/chart-labels.ts` | Say "Each 1% of cliquet return", not "Each 1% rise" or "A fall of". Leave out the lowest-payment label: it reads the payment at a fall to zero, which would say 100 for a note with a 10% buffer and 100% downside participation, and a sum of −130% pays 0. |
| `src/content/path.ts` | Word the first stage, a payment that moves 1:1, as 1:1 with the cliquet return. |
| `src/content/names.ts` | Offer only names that do not depend on the underlier's return over the term. "Principal-protected note" stays; names for buffered or leveraged point-to-point notes do not. The Swiss category does not change. |
| `src/App.vue` | Build and restore `resets` and `periodicCap`, with an issue field for each. Give one level input per period, and keep the inputs as they are while the term does not hold a whole number of periods. In the chart description, the axis title and the scenario's bubble, speak of the cliquet return, and do not show the cliquet level as a level of the underlier. |

### The fixed payment

The 9.00% of the Credit Suisse note is a separate concept: an amount paid at maturity whatever the underlier does. It is not part of a cliquet, and no existing term expresses it:

- A fixed coupon matches the total only. A 13-month term allows only a monthly schedule, so most of the 9.00% would be paid before maturity.
- A minimum return is a floor, and a digital return is a conditional floor. Neither is added to the rest of the payoff.

It has since been added as a term of its own, `fixedPayment` ([fixed-payment.md](fixed-payment.md)), and can be combined with a cliquet.

**Proposed: leave it out of this change.** The Barclays note does not need it, and the Credit Suisse scenarios can be tested without it by taking 90 off each payment. If it is added later, it must be added after the −100% floor, or a holder who loses everything else would not receive it.

### Alternatives considered

- **State the cliquet return directly as a scenario input.** This is the smallest change, but it hides the resets and the cap, which are what the concept teaches.
- **A payoff feature instead of a determination.** The resets decide what return the payoff reads, and the buffer and leverage then apply to that return. That is the line [underlier-model.md](underlier-model.md) draws between the two.
- **A `return` field on the determination, beside `initial` and `final`.** It is arguably clearer, since a cliquet reads every level and not only the last. But `final` would then hold a value the cliquet ignores, and combinations of the two would need rules of their own.

## Examples

### Synthetic

Principal 1,000, an initial level of 100, a 12-month term with quarterly resets, a 5% periodic cap, a 10% buffer, and 100% participation both ways. The last column is the same note measured point-to-point.

| Observed levels | Periodic returns | Cliquet return | Cliquet pays | Point-to-point pays |
| --- | --- | ---: | ---: | ---: |
| 104, 108.16, 112.4864, 116.985856 | +4% four times | 16% | 1,160.00 | 1,169.86 |
| 130, 130, 130, 130 | +30%, then 0% | 5% | 1,050.00 | 1,300.00 |
| 120, 96, 115.2, 92.16 | +20%, −20%, +20%, −20% | −30% | 800.00 | 1,000.00 |
| 90, 81, 72.9, 65.61 | −10% four times | −40% | 700.00 | 756.10 |

In the third row the underlier ends down 7.84%, inside the buffer, and the cliquet still loses 20% of principal.

### From the Barclays filing

The filing's four examples, per 1,000, recalculated from its 20 quarterly returns. Payments leave out the final interest payment.

| Example | Index over the term | Sum without the cap | Cliquet return | Paid at maturity |
| --- | ---: | ---: | ---: | ---: |
| 1 | +25.36% | 27.50% | −10.00% | 1,000 |
| 2 | +9.84% | 10.00% | 10.00% | 1,100 |
| 3 | +251.55% | 129.90% | 85.00% | 1,850 |
| 4 | −30.13% | −35.00% | −35.00% | 1,000 |

The index column compounds the filing's quarterly returns; the filing does not state it. Example 3 includes a quarterly return of exactly 4.25%, the cap itself.

The quarterly index returns before the cap, in percent, for the tests:

1. 8, 0, 8, −7, 8, −7, 8, −7, 8, 0, 8, −3.5, 8, −7, 8, −7, 8, −7, 8, −7
2. 4, 1, −5, 2, −3, 3, 2, −1, 2, 1, −2, 1, 4, −3, 1, 2, −2, 2, 2, −1
3. 5, 6, 8, 7, 6.6, 4.5, 5, 8, 8, 6.5, 9, 6, 5.5, 7.5, 4.25, 7, 6.8, 5.75, 6, 7.5
4. −3.22, −2.47, −1.27, −1.41, −2.74, −2.82, −2.9, −2.97, −3.94, −2.17, −2.64, −1.89, −1.92, 3.67, 4.1, 1.82, −5.71, −2, −3.17, −1.35

### From the Credit Suisse filing

The filing's four scenarios, per 1,000, recalculated from its monthly returns. It rounds the index return to two decimals before paying, which explains the few cents in scenarios 3 and 4.

| Scenario | Cliquet return | Index return | Filing pays | Unrounded | Unrounded, without the 9.00% |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 12.98% | 12.98% | 1,219.80 | 1,219.80 | 1,129.80 |
| 2 | −0.92% | 0.00% | 1,090.00 | 1,090.00 | 1,000.00 |
| 3 | −15.70% | −6.33% | 1,026.70 | 1,026.67 | 936.67 |
| 4 | −36.25% | −29.17% | 798.30 | 798.34 | 708.34 |

Only one monthly return in the four scenarios reaches the cap: 6.00% in month 2 of scenario 1. The Barclays examples 1 and 3 test the cap properly.

The monthly returns before the cap, in percent, for the tests:

1. 3, 6, 1, −1, −1, 0.5, 0.75, 3, 2.78, −1.5, 1.5, 0.8, 0
2. 3, −6, 1, −1, −1, −0.5, 0.75, 3, 2.78, −1.5, −1.5, 0.8, −0.75
3. −3, −6, 1, −1, −1, −0.5, 0.75, −1.9, −1.1, −1.5, −1.5, 0.8, −0.75
4. −3, −6, 1, −2.1, −2.75, −3.7, 0.5, −4.1, −4.25, −3.8, −4.4, 0.1, −3.75

## Assumptions

- Each reference date has a level. Business-day adjustment and market disruption are not modelled.
- Levels and amounts in the synthetic example are invented. A payment is a contractual amount under stated assumptions, not a valuation, and depends on the issuer's ability to pay.

## Decisions

All five were agreed as proposed.

1. **Are the sources enough?** *Proposed: yes, for the rule above.* Two issuers use the same one: returns that reset, a cap on each, no periodic floor, and a sum. Both notes are old, and neither shows a periodic floor, a cap on the sum, or returns that compound, so none of these is proposed.
2. **Where it sits.** *Proposed: a kind of `FinalDetermination`*, with final-date and averaging in a narrower type that baskets keep, as above.
3. **The fixed payment.** *Proposed: leave it out*, and propose it separately if it is wanted. The Barclays sample does not need it.
4. **The chart.** The payment is still one line if the horizontal axis is the cliquet return. *Proposed:*
   - **Axis.** It is labelled "Cliquet return" and keeps the fixed range of −100% to +100%.
   - **The line's right end.** It stops at the highest possible return, the number of periods × the cap, or at +100% if that is lower. The Barclays-shaped sample stops at +85%. Twenty-four periods at 5% could reach 120%, past the edge.
   - **The scenario's point.** It has no handle, since many paths give the same sum; levels are edited in the calculation. A return beyond an edge puts the point at that edge, at the height of its own payment, with its return stated: "−130%, off the chart". The vertical axis is fitted to include that payment. There it can sit off the line, because the payment at −130% can differ from the payment at −100%.
   - **The 1:1 line.** It is not drawn, nor is its entry in the key. It would mean 1:1 with the cliquet return, and a reader would take it for the underlier. The shading of a selected feature fills the gap to that line, so it is not drawn either. The calculation path is the exception: it still opens with a payment that moves 1:1, worded as 1:1 with the cliquet return.
   - **The slope handle.** It stays below half the highest possible return, as it stays below half a cap today, so it is always on the line.
   - **The previous product's line.** The faint line from before an edit is not drawn when only one of the two products is a cliquet, since their axes measure different things.
5. **The name.** *Proposed: "Cliquet"*, with "sum of capped periodic returns" as its description. Credit Suisse uses the word in its title. Barclays uses it only in the document header, and calls the product capped quarterly performance.

## As built

- **One calculation step.** The calculation has one step, "Cliquet return", which adds up the counted returns. Each period's level, return and counted return is in the table of observed levels above it, so 20 periods do not become 20 steps.
- **Shared wording.** The texts for participation and the buffer are shared with every other payoff. `src/content/cliquet.ts` puts them in terms of a positive or negative return, and a test checks that no text for a cliquet says rise or fall.
- **The chart has no geometry tests.** The line's end, the slope handle's limit and the point at the edge are worked out in `src/App.vue`, which has no component tests. They were checked in the browser, including a sum below −100%.
- **Tests.** Both filings' examples, the synthetic table, the edge cases, the period limits and each refusal are in `src/domain/cliquet.test.ts`; the wording is in `src/content/cliquet.test.ts`; the limits and the refusal on a basket or a rate are also in the schema's boundary table.

## Still to check

The filings were read as extracted text. Someone should check the Barclays formulas that are images, the Local Cap and the reset rule against the filing itself, and the periodic returns listed above against both filings. The returns agree with the tables, which does not prove that they were copied correctly.
