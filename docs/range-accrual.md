# Range accrual

Proposed and agreed on 5 December 2026, from one public note. A range accrual coupon is a coupon that accrues only for the days on which a reference stays within a range: each period pays the coupon rate times the share of the period's days that were in range. It is the third way a coupon can be paid, beside non-contingent and contingent ([feature-map.md](feature-map.md), [book chapter 18](book/18-coupons.md)). This document covers a range accrual at a fixed rate, on a reference rate, with an upper bound and an optional lower bound. It does not cover a fixed rate for an initial period before the accrual starts, a lower bound without an upper one, a range accrual on a floating rate or on an equity index, or a dual range accrual.

## What it means

A **contingent** coupon is all or nothing on a review: the underlier is at or above the barrier on that date, or it is not. A **range accrual** coupon is tested on every day of the period, not on one date, and pays in proportion: if the reference was in range on 81 of a period's 90 days, the period pays 81 ÷ 90 of the full coupon. A period entirely in range pays the full coupon; a period entirely out of range pays nothing; there is no memory, since nothing is missed in whole.

The **range** is stated on the reference's level. In the note read it is an upper bound on a Treasury rate: a day counts when the rate is at or below 5.00%. The holder is in effect betting that the rate stays low, and is paid a high coupon for taking that risk. The note pays principal at maturity, whatever the rate does, and the issuer may call it on any quarterly date after the first year. An issuer is most likely to call when the coupon is high to pay, which is when the rate stays in range, so the holder tends to keep the note when its coupon has fallen.

## Established concepts

