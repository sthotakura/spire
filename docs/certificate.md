# Certificate

Research into whether a certificate is a wrapper of its own, beside the note and the deposit. Certificate is now a selectable wrapper, built on 14 December 2026 (PLAN section 65): see [Decision](#decision-a-certificate-wrapper-with-the-notes-rules). A warrant, listed beside it in the Wrapper dropdown and still unavailable, is a separate question and is not covered here.

## Established concepts

Three public documents were read: two key information documents (KIDs) under German law and one Swiss key information sheet.

| | Swiss capital protection certificate ([Julius Baer, valor 37684449](https://derivatives.juliusbaer.com/Content/Document/ba68aeb4-9d76-4f37-9565-bdb77055ccce/37684449_TS_EN_20180802.pdf)) | German express certificate ([BNP Paribas KID, DE000PU99SA5](https://kid.bnpparibas.com/DE000PU99SA5_DE.pdf)) | German open-end certificate ([HVB KID, DE000HVB12Y9](https://hartmutwalz.de/2021/wp-content/uploads/2019/01/BIB_DE000HVB12Y9.pdf)) |
| :--- | :--- | :--- | :--- |
| Legal form | Not a collective investment scheme, and holders "are exposed to the credit risk of the Issuer" | "eine Inhaberschuldverschreibung, die unter deutschem Recht begeben wurde" (a bearer bond issued under German law) | The same wording |
| Amount the payment refers to | A denomination of EUR 1,000, issued at 100% | A nominal value (Nennwert) | None. The redemption amount is the underlier's reference price × a ratio (Bezugsverhältnis) of 1 |
| Term | Fixed, with a final fixing date and a final redemption date | Fixed ("eine feste Laufzeit"), with automatic early redemption | "keine fixe Laufzeit" (no fixed term) |
| Early redemption | None stated | Called when the close is at or above 100% of the initial level on a review date | The holder may redeem on yearly dates, and the issuer may terminate on yearly dates |
| Payment | 95% of the denomination, plus denomination × max(0, 100% × (final − strike) ÷ initial) on the worst-performing of four indices, with the strike at 95% | The nominal value, or delivery of shares once the daily-observed barrier has been breached | Reference price × ratio, less any fee, plus dividend amounts paid during the life of the certificate |
| SSPA category | Capital Protection Certificate with Participation (1100) | — | — |

- **A certificate is a debt security of its issuer**, as a note is. All three documents expose the holder to the issuer's ability to pay. Under German law the form is a bearer bond (Inhaberschuldverschreibung).
- **With a denomination, a certificate's payment rules are the note's.** The Swiss certificate's payment is a protection floor plus worst-of upside participation above a strike, all stated per EUR 1,000 denomination. The German express certificate is an autocall with a barrier, stated per nominal value. The reference can already model the core of both payoffs. Two parts it cannot yet model are the strike below the initial level and the physical delivery.
- **The name is a market convention, not a separate payment rule.** The SSPA's taxonomy calls a capital-protected note with participation a certificate (1100). This reference already uses the SSPA's certificate names (Bonus, Twin-win, Express) as names for notes ([marketing-names.md](marketing-names.md)).
- **In the US, "certificate" usually means a certificate of deposit**, which this reference models as the deposit wrapper ([deposit.md](deposit.md)).

## What is distinct, and where it belongs

Only the open-end certificate differs from a note, and each difference belongs to another concept, not to the wrapper:

| Difference | Concept it belongs to | In the reference today |
| :--- | :--- | :--- |
| No fixed term | Term and redemption | A term is required |
| The holder may redeem on stated dates | Redemption | A holder put at current value on a fixed term, on a tracker ([holder-put.md](holder-put.md)) |
| The issuer may terminate on stated dates | Redemption | An issuer call exists, with a fixed term |
| Payment = reference price × ratio, with no denomination | Payoff and terms | Every payment is a multiple of the principal amount |
| A loss is measured against the purchase price | Pricing | Out of scope |
| A fee that reduces the reference price | Payoff | Not modelled |
| Dividend amounts paid during the life of the certificate | A periodic payment, like a coupon | Not modelled |

## Proposal (superseded)

The first proposal, kept for the record. The owner chose otherwise on 14 December 2026; see the decision below.

1. **No certificate wrapper value yet.** A wrapper value whose rules are the note's would teach that the two differ in behaviour when they differ only in name and market. [02-wrapper.md](book/02-wrapper.md) warns against exactly that shortcut.
2. **Explain the name instead.** The book's wrapper chapter now says, under Note, that Swiss and German issuers commonly call such debt securities certificates. The Certificate entry stays in the dropdown, unavailable, and its hint says the same.
3. **Treat the open-end tracker as a possible later product**, not a wrapper. It needs a term with no maturity, holder redemption, a ratio-based payment with no principal amount, and a fee, and each of these is its own concept. The ratio and the missing principal amount overlap with what a warrant needs, so the two can be designed together.

## Decision: a certificate wrapper with the note's rules

On 14 December 2026 the owner answered open question 1: the reader should be able to choose Certificate, as an instrument form distinct from a note, whose product terms decide what it pays. This takes the shape the first open question offered, a certificate with identical rules, but as a wrapper value of its own (`wrapper: "certificate"`) rather than as another label for `"note"`. A saved product keeps its form when read back.

### The public reference

Citigroup Global Markets Funding Luxembourg's pricing supplement for Worst of Fixed Coupon Autocall Certificates linked to a basket of shares (series CGMFL2024-1197, issue date 9 February 2024, [PDF](https://ise-prodnr-eu-west-1-data-integration.s3-eu-west-1.amazonaws.com/202402/2561de08-dbc5-4b09-b1b1-90ddb7a4bd96.pdf)), read on 14 December 2026 as text extracted from the file. It confirms the concept:

- **Form.** "Certificates, each having a notional amount of USD 10,000", issued at "100 per cent. of the Notional Amount", guaranteed by Citigroup Global Markets Limited. Every amount is stated per certificate: a denomination.
- **Exercise.** "Automatic Exercise applies. Exercise Subject to Exercise Notice: Not Applicable." The certificates are European style, with one exercise date, which is also the valuation date. The holder does nothing to be paid.
- **The payment rules are a note's.** A Fixed Amount each month of USD 10,000 × 0.7083%. An Early Termination Event when every share is at or above its Autocall Barrier Level on an Observation Date, paying USD 10,000 and that date's Fixed Amount, after which "no further amount ... shall be payable". If never terminated, USD 10,000 unless the worst performer closes below its Knock-In Level on the valuation date.
- **Where it goes beyond this reference.** Its autocall level steps down by 1% a month, and a share that reached its level on an earlier date counts as having reached it (per-share autocall memory). Below the 69.28% knock-in it delivers shares of the worst performer at a strike of 86.84%, with cash for the fraction. The certificates are issued under a programme named for warrants, and US tax treats them as warrants. None of these is in the synthetic example, and the programme and tax terms are issuance matters.

### What was built

- **Model.** `Wrapper` is `"note" | "certificate" | "deposit"`. A certificate is validated and paid exactly as a note: no rule reads `"certificate"` apart from those that set a deposit apart. Every combination a note allows, a certificate allows. A minimum return, a deposit's term, is refused on both with the same message.
- **Interface.** Certificate is available in the Wrapper dropdown. The summary, chart key and explanation name the wrapper, so they say "certificate". Like a note, Certificate is unavailable while a minimum return is chosen. A certificate gets the same names and Swiss category as a note on the same terms.
- **Sample.** Worst-of autocall certificate, in a Certificates group. Its terms are synthetic and chosen independently of the Citigroup certificates: EUR 1,000, 24 months, the worst of Synthetic Equity A and Synthetic Equity B from 100, a fixed coupon of 9.6% a year paid monthly (8 a month), an autocall at 100% on months 6, 9, 12, 15, 18 and 21, and, if never called, a 60% downside barrier read on the final date with one-for-one loss below it, in cash.
- **Tests.** The acceptance cases are tests in `src/domain/certificate.test.ts`. Called in month 6 at 100 and 105, it pays 1,008 that month and 1,048 in all. At 99 and 105 it is not called. Never called, a worse final ratio of 60%, 45% or 0% redeems 1,000, 450 or 0, each with the final coupon of 8. A note on the same terms pays the same cash flows. The sample also round-trips its JSON as a certificate and passes the schema.

### Worked example

| Scenario | Payment on the last date | Total |
| :--- | ---: | ---: |
| Called in month 6 (levels 100 and 105) | 1,000 + 8 = 1,008 | 5 × 8 + 1,008 = 1,048 |
| Never called, worse final ratio 60% | 1,000 + 8 = 1,008 | 23 × 8 + 1,008 = 1,192 |
| Never called, worse final ratio 45% | 450 + 8 = 458 | 23 × 8 + 458 = 642 |
| Never called, worse final ratio 0% | 0 + 8 = 8 | 23 × 8 + 8 = 200 |

### Example-specific assumptions

- The certificate is bought at par, so its denomination is its price. The reference does not model price.
- Reviews fall on whole months from the start of the term, the app's existing convention. Business days, calendars and market disruption are not modelled.
- Amounts are stated in the denomination's currency, EUR here. The reference does not model a currency.
- Exercise is automatic and settlement is in cash throughout.

### Not built

Barriers or autocall levels observed daily on this example, per-share autocall memory, proration of a coupon for part of a period, delivery of shares on this example, business-day calendars, and an issuer's programme terms. A note's daily barrier and delivery remain available on a certificate, since the payment rules are shared.

## Assumptions

- Three documents from two markets are a small sample. The conclusion that a certificate with a denomination follows the note's payment rules rests on them and on the SSPA's use of the name.
- The legal and tax differences between a Swiss or German certificate and a US note, such as listing, bearer form and tax classification, are issuance matters and are out of scope.

## Open questions

1. ~~**Does the reader need Certificate to be selectable?**~~ *Answered 14 December 2026:* yes, as a wrapper value of its own with the note's rules. See the decision above.
2. **The SIX Swiss Exchange describes certificates as bearer debt instruments** in search excerpts, but this was not confirmed on a page that could be read. A primary Swiss source for the legal form would strengthen the first finding.
3. **A strike below the initial level**, as in the Swiss certificate's 95% strike, is not modelled. Upside participation measured from a digital return ([participation-above-digital.md](participation-above-digital.md)) does not cover it, since that level has no number of its own.
