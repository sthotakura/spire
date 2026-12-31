# Wrapper

The wrapper is the contractual form in which a structured product is issued.
SPIRe distinguishes a **note**, a **certificate** and a **deposit**. The wrapper helps
describe the issuer's promise and the conditions around repayment, but it does
not by itself determine how an underlier's performance changes the payment.

## Note

A note is a debt security of its issuer. Its payment is defined by the note's
terms, and payment depends on the issuer's ability to pay. In this book's
basic example, the note has bullet redemption: it makes one payment at
scheduled maturity.

The note wrapper does not mean that the holder owns the linked equity or index.
The underlier is a reference for calculating the payment.

## Certificate

A certificate is also a debt security of its issuer, and its holder likewise
depends on the issuer's ability to pay. It is the form European issuers
commonly give to structured products. A certificate with a denomination states
every payment per certificate, as a note states its payments per note, and its
terms decide what it pays. The same terms on a note and on a certificate pay
the same amounts on the same dates. Choosing between them changes the name of
the instrument, not the payment.

Some certificates are formally exercised at the end of their life. Where the
terms say that exercise is automatic, the holder does nothing: the certificate
settles on its own, as a note matures. This book's certificates are exercised
automatically and settle in cash.

Some certificates have no fixed term and pay the underlier's price times a
ratio, with no denomination. Those differences belong to the term, redemption
and payoff, not to the name, and this book does not model them. In the United
States, "certificate" more often means a certificate of deposit, which is a
deposit.

### Example: a worst-of autocall certificate

A synthetic certificate of EUR 1,000, bought at par, with a term of 24 months,
on two synthetic stocks, Synthetic Equity A and Synthetic Equity B, each with an
initial level of 100. Its performance on any date is the worse of the two
stocks' ratios of their level to their initial level.

- **Coupon.** 9.6% a year, paid monthly while the certificate is outstanding:
  EUR 8 a month, including the month it is called or reaches the end of its
  term.
- **Autocall.** Reviewed in months 6, 9, 12, 15, 18 and 21. On the first review
  where both stocks are at or above 100% of their initial levels, it pays
  EUR 1,000 plus that month's coupon and ends. No later coupon is paid.
- **At the end of the term**, if never called, the worse final ratio decides
  the redemption. At or above 60%, it pays EUR 1,000. Below 60%, it pays
  EUR 1,000 × that ratio, which is never less than zero. The final EUR 8 coupon
  is paid in either case.

| Scenario | Last payment | All payments |
| :--- | ---: | ---: |
| Called in month 6, with the stocks at 100 and 105 | Month 6: 1,000 + 8 = 1,008 | 5 × 8 + 1,008 = 1,048 |
| Never called, worse final ratio 60% | Month 24: 1,000 + 8 = 1,008 | 23 × 8 + 1,008 = 1,192 |
| Never called, worse final ratio 45% | Month 24: 450 + 8 = 458 | 23 × 8 + 458 = 642 |
| Never called, worse final ratio 0% | Month 24: 0 + 8 = 8 | 23 × 8 + 8 = 200 |

At month 6, levels of 99 and 105 do not call it: the worse ratio is 99%. A
note with the same terms pays exactly the same. Open the
[Worst-of autocall certificate](https://sthotakura.github.io/spire/?example=worst-of-autocall-certificate)
in the builder, and switch its wrapper to Note to compare.

## Deposit

A market-linked deposit is a bank deposit whose return is linked to an
underlier. The bank repays the principal in full at the end of the term under
the stated deposit terms, with any linked return determined by the payoff
rules. Any amount above an applicable protection or insurance limit remains
subject to the bank's ability to pay.

SPIRe treats a deposit as a distinct wrapper because its repayment behaviour is
not the same as a note's.

A deposit that pays a fixed rate and reads no underlier is ordinary bank debt,
not a structured product. SPIRe can state one, because the same parts describe
it. What makes such a deposit worth showing is a term beside the interest: a
deposit of 1,000 for three years at 4.5% a year, paid quarterly, that the bank
may call at principal on any quarterly review from month 12 pays 1,135.00 in all
if it is held to maturity, and 1,045.00 if it is called in month 12.

## What the wrapper does not decide

The wrapper should not be used as a shortcut for the rest of the structure.
These are separate questions:

- When does the product redeem?
- What underlier is observed, if any?
- How are its initial and final levels determined?
- How does the payoff treat a rise or fall?

Those answers belong to redemption, underlier, determination, and payoff
respectively.

## Example assumption

The examples in this book use synthetic products and simplified contractual
rules. They do not reproduce an issuer's document, operational workflow, or
proprietary terminology. The certificate example's dates fall on whole months,
with no business-day adjustment or market disruption, and the reference does not
model its currency: the builder shows its amounts without one.
