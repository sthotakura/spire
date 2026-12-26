# Fixed payment

A proposal for one new payoff term: an amount paid once, at maturity, whatever the underlier does. **The owner agreed the decisions at the end on 25 December 2026. It is built, with a sample from each filing. The owner compared the terms of the two Credit Suisse samples with the filings, and approved the JPMorgan sample and its terms on 26 December 2026.**

It is the one term missing for a sample of the Credit Suisse Buffered Cliquets, which [cliquet.md](cliquet.md) left out.

## Established concepts

Two filings, both from Credit Suisse, read on 25 December 2026 through a text-extraction tool. The words in quotation marks are the filings'.

| | [Buffered Cliquets, 2008](https://www.sec.gov/Archives/edgar/data/1053092/000104746908009542/a2187588z424b2.htm) | [Buffered Securities due May 2023, K1971](https://www.sec.gov/Archives/edgar/data/1053092/000095010322006469/dp171088_424b2-k1971.htm) |
| --- | --- | --- |
| Underlier | S&P 500, by a cliquet of 13 monthly returns | S&P 500, point-to-point |
| Its name | "fixed payment percentage", 9.00% | "Fixed Payment", "$55.50 per $1,000 principal amount" |
| How it enters | "principal amount × (1 + index return + fixed payment percentage)" | Paid "on the Maturity Date", beside a redemption amount worked out without it |
| Rest of the payoff | 100% of a positive return; a 10% buffer, then 111.11% of the loss beyond it | No upside; a 20% buffer, then 100% of the loss beyond it |
| Interest | "We will not pay interest on the securities" | "THE SECURITIES DO NOT PAY INTEREST" |
| Most the holder can lose | "up to 91%" with the fixed payment counted | "up to $800 per $1,000" before the fixed payment |

- **No condition is attached to it.** Neither definition says "regardless of the underlier", but neither states a condition. Every example row in both filings pays it, down to an index return of −29.17% in the first and −100% in the second.
- **It is outside the loss.** In the 2008 filing the index return "in no event will be less than -100%", and the 9.00% is added after that, which is why the most the holder can lose is 91%. In the 2022 filing the two amounts are separate.
- **It is not interest.** Both filings say the notes pay none. The 2022 filing calls its tax treatment uncertain.

**One inconsistency.** The 2022 filing states $55.50 on its cover and in its key terms, and $54.50 in the assumptions and every row of its hypothetical table. The page does not explain it. This proposal uses the stated term, $55.50.

**A third filing, read after the build.** [JPMorgan Return Notes due May 2011](https://www.sec.gov/Archives/edgar/data/19617/000089109210001948/e38740_424b2.htm) pay "$1,000 x (1 + Underlying Return) – Deduction Amount + Additional Amount": 100% participation both ways on a strategy index, plus $5.86 and minus $5.50 per $1,000. The filing calls the $0.36 difference the "Net Additional Amount" and pays it at every level, down to an index of zero. The sample states that difference as a fixed payment of 0.036%. The Deduction Amount, an index fee, is not modelled on its own. A note whose deduction is larger than its addition would need a negative amount, which the term refuses. It also shows a fixed payment can stand for interest: the filing says the Additional Amount "is intended to approximate interest". Percentages of a fixed payment are shown to four decimal places because of it.

**Known limitation: early acceleration.** The same filing lets the issuer, "in our sole and absolute discretion", accelerate the payment if regulatory restrictions leave it unable to hedge the notes, and says the holder may take a loss. This is not modelled: the sample shows the note held to its scheduled maturity. An issuer call does not stand in for it, since that is a scheduled right with a stated amount. The amount paid on acceleration, and whether it includes the fixed payment, are set in product supplement no. 187-A-II, which has not been read. The owner decided on 26 December 2026 to record this as a limitation and not to extend the model.

## How it behaves

- **It lifts the whole payoff by the same amount.** Every payment at maturity is higher by it, so the line on the chart moves up and keeps its shape.
- **It moves the break-even point.** A buffered note can lose more than its buffer before it pays less than principal.
- **It is not protection.** It is an addition, not a floor. A holder who loses everything else receives it and nothing more.

## Why it is not already expressible

**The nearest term is a fixed coupon, and for some terms it is enough.** When the term is exactly one coupon period (1, 3, 6 or 12 months) the coupon is paid once, at maturity, after the zero floor. A 12-month note with a 5% annual coupon pays what the same note with a 5% fixed payment would. Neither source note is such a case: both run 13 months, which only a monthly coupon divides, so most of the amount would be paid before maturity.

The other terms are floors, and add nothing when the payoff is above them:

| Existing term | What it does instead |
| --- | --- |
| Minimum return | The least a deposit pays. |
| Digital return | The least a note pays when a level is met. |
| Principal protection | The least a note pays. |

## Proposal

One optional term on the payoff, a fraction of principal:

```json
"payoff": {
  "participations": [{ "direction": "downside", "rate": 1, "buffer": 0.2 }],
  "fixedPayment": 0.0555
}
```

```text
rest of the payoff = max(floor, payment before the floor)
payment            = rest of the payoff + principal × fixed payment
```

- **The order is the rule that matters.** The fixed payment is added after the floor of zero. Adding it before would take it away from a holder whose loss is more than 100%.
- **A flat amount, not a rate a year.** Both filings state it as a share of principal.
- **Validation.** A finite number above 0 (`@exclusiveMinimum 0`), with no upper limit, since no source sets one.
- **Breakdown.** `paymentBreakdown` gains `fixedPayment`, an amount, absent when the term is. `payment` includes it. `uncappedPayment`, `unflooredPayment`, `floor` and `floorApplies` keep their meaning and leave it out. The annualised return, the total paid, the payoff line and the axis fit read `payment`, so they need no change.

### Allowed and refused

Allowed beside it is what the two notes show: a note or certificate, bullet redemption in cash, participation in either direction or both, a buffer, and a cliquet.

| Part | Refused |
| --- | --- |
| Wrapper | Deposit |
| Underlier | Rate, which needs a tiered range return |
| Redemption | Autocall, issuer call, holder put, amortization, an adjustment factor other than 1. A call would need a rule for whether the fixed payment is paid with it. |
| Settlement | Delivery |
| Coupon | Any |
| Payoff | No participation at all; principal protection, barriers, a cap, absolute return in either form, digital return and upside measured from it, tiered range return, minimum return |

- **It needs a participation.** Without one the note pays the same amount at every level, which is fixed-rate debt, and neither filing shows it.
- **Principal protection shows why the rest wait for a source.** "90% protected" beside a 9% fixed payment could mean a least payment of 90% or of 99%. The same question applies to a cap. It is refused whenever it is stated, 0% included: several texts ask whether protection is present, and a note without it pays the same.
- **A cliquet allows more on its own.** Principal protection and a fixed coupon are allowed beside a cliquet, but not once it has a fixed payment, since the note that has both terms has neither of those.
- **Other underliers are allowed.** A basket, averaging and lookback are not refused, because the fixed payment reads none of them. That is an assumption: both notes are on a single index.
- **Upside participation alone, and downside participation without a buffer, are allowed.** Neither note shows them. Each is a part already defined, and the fixed payment is added to what it pays.

### Calculation and path

Both gain two stages, "Payment before the fixed payment" and "Fixed payment", so neither shows the amount added to a payment below zero. In the calculation they come after the Protection floor step, and in the path just before Payment at maturity. The path uses the calculation's titles, as it does for every stage; the calculation keeps steps the path does not have.

| Amount after | Synthetic example at 75 | A loss of more than 100% |
| --- | ---: | ---: |
| Participation | 950 | −200 |
| Payment before the fixed payment: not below zero | 950 | 0 |
| Fixed payment | +50 | +90 |
| Payment at maturity | 1,000 | 90 |

On the path, the Fixed payment stage lifts the line, and the last stage draws the same line.

### Wording

Several texts are true only when nothing is added after the floor. For a note with a fixed payment of 5% on 1,000:

| Place | Today | With a fixed payment |
| --- | --- | --- |
| `formula.ts`, payment rule | "floored at 0", with downside participation only | the same, then a line "+ Principal × Fixed payment". With upside only it follows the payment line directly. |
| `formula.ts`, in words | "A rise leaves principal unchanged." | "A rise adds nothing." |
| | "A fall leaves principal unchanged." | "A fall takes nothing away." |
| | "The payment never goes below zero." | "This part of the payment never goes below zero." |
| | | Always last: "The note also pays a fixed 50 at maturity, whatever the underlier does." |
| `summary.ts` | | "a fixed 5% of principal at maturity, whatever the underlier does", as the last of the existing clauses, which supply the "with" or "and" before it |
| `outcome.ts`, a loss | "There is no principal protection, so the contractual payment is 950, 50 less than principal." | "There is no principal protection, so the rest of the payoff pays 950. The fixed payment adds 50, so the contractual payment is 1,000, the same as principal." |
| `outcome.ts`, no loss | "The contractual payment is 1,000, the same as principal." | "The rest of the payoff pays 1,000. The fixed payment adds 50, so the contractual payment is 1,050, 50 more than principal." |
| `outcome.ts`, a loss of more than 100% | "The payment cannot fall below zero, so the contractual payment is 0, 1,000 less than principal." | "The rest of the payoff cannot fall below zero, so it pays 0. The fixed payment adds 50, so the contractual payment is 50, 950 less than principal." |
| `calculation.ts`, protection step | "Not added, so some or all of the principal can be lost" | "Not added, so some or all of the principal can be lost, but not the fixed payment" |
| `chart-labels.ts` | "Repays principal 1,000", "A fall of up to 20% repays principal" | "Pays 1,050", "A fall of up to 20% pays 1,050". Longer texts that name the fixed payment left no room for both labels. |
| `chart-labels.ts`, lowest payment | At a fall to zero, without it | Includes it. Still left out for a cliquet. |
| `App.vue`, the chart's accessible description | "stays at principal", "but not below zero" | "stays at principal plus the fixed payment", "but not below the fixed payment" |

The holder always receives at least the fixed payment, so no text may give zero as the least payment. The "rise" and "fall" wording is put in terms of the return for a cliquet, as it is today.

### Chart

- **An input, no handle.** The amount is set in the outline only.
- **The slope handle.** It is drawn at the payment, and dragging it reads the rate back from its height. That reading must take the fixed payment off first: otherwise, on the cliquet sample, touching a 100% handle would set about 145%.
- **The buffer handle** sits at a fixed height, principal. It moves to what the note pays at the buffer level.
- **The principal label** goes under its line, as it does for a minimum return, because the payoff line runs just above it.
- **The lowest-payment label** is dropped today where the zero floor sets the payment. With a fixed payment it may be shown there, since that payment is no longer zero. Like any label it is still left out when there is no clear space for it, which is common in that corner of the chart.
- **Selecting the fixed payment** highlights its outline row, summary phrase, JSON line, rule line and calculation step. No stretch of the line is its own, so nothing is shaded.

### Names and category

- **Kept:** "Buffered note", "Leveraged participation note" and "Accelerated note", since each describes one part of the payoff. Their reasons add that the note also pays a fixed amount.
- **Not offered:** Tracker, Delta One, Outperformance and Participation note, which describe a payment that moves with the underlier alone; and the issuer titles such as PLUS, Buffered PLUS, Buffered return enhanced note, Accelerated return note and Return enhanced note, whose filings have no fixed payment.
- **On a cliquet no name is offered,** as today: a cliquet gets the protection names only.
- **Category:** with downside participation and no upside, Yield Enhancement, as for a coupon in place of upside. Otherwise Participation. This is an assumption of this reference.

### Alternative considered

**A fixed coupon with a schedule of one review, at maturity.** The cash flow is identical, and it would also cover notes that pay a single coupon at maturity. It would reuse the coupon's path stage, chart label and closing step, which a payoff term has to build.

The payoff term is still proposed. Both filings state a flat amount and say the notes pay no interest. A coupon is a rate a year, so 5.55% over 13 months would be entered as about 5.12%, and the schedule would need a new frequency that no call could use.

## Examples

### Synthetic

Principal 1,000, a 13-month term, an initial level of 100, 100% downside participation with a 20% buffer, no upside participation, and a 5% fixed payment.

| Final level | Return | Payment without it | Payment |
| ---: | ---: | ---: | ---: |
| 130 | +30% | 1,000 | 1,050 |
| 80 | −20% | 1,000 | 1,050 |
| 75 | −25% | 950 | 1,000 |
| 60 | −40% | 800 | 850 |
| 0 | −100% | 200 | 250 |

The order, on a cliquet whose periodic returns sum to −130%, with a 10% buffer, 100% downside participation and a 9% fixed payment:

```text
Rest of the payoff = 1,000 × (1 − 120%) = −200, floored at 0
Added after the floor:  0 + 90 = 90
Added before it:        max(0, −200 + 90) = 0
```

The same without a cliquet: 150% downside participation, no buffer and a 5% fixed payment, at a final level of 0, pays 0 + 50 = 50. Neither source note tests the order on an ordinary fall: 111.11% of the 90% beyond the buffer is just under 100%, and K1971 loses at most 80%.

### From the filings

- **Buffered Cliquets.** The four scenarios in [cliquet.md](cliquet.md), now with the 9.00%: 1,219.80, 1,090.00, 1,026.67 and 798.34. The filing pays 1,026.70 and 798.30 in the last two, because it rounds the index return first.
- **K1971.** Derived, not printed: its table worked out at the stated $55.50, one dollar above each printed total: 1,055.50 at −20% and above, 955.50 at −30%, 555.50 at −70%, 255.50 at −100%.

## Samples

Both notes could then be reproduced in full:

1. **Buffered cliquet note with a fixed payment**, from the 2008 filing: 13 months, monthly resets, a 3.15% periodic cap, 100% upside participation, 111.11% downside participation with a 10% buffer, 9% fixed payment. It shows a cliquet that can lose principal, which the Barclays sample cannot.
2. **Buffered note with a fixed payment**, from K1971: 13 months, 100% downside participation with a 20% buffer, 5.55% fixed payment. It shows the term on its own.

## Assumptions

- The fixed payment is made on the same date as the rest, so the annualised return treats the two as one payment.
- It depends on the issuer's ability to pay, as every payment does.

## Decisions

Agreed by the owner on 25 December 2026.

1. **The sources are enough.** Two notes fourteen years apart with different payoffs use the same term, but both are from one issuer. Searches on 25 December 2026 found no other issuer with it. The JPMorgan filing, read after the build, has since shown a second issuer using it.
2. **It is a payoff term, `fixedPayment`**, not a coupon paid once.
3. **It combines only with the parts the two notes use**, on any underlier but a rate, and it needs a participation.
4. **Both notes become samples.** K1971 shows the term on its own; the cliquet shows the order, and a cliquet that can lose principal.
5. **It is called "Fixed payment"**, the 2022 filing's own words.
6. **It is set by an input only**, with no chart handle.
7. **A note with it gets no issuer title.**

## Build order

1. **Domain:** the term, the breakdown and validation → verify with tests: the synthetic table; the 2008 filing's four scenarios; K1971's derived amounts; the order on the −130% cliquet and on 150% downside at 0; and one rejection for each refused part, including no participation.
2. **Schema:** the field with its JSDoc, a rule for the fixed payment in `rulesInValidator`, the cliquet rule there, which lists what is allowed beside a cliquet, and an example → verify: `npm run schema` and a boundary case for 0.
3. **Content:** the wording, names and category above, and the concept in `concepts.ts`, `selection.ts` and `structure-json.ts` → verify: a test of each text, including each row of the wording table, and that every stage title on the path is a step in the calculation.
4. **Interface and chart:**
   - the feature and its input, building and restoring the note, and `hasFeatures`;
   - blocked reasons both ways: `besideCliquet`, `blockedReason`, `putBlockedReason`, `wrapperBlockedReason`, and those for the coupon, delivery, early redemption and adjustment factor;
   - the chart changes above.

   → verify: a round trip of the slope handle in `src/chart/geometry.test.ts`; in the browser, dragging the slope and buffer handles, a sum below −100%, and each blocked option. The accessible description has no component test, so it is read in the browser.
5. **Check the filings:** a person compares the terms used by the samples with the originals, including the $55.50 and $54.50 → before step 6.
6. **Samples:** both notes → verify: their filing amounts as tests.
7. **Documentation:** a section in book chapter 7 with a chart, from an entry in `scripts/book-charts.ts`, its outline row, [cliquet.md](cliquet.md), [marketing-names.md](marketing-names.md), [sample-products.md](sample-products.md), `README.md` and `PLAN.md`, whose section 67 lists the 9% as not done → verify: amounts match the tests; `npm run book-charts` adds the new chart and leaves the others as they were; `npm test` and `npm run build` pass.
