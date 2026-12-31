# A product with no underlier

An underlier becomes required only when a term of the product reads it. **Agreed on 31 December 2026, with all six recommendations below, and built the same day.** It takes up the open question "A product with no underlier" in [underlier-model.md](underlier-model.md).

## What it means

An underlier is what the maturity payment, a call, a holder put or a condition on a coupon is worked out from: a level, or the change in one. Some products read none. A callable fixed to floating rate note pays interest from a stated rate and then from a reference rate, and repays principal in full. The reference rate sets how much interest is paid. It is a term of the coupon, not something the maturity payment follows. Issuers may use the word more widely: JPMorgan's filing for such a note refers to a section on compounded SOFR titled "The Underlyings — Base Rates". This model separates the two by the part they play.

So two questions are separate, and a product can answer them in four ways:

| | No coupon reference rate | A coupon reference rate |
| :--- | :--- | :--- |
| **An underlier is read** | Most samples, such as the rank-weighted basket note | Worst-of callable floating coupon note |
| **No underlier is read** | Level-pay amortizing note; a callable fixed-rate note | Callable fixed to floating rate note; the range accrual notes |

**Evidence.** Public filings cover each cell. The filing for a callable fixed-rate note is the last in the table below, and is not yet behind a sample. A callable fixed-rate *deposit* has no filing here: it is the same structure in another wrapper, and appears below as a synthetic example only.

### Seven filings against the design

Supplied by the owner and read on 31 December 2026. The engine at commit 20a6184 was run on the terms of those marked "run", with the synthetic index where there is no underlier.

