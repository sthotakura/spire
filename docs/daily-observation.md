# Daily close observation

Built, as proposed below except for the departures listed under *As built*. It adds a second way to observe a barrier: on every closing level from pricing to the final observation date, instead of on the final observation date only. It applies to the barrier on downside participation ([barrier.md](barrier.md)) and the barrier on upside participation ([upside-barrier.md](upside-barrier.md)). It does not add dates, a calendar, coupons, calls, or daily observation for a buffer.

## Established concepts

- A barrier observed **daily** is reached if the closing level on any trading day in the period crosses it. One daily-monitored note has a knock-in event "if the closing level of either Index on any eligible trading day during the observation period is less than its threshold level", over every trading day from the pricing date to the calculation day ([SEC 424B2](https://www.sec.gov/Archives/edgar/data/72971/000138713119008969/wfcr1924-424b2_112119.htm), as recorded in [observation-dates.md](observation-dates.md)).
- A second public note observes **both** an upper and a lower barrier on closing levels: "A Barrier Event occurs if, on any day during the Observation Period, the closing level of the Underlying is greater than the Upper Barrier or less than the Lower Barrier", with the Observation Period running "from but excluding the Trade Date to and including the Final Valuation Date" ([SEC 424B2, Barrier Absolute Return Market Linked Notes](https://www.sec.gov/Archives/edgar/data/19617/000161577418007603/s111907_424b2.htm)). Once a Barrier Event occurs the payment is "$1,000 + ($1,000 × Conditional Return)", with a Conditional Return of 2.00%, which does not depend on the Underlying Return, so the fixed amount is paid after a fall back, as for a rebate. This confirms closing-level observation on any day, both directions, and a fixed amount that does not depend on the final level. It does not confirm a downside barrier that switches downside participation on: here a lower-barrier event replaces the payment with the fixed amount, and principal is protected. Without a Barrier Event the note pays principal plus the absolute value of the underlier's return, on a rise as well as a fall. SPIRe models absolute return only on a fall and a barrier only on one direction, so this note cannot yet be expressed (see [barrier.md](barrier.md), one barrier switching several features). Its Initial Value is the close on the day before the Trade Date, so the observation period starts after the initial level is set; the closes in between are not observed.
- Once reached, the event stays reached. A knock-in on downside participation applies downside participation to the whole fall even if the underlier later recovers. A knock-out on upside participation ends the participation even if the underlier later falls back.
- Public descriptions of shark fin notes observe the upside barrier this way, and pay the rebate "whatever the final level is" once it is reached ([upside-barrier.md](upside-barrier.md)). Daily observation is what the final-date version of that note simplified.
- **Equality.** The note above tests the upper barrier as strictly greater than and the lower barrier as strictly less than. SPIRe first reached an upside barrier at or above its level, an assumption taken from a shark fin term sheet that was read but is not cited. It now reaches it strictly above its level, following the cited filing, although that filing is a different product (absolute return, not a shark fin). Open question 1 records the basis.
- **Not yet verified:** the comparison for an upside barrier in a public shark fin term sheet. The period in the filing above starts after the trade date, not at pricing; SPIRe starts it at pricing, which changes nothing because the initial level is never past either barrier. The assumptions below stand until a source settles them.

## Proposal

**Observation becomes `'final' | 'daily-close'`.** The final-date option is unchanged and stays available. Daily close is the option now shown as unavailable.

```json
{ "direction": "downside", "barrier": { "level": 0.7, "observation": "daily-close" }, "rate": 1 }
{ "direction": "upside", "barrier": { "level": 1.3, "observation": "daily-close", "rebate": 0.02 }, "rate": 0.8 }
```

**The period is part of the definition, not a term.** It is every closing level from pricing to the final observation date. No dates are added, so [observation-dates.md](observation-dates.md) stays deferred.

**A scenario states one extra number, the extreme close.** Whether any close crossed a barrier is the same as whether the extreme close did:

- a downside barrier is reached if the **lowest** close is below the barrier level;
- an upside barrier is reached if the **highest** close is above the barrier level.

```text
downside barrier reached = lowest close < barrier level × initial level
upside barrier reached   = highest close > barrier level × initial level
```

Everything after that is unchanged. A reached downside barrier applies downside participation to the whole fall; a reached upside barrier ends upside participation and pays the rebate, if any. The payment is then a function of the final level and the extreme close.

**Defaults and consistency.** The extreme defaults to "not reached": the lowest close is the smaller of the initial and final levels, the highest the larger. Moving the final level keeps the extreme consistent with it (the lowest close is never above the final level, nor the highest below it), so a final level below a downside barrier has necessarily reached it, and a final level above an upside barrier has too. The extreme is edited in the calculation, as averaging levels are.

**Rejected alternatives:**

1. **A list of daily closes.** It needs a calendar and many inputs, and a barrier does not need them.
2. **A yes/no toggle for "reached".** Simpler, but it hides the level that teaches the concept and can contradict the final level.

**Limit.** The extreme close is enough for barriers only. Coupons and calls depend on levels on stated dates and would need dated observations.

## Scope of the first version

The simplest version first; the rest waits for a verified public note.

- **Allowed with:** a single underlier, a given initial level, and either final method. With averaging, the payment checks the closes against the final level (the average); keeping the lowest close at or below every averaged level, and the highest at or above, is the interface's job when it edits the scenario.
- **Unavailable with:** lookback, a basket, and absolute return. Lookback and basket have no verified public daily note. The public trigger note that supports absolute return reads its barrier on the final date.
- **A daily upside barrier may be combined with downside participation.** This was first excluded, because no public note with the combination was found. It was then allowed deliberately, as a combination of parts that are each defined, on the principle that financially coherent combinations are allowed but their consequences are stated, never invented silently. Each side keeps its own rule. An upside barrier reached on any close ends upside participation, and pays the rebate if there is one, whatever the final level. Downside participation still reads the final return as it always does: the whole fall if its barrier is reached, none if the barrier holds, or past the buffer. The payment is the sum of the two terms, so with a rebate a note can pay the rebate and a downside loss together. Example: principal 1,000, a 70% downside barrier at 100% and a 130% upside barrier at 80%, both observed daily, a 2% rebate; a final level of 90 after a lowest close of 65 and a highest close of 135 pays 920, the rebate of 2% less the whole 10% fall. No public note with this combination was found.
- **Both observations coexist.** Final date remains available for either barrier, so existing notes and tests are unchanged.

## Consequences

- **Payment breakdown.** Gains `barrierReached` and the extreme close, so the calculation, scenario table and outcome sentence read one source.
- **Calculation.** One step states the extreme and the result, for example `Lowest close 65 is below the barrier 70, so downside participation applies`.
- **Scenarios.** A row where the barrier was reached and the underlier then recovered, since that is the case the final-date version cannot show.
- **Chart.** The existing line stays. A dashed branch shows the other path: for a downside barrier, between the barrier level and the initial level, where reaching the barrier earlier would have applied the fall; for an upside barrier, below the barrier level, where reaching it earlier would pay the rebate. The branch the scenario is on is drawn solid.
- **Outline and Add feature menu.** The Observed choice enables Daily close, with the reasons above when it is unavailable. The extreme-close field appears only when daily is chosen, never on selection or focus.
- **Marketing names.** "Shark fin note" and "Shark fin PP" show for either observation, since the name follows the payoff diagram. The reason says how a final-date barrier differs from the daily contract. The caveat remains on the final-date version only.
- **Book.** The Barrier chapter gains daily observation and its recovered-then-breached example; "Combining payoff features" and the worked examples are checked.

## Synthetic worked examples

Principal 1,000, initial level 100.

**Downside barrier at 70%, 100% downside rate:**

| Final level | Lowest close | Barrier reached? | Daily payment | Final-date payment |
| ---: | ---: | :--- | ---: | ---: |
| 100 | 65 | Yes | 1,000 | 1,000 |
| 80 | 80 | No | 1,000 | 1,000 |
| 80 | 65 | Yes | 800 | 1,000 |
| 65 | 65 | Yes | 650 | 650 |

The third row is the new case. The underlier recovered to 80, but it closed at 65 earlier, so the whole fall of 20% counts.

**Upside barrier at 130%, 80% upside rate, 2% rebate, 100% principal protection:**

| Final level | Highest close | Barrier reached? | Daily payment | Final-date payment |
| ---: | ---: | :--- | ---: | ---: |
| 120 | 125 | No | 1,160 | 1,160 |
| 120 | 135 | Yes | 1,020 | 1,160 |
| 150 | 150 | Yes | 1,020 | 1,020 |
| 90 | 135 | Yes | 1,020 | 1,000 |

The last row pays the rebate although the final level fell: the barrier was reached earlier.

## Decisions agreed

1. Daily close is added beside Final date, not instead of it.
2. First version: single underlier, given initial level, either final method. Unavailable with lookback, a basket and absolute return.
3. An upside barrier observed daily may be combined with downside participation, with or without a downside barrier and with or without a rebate. It was first excluded and then allowed deliberately; see the scope above for what each side does, and the note that no public note shows it.
4. The downside barrier is reached strictly below its level and the upside barrier strictly above it. The upside rule was first at or above and changed to strictly above after a public filing was cited (open question 1).
5. "Shark fin" names show for either observation, because the name follows the payoff diagram.
6. The period starts at pricing. Whether it starts on the pricing date or the issue date is a minor detail for this project and is not modelled.

## Build order

1. Domain: the observation type, the extreme-close scenario input, `barrierReached`, validation, and a test for each row of both tables. The existing tests pass unchanged.
2. Content: summary, JSON, payment rule, calculation, outcome, scenarios, names.
3. Chart: the dashed branch and its labels.
4. Interface: the Observed choice and the extreme-close field.
5. Documentation: the book chapters, book outline, marketing names, [upside-barrier.md](upside-barrier.md), [observation-dates.md](observation-dates.md) and [PLAN.md](../PLAN.md).

## As built

All five steps are done. The model, the worked examples (each row is a domain test), the scope and the decisions above stand, with these departures and details:

- **The solid line is always the path where no close reached the barrier.** The proposal drew the scenario's own path solid. Doing that means splitting the coloured line into pieces, so the dashed line is always the other path, and the final-level marker sits on whichever line the scenario's closes put it on, which may be the dashed one. Drawing the scenario's path solid is a possible refinement.
- **The averaging check is the interface's job.** The payment checks the closes against the final level only. The interface moves the reader's lowest close down, or highest close up, so it stays within the initial level and every observed level, and with no input uses the lowest or highest of those levels.
- **The domain rejects contradictory closes.** A lowest close above the initial or final level, below zero, or not a number, and a highest close below either level, throw.
- **The rename.** `belowBarrier` in the payment breakdown became `barrierReached`, since it no longer means only the final level. The breakdown also reports `lowestClose` or `highestClose` for a barrier observed daily.
- **The extra scenario row** (`afterBreach`) puts the final level halfway between the barrier and the initial level, with a close 5% of the initial level past the barrier. It stays beside the row at that final level that never reached the barrier.
- **Unavailable combinations** are blocked in both directions in the interface, with the reason in the option label, and rejected by validation.
- **Both barriers daily.** The payment adds an upside term and a downside term (`upsideTerm` and `downsideTerm` in the breakdown), so the calculation, the outcome sentence and the scenario cells each state a side's own term and not the net. The chart's dashed other path takes every daily barrier as reached, which gives two stretches that meet at the initial level, labelled separately.
- **Strictly above.** With the upside barrier reached only strictly above its level, the level itself pays the participation, so the barrier row of the scenario table pays the largest payment, a second row just above it ("above barrier") shows the rebate, the chart's filled mark is the lower end of the drop, and a highest close exactly at the barrier does not reach it.
- **Not yet checked in the running app:** narrow screens, keyboard use, the scenario table, averaging, deposits, and dragging the final-level handle with a close set.

## Open questions

1. **The upside barrier test.** Decided: strictly above. The only public source cited ([SEC 424B2](https://www.sec.gov/Archives/edgar/data/19617/000161577418007603/s111907_424b2.htm)) says strictly greater than for its upper barrier. A public shark fin term sheet may differ; revisit if one is found.
2. **Closing levels.** Both cited notes compare closing levels on any day in the period, not intraday levels. Decided on 7 December 2026: continuous (intraday) monitoring will not be modelled. Other notes may monitor differently (one product supplement allows intraday or weekly monitoring, per [barrier.md](barrier.md)).
3. **Rebate with a fall and a downside feature.** Allowed, with the consequence stated in the scope above: the rebate and the downside term are added. No public note shows it, so the combination rests on each part being defined on its own.
4. **Lookback and basket.** Whether the period and the extreme apply to a lookback level or a basket level, and how. *Basket settled on 12 December 2026* for the lowest close: a downside or digital barrier observed daily on a worst-of or a weighted basket reads the basket's lowest level, from two JPMorgan notes ([digital-return.md](digital-return.md), rule 2). Best-of, the highest close on a basket, and lookback stay open.
5. **Dates.** A coupon or call observed on stated dates still needs [observation-dates.md](observation-dates.md); the extreme close does not replace it. *Settled on 31 December 2026*, below, for a daily downside barrier beside an autocall and a contingent coupon: the reviews already have levels, and the lowest close is held within them.

## A daily barrier beside an autocall and a contingent coupon

**Status: agreed and built on 31 December 2026,** all five decisions as recommended; see *As built* at the end. It lifts two refusals for the downside barrier. It adds no product term.

### What the product is

An autocallable contingent coupon note whose downside barrier is observed on every close. On each review it can pay a coupon, and on some reviews it can be called. If it is never called, the barrier decides whether the holder bears a fall at maturity, and one close below it at any time is enough. A recovery afterwards does not restore the protection.

SPIRe had each part, and refused them together for two reasons that were stated in `src/domain/note.ts`: a called product ends before the observation period does, and the levels on the coupon reviews are closes the lowest close would have to agree with.

### Established terms

Four final pricing supplements were read:

| Note | Underlier | Coupon | Call | Barrier, on every close |
| :--- | :--- | :--- | :--- | :--- |
| [JPMorgan, due January 2019](https://www.sec.gov/Archives/edgar/data/19617/000089109217007413/e76088_424b2.htm) | one stock | contingent, 6.35% a year, quarterly, at or above 70% | quarterly from month 6, at or above 100% | below 70% |
| [JPMorgan, due July 2020](https://www.sec.gov/Archives/edgar/data/19617/000161577419005864/s117449_424b2.htm) | one stock | contingent, 6.60% a year, monthly, at or above 65% | quarterly from month 6, at or above 100% | below 65% |
| [Barclays, due December 2027](https://www.sec.gov/Archives/edgar/data/312070/000191870426025945/form424b2.htm) | worst of three indices | contingent, 12.00% a year, monthly, at or above 65% | monthly from month 6, at or above 100% | below 65% |
| [JPMorgan, due April 2023](https://www.sec.gov/Archives/edgar/data/19617/000182912622001139/jpm_424b2.htm) | worst of two indices and a fund | non-contingent, 10.55% a year, monthly | quarterly from month 6, at or above 100% | below 55% |

- **The barrier.** The first note: "A Trigger Event occurs if, on any day during the Monitoring Period, the closing price of one share of the Reference Stock is less than the Trigger Value". The period runs "from but excluding the Pricing Date to and including the final Review Date". The other three say the same, and on a basket "any" asset's close is enough.
- **The barrier is read at maturity only.** The loss applies "If the notes have not been automatically called and (i) the Final Value is less than the Initial Value and (ii) a Trigger Event has occurred". After a call, "No further payments will be made on the notes". So a call pays the same whether or not the barrier was reached before it. This answers the first reason for the refusal.
- **Reviews are inside the period.** A review level is a close in it, so a review level below the barrier has reached it. The second reason is right, and is a rule for the scenario rather than a reason to refuse the product.
- **The coupon does not read the barrier.** Each review pays by its own level, before and after the barrier is reached. The loss is paid "in addition to any Contingent Interest Payment", so after an earlier close below the barrier the holder can bear a loss and still receive the last coupon. No example in the first filing shows this. Barclays' Example 3 does: after a Knock-In Event, final values of 140, 90 and 105 pay "$900.00" and "any Contingent Coupon that may otherwise be payable on the Maturity Date", and all three are above its 65% coupon barrier.

### Rules

1. **A downside barrier with `"daily-close"` may be combined with an autocall, and with a contingent coupon.** The two are lifted independently, so an autocall with a non-contingent coupon or none, and a contingent coupon on a bullet product, are allowed too. The fourth note shows the first of these; no note read shows the other two. *What else becomes valid*, below, lists the rest.
2. **A call does not read the barrier.** A called product pays principal, any call amount and the coupons due on that review, with memory the remembered ones too.
3. **The lowest close is no higher than any level the scenario states:** the initial level, the final level, and the level on every review before the last. A lowest close stated above one of them is an error. When none is stated, it is the lowest of them.
4. **The levels of a scenario describe the whole term, called or not.** A review after a call keeps its level, as it does today, and rule 3 reads it. This changes no payment, since a called product does not read the lowest close.
5. **Only the downside barrier.** A daily upside barrier, a daily digital barrier, and barrier absolute return with a daily barrier stay refused beside an autocall and a contingent coupon, because no note read shows them.
6. **An issuer call stays refused,** alone or beside an autocall. Its payment would follow rule 2, but no note read has one with a daily barrier. A holder put needs a plain tracker, so it takes no barrier at all.
7. **The underliers are those a daily downside barrier already takes:** a single underlier with a given initial level, and a worst-of or weighted basket. A basket's review levels are levels of the basket, and so is its lowest close, so rule 3 reads the same.

```json
{
  "redemption": { "kind": "early-redemption", "mechanisms": [{ "kind": "autocall", "schedule": { "frequency": "quarterly" }, "firstReviewMonth": 6, "trigger": 1, "callAmount": 0 }] },
  "coupon": { "schedule": { "frequency": "quarterly" }, "rate": 0.08, "barrier": 0.7 },
  "payoff": { "participations": [{ "direction": "downside", "rate": 1, "barrier": { "level": 0.7, "observation": "daily-close" } }] }
}
```

### What else becomes valid

Validation refuses only the pairs named above, so lifting them also admits these beside a daily downside barrier with an autocall, a contingent coupon or both. Each was checked against `productIssues`: the two refusals are its only issues today.

- **Delivery**, on one stock or fund or a worst-of basket of them. A public note has it: JPMorgan's 2014 note on one stock, with a 60% barrier on every close, a fixed coupon, an autocall and delivery ([settlement.md](settlement.md); a preliminary filing). After a breach, any final level below the initial one is delivered, so shares can be delivered above the barrier. A called product pays cash.
- **On the coupon:** memory and a floating rate; and beside an autocall, a range accrual, and a floating rate after an initial fixed period.
- **On the call:** stated months, a call amount above zero, a stepped trigger, and a call on the final review.
- **On the payoff:** upside participation with or without a cap or a final-date upside barrier, a final-date digital return, principal protection, and averaging.
- **On the product:** a certificate, and a weighted basket.

Apart from delivery, no note read shows these with a daily barrier. They are allowed on the principle this document already uses: each part is defined, none reads the lowest close or the date the barrier was reached, and each keeps its own rule. All are valid today with the barrier read on the final date. An adjustment factor other than 100% stays refused beside any barrier, by a rule of its own.

### Synthetic worked examples

Principal 1,000, initial level 100, 12 months, the terms above: a coupon of 20 on each quarterly review at or above 70, a call at or above 100 in months 6 and 9.

| Path | Months 3, 6, 9 | Final | Lowest close | Coupons | Redemption | Total | Total if read on the final date |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| A. Never reached | 90, 85, 88 | 85 | 85 | 80 | 1,000 | 1,080 | 1,080 |
| B. Reached between reviews | 90, 85, 88 | 85 | 65 | 80 | 850 | 930 | 1,080 |
| C. Reached on a review | 90, 65, 88 | 85 | 65 | 60 | 850 | 910 | 1,060 |
| D. Reached, then a full recovery | 90, 85, 88 | 105 | 65 | 80 | 1,000 | 1,080 | 1,080 |
| E. Reached, then called in month 6 | 90, 102, 88 | 85 | 65 | 40 | 1,000 | 1,040 | 1,040 |
| F. Ends below the barrier | 90, 85, 88 | 60 | 60 | 60 | 600 | 660 | 660 |

A and B have the same levels on every review and differ only by one close between them. In C, a stated lowest close above 65 is an error.

### Alternatives

1. **Keep the refusal and read the barrier on the final date.** It pays too much on paths B and C, and the filing's own four examples do not show it.
2. **State "barrier reached" as yes or no.** Rejected when daily observation was first built, because it can contradict the levels. Review levels add more ways to contradict it.
3. **State the lowest close of each period between reviews.** It would show when the barrier was reached. No payment reads that, so it is more inputs for the same result.
4. **Require only the levels before a call to agree.** Closer to the contract, but the lowest close allowed would then depend on whether the path is called, for no change in any payment.
5. **A single underlier only.** Smaller to explain, but it needs an extra rule to refuse the baskets a daily barrier already takes.

### Consequences

- **Validation.** `mechanismIssues` stops refusing a daily downside barrier for an autocall only, and `couponIssues` stops refusing it. Every daily-barrier refusal that remains gives its real reason in place of the two this proposal answers: no public note read shows the combination, or, for a holder put, it needs a plain tracker. The comments beside them change too.
- **Calculation.** `redemptionOutcome` applies rule 3, since it alone has the review levels, and passes the lowest close to the maturity breakdown. `paymentBreakdown` and `paymentAtEnd` are unchanged. A product with no barrier read on the lowest close is calculated as it is today. The comment on `DeterminedLevels.lowestClose` says what an absent value now means.
- **Interface, the lowest close.**
  - It stays within the review levels too, basket or not, so the breakdown and the outcome read one number. Its hint says so.
  - Only a review level that is a number and not negative bounds it. A blank or negative one shows its own error, as now, and must not make the breakdown throw.
  - Loading a path clears it, so a path pays what its own levels give.
  - It is shown as unread whenever the product is called, including on the final review, where the final level is still read.
- **Interface, the choices.**
  - With a daily downside barrier, Early redemption, Autocallable and Contingent become available, and Daily close does beside them. A daily upside or digital barrier, and barrier absolute return, block them as today.
  - Issuer callable has no blocked reason today, because the whole of Early redemption is blocked. It gains one: "not with a daily barrier". An issuer call ticked earlier is dropped when Early redemption is chosen beside a daily barrier, and the autocall is ticked, as the opposite is done today where an autocall cannot be used.
  - For the downside barrier, Daily close is blocked by the issuer call itself and names it, also when an autocall is ticked beside it.
- **Chart.** No change to what it draws: the solid line is the end of the term with the barrier not reached and the dashed line with it reached, each with the last coupon where the final level earns it.
- **Words.** For a called product the calculation and the outcome must not say that the barrier decided the payment. The path's sentence (`scenarioAside` in `src/content/path.ts`) takes the lowest close from the outcome's maturity breakdown, or it could explain a breach on a review as remembered coupons.
- **Names.** No new name. Two reasons in `src/content/names.ts` depend on the observation: "Express certificate" says the holder bears the fall below the barrier at maturity, and "Snowball autocall" sets this product apart from snowballs with a daily barrier. Neither is true of a daily barrier.
- **Schema.** No field changes. The rule in `scripts/product-schema.ts` that lists this refusal is narrowed, and an example is added.
- **Sample.** The first note: 15 months, one stock, 6.35% a year, 70% for both barriers, calls from month 6, no call on the final review.
- **Book.** Chapters 12 (the limits on a close), 14 (a daily digital barrier is refused "as no barrier observed on every close is" combined, which stops being true), 16, 17, 18, 21, 22 and 23, and `docs/book-outline.md`.
- **Working documents.** [coupon.md](coupon.md), [issuer-call.md](issuer-call.md), [autocall-observation-schedule.md](autocall-observation-schedule.md), [digital-return.md](digital-return.md), [call-and-coupon-names.md](call-and-coupon-names.md), [sample-products.md](sample-products.md) and [PLAN.md](../PLAN.md).
- **Existing products.** Every product valid today stays valid and pays the same. The tests that expect the refusal are rewritten to the narrower rule.

One mismatch exists already and is left alone: barrier absolute return with both barriers on the final date is accepted beside an autocall and a contingent coupon by validation, and blocked by the builder.

### Tests

- The six paths above, and the first filing's four examples.
- The paths of an independent reading of the first filing: 14 on an initial level of 100, and three on the filing's own initial level, 156.99. One of the 14 is a low during the day, which SPIRe cannot state; it tests only that a lowest close just above the barrier does not reach it.
- Edges: a lowest close at the barrier and just below it; a final level at the initial level and just below it, and at the coupon barrier, after the barrier was reached.
- Rule 3: a lowest close above a review level is refused, and with none stated a review below the barrier reaches it.
- Rule 2: the same call payment for any lowest close, on an early review and on the final review.
- What stays refused, one test each: an issuer call, an autocall beside an issuer call, a daily upside barrier, a daily digital barrier, barrier absolute return with a daily barrier, lookback, a best-of basket, and an adjustment factor other than 100%.
- Each combination listed under *What else becomes valid* passes the schema and validation, as one table.
- A worst-of basket through a call, a breach on a review and a breach between reviews.
- Delivery after a breach and a recovery above the barrier, with the final level below the initial level; and cash when the same product is called.
- Memory, with a breach on a review whose coupon is missed and later paid.
- The two name reasons under each observation, and `scenarioAside` with a breach on a review and no lowest close stated.

The interface has no component tests, so its choices and a blank review level are checked in the running app.

### Assumptions

- The combinations under *What else becomes valid*, apart from delivery, rest on their parts and not on a note.
- On a call on the final review the call is tested first, as today, so a final level that calls pays the call and the barrier is not read.
- With averaging, the final level is the average, and keeping the lowest close within the averaged levels stays the interface's job. It does so for a single underlier; for a basket it uses only the average, a gap that exists today and is left alone.
- One lowest close for the whole term is enough only while no payment reads when the barrier was reached.
- Postponed dates and share adjustments are outside the product model. The filings place them in product supplements that were not read.

### Decisions agreed

1. Allow a daily downside barrier beside an autocall, and beside a contingent coupon, each on its own, with the combinations listed under *What else becomes valid* (rule 1). Agreed.
2. Hold the lowest close within every review level, including those after a call (rules 3 and 4). Agreed.
3. Underliers: those a daily downside barrier already takes, or a single underlier first. Agreed: the first. Two of the four filings are worst-of; the weighted basket is an assumption.
4. Keep the issuer call, the daily upside and digital barriers, and barrier absolute return with a daily barrier refused until a source shows them (rules 5 and 6). Agreed.
5. The first note as the sample. Agreed.

### As built

- `otherDailyBarrier` in `src/domain/note.ts` names the barriers that stay refused, and `withLowestReview` in `src/domain/autocall.ts` applies rule 3.
- The sample is "Autocallable contingent coupon note with a daily barrier". The tests for the paths and the combinations are in `src/domain/daily-barrier-with-reviews.test.ts`.
