# Digital return

Built, as proposed below except for the departures listed under *As built*. It was the one feature missing to reproduce two public worst-of notes (Citigroup and BMO), which are now samples ([sample-products.md](sample-products.md)). The work is recorded in section 37 of [PLAN.md](../PLAN.md); the reader-facing explanation is the [Digital return chapter](book/14-digital-return.md).

## Domain meaning

A digital return is a fixed return on principal, paid only if the underlier ends at or above a level, its digital barrier. It is called digital because the condition is on or off: one cent below the barrier and nothing of it is paid. Public notes pay principal plus *the greater of* the digital return and whatever else the payoff would pay, so it acts as a floor that applies only while its barrier holds. Below the barrier the payoff applies as if there were no digital return.

That makes it a conditional cousin of the deposit's minimum return ([deposit.md](deposit.md)), which is also a "greater of" floor but applies whatever the underlier does.

### How it differs from absolute return

Both pay something at final levels between a barrier and the initial level, so they can look alike, but they are different shapes ([absolute-return.md](absolute-return.md)).

| | Absolute return | Digital return |
| --- | --- | --- |
| Amount | Proportional: rate × the size of the fall | Fixed: the same at every level |
| Range | Falls only, from the initial level down to the buffer or barrier | Everything at or above its barrier, rises included |
| Belongs to | Downside participation, which must have a buffer or barrier | Nothing else: it has its own barrier, at any level |

A 5% fall pays a 5% gain under 100% absolute return and the whole digital return under a digital return of 8.08%; a 29% fall pays 29% against the same 8.08%. No absolute return rate reproduces the digital shape, since the rate makes the gain grow with the fall, and absolute return never pays on a rise. A digital return is also not downside participation with a barrier: that barrier only decides whether the fall is borne, and pays nothing above it.

The Jump note is the nearest relative: it pays a fixed amount, but only at or above the initial level. That is a digital return with its barrier at 100%.

## Sources

