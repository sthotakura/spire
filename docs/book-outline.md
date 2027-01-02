# Structured Products, Built from Their Parts

This is the working outline for SPIRe's reader-facing book. It is written as
the author's understanding develops. The book uses synthetic examples and
public concepts; it is not a valuation guide, investment advice, or a
guarantee of issuer payment.

The book and the application share vocabulary, but they have different jobs:
the application lets a reader compose a structure, while the book explains
why each part exists and how the rules work. The existing files in `docs/`
remain working research and design records. Reader-facing chapters belong in
`docs/book/`.

## Chapters

| Chapter | Status | Reader-facing chapter | Working material |
| --- | --- | --- | --- |
| 1. What is a structured product? | Draft | [Read chapter](book/01-what-is-a-structured-product.md) | [README](../README.md) |
| 2. Wrapper | Draft | [Read chapter](book/02-wrapper.md) | [Term](term.md), [Deposit](deposit.md), [Certificate](certificate.md) |
| 3. Redemption behaviour | Draft | [Read chapter](book/03-redemption.md) | [Feature map](feature-map.md), [Adjustment factor](adjustment-factor.md) |
| 4. Term | Draft | [Read chapter](book/04-term.md) | [Term](term.md) |
| 5. Underliers | Draft | [Read chapter](book/05-underliers.md) | [Underlier model](underlier-model.md), [Basket](basket.md), [Worst-of](worst-of.md), [Rank-weighted](rank-weighted.md), [A product with no underlier](no-underlier.md), [Settlement](settlement.md) |
| 6. Determination methods | Draft | [Read chapter](book/06-determination.md) | [Averaging](averaging.md), [Lookback](lookback.md), [Cliquet](cliquet.md) |
| 7. Payoff and payment | Draft | [Read chapter](book/07-payoff-and-payment.md) | [Participation and protection](participation-and-protection.md), [Fixed payment](fixed-payment.md) |
| 8. Participation | Draft | [Read chapter](book/08-participation.md) | [Participation and protection](participation-and-protection.md) |
| 9. Principal protection | Draft | [Read chapter](book/09-principal-protection.md) | [Participation and protection](participation-and-protection.md) |
| 10. Cap | Draft | [Read chapter](book/10-cap.md) | [Absolute return](absolute-return.md), [Upside barrier](upside-barrier.md) |
| 11. Buffer | Draft | [Read chapter](book/11-buffer.md) | [Buffer](buffer.md) |
| 12. Barrier | Draft | [Read chapter](book/12-barrier.md) | [Barrier](barrier.md), [Upside barrier](upside-barrier.md), [Daily observation](daily-observation.md), [Worst-of](worst-of.md), [Relative performance](relative-performance.md) |
| 13. Absolute return | Draft | [Read chapter](book/13-absolute-return.md) | [Absolute return](absolute-return.md), [Barrier absolute return](barrier-absolute-return.md) |
| 14. Digital return | Draft | [Read chapter](book/14-digital-return.md) | [Digital return](digital-return.md), [Upside participation above a digital return](participation-above-digital.md), [Wedding cake](wedding-cake.md) |
| 15. Market-linked deposits | Draft | [Read chapter](book/15-market-linked-deposits.md) | [Deposit](deposit.md) |
| 16. Combining payoff features | Draft | [Read chapter](book/16-combining-features.md) | [Feature map](feature-map.md) |
| 17. Reviews and early redemption | Draft | [Read chapter](book/17-reviews-and-early-redemption.md) | [Observation dates](observation-dates.md), [Non-call period](non-call-period.md), [Autocall observation schedule](autocall-observation-schedule.md), [Early redemption rights](early-redemption-rights.md), [Issuer call](issuer-call.md), [Issuer call on stated months](issuer-call-stated-months.md), [Holder put](holder-put.md), [Amortization](amortization.md), [Daily observation](daily-observation.md) |
| 18. Coupons | Draft | [Read chapter](book/18-coupons.md) | [Fixed coupon](coupon.md), [Contingent coupon](contingent-coupon.md), [Floating coupon](floating-coupon.md), [Range accrual](range-accrual.md), [Cash-flow result](cash-flow-result.md), [Daily observation](daily-observation.md) |
| 19. Settlement | Draft | [Read chapter](book/19-settlement.md) | [Settlement](settlement.md), [Names for a call and a coupon](call-and-coupon-names.md) |
| 20. Worked synthetic examples | Draft | [Read chapter](book/20-worked-examples.md) | [Milestone 1](milestone-1.md) |
| 21. Payoff diagrams and scenarios | Draft | [Read chapter](book/21-diagrams-and-scenarios.md) | [Payoff chart](payoff-chart.md) |
| 22. The structure as JSON | Draft | [Read chapter](book/22-structure-as-json.md) | [Underlier model](underlier-model.md) |
| 23. Boundaries of the reference | Draft | [Read chapter](book/23-boundaries.md) | [README](../README.md) |

Draft means reader-facing text exists and is available in the book view; it
does not mean editorial review is complete. Determination and deposits have
their own chapters because each needs an explanation beyond the overview of
underliers and wrappers. The Underliers chapter also covers a product with no underlier. The Wrapper chapter covers the note, the certificate and the
deposit; a certificate is paid by the same rules as a note, and its worked
example is a worst-of autocall certificate. The Coupons chapter covers when a coupon is paid and its rate, the fixed,
contingent, floating and range accrual coupons, a fixed rate before a floating one, and how a return a year reads payments on
several dates. The Principal protection chapter compares an explicit floor with a minimum redemption that
follows from a reduced downside rate, and the Buffer chapter covers the airbag, a buffer with a faster loss past it. Reviews and early redemption also covers a downside barrier observed on every close beside a call
and a contingent coupon.

## Chapter standard

Each chapter should normally include:

1. A public definition in plain language.
2. Why the concept exists.
3. One small synthetic example.
4. A calculation, diagram, or scenario where useful.
5. Relationships to nearby concepts.
6. Clearly labelled example assumptions and scope limits.
7. Open questions only where uncertainty matters to the reader.

Internal implementation debates, rejected alternatives, source-reading notes,
and detailed architecture decisions stay in the working documents.