One public note was read on 5 December 2026, through a summarising fetch tool: **JPMorgan Chase Financial Company LLC, guaranteed by JPMorgan Chase & Co., Callable Range Accrual Notes linked to the 10-Year CMT Rate due January 22, 2046**, pricing supplement dated 20 January 2026, CUSIP 48136JF74 ([424B2](https://www.sec.gov/Archives/edgar/data/1665650/000121390026006269/ea0273634-01_424b2.htm)). $1,000 notes, a 20-year term, quarterly interest on 30/360.

| Finding | Source |
| :--- | :--- |
| **The period's rate is the full rate × the share of days in range.** The defined terms are "Actual Days", the calendar days in the interest period, and "Variable Days", the days on which the accrual provision is met. The examples: "10.25% × (81/90) = 9.225% per annum"; 90 of 90 days gives 10.25%; 0 days gives 0.00%. The formula itself is printed as an image, which the fetch could not read; the three examples are the evidence. | JPMorgan |
| **A day is in range when the reference is at or below the bound.** "equal to or less than 5.00%". The bound is a level of the rate, not a fraction of a starting level. | JPMorgan |
| **Every calendar day counts, and the reference is read on business days.** A day that is not a U.S. Government Securities Business Day takes the rate of the business day before it. | JPMorgan |
| **The rate is frozen before each payment.** For the period starting five business days before each interest payment date, the rate of the day before that period is applied to every day in it. | JPMorgan |
| **A call pays principal plus the accrued coupon.** "100% of the principal amount being redeemed plus any accrued and unpaid interest", on any quarterly redemption date from 22 January 2027, in whole, on five business days' notice. Calls fall on interest payment dates, so the accrued coupon is that period's coupon. | JPMorgan |
| **Maturity pays principal.** "the outstanding principal amount of your notes plus any accrued and unpaid interest". No payoff reads the reference. | JPMorgan |
| **The first year pays a fixed rate.** 10.25% a year to 22 January 2027, with the accrual provision not applied; then 10.25% × the share of days in range, at least 0% and at most 10.25%. | JPMorgan |

Two more documents were read on 5 December 2026, after the build, and added as samples:

- **BofA Finance LLC, guaranteed by Bank of America Corporation, 10-Year Constant Maturity Treasury Rate-Linked Range Accrual Notes due May 20, 2036**, final pricing supplement dated 15 May 2026, CUSIP 09711CBP8 ([424B2](https://www.sec.gov/Archives/edgar/data/70858/000191870426013583/form424b2.htm)), read through a summarising fetch tool. "8.80% per annum times N/ACT", where N and ACT count U.S. Government Securities Business Days, not calendar days; a range "greater than or equal to 0.00% and less than or equal to 5.20%" (one passage says 5.00%); the rate fixed from the third such day before each payment; 30/360; an issuer call on each quarterly date from 20 May 2029 at principal plus accrued interest; principal at maturity. Its table for 66 days: 0, 15, 30, 45, 60 and 66 accrual days give 0%, 2%, 4%, 6%, 8% and 8.80%.
- **The Bank of Nova Scotia, CORRA Linked Range Accrual Deposit Notes (CAD), due June 24, 2027**, final terms dated 18 June 2025 ([PDF](https://www.scotiabank.com/content/dam/scotiabank/canada/en/documents/about/investors-shareholders/funding-programs/CA06418Y6F08.pdf)), read as text extracted from the PDF. "Principal Amount × Coupon Rate × (N ÷ D) × Day Count Fraction" at 3.90% a year, with N and D counting calendar days, a day that is not a business day taking the prior business day's rate, and each day reading CORRA two business days back; a range "greater than or equal to 2.00% and less than or equal to 3.30%"; 90/360 unadjusted; no call; 100% of principal at maturity; not CDIC-insured. Its examples on $100: 92 of 92 days $0.9750, 58 of 93 days $0.6080 (0.60806 rounded down), 0 of 91 days $0.00.

Both confirm the formula and the share of days as the scenario input: the three notes count days three ways, and each reduces to a share. Both have a **lower bound** as well as an upper one, inclusive at both ends. At the user's request the lower bound was added the same day, as an optional `lowerBound` (open question 2).

Other terms of the note: $7,000,000 issued, $30.286 a note in fees and commissions, an estimated value of $940.80 a note, and the 10-Year CMT Rate at 4.30% on the pricing date. These bear on value and issuance, not on the terms modelled here.

## The model

A coupon gets an optional `accrual`, beside the `barrier` of a contingent coupon. A coupon with an accrual is a range accrual coupon.

```ts
coupon: {
  schedule: { frequency: 'quarterly' },
  rate: 0.08,
  accrual: { reference: 'Synthetic 10-year rate', upperBound: 0.05 },   // lowerBound absent
}
```

- **`reference`**: the name of the reference whose level decides the days in range. It is a label, as a floating rate's reference is: no market data is read, and a scenario states the outcome.
- **`upperBound`**: the level, as a rate a year, at or below which a day is in range.
- **`lowerBound`**: optional, the level at or above which a day is in range, below the upper bound. Added after the BofA and Scotiabank notes; absent, a day is in range however low the reference is.

A review pays principal × rate × share of days in range × months between reviews ÷ 12. The share for each coupon review is a **scenario input**, from 0 to 1, as the floating coupon's reference rate is: the reader states what share of the period's days the reference turned out to be in range. Which days count, on calendar or business days, the carry over weekends and holidays, any lookback and the frozen rate before each payment, is day counting: a matter of issuing and calculating the note, not of the product, and outside this reference. The product states what is counted, the days in range against its bounds; the scenario states the share that counting produced. This follows the daily close barrier, where the scenario states the lowest close and not every close.

The bound is therefore not read by the calculation: it is a term that tells the reader what the share counts, shown in the summary, the review table heading and the calculation.

## The rules

1. A range accrual coupon has a fixed rate in this reference. Range accrual says when the coupon is paid and floating how its rate is set, so the two could combine; no note read has both.
2. A range accrual coupon has no barrier, and so no memory: it is not contingent.
3. Amortization needs a non-contingent coupon at a fixed rate, so it does not take a range accrual: its level instalments need the same coupon on every review.
4. Each bound is a rate a year from −5% to 20%, a lower bound below the upper one, the limits of this reference on a reference rate, not of the product type. The reference's name must not be blank.
5. The scenario gives a share of days in range from 0 to 1 for every coupon review, including those after a call, which are not read, as it gives a floating coupon's reference rates.

## Synthetic worked example

A ten-year note, principal 1,000, a coupon of 8% a year, quarterly, accruing on each day a synthetic 10-year rate is at or below 5%, and an issuer call on any quarterly review from month 12. Maturity pays principal.

| Review | Month | Days in range | Coupon |
| ---: | ---: | ---: | ---: |
| 1 | 3 | 100% | 20.00 |
| 2 | 6 | 90% (81 of 90) | 18.00 |
| 3 | 9 | 50% | 10.00 |
| 4 | 12 | 0% | 0.00 |
| 5 | 15 | 100% | 20.00 |

Each coupon is 1,000 × 8% × share × 3 ÷ 12. Called in month 15, the note pays 1,000 + 20.00 then, after 48.00 in coupons in months 3 to 9, and 68.00 in coupons in all.

## Interface

- **Type.** A third option, Range accrual, beside Non-contingent and Contingent. Under it, Reference (a name); Range, At or below a level or Between two levels; Lower bound (a rate a year, read at or above) for Between; and Upper bound (a rate a year, read at or below). Range accrual says "not with a floating rate" beside Floating, and Floating says "not with a range accrual"; Amortization says "not with a range accrual".
- **Review table.** It appears for a range accrual even where no level is read, with a Days in range column on each coupon review, in percent, starting at 100%, and a Same share for every review action.
- **Calculation and payments.** Each review's coupon is worked out with its share; the payments table and the annualised return need no change.
- **Chart.** The payoff chart adds the last review's coupon at its share at every final level, as for a floating coupon.
- **Summary.** "On each coupon review it also pays a range accrual coupon of 8% a year, in proportion to the days the Synthetic 10-year rate is at or below 5%."

The row was first labelled Paid when, as section 51 of PLAN.md named it. On 5 December 2026 the user found that confusing beside a range accrual, which decides how much a review pays rather than whether it pays, and it became Type.

## Decisions agreed

Agreed on 5 December 2026. The user asked to build the range accrual on its own first, and to leave other coupon kinds and a switch from one coupon type to another for later.

1. **Range accrual as a third way the coupon is paid**, at a fixed rate only.
2. **An upper bound only**, at or below, as the note read has. Extended the same day with an optional lower bound, read at or above, after two more notes (open question 2).
3. **The share of days in range as the scenario input** for each coupon review, not a path of daily rates.
4. **No initial fixed period in this step.** The note read pays a fixed rate for its first year; a coupon that switches from one kind to another is a later step, with the fixed-to-floating note (Morgan Stanley No. 6,751) in [floating-coupon.md](floating-coupon.md).
5. **The term limit stays 120 months.** The note read runs 20 years; the sample runs ten.

## Assumptions

- The rate formula is taken from the filing's three examples, since the formula itself is an image. It should be checked against the filing before the examples become more than a test of the arithmetic.
- Each period is a whole number of months and pays months ÷ 12 of a year, as 30/360 gives. The share of days in range uses calendar days, which differ from period to period (90, 91, 92); the scenario states the share, so the reference needs no calendar.
- The note was read through a summarising fetch tool; its terms were quoted, and its examples are copied as printed.

## Open questions

1. **An initial fixed period**: a rate that applies for the first periods before the accrual begins, here the same 10.25%. Part of the later step on switching coupon types.
2. **A lower bound or a range with both bounds.** The BofA and Scotiabank notes have both, inclusive at both ends: 0.00% to 5.20%, and 2.00% to 3.30%. Built on 5 December 2026 at the user's request: an optional `lowerBound`, a day in range when lower ≤ reference ≤ upper, beside the required upper bound. A lower bound without an upper one, as an equity range accrual might have, is still open.
3. **A range accrual on an equity index**, where the range would be a fraction of the initial level, and on a floating rate.
4. **A dual range accrual**, which tests two references on the same day ([feature-map.md](feature-map.md)).
5. **A name.** A Range accrual note chip, under the issuer-title vocabulary, was added with the samples on 5 December 2026, since all three notes read put "Range Accrual Notes" in their title. For review.

## Pending until a source

Agreed on 5 December 2026: what is built stays as it is, and each gap below waits until a public document is found that the reference can model from, with its terms and, ideally, worked examples. Each says what would settle it. None is scheduled.

| Gap | Today | Needs | Seen so far |
| :--- | :--- | :--- | :--- |
| **A fixed rate for the first periods**, before the accrual starts | The JPMorgan sample accrues from the first quarter; its ⓘ says so | How a coupon switches was decided for fixed-to-floating on 30 December 2026: `initialFixedPeriod` on the coupon, which needs a floating rate ([floating-coupon.md](floating-coupon.md)). Allowing it before an accrual is a step of its own. The JPMorgan note (first year at 10.25%, then 10.25% × days in range) is a source for the range accrual case, but its formula is an image | JPMorgan 10-Year CMT note |
| **A lower bound with no upper bound** | Not allowed: the upper bound is required | A note whose range is only "greater than or equal to" a level, with its formula and examples | None. All three notes read have an upper bound |
| **A bound read strictly**, "less than" or "greater than" | Both bounds are inclusive | A note that excludes the level itself, so the reference needs a term for it | None. All three notes read are inclusive |
| **A range on an equity index**, a fraction of the initial level | The reference is a rate, a name with a scenario share | An equity-linked range accrual note: how the range is set, whether the index is read on calendar or trading days, and how it sits beside an equity payoff | None read. SEC titles mention them ([feature-map.md](feature-map.md)) |
| **A range accrual at a floating rate**, the reference rate plus a spread × days in range | Range accrual needs a fixed rate | A note that states both, and the order of the floor, cap and accrual | None read |
| **A dual range accrual**, two references in range on the same day | One reference | A filing such as Citi's Callable Dual Range Accrual Notes, read in full | Citi 424B2 linked from [feature-map.md](feature-map.md), not yet read |
| **A step-up or step-down rate**, a different coupon rate or range by period | One rate and one range for the whole term | A note with a schedule of rates or ranges | None read |
| **A call that pays more than principal**, or a holder put, on a range accrual note | An issuer call at principal plus that period's coupon; the call amount term exists but no note read uses it | A note with a call premium or a put | None read |
| **Terms beyond 120 months** | The limit of this reference; the JPMorgan sample runs 10 years of 20 | A decision to raise the limit for all products, kept at 120 when the amortizing note was built | JPMorgan (20 years) |

**Issuance, not a gap.** Day counting is not on this list: calendar or business days, what a day the reference is not published takes, a lookback (Scotiabank, two business days) and a cut-off before payment (JPMorgan five, BofA three) are issuance concerns, decided when a note is issued and calculated, not terms of the product (the user, 5 December 2026). The three notes count days three ways and the product model is the same for each; the scenario's share is where their result enters. They are recorded under Established concepts as what the notes say, not as terms to build. **Rounding** is treated the same way for now (the user, 5 December 2026; to be revisited if that changes): BofA rounds the period's rate to the nearest hundred-thousandth of a percent and Scotiabank prints $0.6080 for $0.60806, but how the calculation agent rounds a figure is part of calculating the note, so the reference pays unrounded amounts.

Small matters left open in the interface, for review rather than for a source: the Range accrual note chip (open question 5); the review table rendered twice in the page, which predates this work; and the README, which lags in other places too.