1. **Citigroup, Enhanced Barrier Digital Plus Securities on the worst performing of three indices**, preliminary pricing supplement dated 4 November 2022 ([SEC 424B2](https://www.sec.gov/Archives/edgar/data/200245/000095010322019230/dp183917_424b2us2209155.htm)). Pricing 28 November 2022, valuation 28 November 2025 (36 months). Payment at maturity, verbatim:
   - "If the final underlying value of the worst performing underlying is greater than or equal to its final barrier value: $1,000 + the greater of (i) the digital return amount and (ii) $1,000 × the underlying return of the worst performing underlying"
   - "If the final underlying value of the worst performing underlying is less than its final barrier value: $1,000 + ($1,000 × the underlying return of the worst performing underlying)"
   - Digital return amount $260.00 (26.00%); final barrier value 70.00% of each underlying's initial value; worst performing underlying is "the underlying with the lowest underlying return". No coupon, no call, no cap.
   - The filing's examples: worst +5% pays $1,260, +50% pays $1,500, −10% pays $1,260, −70% pays $300.
2. **JPMorgan digital barrier note with a buffer** ([SEC 424B2](https://www.sec.gov/Archives/edgar/data/19617/000121390025119557/ea0268903-01_424b2.htm)), recorded in [barrier.md](barrier.md). Digital barrier 85%, 20% buffer on the downside, worst of two indices: a 10% fall pays $1,087.00, 84.99 pays $1,000.00 and 70.00 pays $900.00. The digital barrier and the buffer are at different levels, so the digital return owns its barrier. What a rise pays is to re-read.
3. **Morgan Stanley Jump Securities**, recorded in [absolute-return.md](absolute-return.md) (open question 5) and [feature-map.md](feature-map.md) as a "fixed upside payment": the greater of the rise and a fixed return when the final level is at or above the initial level. Read as a digital return with its barrier at 100%. *Re-read on 2 December 2026* ([Dual Directional Buffered Jump Securities, No. 19,075](https://www.morganstanley.com/structuredinvestments/docs/prospectus/prelim/ProspectusRed61781LYB0.pdf)): the upside payment is $530 to $550, a 20% buffer, absolute return at 100% within it and one for one past it. The model expresses the whole note, and its title is now a marketing name ([marketing-names.md](marketing-names.md)).
4. **Bank of Montreal, Digital Return Barrier Notes due 6 April 2027** (CUSIP 06376K3V8), on the S&P 500 and the Dow Jones Industrial Average ([SEC 424B2](https://www.sec.gov/Archives/edgar/data/927971/000183988226013810/bmo5560_424b2-08699.htm)). Pricing 3 March 2026, valuation 1 April 2027 (about 13 months), maturity 6 April 2027. Read through a summarising fetch tool on 24 October 2026, not as extracted text, so the wording below is the summary's and the figures need a second look in the filing before the sample is built. It pays on the "Least Performing Reference Asset" (the lower percentage change), observed on the valuation date only, with no coupon, call or periodic observation:
   - at or above the digital barrier level: "$1,000 + ($1,000 x Digital Return)", a digital return of 8.08%, so $1,080.80;
   - below the barrier level: "$1,000 + ($1,000 x Percentage Change of the Least Performing Reference Asset)", losing 1% for each 1% of fall, with no buffer.
   - The digital barrier level and the barrier level are both 71% of each initial level (S&P 500 initial 6,816.63, Dow Jones initial 48,501.27). No participation rate, cap or buffer is stated; the digital return is the most the note pays.
   - The filing's examples, on an initial level of 100: 90 pays $1,080.80, 140 pays $1,080.80, 71 pays $1,080.80, 70.99 pays $709.90, 40 pays $400 and 0 pays $0.
   - **This pays the digital return and nothing more on a rise**, where the Citigroup note pays the greater of it and the worst return. Both fit the floor model: leave upside participation off for this note, and a rise leaves the payoff at principal, which the digital floor lifts.
5. **BofA Finance, Digital Return Plus Notes on the S&P 500 Futures Excess Return Index, due 2031** ([SEC 424B2](https://www.sec.gov/Archives/edgar/data/70858/000191870426007286/form424b2.htm)), the final pricing supplement, CUSIP 09711NEE6. Priced 12 March 2026, about five years. If the ending value is at or above 60% of the starting value, the payment is "the greater of" $1,000 + ($1,000 × 150% × the underlying return) and a $1,300 digital payment; below 60% it is 1:1 downside, with up to 100% at risk. **Its illustrative table disagrees with its formula:** it shows $1,750 at a return of +60%, $1,600 at +50%, $1,450 at +40% and $1,300 at +30%, where the formula gives $1,900, $1,750, $1,600 and $1,450.
   - **Settled on 18 November 2026: the formula holds, and the final table is an editing error.** The formula images in the final filing were viewed directly and read "the greater of: (i) $1,000.00 + ($1,000.00 × Upside Participation Rate × Underlying Return) and (ii) The Digital Payment". The [preliminary pricing supplement](https://www.sec.gov/Archives/edgar/data/1682472/000191870426006552/form424b2.htm) of 6 March 2026 and the [amended preliminary supplement](https://www.sec.gov/Archives/edgar/data/1682472/000191870426006570/form424b2.htm) of 9 March 2026, for the same CUSIP and the same terms, print a table that follows that formula exactly: $1,900 at +60%, $1,750 at +50%, $1,600 at +40% and $1,450 at +30% (blank in the first, filled in the amendment). The final table's amounts above +20% are the preliminary ones moved down one row, with the returns on the notes moved with them. No wording such as "beyond" or "in excess of" appears in any of the three. Two other notes in the same series follow the greater-of form in their tables: the [2025 note on gold and silver funds](https://www.sec.gov/Archives/edgar/data/70858/000191870425017672/form424b2.htm) (138.175%, $1,950, which pays $2,036.3125 at +75%) and the [2024 note on the same index](https://www.sec.gov/Archives/edgar/data/1682472/000148105724006366/form424b2.htm) (100%, $1,670, where the two forms cannot be told apart). The product supplement, EQUITY-1 of 8 December 2025, was not read.
   - **The reference reproduces the preliminary table** as 150% upside participation, 100% downside participation and a 30% digital return with its barrier at 60%, observed on the final date: 1,900 at 160, 1,450 at 130, 1,300 from 60 to 120, 599.90 at 59.99 and 0 at 0. This is the Citigroup shape with leverage, and the sample Leveraged barrier digital note.
6. **BofA Finance, Digital Return Plus Notes on the least performing of the SPDR Gold Shares and the iShares Silver Trust, due 2031** ([SEC 424B2](https://www.sec.gov/Archives/edgar/data/1682472/000191870426018506/form424b2.htm)). Priced 26 June 2026, about five years. A digital payment of $1,965 (96.5%) if the least performing is at or above its starting value; plus, if it is at or above 196.5% of its starting value, 150% of its rise beyond that; $1,000 from 80% to 100%; 1:1 downside below 80%. The digital payment with its barrier at 100%, and the downside barrier at 80%, are modelled. **Participation that starts at a level above the initial level was not**, and is now ([participation-above-digital.md](participation-above-digital.md)). Its formulas are images that could not be read, but its conditions, cover wording and table agree, and on 20 November 2026 it became a sample, Worst-of fund digital note with leverage above the digital return.
7. **The Bank of Nova Scotia, Autocallable Digital Buffer Notes on an equally weighted basket of four stocks, due 2028** ([SEC 424B3](https://www.sec.gov/Archives/edgar/data/9631/000183988226019286/bns_424b3-12372.htm)), an amended preliminary pricing supplement dated 6 April 2026. One review date, about a year after the strike date, calls the notes at 100% of the initial basket value and pays principal plus a 23.72% call premium. Otherwise the final basket value is the average of five dates. At or above the initial value the payment is "the greater of" a 47.44% digital return and 150% of the basket return; from 85% to 100% it is principal; below 85% it is a 15% buffer at a rate of 1 ÷ 0.85. **It settles the averaging assumption:** its digital barrier reads the averaged final basket value against the initial one, as the model does. It also shows the digital return beside a buffer, a basket, an autocall and 150% participation.

## Proposed model

A payoff feature beside the participations, which owns its barrier:

```json
"payoff": {
  "participations": [
    { "direction": "downside", "rate": 1 },
    { "direction": "upside", "rate": 1 }
  ],
  "digitalReturn": { "amount": 0.26, "barrier": { "level": 0.7, "observation": "final" } }
}
```

- **`amount`**: the return on principal it pays, greater than zero, named as the call amount is.
- **`barrier`**: a new type, `DigitalBarrier`. Its level is a share of the determined initial level, greater than 0% and **at most 100%**, so a Jump-style barrier at the initial level can be written. It is **met at or above** its level ("greater than or equal to"), the same edge as the downside barrier, which is reached only strictly below.
- **Payment**: applied where the floors are, after participation and any cap. While the barrier is met, the payment is at least principal × (1 + amount). Otherwise the digital return does nothing. The protection floor still applies as well.

**The Citi note needs no downside barrier.** Plain 1:1 downside and upside participation give principal × (1 + worst return). The digital floor raises everything at or above 70% to at least $1,260, which is the filing's formula word for word. Putting a 70% downside barrier on the downside as well pays the same, but states one level twice. The sample should use the shape that reads like the filing.

## Worked example

Synthetic: principal 1,000; a worst-of basket of Index A, Index B and Index C; 1:1 upside and downside participation; a 26% digital return with its barrier at 70%.

| Worst asset's return | Digital barrier | Without the digital return | Payment |
| --- | --- | --- | --- |
| +50% | met | 1,500 | 1,500 |
| +26% | met | 1,260 | 1,260 |
| +5% | met | 1,050 | 1,260 |
| 0% | met | 1,000 | 1,260 |
| −10% | met | 900 | 1,260 |
| −30% (at barrier) | met | 700 | 1,260 |
| −30.01% | not met | 699.90 | 699.90 |
| −70% | not met | 300 | 300 |

The +5%, +50%, −10% and −70% rows agree with the filing's examples.

A second synthetic example follows the BMO note: principal 1,000; a worst-of basket of Index A and Index B; downside participation 1:1 and **no upside participation**; an 8.08% digital return with its barrier at 71%.

| Worst asset's return | Digital barrier | Without the digital return | Payment |
| --- | --- | --- | --- |
| +40% | met | 1,000 | 1,080.80 |
| −10% | met | 900 | 1,080.80 |
| −29% (at barrier) | met | 710 | 1,080.80 |
| −29.01% | not met | 709.90 | 709.90 |
| −60% | not met | 400 | 400 |
| −100% | not met | 0 | 0 |

These agree with the filing's examples, as summarised. The edge sits at the level, not the return: the payment compares the final level with 71% of the initial level, as the buffer and barrier do, so that a rounding error in 1 − 0.29 cannot put a final level of exactly 71 on the wrong side.

## Decisions to confirm before building

1. **A feature of its own, not a minimum return with a condition.** `minimumReturn` is a number on deposits only, and giving it a barrier would change its shape and its rules. The two stay separate. Whether they merge later is open.
2. **The digital return owns its barrier.** The JPMorgan note puts its digital barrier at 85% and its buffer at 20%, so the barrier belongs to the digital return. Nothing ties it to a downside barrier. This is the "one barrier, several features" question in [barrier.md](barrier.md) (open question 3), left as it stands.
3. **Final-date observation only** at first, as the sources state. Daily close is unavailable, with a reason.
4. **Combinations.** Allowed: any participation, a buffer, a downside barrier, principal protection, a worst-of, best-of, weighted or rank-weighted basket, averaging (the barrier reads the averaged final level, stated as an assumption), and lookback. With an autocall or a coupon it applies to the maturity payoff as every payoff feature does, stated in the interface since no source combines them. Not allowed: barrier absolute return (which replaces participation), a minimum return, a deposit wrapper (no source), and an upside barrier (no source; stated if allowed later).
5. **With a cap**, the amount must be below the cap, as for the minimum return, since otherwise upside participation could never pay more.
6. **Worst-of.** On the final date the basket level at or above 70% is the same test as every asset at or above 70% of its own initial level, which the summary states as it does for a worst-of downside barrier.

## Interface and content

- **Outline**: a Digital return row under Payoff with the amount, then its barrier (level and observation). The Add feature menu's Digital entry becomes available.
- **Summary, payment rule, calculation, outcome**: for example "pays at least 26% if the worst asset ends at or above 70% of its initial level". The calculation gets a step `Digital barrier 70 · final 90 is at or above it, so the payment is at least 1,260`, muted when the barrier is not met.
- **Chart**: the payoff jumps at the digital barrier: a filled mark at the barrier on the digital side and an open one below, drawn as two pieces as the barrier jump is. A flat stretch from the barrier up to the level where participation passes the digital return, labelled. The feature needs its own colour, checked against the palette.
- **Scenarios**: rows at the barrier and just below it, using the existing past-barrier mark.
- **Schema and examples**: JSDoc on the new types, `npm run schema`, a schema example, and the boundary-case table extended for the amount and the barrier level. Add the rules only the validator checks to the list in `scripts/product-schema.ts`.
- **Samples**: "Worst-of barrier digital note", modelled on the Citi note with synthetic indices, and a second modelled on the BMO note (no upside participation, 8.08% at 71%, 13 months), whose menu name is still to settle and must be generic. Then remove both from the products not used in [sample-products.md](sample-products.md).
- **Book**: a chapter or a section, probably in chapter 12 (Barrier) or a new chapter beside it, with a chart from `scripts/book-charts.ts`, plus updates to the combining-features, JSON and boundaries chapters and the outline.
- **Names**: Citi's "Barrier Digital Plus" is a product name, not a generic one. A generic name ("digital note", "digital barrier note") needs a public generic source before a chip is shown.

## As built

Every step is done: the domain, the schema, the content, the interface, two samples and the book. The model, the worked examples (each row is a domain test) and the decisions above stand, with these details:

- **Decisions 1 to 5 followed as proposed.** The sixth was settled by the tests: a worst-of basket reads the basket level, which is the worst asset.
- **Absolute return on a fall is allowed beside it**, which the decisions did not list. The floor is a greater-of, so where the digital barrier is met the payment is the greater of the digital floor and what absolute return pays; the combination is stated in the book.
- **Two concepts, not one.** The digital return and its barrier are `digital-return` and `digital-barrier`, the barrier nested under the return as the coupon barrier is under the coupon, so each highlights its own rows, JSON lines and chart handle. The summary clause is one phrase for both.
- **The key is `digitalReturn`**, on the payoff beside `participations`, with `amount` and `barrier: { level, observation }`. The observation is the literal `"final"`; the schema rejects a daily one, and `validateProduct` does not check it because the type forbids it.
- **The payment breakdown** gains `digitalReturn`: the barrier as an underlier level (rounded as every barrier is, so a level exactly at it is met), whether it is met, and the floor. The payment floor is the larger of it, while met, and the protection floor.
- **The calculation** has one *Digital return* step between the participation and the protection floor, which now states only the protection's own floor. It is muted below the barrier and where participation already pays more.
- **The scenarios** add a row at the barrier (marked at barrier) and one a percent of the initial level below it (marked below barrier). They reuse the markers of the other barriers.
- **The chart** draws the line in its own colour where the digital floor sets the payment, with a jump at the barrier, and two handles: the amount, on the flat stretch of the floor, and the barrier, at the top of the jump. The two colours are chosen against the chart palette. The amount handle moves in whole percents, so a term such as 8.08% is typed.
- **Names.** A note with a digital return gets no Tracker, Outperformance or Participation note chip, and the other maturity names say they do not cover it. No generic public name for a digital return was found, so it has no chip of its own ([marketing-names.md](marketing-names.md)).
- **Menu.** The Add feature menu's Digital entry is available. It is blocked beside an upside barrier, absolute return in both directions and on a deposit, with the reason; a minimum return exists on deposits only, so it never meets it.
- **Samples.** Worst-of barrier digital note (Citigroup) and Worst-of fixed-return barrier note (BMO), both re-read as extracted text on 24 October 2026. The JPMorgan note has not been re-read, so open question 1 stays open. The Jump note was re-read on 2 December 2026, which settles open question 2.
- **More sources.** Three BofA and Bank of Nova Scotia notes were read afterwards (sources 5 to 7). One is a sample: Autocallable basket note with a buffer and a digital return. The first BofA note's contradiction is settled in favour of its formula (source 5), and it is now a sample: Leveraged barrier digital note. The metals note became a sample later, Worst-of fund digital note with leverage above the digital return (source 6).
- **Not checked:** the chart at phone width and keyboard use of the handles with a screen reader.

## Proposal: a digital barrier observed on every close

Proposed, answered by the owner and built on 12 December 2026; see Decisions and As built below. It answers open question 3, from the search in [digital-daily-source-search.md](digital-daily-source-search.md), and adds observation on every close to the digital barrier, and to the downside barrier on a worst-of basket.

### Domain meaning

The digital barrier is the same concept, read over the whole term instead of on the final date. A digital return observed on every close is paid only if no closing level from pricing to the final date falls below the digital barrier. One close below it loses the digital return for good, even if the underlier recovers, just as a downside barrier observed on every close stays reached ([daily-observation.md](daily-observation.md)). Below the barrier, the rest of the payoff applies as if the digital return were absent, as it does on the final date.

### Source

JPMorgan Chase Financial Company LLC, Digital Barrier Notes Linked to the Least Performing of the S&P 500 Index, the Russell 2000 Index and the EURO STOXX 50 Index due July 21, 2026, final pricing supplement dated 16 April 2025 ([SEC 424B2](https://www.sec.gov/Archives/edgar/data/19617/000121390025033399/ea0238775-01_424b2.htm)). Re-read on 12 December 2026 through a summarising fetch tool; its table is text, and every row below was read. Pricing 16 April 2025, observation date 16 July 2026 (15 months), maturity 21 July 2026. No coupon, no call, no interest; "your maximum gain on the notes is limited to the Contingent Digital Return".

- **Digital Barrier Event:** "the closing level of any Index is less than its Digital Barrier" on any day of the Monitoring Period. The Digital Barrier is 70% of each index's initial value.
- **Trigger Event:** "the closing level of any Index is less than its Trigger Value" on any day of the Monitoring Period. The Trigger Value is 60%.
- **Monitoring Period:** "from but excluding the Pricing Date to and including the Observation Date".
- **Payment per $1,000:** with no Digital Barrier Event, $1,000 + $1,000 × 16.25%, whatever the final values. With a Digital Barrier Event but no Trigger Event, $1,000. With a Trigger Event, $1,000 if every index ends at or above its initial value, and otherwise $1,000 + $1,000 × the Least Performing Index Return.

Corroborating: the same issuer's 2023 note, with a 9.00% digital return and the same wording ([SEC 424B2](https://www.sec.gov/Archives/edgar/data/19617/000121390023084070/ea165053_424b2.htm)), and an HSBC preliminary note of 2019 with one 70% barrier serving both ([SEC FWP](https://www.sec.gov/Archives/edgar/data/83246/000114420419000188/tv510130_fwp.pdf)).

### In the reference's terms

| Term | Note | Reference |
| :--- | :--- | :--- |
| Contingent Digital Return 16.25%, Digital Barrier 70% on every close | a digital return | `digitalReturn: { amount: 0.1625, barrier: { level: 0.7, observation: "daily-close" } }` *(new)* |
| Trigger Value 60% on every close, then a 1-to-1 loss | downside participation with a barrier | `{ direction: "downside", rate: 1, barrier: { level: 0.6, observation: "daily-close" } }` *(new on a worst-of basket)* |
| Least performing of three indices | a worst-of basket | as today |
| No gain beyond the digital return | no upside participation | as today |

Both barriers read one scenario number, the lowest close, so the scenario stays one extra input as it is for the other daily barriers.

### Proposed rules

1. **Met at or above.** A digital barrier observed on every close is met while the lowest close is at or above it, and missed on a close strictly below it, as the filing's "less than" says and as the digital barrier is met on the final date today. The barrier level is rounded as every barrier is, so a close entered at 70 meets a 70% barrier.
2. **Baskets.** A basket's lowest close is the basket's own lowest level over the term, on the scale of its starting level of 100.
   - *Worst-of:* 100 × (1 + the lowest return any index reached on any close). Whether any index closed below its barrier is the same test as whether that level is below the barrier, because the lowest of each index's own lowest close is the basket's lowest close.
   - *Weighted:* the lowest of the basket's weighted closing levels. A second JPMorgan note observes its barrier this way: an equally weighted basket of 12 stocks has a Knock-Out Event "if, on any day during the Monitoring Period, the Basket Closing Level is less than the Starting Basket Level by more than the Knock-Out Buffer Amount" of 25.57%, the Basket Closing Level on any trading day being "100 × [1 + sum of (Share Return of each Reference Stock × 1⁄12)]" (Capped Daily Observation Knock-Out Notes Linked to a Basket of 12 Reference Stocks due April 18, 2012, term sheet dated 29 March 2011, [SEC FWP](https://www.sec.gov/Archives/edgar/data/19617/000089109211002007/e42858fwp.pdf)). Its table is a test: with a 0% contingent minimum return and a 20% maximum return, an ending basket level of 95 returns 0% without a knock-out and −5% with one, 74.43 returns 0% or −25.57%, and 74.42 can only follow a knock-out.
   - *Best-of:* not covered. No source was read, and a basket's lowest level is not the lowest of the best asset's closes.
   - The highest close is not extended to a basket. A worst-of basket's highest level is not the lowest of the indices' highest closes, and no source observes a basket's upside on every close.
3. **Which barriers.** On a single underlier with a given initial level, the digital barrier may be observed on every close. On a worst-of or a weighted basket, the downside barrier and the digital barrier may be. The upside barrier and both barriers of barrier absolute return stay single-underlier only, and best-of baskets, rank-weighted baskets and lookback take no daily barrier.
4. **Not with a call or a coupon.** A daily digital barrier is refused beside an autocall, an issuer call, a holder put or a coupon, as the other daily barriers are, with the same reasons. *Since 31 December 2026* a daily downside barrier is allowed beside an autocall and a contingent coupon ([daily-observation.md](daily-observation.md)). A daily digital barrier stays refused, because no note read has one there.
5. **Not with upside participation measured from the digital return.** That term pays `a + rate × (R − a)` once the return `R` passes the digital return `a`, without testing the barrier ([participation-above-digital.md](participation-above-digital.md)). On the final date this is safe: the digital barrier is at most 100%, so it is always met at the threshold of 100% + `a`. Observed on every close, the barrier can be breached and the underlier recover above the threshold, and the formula would pay the digital return the breach forfeited. No source shows a daily digital barrier with participation above the digital return, so the two are refused together: "Upside participation measured from the digital return needs a digital barrier observed on the final date." Upside participation measured from the initial level stays allowed: after a breach the greater-of floor is gone and the participation pays on its own, which is defined.
6. **The rest is unchanged.** With a cap, the amount stays below it; the combinations of decision 4 above stand for a final-date digital barrier.

### Worked example (the filing's table)

Initial level 100, principal 1,000, digital return 16.25% with its barrier at 70% on every close, downside participation at 100% with its barrier at 60% on every close. Each row would be a domain test.

| Final level | Lowest close | Payment |
| :--- | :--- | :--- |
| 180, 116.25, 100, 95, 70 | at or above 70 (70 at the final level of 70) | 1,162.50 |
| 180, 100, 69.99, 60 | from 60 to 69.99 | 1,000.00 |
| 180, 100 | below 60 | 1,000.00 |
| 95, 70, 69.99, 59.99, 40, 0 | below 60 (at most the final level) | 950.00, 700.00, 699.90, 599.90, 400.00, 0.00 |

The filing marks the impossible cells N/A: no Digital Barrier Event below a final value of 70, and no Trigger Event avoided below 60. The reference reaches the same result, since the lowest close can be no higher than the final level.

### What changes in the schema

- **`DigitalBarrier.observation`** changes from the constant `"final"` to `BarrierObservation`, `"final"` or `"daily-close"`, as every other barrier has. Its JSDoc and the digital return's description say that observed daily it reads the lowest close.
- **One example:** a worst-of note with both barriers observed on every close, from this note, in `scripts/product-examples.ts`.
- **Validator-only rules** in `scripts/product-schema.ts`: the rule on daily barriers would read "A downside or digital barrier observed daily needs a single underlier with a fixed initial level or a worst-of basket; an upside or upper barrier observed daily needs a single underlier", the rules refusing a daily barrier with a call or a coupon would name the digital barrier, and a new one would say that upside participation measured from the digital return needs a digital barrier observed on the final date (rule 5).
- **No new field.** The lowest close is a scenario input, which the product schema does not describe.

### Interface, sample and book

- **Interface.** An Observed choice, Final date or Every close, on the digital barrier row, as on the other barriers. The lowest close field shows for a daily digital barrier and on a worst-of basket, where it is the basket's lowest level. The payment rule, the calculation step and the outcome name the lowest close in place of the final level.
- **Sample.** Worst-of daily digital barrier note, in the group of the other digital samples: 15 months, three synthetic indices, a 16.25% digital return with its barrier at 70% on every close, downside participation at 100% with its barrier at 60% on every close, and no upside. No issuer title is added.
- **Book.** Chapter 14 gains a section on a digital barrier observed on every close, with this example; chapter 12 says a downside barrier may be observed on every close on a worst-of basket, and why not on the other baskets. The outline entries, [daily-observation.md](daily-observation.md) (open question 4, the basket part) and PLAN.md follow.

### Decisions

Answered by the owner on 12 December 2026.

1. **Source.** The 2025 JPMorgan note is the source and the sample. *Agreed.*
2. **Basket scope.** Daily observation of the downside barrier and the digital barrier on a worst-of **or a weighted** basket. *Agreed, widened from the proposal's worst-of only.* The weighted basket reads its basket closing level on every close, as the 2011 JPMorgan note does (rule 2), and that note becomes a second sample.
3. **One lowest close.** One input, the basket's lowest level. *Agreed.*
4. **The chart.** To be reviewed by the owner once built. The build draws the path for the scenario's lowest close, as the other daily barriers do.
5. **Order.** Left to the build: the single-underlier part and the basket extension in one change, since the sample needs both.
6. **Participation above the digital return after a breach.** *Not decided.* The build refuses the combination (rule 5), which can be lifted when a source shows what a breach leaves.

### As built

- **Domain.** `DigitalBarrier.observation` is `BarrierObservation`. A daily digital barrier is met while the lowest close is at or above its rounded level, and the payment breakdown reports the lowest close when it reads one. A downside or digital barrier observed daily is allowed on a single underlier with a given initial level and on a worst-of or weighted basket; the validator refuses it with lookback or a best-of basket, beside a call or a coupon, and, for the digital barrier, beside upside participation measured from the digital return. Both filings' tables are tests (`src/domain/daily-digital-barrier.test.ts`).
- **A fix found while building.** The calculation's downside barrier step and the outcome took a reported lowest close to mean a daily downside barrier. With a daily digital barrier beside a final-date downside barrier that was wrong, so they now read the downside barrier's own observation.
- **Content.** The summary says "on every close", the payment rule tests the lowest close, the words say "never closes below … whatever the final level", and the calculation step and the outcome name the lowest close. On a basket, the payment rule's test reads "Lowest basket close".
- **Chart.** As for the other daily barriers, the dashed path takes every daily barrier as reached: with both barriers daily it is the path below the trigger, and with only the digital barrier daily it is the path without the digital return, labelled so. The band between the two barriers is not drawn. The owner is to review the chart.
- **Interface.** The digital barrier's Observed choice offers Daily close, with the reason when it is unavailable, and the downside barrier's Daily close is available on a worst-of or weighted basket. The lowest close field shows for a daily digital barrier, and on a basket is a basket level, kept within the starting level and the basket's final level. Upside measured from the digital return says it is unavailable with a daily digital barrier.
- **Samples.** Worst-of daily digital barrier note, in Digital return notes, from the 2025 note; Capped basket note with a daily barrier, in Participation notes, from the 2011 note, with the preliminary maximum return taken at 20% and the contingent minimum return at 0%.
- **Schema.** Regenerated, with an example of each note and the validator-only rules updated.
- **Book.** Chapter 14 has a section on a digital barrier observed on every close with the 2025 note's table; chapter 12 explains a daily downside barrier on a worst-of or weighted basket with the 2011 note's table; chapter 16's list of combinations not made is updated. [daily-observation.md](daily-observation.md) open question 4 is settled for the lowest close on a basket.
- **Not checked:** the interface in a browser. Tests, a type check and a build were run.

### Not in scope

Intraday observation (decided 7 December 2026 not to model), a separate period start (the filing excludes the pricing date, which changes nothing, as [daily-observation.md](daily-observation.md) decision 6 says), a lowest close for lookback, and a highest close on a basket.

## Open questions

1. What does the JPMorgan note pay on a rise: the digital return only, or the greater of it and a participation? *Partly settled:* the BMO note pays the digital return only and the Citigroup note the greater of the two, and the model covers both. The JPMorgan note is still to re-read.
2. Does the Jump note have a downside buffer or absolute return, so that it can be a second sample? *Settled 2026-12-02:* both, a 20% buffer with absolute return at 100%, which the model expresses; it is the sample Dual directional buffered note with an upside payment.
3. Is there a public note with a digital return observed on every close, or with a cap? *Candidates found 27 November 2026, not yet agreed:* [digital-daily-source-search.md](digital-daily-source-search.md). *Proposed on 12 December 2026* above, under Proposal: a digital barrier observed on every close, with the owner's answers to its six decisions.
4. Should the minimum return become a digital return with no barrier (or a barrier at 0%), so the reference has one floor concept instead of two?
5. Should upside participation be allowed to start at a level above the initial level, so that a digital return followed by participation beyond a higher level (source 6) can be written? *Settled:* it is a term of upside participation, `measuredFrom`, with no level of its own, since the level was 100% plus the digital return in all four notes read ([participation-above-digital.md](participation-above-digital.md)).
6. Which does the first BofA note pay above a 20% rise, its formula or its illustrative table (source 5)? *Settled:* its formula. Both preliminary supplements print a table that follows it, and the final table is the same amounts moved down one row.
