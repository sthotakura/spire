# Autocall observation schedule

**Status:** Built (PLAN.md section 55), as proposed below; the five decisions were agreed on 2 December 2026. It had been deferred until a second product showed the need, and the GS Finance note below is that second product.

An autocall is reviewed on a recurring schedule today: a frequency, an optional first review month, and reviews from there to the end of the term. Some notes instead state their call dates one by one, and a recurring schedule cannot reproduce them. This proposal lets an autocall's schedule list its call months directly.

## The notes that need it

Both notes have a three-year term and a single call date about a year in. If the note is not called then, it runs to maturity with no further chance of a call.

- **GS Finance, Market Linked Securities, Auto-Callable with Leveraged Upside Participation and Contingent Downside, on the Nasdaq-100, due 29 November 2029** ([pricing supplement No. 28,269, 25 November 2026](https://www.sec.gov/Archives/edgar/data/886982/000119312526482043/gs-20261130.htm); first read in its [preliminary pricing supplement, 24 November 2026](https://www.sec.gov/Archives/edgar/data/886982/000119312526477502/ndxcal27_prelim.htm)).
  - One call date, 1 December 2027, about month 12 of 36. "If the closing level of the underlier on the call date is greater than or equal to the starting level, the securities will be automatically called", paying $1,000 plus a call premium of 14% ($1,140).
  - If the note is not called, at maturity:
    - above the starting level, $1,000 plus $1,000 × underlier return × 150%, with no cap (the preliminary supplement said at least 150%; the pricing supplement fixes 150%);
    - from 75% up to the starting level, $1,000;
    - below the threshold level of 75%, $1,000 + $1,000 × underlier return, a one-for-one loss.
  - The risk factors confirm the single date: "the closing level of the underlier on dates other than the call date will have no effect on whether your securities are automatically called."
  - The starting level is the close on a strike date two days before the pricing date. No payment depends on that.
- **JPMorgan, Auto Callable Dual Directional Accelerated Barrier Notes on Broadcom, Netflix and ServiceNow** ([424B2, CUSIP 46661PNN3](https://www.sec.gov/Archives/edgar/data/19617/000121390026108070/ea0308125-01_424b2.htm)).
  - One autocall observation in October 2027, about a year after issue, with final valuation in October 2029.
  - Trigger: 90% of each underlying's initial level. Payment on a call: $1,685 per $1,000.
  - The maturity payoff can already be expressed: worst-of, upside and downside participation, absolute return and a downside barrier.

## Why the current schedule cannot express them

The closest form today is an annual schedule from month 12: `{ "frequency": "annual" }, "firstReviewMonth": 12`. On a 36-month term that gives a call in month 24 as well. Take the GS note on a path where the level is 95 in month 12, 120 in month 24 and 120 at maturity:

- the note is not called in month 12, runs to maturity, and pays 1,000 + 1,000 × 20% × 150% = **1,300** in month 36;
- the current model calls it in month 24 and pays **1,140**.

The extra review changes what the note pays.

## The model

An autocall's `schedule` takes one of two forms:

- **Recurring** (today's form, unchanged): `{ "frequency": "monthly" | "quarterly" | "semi-annual" | "annual" }`, with the optional `firstReviewMonth`.
- **Explicit months** (new): `{ "months": [ ... ] }`, the months of the call's reviews, counted from the start of the term.

```json
"redemption": { "kind": "early-redemption", "mechanisms": [{
  "kind": "autocall",
  "schedule": { "months": [12] },
  "trigger": 1,
  "callAmount": 0.14
}] }
```

- **The listed months are the call reviews**, numbered 1 to *k* in order. The months before the first listed month are the non-call period, so an explicit schedule takes no `firstReviewMonth`.
- **The final review is always the end of the term.** It reads the final level and pays the maturity payoff. `callOnFinalReview` keeps its meaning with either form: when it is true, the final review is a call too, numbered *k* + 1. A listed month cannot be the end of the term; that is what `callOnFinalReview` says.
- **The trigger steps once per review, not once per period.** The trigger on review *n* is `trigger + triggerStep × (n − 1)`, including a final review that calls. On `[6, 12, 30]` a 100% trigger stepping −5% is 100% in month 6, 95% in month 12 and 90% in month 30, although 18 months separate the last two. Filings state a threshold for each call date, which this matches.
- **The step is additive.** `triggerStep: -0.05` lowers the trigger by five percentage points of the initial level on each review: 100%, 95%, 90%, 85%. It is not a 5% reduction of the previous trigger, which would give 100%, 95%, 90.25%, 85.74%. This is how `triggerAtReview` already works; the JSDoc, the schema and chapter 19 will say "percentage points" explicitly.
- **A per-year call amount counts from the start of the term**, as it does now: at 10% a year, a call in month 30 pays 25%.
- **Coupons keep their own schedule**, which stays recurring.
- **Months, not dates.** The months are product terms. Calendar dates, business-day rules and postponement belong to issuance, as decided on 2026-11-18 ([PLAN.md](../PLAN.md), Deferred questions). The GS note's call settlement date, three business days after the call date, is not modelled.
- **Scope: the autocall only.** Both sources are autocalls. The issuer call and the holder put keep the recurring form until a source needs otherwise.

## Examples

### Recurring, unchanged

A monthly call from month 6 on a 12-month term: calls in months 6 to 11, and the final review in month 12 pays the maturity payoff.

```json
{ "kind": "autocall", "schedule": { "frequency": "monthly" }, "firstReviewMonth": 6, "trigger": 1, "callAmount": 0.08 }
```

A semi-annual call on a 36-month term whose final review is a call too: calls in months 6, 12, 18, 24 and 30, and in month 36 principal plus 30% at or above the trigger, or the maturity payoff below it.

```json
{ "kind": "autocall", "schedule": { "frequency": "semi-annual" }, "trigger": 1, "callAmount": 0.1, "callAmountBasis": "per-year", "callOnFinalReview": true }
```

### Explicit months: the GS note in full

```json
{
  "wrapper": "note",
  "principalAmount": 1000,
  "term": { "months": 36 },
  "redemption": { "kind": "early-redemption", "mechanisms": [{
    "kind": "autocall",
    "schedule": { "months": [12] },
    "trigger": 1,
    "callAmount": 0.14
  }] },
  "underlier": {
    "kind": "single",
    "components": [{ "asset": { "kind": "equity-index", "name": "Synthetic Index" } }],
    "determination": { "initial": { "kind": "given", "level": 100 }, "final": { "kind": "final-date" } }
  },
  "payoff": {
    "participations": [
      { "direction": "downside", "barrier": { "level": 0.75, "observation": "final" }, "rate": 1 },
      { "direction": "upside", "rate": 1.5 }
    ]
  }
}
```

| Level in month 12 | Final level (month 36) | Ends | Pays |
| :--- | :--- | :--- | ---: |
| 110 | – | Month 12, called | 1,140 |
| 95 (120 in month 24) | 120 | Month 36, not called | 1,300 |
| 90 | 80 | Month 36, barrier not crossed | 1,000 |
| 90 | 60 | Month 36, barrier crossed | 600 |

### Explicit months: the JPMorgan note, excerpt

```json
"schedule": { "months": [12] }, "trigger": 0.9, "callAmount": 0.685
```

### Explicit months, irregular, with a call on the final review

Illustrative; no filing read has this schedule. On a 36-month term:

```json
{ "kind": "autocall", "schedule": { "months": [6, 12, 30] }, "trigger": 1, "triggerStep": -0.05, "callAmount": 0.1, "callAmountBasis": "per-year", "callOnFinalReview": true }
```

| Review | Month | Trigger | Call amount |
| ---: | ---: | ---: | ---: |
| 1 | 6 | 100% | 5% |
| 2 | 12 | 95% | 10% |
| 3 | 30 | 90% | 25% |
| 4 (final) | 36 | 85% | 30% |

## Validation

On a 36-month term:

| `schedule` | Result | Why |
| :--- | :--- | :--- |
| `{ "months": [12] }` | Accept | One call, then the final review. |
| `{ "months": [6, 12, 30] }` | Accept | An irregular schedule. |
| `{ "months": [] }` | Reject | No call month: choose bullet redemption instead. |
| `{ "months": [24, 12] }` | Reject | Months must rise. |
| `{ "months": [12, 12] }` | Reject | A month appears twice. |
| `{ "months": [0, 12] }` | Reject | Every month must be at least 1; month 0 is the start of the term. |
| `{ "months": [6.5, 12] }` | Reject | Months are whole numbers, as the term is. Days would need a day-count convention. |
| `{ "months": [12, 36] }` | Reject | Month 36 is the final review; use `callOnFinalReview`. |
| `{ "months": [40] }` | Reject | After the end of the term. |
| `{ "months": [12] }` with `"firstReviewMonth": 6` | Reject | The listed months already say where the first call is. |
| `{ "frequency": "annual", "months": [12] }` | Reject | The two forms are exclusive. |

- **Schema.** `schedule` becomes a `oneOf` with two named variants, Recurring and Explicit months, each allowing no other keys. Months are `@asType integer` with `@minimum 1`. The other rules above (rising, unique, before the end of the term, no `firstReviewMonth` with explicit months) tie fields together, so they stay in `validateProduct` and are listed in `scripts/product-schema.ts` among the rules only the validator checks.
- **The trigger** must stay above 0% and at most 200% on every review that can call, after its step, as now.
- **Combinations** are unchanged: a barrier observed on every close stays unavailable with an autocall, whichever schedule form it has. *On 31 December 2026* a downside barrier observed that way was allowed, on either form ([daily-observation.md](daily-observation.md)).

## Tests

- **The GS note.** The four paths in the table above, and the filing's Examples 1 to 4 and return table at 150%. The path that is above the trigger only in month 24 is not called.
- **Final review in the step sequence.** On the irregular schedule above, with no call on reviews 1 to 3:
  - final level 86 calls on the final review and pays 1,300;
  - final level exactly 85 calls (the trigger is read at or above) and pays 1,300;
  - final level 84 pays the maturity payoff.
- **Additive step.** The trigger on review 4 is 85%, not 85.74%.
- **Validation.** Each row of the validation table, in the domain tests and in the schema's boundary cases.
- **No regression.** Every existing product, sample and schema example keeps its recurring schedule and its results.

## Interface

- Under the autocall's Reviews, the frequencies and **On stated months**. With stated months a **Months** row, a comma-separated list such as `6, 12, 30`, replaces First review.
- The review table shows the listed months and the final date. The summary sentence names the months ("called in month 12").
- **Final review** keeps its row and meaning with both forms.

## Sample

**Autocallable barrier note with leveraged upside and a single call**, modelled on the GS note, at the 150% its pricing supplement fixes. The ⓘ links to the pricing supplement and says that the starting level is set on a strike date before pricing, and that its 75% threshold level works as a barrier. Tests check the filing's return table and its four worked examples.

## Alternatives not chosen

1. **A bounded recurring schedule** (`lastReviewMonth` or `lastCallMonth`). It needs a fourth field beside the frequency, the first review month and `callOnFinalReview`. "Last review" also reads as the existing "final review", which is the end of the term. It cannot express an irregular schedule such as `[6, 12, 30]`.
2. **A count of reviews.** The reference moved from counts to months once already, for the non-call period ([non-call-period.md](non-call-period.md)).
3. **Explicit months only, replacing the recurring form.** One form is simpler, but every existing product and sample would change, and a long monthly schedule would be a long list.
4. **Converting between the forms.** `{ "months": [6, 12, 18, 24, 30] }` describes the same calls as `{ "frequency": "semi-annual" }`. Both are allowed and neither is rewritten into the other, so a sample keeps whichever form its filing uses.

## Decisions

Agreed on 2 December 2026:

1. Two forms of the autocall's schedule, recurring and explicit months, as above.
2. The autocall only, for now.
3. No `firstReviewMonth` with explicit months; the final review stays the end of the term, with `callOnFinalReview` unchanged.
4. The trigger steps once per review, additively, and the final review that calls is the last review in the sequence.
5. The GS sample at 150%, unless the final pricing supplement is found. It was found, and states 150%.

## Open questions

1. **A bounded recurring call**, such as monthly from month 6 to month 18. It would be a list of 13 months. No source needs a shorter form yet.
2. **Explicit months for the holder put.** Not needed by any source read. The issuer call takes them since 31 December 2026 ([issuer-call-stated-months.md](issuer-call-stated-months.md)).
3. **A second sample from the JPMorgan note.** Its maturity payoff can be expressed; whether to add it is open.

Related: [observation-dates.md](observation-dates.md), [non-call-period.md](non-call-period.md), [contingent-autocall.md](contingent-autocall.md), [issuer-call.md](issuer-call.md).
