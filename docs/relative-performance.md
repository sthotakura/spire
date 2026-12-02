# Relative performance

A proposal for a fourth way to make a basket's return, beside weighted, worst-of and best-of: one asset's return minus another's. **Nothing is built.** **Parked on 2 December 2026**: the model below is not agreed, and work resumes from its open questions. Chapter 12 of the book describes the public certificate below and says the rule is not modelled. Open question 5 of [barrier.md](barrier.md) records how it was found.

## Established concepts

- **Source.** J.P. Morgan International Derivatives Ltd., Alpha Express certificate on the DivDAX and the DAX, 2008/13, WKN JPM186, ISIN JE00B2R7YL64, [final terms of 19 May 2008](https://gateway.mdgms.com/cdbi/file.html?ID_FILE=210755) (English summary on pp. 13–14; the full terms are in the same document). It is the only public product read for this rule.
- **The rule.** "'Relevant Performance' means, in respect of an Annual Valuation Date, the sum of (i) 100% and (ii) the Performance of Reference Asset 1 on such Annual Valuation Date minus the Performance of Reference Asset 2 on such Annual Valuation Date, as determined by the Calculation Agent, but is subject to a minimum of 0%." Each "Performance" is "the Reference Price on such Annual Valuation Date divided by the Initial Level", the official close over the close on the initial valuation date. Reference Asset 1 is the DivDAX (Price Index), and Reference Asset 2 is the DAX (Performance Index).
- **The rule as a return.** A_t/A_0 − B_t/B_0 = (1 + r_A) − (1 + r_B) = r_A − r_B. So the Relevant Performance is 1 + r_A − r_B with a floor at 0. Read as a basket level that starts at 100, it is 100 × max(0, 1 + r_A − r_B). The holder is long A and short B. Only the gap between the two returns counts, not their direction.
- **What the certificate does with it.** It is tested on five annual valuation dates. On the first four it is called, if the Relevant Performance "is equal to or above" the Barrier of 97%, 94%, 91% or 88%, at EUR 1,110, 1,220, 1,330 or 1,440 per EUR 1,000 Reference Amount. On the fifth it pays EUR 1,550 at or above 85%, and otherwise "Reference Amount x Relevant Performance on the Final Valuation Date". No threshold is observed between the valuation dates.
- **The two indices are measured differently.** The DAX Performance Index reinvests dividends and the DivDAX Price Index does not. So the dividends of the DAX's companies count against the holder, even if the two indices' share prices move together. This is a property of the two indices the issuer chose, not of the rule.

## What is already expressible

Everything except the underlier, with the terms the builder already has:

| Certificate term | Existing term |
| --- | --- |
| Annual valuation dates over five years | Autocall, annual schedule, term 60 months |
| 97%, stepping down 3 points a year | `trigger: 0.97`, `triggerStep: -0.03` (85% on the fifth review) |
| EUR 1,110 to 1,440 | `callAmount: 0.11`, `callAmountBasis: 'per-year'` |
| EUR 1,550 at or above 85% on the fifth date | `callOnFinalReview: true`, which pays 5 × 11% = 55% |
| Below 85%: 1,000 × Relevant Performance | Downside participation at rate 1, no barrier: 1,000 × (1 + basket return) |
| The floor at 0% | Not expressible: a basket return below −100% would make the payment negative |

## Proposal

Add a rule to `BasketReturn` that names the two assets by name, as `ComponentLevel` does, so that reordering the components cannot swap long and short:

```json
"basketReturn": { "kind": "relative", "long": "DivDAX", "short": "DAX" }
```

- **Return.** max(−100%, r_long − r_short). The basket level is 100 × (1 + return), so the floor at 0% of the certificate is a level of 0, and every part of the payoff reads it as it reads any basket level.
- **Validation.** Exactly two components, with no weights, and `long` and `short` naming different components of the basket.
- **Breakdown.** The calculation shows both component returns, their difference and, when it applies, the floor.
- **Not with:** delivery, since a difference of two returns cannot be delivered; a holder put, as for worst-of and best-of; a daily barrier and lookback, which no basket has today.
- **Sample.** The certificate, under its own name, as a note with principal 1,000 and the terms in the table above. A few of its dates would become tests: both indices falling by the second date (DivDAX −10%, DAX −20%: 110%, called at 1,220 if not called on the first), both rising (DivDAX +5%, DAX +10%: 95%, not called in year 1), and a fifth date below 85%.
- **Book.** Chapter 5, Underliers, gains a section on the rule. The passage in chapter 12 then points to it rather than saying the rule is not modelled. The schema gains the variant and its description, and `scripts/product-examples.ts` gains the sample.

### Alternative considered

Allow weights of +1 and −1 in a weighted basket, adding up to 0. The weighted sum then gives r_A − r_B with no new rule. It is not proposed: it loosens the weights rule of every weighted basket (weights above zero, adding up to 100%), it still needs a floor that no weighted basket has, and a reader of the JSON would have to work out from the signs that the note is long one asset and short the other.

## Assumptions

- Both assets are equity indices in the same currency, as for every basket.
- The certificate is a German-law certificate with a EUR 1,000 Reference Amount. Until a certificate wrapper exists ([certificate.md](certificate.md)), the sample is a note with principal 1,000. The amounts it pays are the same.
- The payment is a contractual amount under stated assumptions, not a valuation, and depends on the issuer's and guarantor's ability to pay.

## Open questions

1. **Name.** The document says "Relevant Performance", and its marketing name is "Alpha". *Outperformance* is the obvious word, but the SSPA uses Outperformance Certificate (1310) for a different product, leveraged participation above a strike. So this proposal says *relative*, and the builder would label it "One asset against another".
2. **A level of zero.** A barrier or buffer reads a level of 0 without trouble. A rate of downside participation above 1 could take the payment below zero there, as it can for any underlier today. Confirm that nothing else divides by the basket level.
3. **Averaging.** With averaging, is the floor applied on each date or to the average? The difference itself is linear, so without the floor the order does not matter. No averaging note with this rule has been read. Proposed: do not allow averaging until one is.
4. **More than two assets.** One basket against another (long a basket, short an index) is a natural extension. No public product of that kind has been read, so the proposal stays with two named assets.
5. **Second source.** One 2008 document is the only source. A second public product, ideally a recent one, would confirm that the rule and the floor are a pattern and not one issuer's choice.
