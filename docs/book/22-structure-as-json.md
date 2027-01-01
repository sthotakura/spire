# The structure as JSON

JSON expresses the terms as data. The structure shown by SPIRe mirrors the
conceptual outline: wrapper, principal and term, redemption, underlier, and
payoff. A product none of whose terms reads an underlier can leave `underlier` out.

## A complete synthetic structure

```json
{
  "wrapper": "note",
  "principalAmount": 1000,
  "term": { "months": 36 },
  "redemption": { "kind": "bullet" },
  "underlier": {
    "kind": "single",
    "components": [
      { "asset": { "kind": "equity-index", "name": "Synthetic Index" } }
    ],
    "determination": {
      "initial": { "kind": "given", "level": 100 },
      "final": { "kind": "final-date" }
    }
  },
  "payoff": {
    "participations": [
      { "direction": "downside", "buffer": 0.1, "rate": 1 },
      { "direction": "upside", "rate": 1.5, "cap": 0.2 }
    ]
  }
}
```

## A product with reviews

A product that can end early has a redemption of the kind `early-redemption`, with a list of `mechanisms`, the ways it can end early. An autocall is one mechanism, and carries its own review schedule,
the trigger and the call amount. The `payoff` is the
maturity payoff, paid at the end of the term if the product is not called. It
does not apply to a call, which pays principal plus the call amount.

The autocall has four more terms, each with a default that applies when it is
left out: a `firstReviewMonth` of one period (the first review is a month in,
for monthly reviews), a `triggerStep` of 0 (one trigger on every review), a
`callAmountBasis` of `"flat"` (the same call amount on every call) and
`callOnFinalReview` of `false` (the last review pays the maturity payoff). The
example leaves them out, so it is the shortest form. The reference's own
structure states all four, so what the outline shows is also what the JSON says.

An autocall's schedule can list its review months instead of a frequency. Here
the note can be called only in month 12 of a 36-month term, and the end of the
term is the final review after it. An autocall on stated months has no
`firstReviewMonth`, since its first listed month is its first review:

```json
"redemption": { "kind": "early-redemption", "mechanisms": [{ "kind": "autocall", "schedule": { "months": [12] }, "trigger": 1, "callAmount": 0.14 }] }
```

An issuer call is another mechanism. It has a schedule too, and it has no trigger, because nothing tests a level. Its terms are `schedule`, `firstReviewMonth`, `callAmount` and `callAmountBasis`. Here the issuer may call quarterly from month 9:

```json
"redemption": { "kind": "early-redemption", "mechanisms": [{ "kind": "issuer-call", "schedule": { "frequency": "quarterly" }, "firstReviewMonth": 9, "callAmount": 0.02, "callAmountBasis": "flat" }] }
```

An issuer call can list its months as an autocall can, and then has no `firstReviewMonth`. Here the issuer may call in month 24 only:

```json
"redemption": { "kind": "early-redemption", "mechanisms": [{ "kind": "issuer-call", "schedule": { "months": [24] }, "callAmount": 0 }] }
```

Which review the issuer calls on is not in the structure. It is a scenario, like the final level. A product can list an autocall and an issuer call together, each with its own terms. The order of the list has no meaning.

```json
{
  "wrapper": "note",
  "principalAmount": 1000,
  "term": { "months": 12 },
  "redemption": { "kind": "early-redemption", "mechanisms": [{ "kind": "autocall", "schedule": { "frequency": "monthly" }, "trigger": 1, "callAmount": 0.08 }] },
  "underlier": {
    "kind": "single",
    "components": [
      { "asset": { "kind": "equity-index", "name": "Synthetic Index" } }
    ],
    "determination": {
      "initial": { "kind": "given", "level": 100 },
      "final": { "kind": "final-date" }
    }
  },
  "payoff": {
    "participations": [{ "direction": "downside", "rate": 1 }]
  }
}
```

A bullet product's `redemption` is `{ "kind": "bullet" }`, with no schedule. Any
redemption can also state an `adjustmentFactor`, which is 1 when absent: see
[Redemption behaviour](03-redemption.md). The chapter on [reviews and early redemption](17-reviews-and-early-redemption.md)
explains the terms.

A coupon is a key of its own, beside the redemption and the payoff, with its own
schedule, so it can be reviewed on other dates than the call, and a bullet
product can have one:

```json
"coupon": { "schedule": { "frequency": "monthly" }, "rate": 0.12, "barrier": 0.7, "memory": true }
```

A fixed coupon is a coupon with no barrier, and so no memory:

```json
"coupon": { "schedule": { "frequency": "quarterly" }, "rate": 0.1172 }
```

A floating rate is an object in place of the number: the name of its reference
rate, the spread and the floor, and any cap. Its level on each review is not a
term, so it is not in the structure:

```json
"coupon": { "schedule": { "frequency": "quarterly" }, "rate": { "reference": "Synthetic overnight rate", "spread": 0.0275, "floor": 0 } }
```

A fixed rate before the floating one is an `initialFixedPeriod` beside it: its
rate a year and its length in months from the start of the term:

