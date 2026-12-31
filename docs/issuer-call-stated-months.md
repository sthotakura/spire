# An issuer call on stated months

**Status: agreed with all five recommendations, 4a among them, and built on 31 December 2026** (PLAN.md section 74). "Today" below means before the change. It lets an issuer call list the months it can be made in, as an autocall can ([autocall-observation-schedule.md](autocall-observation-schedule.md)). That document left the issuer call out until a source needed it. One now does.

## What it means

An issuer call is the issuer's right to redeem the product early. The dates on which it holds that right are a term of the product. Most filings read give a first date and then a regular repeat to the end of the term. One gives a single date: if the issuer does not call then, the product runs to maturity.

## The note that needs it

**JPMorgan Chase callable fixed rate notes due 14 August 2030** ([424B2](https://www.sec.gov/Archives/edgar/data/19617/000121390026089327/ea0301996-01_424b2.htm)):

| Term | What the filing says |
| :--- | :--- |
| Interest | 5.00% a year, paid each 14 August from 2027 to maturity, 30/360 |
| Call | "On August 14, 2028 (the “Redemption Date”), we may redeem your notes, in whole but not in part, at a price equal to the principal amount being redeemed plus any accrued and unpaid interest" |
| Maturity | Principal plus any accrued and unpaid interest, "provided that your notes are outstanding and have not previously been called on the Redemption Date" |

As a product: 48 months, a 5% fixed coupon paid yearly, an issuer call in month 24 only, no underlier.

**Why today's schedule cannot state it.** An issuer call repeats at its frequency to the end of the term. The closest form, yearly from month 24, adds a call in month 36 that the note does not have. A scenario called then would pay 1,150 in all, which the filing never pays.

**How strong the evidence is.** This is one filing with one date. No filing was found whose issuer call lists several irregular dates. A search summary says a Bank of America note is callable on 10 February 2028 ([424B2](https://www.sec.gov/Archives/edgar/data/70858/000121390026014031/ea0276335-01_424b2.htm)), but the filing could not be opened, so it is not counted.

## Proposed model

An issuer call's `schedule` takes the type an autocall's has, `CallSchedule`: a frequency, or stated months.

```json
{
  "wrapper": "note",
  "principalAmount": 1000,
  "term": { "months": 48 },
  "redemption": { "kind": "early-redemption", "mechanisms": [{
    "kind": "issuer-call",
    "schedule": { "months": [24] },
    "callAmount": 0
  }] },
  "coupon": { "schedule": { "frequency": "annual" }, "rate": 0.05 },
  "payoff": { "participations": [] }
}
```

### Rules

1. **The listed months are the reviews the issuer may call on**, numbered from 1. A scenario names one by its number, or none, as today.
2. **The end of the term is never a call.** It is not listed, and an issuer call has no `callOnFinalReview`.
3. **The other rules are the autocall's:** whole months from 1, rising, each once, before the end of the term, at least one, no frequency beside them and no `firstReviewMonth`.
4. **A holder put stays on a frequency.** No filing read needs otherwise. Its refusal becomes "Only an autocall or an issuer call can be reviewed on stated months."
5. **Everything else is unchanged:** the call amount and its basis, counted from the start of the term; the order when two mechanisms fall on one month, which already compares months; and the refusal of a barrier observed on every close.

### Payments

| Scenario | Payments | Total |
| :--- | :--- | ---: |
| Not called | 50 in months 12, 24 and 36, and 1,050 in month 48 | 1,200 |
| Called in month 24 | 50 in month 12, and 1,050 in month 24 | 1,100 |

There is no third scenario. A prototype in a scratch copy gave these payments.

### A call between coupon dates

Stated months make it easy to place a call where no coupon is paid, such as month 18 beside this yearly coupon. The filing's words, "plus any accrued and unpaid interest", would then add half a coupon, 25. SPIRe pays principal alone, because a coupon is paid only on its own reviews.

**This is product economics SPIRe does not support, not an issuance detail left out on purpose.** It exists today: a half-yearly call beside a yearly coupon does the same. In this filing, and in every sample with an issuer call, each call date is also a coupon date, so no sample is affected.

The proposal keeps the payment and says what is missing where the payment is worked out. The calculation says only "no coupon review on this date". Beside a non-contingent coupon it would say "no coupon review on this date, and interest accrued to this date is not added". (Agreed as "accrued since the last one", and changed on 31 December 2026, since a call can come before the first coupon.) That covers an autocall and an issuer call, on a frequency or on stated months. A contingent coupon keeps today's words, since it is earned by a test on its review and not day by day. The book says the same.

Refusing such months would be stricter, but would either differ between the two forms or make valid products invalid.

## Alternatives considered

| Alternative | For | Why not |
| :--- | :--- | :--- |
| **A last call month** beside `firstReviewMonth` | Suits a call window, such as monthly from month 6 to 18 | A second way to bound a schedule, on one mechanism only. No filing read needs a window |
| **A single `callMonth`** | The smallest that fits this filing | A third form of schedule, when one that fits exists and is tested |
| **Stated months for the holder put too** | Every mechanism alike | No source. Filings with put dates one by one also state a price for each, which is not modelled |
| **Leave it out** | No change | The model would keep a right the note does not give |

Reusing the type is recommended. The rule for each month, the review numbers and the schema variant exist already.

## Words

The payments come out right in the prototype once the refusal is lifted and the month is read from the list. The words do not:

| Where | In the prototype | Proposed |
| :--- | :--- | :--- |
| Summary | "may call early on the review in month 24 before maturity" | "may call early on the review in month 24 only". Several months: "on the reviews in months 12 and 30 only" |
| Payment rule | "On a review from month 24 before the last, if the issuer calls" | "On the review in month 24, if the issuer calls" |
| Calculation, first step, with no autocall | Missing, since it compares with a frequency | "Call review · Month 24 · The issuer can call in this month only". Several months: "Call reviews · Months 12 and 30". The title is the same beside a holder put. Beside an autocall there is no such step, as today |
| Outcome and the scenario's choices | "review 1 of 2", although the second is maturity | "review 1 of 1": only reviews that can call are counted, as for an autocall ([calculation-path.md](calculation-path.md), decision 11) |
| A month at or after the end of the term | "make it a call with the final review", which an issuer call cannot be | "Month 48 is the end of the term, which is not a call." |

**Links to the outline.** The summary tags stated months with the autocall's schedule concept, whichever mechanism they belong to. An issuer call's months would take the autocall's colour and highlight its row. They take the issuer call's schedule concept instead, and so does the new first step, since the First review row is hidden on stated months.

**Hints in the builder:**

| Hint | Today | Proposed |
| :--- | :--- | :--- |
| The issuer's choice | "The issuer can call on any review except the last, which is the end of the term." | "The issuer can call on any of its call reviews. The end of the term is not one." |
| Reviews, shared by three mechanisms | "An autocall can instead be reviewed on stated months" | "An autocall or an issuer call can instead be reviewed on stated months" |
| The holder's choice | "The holder can put on any review except the last, which is the end of the term, whatever the underlier does." | "The holder can put on any of its put reviews, whatever the underlier does. The end of the term is not one." Added while building, since decision 4a changes that count too |
| Months | Ends with how a stepping trigger moves | The issuer call's Months row has the same hint without that sentence |

**The count today.** An autocall counts only the reviews that can call. An issuer call and a holder put count the end of the term too: quarterly over three years reads "review 1 of 12", although only 11 can be used. If only the issuer call were corrected, a product with both rights would show two lists counted differently, side by side. Decision 4 covers this.

## Affected components

Giving the field the wider type in a scratch copy raised compiler errors on three lines, and no others. With the refusal lifted, two tests failed: the one that says stated months are for an autocall only, and the one that compares the committed schema.

| Component | Change |
| :--- | :--- |
| `src/domain/note.ts` | `IssuerCall.schedule`; the refusal, narrowed to the holder put; the end of term message; `callReviewMonth`, which works a month out from the frequency (compiler) |
| `src/domain/autocall.ts` | None expected |
| `src/content/summary.ts`, `src/content/autocall.ts` | The words above; the first step's test (compiler). **Silent:** the summary, its concept, the rule and the count compile and read wrongly. The off-coupon wording |
| `src/App.vue` | On stated months in the issuer call's Reviews, with a Months row in place of First review, kept apart from the autocall's. Loading a product (compiler). **Silent:** the callable reviews, their months and the note itself are built from the frequency. The hints |
| "Same as the calls" under the coupon | Copies the frequency of whichever call has one, the autocall's first; hidden when none has. **Silent:** it would copy a frequency that is not in use |
| Schema | The issuer call's `schedule` gains the variant. The rule list says "for an autocall or an issuer call". A new example |
| Sample | **Callable fixed rate note**, from the JPMorgan filing, with no underlier |

## Backward compatibility

- Every product valid today stays valid, with the same JSON, payments and names. The schema only accepts more.
- With decision 4 as recommended, the count changes in the outcome sentence and the scenario's choices of every issuer call and holder put. Four existing assertions change: two in `autocall.test.ts` and two in `holder-put.test.ts`.
- With decision 3 as recommended, the calculation gains words when a call falls between the dates of a non-contingent coupon. No sample with an issuer call does this.
- The hints change as listed.
- A recurring schedule and the same months listed one by one pay the same, and neither is rewritten as the other.

## Proposed tests

1. **The filing:** both scenarios above, payment by payment. Calling on review 2 is refused.
2. **The same calls in both forms:** quarterly from month 24 of 36, and months 24, 27, 30 and 33, pay the same for every choice, with a fixed, a floating and a contingent coupon.
3. **Irregular months** 12 and 30 of 48, with a per-year call amount: 10% a year pays 25% in month 30. Synthetic, since no filing has such a schedule.
4. **Two mechanisms:** an autocall and an issuer call each on stated months, called on the same month, where the issuer's call comes first, and on different months. Also one on stated months beside one on a frequency, and an issuer call on stated months beside a holder put.
5. **A call between coupon dates** pays principal and the call amount only, and the calculation says accrued interest is not added: for a fixed, a floating and a range accrual coupon, in both schedule forms. Beside a contingent coupon the words are today's.
6. **Validation:** each row of the autocall's validation table, for an issuer call, with its own end of term message. A holder put on stated months is still refused.
7. **Words:** each row of the table above, with one month and with several, beside an autocall and beside a holder put, and no `NaN` or `undefined`. The concept of each phrase is checked as well as its text.
8. **Schema:** the boundary cases an autocall's stated months have, for an issuer call.
9. **Nothing existing changes:** the samples and schema examples compared before and after the change, apart from the words in decisions 3 and 4.
10. **In the running app, by hand:** switching the issuer call between the forms, with and without an autocall on stated months; an empty and a half-typed list; a chosen review that a shorter list removes; the coupon's "Same as the calls"; loading the sample, then another; the hints; and the highlight on the issuer call's rows.

## Documentation in the same change

- **Book:** chapter 17 says in two places that stated months are the autocall's, describes an issuer call by a frequency and a first review only, and gains the note and the accrued interest limit. Chapter 18 gains the sample. Chapter 22 says which mechanisms take the form. The outline's row for chapter 17 links this document.
- **Schema:** regenerated, with the JSDoc of `IssuerCall`, `ExplicitSchedule` and `CallSchedule`, which name the autocall alone.
- **Working documents:** PLAN.md, [autocall-observation-schedule.md](autocall-observation-schedule.md), [issuer-call.md](issuer-call.md), [no-underlier.md](no-underlier.md), [non-call-period.md](non-call-period.md), [feature-map.md](feature-map.md), [sample-products.md](sample-products.md) and README.md.

## Limits

- **Issuance details stay out:** the calendar dates, the notice of at least 5 business days, the business day convention and 30/360.
- **The issuer's reason to call** is not modelled; a scenario states whether it does.
- **The sample is ordinary debt with a call,** as [no-underlier.md](no-underlier.md) allows. The call is what makes it worth showing.

## Decisions to agree

1. **Reuse the autocall's stated months for an issuer call.** Recommended.
2. **Leave the holder put on a frequency.** Recommended.
3. **Leave the payment of a call between coupon dates as it is, and say in the calculation and the book that accrued interest is not added.** Recommended. The alternatives are to refuse such a call, or to propose accrued interest separately.
4. **Which mechanisms count only the reviews that can be used.** No filing asks for this, and it can be a change of its own.
   - **a. Issuer calls and holder puts, in both forms.** Recommended: the only choice where every mechanism counts alike.
   - **b. Issuer calls only.** A holder put beside one counts differently.
   - **c. Stated months only.** No existing words change, but the two forms of an issuer call count differently.
5. **Add the JPMorgan sample.** Recommended.

## Open question

**Accrued interest on a call between coupon dates.** This filing gives the rule in general words, but its one call date is a coupon date, so it gives no figure to check.