| Filing | Reads an underlier? | What it shows |
| :--- | :--- | :--- |
| JPMorgan callable fixed to floating notes due 2029 ([424B2](https://www.sec.gov/Archives/edgar/data/19617/000121390026045560/ea0286836-01_424b2.htm)) | No | The source of the sample. It fits once the underlier is optional |
| Morgan Stanley 6,751, fixed to floating notes due 2030 ([424B2](https://www.sec.gov/Archives/edgar/data/895421/000183988225015645/ms6751_424b2-08126.htm)) | No | It fits, with no call and with a 7% cap. Run on one path, a reference rate of 8% throughout, so that the cap holds: valid, and the same total at final levels of 1, 100 and 250 |
| Morgan Stanley 1,703, floating notes due 2025 ([424B2](https://www.sec.gov/Archives/edgar/data/895421/000095010324004958/dp209499_424b2-ps1703.htm)) | No | The plainest case: a reference rate plus a spread, and principal. Its 13 months hold a one-month first period, so it is still refused, "The term must hold a whole number of coupon periods." Run over 12 months, it is valid |
| Citigroup floating rate notes due 2066 ([424B2](https://www.sec.gov/Archives/edgar/data/831001/000095010326000595/dp240105_424b2-26nir000635d.htm)) | No | The holder may sell the notes back once a year from year 3, at stated prices of $970, rising to $1,000. Those prices read no level. It stays unsupported for two other reasons: today's holder put pays only the maturity formula, and the term is 480 months. Run without the put: refused for its term |
| Citigroup trigger callable yield notes on the worst of two indices, due 2025 ([424B2](https://www.sec.gov/Archives/edgar/data/831001/000095010323006419/dp192811_424b2-us2327427.htm)) | Yes | A hybrid: the coupon follows SOFR "regardless of the performance of either underlying", and principal follows the worst index. It is the final version of the filing behind the worst-of callable floating coupon sample. Run: that sample pays 30% of principal when the worst index ends at 30, as the filing's example does. Its 11 example coupons are already a test, in `src/domain/floating-coupon.test.ts` |
| Citigroup securities linked to the 7-year sterling swap rate, due 2026 ([424B2](https://www.sec.gov/Archives/edgar/data/831001/000095010326000226/dp239722_424b2-26nir001070d.htm)) | Yes | There is no coupon, and the maturity payment is a maximum, less an amount that grows as the rate ends further below a strike, down to a minimum. The rate is therefore an underlier. The payoff stays unsupported: here a rate underlier is read only by a tiered range return |
| JPMorgan callable fixed rate notes due 2030 ([424B2](https://www.sec.gov/Archives/edgar/data/19617/000121390026089327/ea0301996-01_424b2.htm)) | No | Neither an underlier nor a reference rate: 5% a year paid yearly for 4 years, then principal. The issuer may call on one date only, at the end of year 2. The model cannot state that one date: an issuer call repeats at its frequency to the end of the term, and only an autocall can state its months. Run with a yearly call from month 24, which adds a call in month 36 that the filing does not have: 1,200 in total if held and 1,100 if called in month 24, at final levels of 1 and 250 |

Three things follow, and none changes the model:

- **The role decides, not the asset class.** A reference rate is a coupon term alone in four of these filings, is one beside equity underliers in a fifth, is itself the underlier in the swap-rate note, and is absent from the fixed-rate note. A rule by asset class would get at least one of them wrong.
- **A holder put reads an underlier because of how it pays today,** not because it is a put. If a put at a stated price is ever added, it does not belong in the list of terms that read one.
- **An optional underlier does not make every one of these notes representable.** The broken first period, the stated put prices, the 480 months, the payoff on a swap rate and the single call date each stay out, for their own reasons.

## What happens today

`underlier` is a required field of `Product`, so a product that reads none states a synthetic one. Checked by running the engine at commit 20a6184:

- **5 of the 55 samples read no underlier:** the fixed to floating rate note, the three range accrual notes and the level-pay amortizing note. Each pays the same in total at final levels of 1, 50, 100 and 250.
- **The words are wrong for them.** Four of the five summaries say "linked to Synthetic Index, measured point-to-point from 100". The amortizing note's does not, because it has branches of its own.
- **The inputs are wrong for them.** The builder asks for a final level, and `redemptionOutcome` refuses to run without an initial level, although neither changes a payment. The amortizing note is again the exception.

The reference already treats one product as having no underlier in all but its structure. This proposal extends that treatment and lets the structure say so.

## Which terms read the underlier

Read from `src/domain/note.ts` and `src/domain/autocall.ts`.

| Term | Reads it? | Why |
| :--- | :--- | :--- |
| Upside or downside participation, with any buffer, barrier, cap, rebate or absolute return on a fall | **Yes** | A share of its return |
| Absolute return in both directions, digital return, tiered range return | **Yes** | Tests or measures its level |
| Autocall | **Yes** | The trigger is tested against its level |
| Contingent coupon | **Yes** | The coupon barrier is tested against its level |
| Holder put, as modelled today | **Yes** | Pays the maturity formula at its level. Already needs participation both ways |
| Delivery | **Yes** | Delivers its shares. Already needs downside participation |
| Adjustment factor other than 100% | **Yes** | Multiplies its final level |
| Averaging, lookback, cliquet, basket return | Part of the underlier | They go with it |
| Issuer call | No | The issuer's choice |
| Amortization | No | A fixed schedule |
| Fixed or floating coupon with no barrier, with or without an initial fixed period | No | A stated rate or a reference rate |
| Range accrual coupon | No | Reads its own reference |
| Principal protection, minimum return | No | Floors on principal |
| Fixed payment | No, but it needs participation | The existing rule stands |
| Wrapper, principal, term, bullet redemption | No | |

**Terms that only assume one today:** everything marked "No". The assumption is in the type, in `underlierIssues`, in the initial-level check in `paymentBreakdown`, and in the display code below. No payment rule for these terms depends on it.

## Smallest model

One field becomes optional. No new type, kind or product class.

```ts
export interface Product {
  // ...
  underlier?: Underlier
}
```

The callable fixed to floating rate note, complete:

```json
{
  "wrapper": "note",
  "principalAmount": 1000,
  "term": { "months": 36 },
  "redemption": { "kind": "early-redemption", "mechanisms": [{ "kind": "issuer-call", "schedule": { "frequency": "quarterly" }, "firstReviewMonth": 24, "callAmount": 0 }] },
  "coupon": {
    "schedule": { "frequency": "quarterly" },
    "initialFixedPeriod": { "rate": 0.041, "months": 12 },
    "rate": { "reference": "Synthetic overnight rate", "spread": 0.0075, "floor": 0 }
  },
  "payoff": { "participations": [] }
}
```

### Rules

1. **A product with a term that reads the underlier must have one.** One domain function, `underlierReaders(note)`, lists the terms marked "Yes" above that the product has. `productIssues` reports one issue on a new `underlier` field, such as "Upside participation and the autocall read an underlier, so the product needs one." The builder uses the same list for its reasons, so the two cannot differ.
2. **A product with no such term may leave it out.**
3. **An underlier that nothing reads stays valid.** The starting note has one, so that a reader can add a feature to it. Existing products keep their validity, words and chart.
4. **A missing underlier is reported once.** Rules about the kind of underlier, such as "Delivery needs stocks or fund shares", say nothing when there is none.
5. **No other rule changes.** In particular a rate underlier is still read only by a tiered range return, and a holder put still needs a tracker.

### Payments

With no underlier the payment at the end of the term is principal, or principal × (1 + minimum return) on a deposit that has one, plus the last coupon. A call, an instalment and every coupon are worked out as today.

- **`paymentBreakdown` is not extended.** Its fields are levels and returns, which this product does not have. It throws for one, and a small function beside it gives the repayment. `RedemptionOutcome.maturity` is absent, as it already is for an amortizing product. The rate underlier took the other way, a breakdown whose levels are `NaN`; here that would leave every display guarding against a number that is not there.
- **A scenario states no level.** `DeterminedLevels` is unchanged: its `initial` and `final` stay required. A second type, `NoLevels`, holds only what a coupon reads, `lastReferenceRate` and `lastAccrualShare`. `maturityPayment`, `paymentAtEnd` and `redemptionOutcome` accept either.
  - With no underlier, any of `initial`, `final`, `lowestClose`, `highestClose` and `finalRate` that has a value is refused, as a fixed coupon refuses a reference rate. A review level is already refused, since there is no date to read one on.
  - With an underlier, read or not, `NoLevels` is refused with today's messages: the initial level's, or for a rate underlier the one about the rate on the final date.
  - An amortizing product with an underlier is the exception, in `redemptionOutcome` and `paymentAtEnd` only. Both ignore its levels today, whatever they are, so they accept `NoLevels` too. `maturityPayment` still checks its levels, as today. With no underlier it refuses level values like any other product, in `paymentAtEnd` as well, which returns early for it. `maturityPayment` then gives principal, the figure it gives today with a valid level; an amortizing product's own payments come from the other two.

### Synthetic worked examples

**Fixed to floating note, above.** The reference rate is 4% on every floating review, and the issuer does not call:

```text
Fixed coupons     4 × 1,000 × 4.10% × 3 ÷ 12           =    41.00
Floating coupons  8 × 1,000 × (4% + 0.75%) × 3 ÷ 12    =    95.00
Principal                                                1,000.00
Total                                                    1,136.00
```

**Callable fixed-rate deposit.** 1,000 for 3 years, 4.5% a year paid quarterly, callable quarterly from month 12 at principal. Held to maturity it pays 12 × 11.25 + 1,000 = 1,135.00. Called in month 12 it pays 4 × 11.25 + 1,000 = 1,045.00.

The engine gives all three totals today with a synthetic index that nothing reads.

## Alternatives considered

| Alternative | For | Why not |
| :--- | :--- | :--- |
| **A `{ "kind": "none" }` underlier** | The structure says "none" outright, so a forgotten underlier looks different from an absent one | It is still an artificial underlier, and every reader needs the same new branch. Rule 1 already catches a forgotten one wherever it would matter. `coupon` and `settlement` are left out in the same way |
| **Keep it required, and hide it when nothing reads it** | Smallest change: display code only | The structure still states an underlier the contract does not have, which is the problem to solve |
| **Required if and only if it is read** | An underlier would always mean something | Refuses the starting note and every saved product with an unread one: a breaking change |
| **Move the underlier to the terms that read it** | Answers the open question "An underlier per observing concept" | The payoff, an autocall and a contingent coupon normally read the same one, so it would be repeated or referred to. A redesign, and no product read needs it |
| **A separate type for debt products** | Each type has only its own fields | Splits one structure by asset class, and coupons, calls and amortization would be handled twice |

## Effect on the application

Making the field optional and adding `NoLevels` in a scratch copy, then running `vue-tsc`, gives errors in 9 source files (`note.ts`, `autocall.ts`, `calculation.ts`, `formula.ts`, `names.ts`, `outcome.ts`, `path.ts`, `settlement.ts`, `summary.ts`), in `App.vue` and in 3 test files. `NoLevels` adds 11 errors, all in `note.ts` and `autocall.ts`, so no existing call has to change for it. Once `scenarioLevels` in `App.vue` can return a `NoLevels`, what reads it there needs narrowing, which the compiler reports. The compiler does not find the places marked **silent**.

| Area | Change |
| :--- | :--- |
| **Domain** (`note.ts`, `autocall.ts`) | The optional field, `underlierReaders`, the missing-underlier issue, the repayment, and scenario levels without an initial and final level |
| **Schema** | `underlier` leaves `required`. Rule 1 becomes a fourth condition, since it says when a field is required, which a reader of the schema needs to see |
| **Summary** | Drops ", linked to …, measured …" |
| **Payment rule and words** | "Payment = Principal" and "The payment at maturity is always principal, 1,000." With a minimum return, "Payment = Principal × (1 + minimum return)" and the amount that gives |
| **Calculation** | The coupon and call steps as today, and one step for the repayment. **Silent:** `couponClosingSteps` returns nothing when `maturity` is absent, so the total paid and the returns would vanish; it reads the redemption from `payments` instead. With no coupon, the annualised return follows the repayment, as it does today |
| **Coupon and outcome text** | **Silent:** "whatever the underlier does", "whatever the underlier did", "whatever the level" and "No payment depends on the underlier" are plain strings in `summary.ts`, `autocall.ts`, `amortization.ts` and `App.vue`. They are left out when there is no underlier, and unchanged otherwise |
| **Reasons shown with a name** | **Silent:** the Callable note's "not a test of the underlier" and the Amortizing note's "No payment reads the underlier". With none the first says "not a test of a level" and the second "Its payments follow a fixed schedule" |
| **Page text** | **Silent:** the preview's line "What it pays for each hypothetical final level" becomes "What it pays, and when". "Enter valid terms to see the payoff" must not show for valid terms, and "All amounts are illustrative" must still show. The sample note's "with synthetic underliers starting at 100" is left out |
| **Payoff chart and path** | Not drawn. The help line says the product reads no underlier, so there is no payoff to draw against one. **Silent:** the coupon rate chart is nested inside the payoff chart's block in `App.vue`, so it would disappear too. It moves out of the block, and shows when the payoff chart does or when there is no underlier. Shown without that condition, it would newly appear on a tiered range return on a rate with a floating coupon |
| **Scenario inputs** | No initial, final, lookback or closing levels. Reference rates, days in range and the issuer's choice stay |
| **Payments table** | No change |

### Computed values in `App.vue`

`amortized` already hides levels and the payoff chart for an amortizing note. A new value, "reads no level" (amortizing, or no underlier), takes over that part. It cannot simply replace `amortized`, which also skips checks and results that a coupon or a call needs:

| Value | With no underlier |
| :--- | :--- |
| `valid` | The terms are valid, and so are the reference rates and the shares of days in range. Errors in hidden levels, final or lookback, are not read, so they cannot block the page |
| `breakdown`, `endPayment`, `finalLevel`, `chart` | None, as for an amortizing note |
| `scenarioLevels` | A `NoLevels`: the level keys are left out, not set to `NaN` |
| `redemption` | Worked out without waiting for `breakdown` |
| `calculation`, `outcomeSentence` | Built from `redemption`. With no coupon and no call there is none, so both state the repayment alone: "It repays its principal of 1,000 at maturity." |

### Builder

- **Underlier gains the option None.** While a term reads the underlier, None is unavailable and names the first such term: "None (upside participation reads it)".
- **With None, what would read an underlier is unavailable:** those payoff features, the autocall and the contingent coupon, each with "needs an underlier". The holder put, delivery and the fixed payment are already unavailable without participation. Nothing adds an underlier for the reader.
- **Early redemption with None starts with the issuer call,** as it does for a rate underlier. **Silent:** a holder put ticked earlier is dropped then too, as it is on a rank-weighted basket; otherwise it would come back with nothing to read.
- **The missing-underlier message** shows on the Underlier row, which is where it is put right. The builder can reach it one way: typing an adjustment factor other than 100% with None chosen.
- **The outline** shows the Underlier row alone, with no Asset, Basket or Determination rows.
- **Moves to and from None.** **Silent:** `setUnderlierKind` and the `underlier` computed treat any kind that is not a basket or a rate as a single asset, so without these cases None would still state an index, and going back to Single would fail.

  | Move | What carries over |
  | :--- | :--- |
  | Single to None, and back | The asset, its levels and lookback or averaging are held and come back. A cliquet returns to the final date, as it does today on leaving Single |
  | Basket to None | The first asset becomes the held single asset, as on a move to Single today. The other assets are kept |
  | None to Basket | As from Single today: the held asset is first, with the other assets kept |
  | Rate to None | Unavailable while the tiered range return reads the rate. Removing that return goes back to Single, as today |
  | None to Rate | Unavailable, as today, without a tiered range return |
- **The page still opens with Synthetic Index.** Opening on None would block every feature a new reader might add first.

### Names and category

- **Category: none without an underlier.** The Swiss categories describe how a payment follows an underlier. The amortizing note and the plain range accrual notes already have none for this reason. Without the rule, a fixed or floating note would read Yield Enhancement. Products with an underlier keep their category, read or not.
- **Names: no rule changes.** Callable note, Range accrual note and Amortizing note do not rest on an underlier. Two of their reasons mention one, and change only when there is none, as above.

### Samples

The five samples above drop their synthetic underlier, and the notes that say it changes nothing lose that sentence. Slugs, links and payments stay.

The fixed to floating sample also states 100% principal protection. Decision 5 in [floating-coupon.md](floating-coupon.md) added it so that the category would not read Yield Enhancement. With no category that reason is gone, and the term changes no payment, so this proposes to remove it, from the sample and from the matching schema example. Two things are lost, both recorded in that decision: the sample no longer shows the name Principal-protected note, and it no longer differs from the range accrual samples, which state no protection. The model does not need this step, so it can be refused on its own.

## Backward compatibility

- **Existing products:** every product valid today stays valid, with the same payments, words, names and category. The type and the schema only accept more.
- **Code that reads the type or the schema** can no longer assume an underlier. In this repository the compiler finds it. An outside reader of the published schema would have to allow for it; the schema has no version number to signal that.
- **Changed on purpose:** the structure, summary and scenario inputs of the five samples, and the category and one name of the fixed to floating sample.

## Proposed tests

1. **Each term that reads the underlier, alone, with none.** One case for each "Yes" row is refused with exactly one issue on `underlier`. Terms that need another term, such as delivery, are tested with it.
2. **Each combination that reads none is accepted:** principal only; fixed, floating, fixed to floating and range accrual coupons, each as a bullet and with an issuer call; amortization; a deposit with a fixed coupon and an issuer call; protection; a minimum return; an adjustment factor of exactly 1.
3. **Nothing existing changes.** For every sample and schema example that has an underlier, issues, payments, summary, names and category equal values recorded before the change. The payment rule, calculation steps, outcome sentence and name reasons are compared as well. The five samples are kept as test fixtures with their synthetic index, since they are the main examples of an underlier that nothing reads. The recorded values are taken first, from the current commit. *As built, the comparison was run once and is not a test in the repository. The tests hold the five samples to the same payments with and without an index, and check the words that say an underlier is not read.*
4. **The underlier never mattered.** For the five samples, the payments, coupons, months and total with none equal those with the synthetic index at final levels of 1, 50, 100 and 250, called and not called. `maturity` is left out of the comparison, since only the second has one.
5. **Independent figures still hold.** The nine JPMorgan payment paths, the range accrual filings' examples and the Barclays instalments pass with no underlier.
6. **The worked examples** above: 1,136.00, 1,135.00 and 1,045.00.
7. **Scenario.** Each level field given to a product with none is refused, and so is a review level. A product with an underlier is refused without its levels, except an amortizing one in `redemptionOutcome` and `paymentAtEnd`, which accept any.
8. **Words.** For every combination in test 2, the summary, payment rule, steps, outcome and name reasons contain no "underlier", "final level", "initial level", "whatever the level", "Synthetic Index", `NaN` or `undefined`. "Level" alone is allowed: an amortizing note repays in level instalments. With a coupon the steps include the total paid and the returns; without one, the annualised return. The words that `App.vue` builds itself are checked in test 10.
9. **Schema.** The fourth condition joins the table of cases checked against `validateProduct`, one for each "Yes" row and each combination in test 2. A prototype of the condition was run with Ajv: all 55 samples and every schema example passed with their underlier, and without it only the ten that read none did.
10. **In the running app**, by hand, since the project keeps no component tests: every move in the table above; the unavailable options and their reasons; a principal-only product with None; early redemption with None, including after a holder put was ticked and Bullet chosen; an invalid reference rate, and an invalid final or lookback level left behind before choosing None; the message for an adjustment factor; the page text; each of the five samples; the coupon rate chart on a floating note, and still none on a rate underlier with a floating coupon; an empty averaging count, and an empty lookback count, left behind before choosing None; a sample with no underlier loaded after a custom asset, then Single and Basket chosen; the starting note and one hybrid unchanged.

A term added later must be added to `underlierReaders` and to the schema condition. Tests 1 and 9 cover the terms listed here and cannot notice one left out, so AGENTS.md gains a line about it under "Keep the schema current".

## Documentation in the same change

- **Book:** chapter 1 (its definition says a payment depends on "one or more underliers"), 2 (a fixed deposit "is outside this model"), 5 (a section on products with none), 18 (the samples), 22 (the structure and the schema's fourth rule) and 23, with the outline.
- **Schema:** regenerated, with its descriptions and both rule lists. The examples that read no underlier drop it, apart from the starting note, and a callable fixed-rate deposit is added.
- **Book charts:** `npm run book-charts`, since the chart's markup moves. No change to the images is expected.
- **Working documents:** PLAN.md, [underlier-model.md](underlier-model.md), [deposit.md](deposit.md), [amortization.md](amortization.md), [floating-coupon.md](floating-coupon.md), [marketing-names.md](marketing-names.md), [sample-products.md](sample-products.md), and AGENTS.md where it counts the schema's three conditions.

## Assumptions and limits

- **This reverses a scope decision.** PLAN section 21 and [deposit.md](deposit.md) left out the fixed deposit because it is not a structured product, and because an optional underlier would have served that one case. The second reason no longer holds: five samples now need it. The first still does. A plain fixed-rate or floating-rate note, or a deposit, becomes something the model can state. The book should say that it is ordinary debt, and that a call, a range accrual or amortization is what makes such a product worth showing here.
- **A minimum return with no underlier** is a fixed amount at maturity under another name. It is accepted, because it reads nothing and is valid today beside an unread underlier. No sample shows it.
- **An issuer call on stated months is not included.** The fixed-rate note needs it, and an autocall already has it, but it is a separate gap: it is the same with an underlier or without. It was built afterwards, on the same day, and the filing is now a sample ([issuer-call-stated-months.md](issuer-call-stated-months.md)).
- **Not included either:** payoffs linked to a rate beyond the tiered range return, any wider holder put (including a put at a stated price, which would read no underlier), a term above 120 months, and any new coupon.

## Details to settle while building

From the second and third reviews. None changes the model or the rules.

- **An invalid observation count** left behind can throw, because no issue reports it while None is chosen: an averaging count on a move from None to Basket, and a lookback count while None is still chosen. Both held counts are checked directly, and `chart` returns early for None.
- **More page text** mentions a final level or an underlier's feature: the preview line of a callable product, the empty payoff's hint, which suggests upside participation, and the amortizing help line.
- **The repayment sentence** needs a second form for a deposit with a minimum return.
- **`couponClosingSteps`** must still return nothing for an amortizing product. It checks `instalments`, since an absent `maturity` no longer tells the two apart.
- **Loading a sample with no underlier** resets the held single asset and basket to those of a fresh visit, as loading a rate does.

## Decisions

The owner agreed all six as recommended on 31 December 2026.

1. **An optional field, not a "none" kind.** Recommended.
2. **An unread underlier stays valid, and the page still opens with one.** Recommended. Refusing it would be a breaking change.
3. **Plain fixed-rate and floating-rate debt comes into scope as a consequence.** Recommended, with the book saying what it is. The alternative is a rule that refuses it, which would need a definition of "structured" that the sources do not give.
4. **No category without an underlier, and the fixed to floating sample drops its 100% protection.** Recommended. It replaces decision 5 of 30 December 2026 for that sample. The two parts are separate: with no category and the protection kept, the sample would still show Principal-protected note and still differ from the range accrual samples.
5. **The five samples drop their underlier in the same change.** Recommended: otherwise the published examples keep the artificial one.
6. **The rule is a condition in the schema, not only in the validator.** Recommended. The cost is a second statement of the list of terms, held to the first by test 9.