```json
"coupon": { "schedule": { "frequency": "quarterly" }, "initialFixedPeriod": { "rate": 0.041, "months": 12 }, "rate": { "reference": "Synthetic overnight rate", "spread": 0.0075, "floor": 0 } }
```

A range accrual adds an `accrual` beside a fixed rate: the name of its reference
and the upper bound of its range, as a rate a year, with any lower bound beside it. The share of each period's
days in range is not a term, so it is not in the structure either:

```json
"coupon": { "schedule": { "frequency": "quarterly" }, "rate": 0.1025, "accrual": { "reference": "Synthetic 10-year rate", "upperBound": 0.05 } }
```

```json
"coupon": { "schedule": { "frequency": "quarterly" }, "rate": 0.039, "accrual": { "reference": "Synthetic overnight rate", "upperBound": 0.033, "lowerBound": 0.02 } }
```

The chapter on [coupons](18-coupons.md) explains the terms.

Amortization is a mechanism of early redemption too, with its own schedule and
its method, `"level-payment"`. It needs a fixed coupon on the same schedule, and
an empty payoff:

```json
"redemption": { "kind": "early-redemption", "mechanisms": [{ "kind": "amortization", "schedule": { "frequency": "quarterly" }, "method": "level-payment" }] }
```

A holder put is a mechanism of early redemption with a schedule and an optional
first review, and no payment term: it pays the payment at maturity read at the
put review's level. It needs a tracker, 100% participation each way and nothing
else. Whether the holder puts, and the level on that review, are scenario
inputs, so they are not in the structure:

```json
"redemption": { "kind": "early-redemption", "mechanisms": [{ "kind": "holder-put", "schedule": { "frequency": "monthly" }, "firstReviewMonth": 1 }] }
```

## Reading the terms

Rates are fractions: `1.5` means 150% participation; `0.2` means a 20% cap.
The cap belongs to upside participation and the buffer to downside
participation. Determination belongs to the underlier because it specifies
how the return is measured.

Other sub-features nest the same way. An upside barrier and its rebate belong
to upside participation, and the barrier is listed before the rate because the
payment checks it first. This and the next block are excerpts, not complete
structures:

```json
{ "direction": "upside", "barrier": { "level": 1.3, "observation": "final", "rebate": 0.02 }, "rate": 0.8 }
```

The level is a fraction of the starting level, so `1.3` is 130%. The rebate is
a return on principal, so `0.02` is 2%. The `observation` is `"final"` when the
barrier reads the final level, or `"daily-close"` when it reads every close from
pricing to the final date. The lowest or highest close that a daily barrier
reads is a scenario input and, like the final level, is not stored here. A
downside barrier with `"daily-close"` can be beside an autocall and a contingent
coupon; the other barriers with it cannot.

Absolute return in both directions is a payoff of its own, beside the
participations, and the two barriers belong to it. Each barrier has its own
level and observation, so the two sides can differ:

```json
"barrierAbsoluteReturn": { "rate": 1, "lowerBarrier": { "level": 0.8, "observation": "daily-close" }, "upperBarrier": { "level": 1.25, "observation": "daily-close" }, "conditionalReturn": 0.02 }
```

The conditional return is optional; without it, reaching a barrier leaves only
principal.

A digital return is a feature of the payoff too, beside the participations, and
its barrier belongs to it. The `observation` is `"final"` when the barrier reads
the final level, or `"daily-close"` when one close below it loses the digital return:

```json
"digitalReturn": { "amount": 0.26, "barrier": { "level": 0.7, "observation": "final" } }
```

The amount is a return on principal, so `0.26` is 26%. The level is a fraction of
the starting level, from above 0 up to `1`, and is met at or above it.

Upside participation can measure the rise from the digital return, and it then
needs one. Without the key, the rise is measured from the initial level:

```json
{ "direction": "upside", "rate": 1.5, "measuredFrom": "digital-return" }
```

The hypothetical final level is not stored in this structure. It is a
scenario input, supplied when calculating a payment. Likewise, lookback and
averaging observations are inputs rather than known future outcomes in the
terms. The payment is a derived result.

## The schema

The structure has a [JSON Schema](https://sthotakura.github.io/spire/product.schema.json)
that lists every variant and feature this reference supports: the three kinds of
underlier (single, basket and rate), the ways of measuring each end, the participations and the features
that belong to each, and barrier absolute return. It also gives each term's
description and its numeric limits, such as a lower barrier between 0% and 100%
of the initial level and a term of 1 to 120 whole months. It is generated from
the same types the calculation uses, so it changes whenever a feature is added.

It also carries an example product for each family of features, and each one
passes both the schema and the validation.

A schema describes shape and ranges. It states four rules that tie fields
together: a product with a term that reads an underlier has one, barrier
absolute return replaces participation, a deposit has no
downside participation or principal protection, and the ranges of a tiered
range return are rates on a rate underlier and fractions of the initial level
on any other. It leaves the others to the
validation that runs before a payment is calculated, for example that a buffer
and a barrier cannot both apply to one downside participation. The schema's own
description lists which rules are in it and which are not.

## Scope

This is SPIRe's public learning representation, not an industry standard
schema or an issuance record. Validation checks the supported combinations
and required terms before calculating a payment.
