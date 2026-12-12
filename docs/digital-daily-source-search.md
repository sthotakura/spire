# Public document search for a digital return observed on every close

Research log, 27 November 2026. This finds sources; it decides nothing about the build. It answers open question 3 in [digital-return.md](digital-return.md): is there a public note whose digital return is observed on every close? The filings were read through a fetch tool and through text extracted from their PDFs. Their figures should be checked against each filing before a sample is built. Any SPIRe example must stay synthetic.

## Candidates that fit the model

### 1. JPMorgan, Digital Barrier Notes (recommended source)

Final pricing supplements, with actual terms:

- [Due 21 July 2026](https://www.sec.gov/Archives/edgar/data/19617/000121390025033399/ea0238775-01_424b2.htm). Priced 16 April 2025, observed 16 July 2026, contingent digital return 16.25%.
- [Due 14 November 2024](https://www.sec.gov/Archives/edgar/data/19617/000121390023084070/ea165053_424b2.htm). Priced 3 November 2023, contingent digital return 9.00%.

Both are on the least performing of the S&P 500, the Russell 2000 and the EURO STOXX 50. Their wording is the same in every other respect:

- **Digital Barrier Event:** "A Digital Barrier Event occurs if, on any day during the Monitoring Period, the closing level of any Index is less than its Digital Barrier." The Digital Barrier is 70% of the initial value.
- **Trigger Event:** the same wording, at a Trigger Value of 60%.
- **Monitoring Period:** "from but excluding the Pricing Date to and including the Observation Date". It compares closing levels, not intraday ones, and uses strictly less than.
- **Payment per $1,000:**

  | Case | Payment |
  | :--- | :--- |
  | No Digital Barrier Event | $1,000 + $1,000 × the contingent digital return, which is the maximum |
  | A Digital Barrier Event, no Trigger Event | $1,000 |
  | A Trigger Event, and every final value at or above its initial value | $1,000 |
  | A Trigger Event, and any final value below its initial value | $1,000 + $1,000 × the least performing return |

- **Hypothetical table (2025 note, initial value 100):** with no digital barrier event, every final value from 180 down to 70 pays 1,162.50. With a digital barrier event but no trigger event, 0 to 180 pays 1,000. With a trigger event, 100 and above pays 1,000, and below 100 the payment is 1,000 × (1 + return): 95 → 950, 69.99 → 699.90, 59.99 → 599.90, 0 → 0.
- **In the reference's terms:** downside participation at 100% with a downside barrier at 60% observed on every close, and a 16.25% digital return whose barrier is at 70% and observed on every close. There is no upside participation. Each row of the 2025 table agrees with this mapping. The two barriers sit at different levels, which supports decision 2 in [digital-return.md](digital-return.md): the digital return owns its barrier.

### 2. HSBC, Barrier Digital Return Notes (corroborating)

[Free writing prospectus, 2 January 2019](https://www.sec.gov/Archives/edgar/data/83246/000114420419000188/tv510130_fwp.pdf), preliminary: the digital return is "at least 9.00% (to be determined on the Pricing Date)". It is on the least performing of the S&P 500 and the NASDAQ-100, with a term of about 15 months.

- **Trigger Event:** "A Trigger Event occurs if the Official Closing Level of either Underlying is less than its Barrier Level on any scheduled trading day during the Observation Period". The Barrier Level is 70%, and the period runs from but excluding the Pricing Date to and including the Final Valuation Date.
- **Payment:** with no trigger event, $1,000 + $1,000 × the digital return. After a trigger event, $1,000 if the least performing underlying ends at or above its initial level, and otherwise a 1-to-1 loss.
- **In the reference's terms:** the same shape as JPMorgan's, with one barrier at 70% serving both the digital return and the knock-in. Being preliminary, it supports the concept but should not be the sample.

## Read, but not a fit

- **Barclays, Knock-Out Barrier Digital Notes due 25 March 2031** ([424B2, final, 20 March 2026](https://www.sec.gov/Archives/edgar/data/312070/000095010326004551/dp244038_424b2-8631barc.htm)). Worst of EEM and RTY, a knock-out at 65% on every close, and a Digital Percentage of 54.75%. After a knock-out, a final value below the initial value but at or above 65% pays $1,000 + $1,000 × return + $1,000 × the digital percentage, so 95 pays 1,497.50. The digital is added to the loss, not a greater-of floor, and it is lost only when the final value is below 65%. So the digital is tested on the final date, and this is a different concept.
- **Barclays, Capped Knock-Out Notes due 6 September 2024** ([424B2, preliminary, 31 August 2022](https://www.sec.gov/Archives/edgar/data/312070/000095010322014933/dp179540_424b2-4536barc.htm)). On the SMI, with an intraday upside knock-out above 135% that pays a fixed 10%, and otherwise the return capped at 35%, with principal protected. This is an upside barrier with a rebate, which the reference already models (apart from intraday observation). It is not a digital return.
- **Citigroup, Digital Notes due 31 December 2024** ([424B2, preliminary, June 2023](https://www.sec.gov/Archives/edgar/data/831001/000095010323009078/dp195566_424b2-us2335512.htm)). On the S&P 500. A knock-out if any scheduled trading day's close is at or below 85% or at or above 115%. It pays 15.25% without a knock-out and 5.25% with one, whatever the final level. Two-sided, with two amounts: not this concept.
- **Leonteq, Bonus Outperformance Certificate on Ypsomed** ([term sheet, CH1381834287](https://structuredproducts-ch.leonteq.com/engine-api/document/leonteq/termsheet-CH1381834287-en.pdf)). A bonus level of 100%, 150% participation above it, a cap at 135%, and a barrier at 65% observed continuously, which is reached when the price trades "at or below" it. Without a barrier event it pays the greater of the bonus and the participated level, the floor shape the reference uses. With its bonus at 100%, though, there is no digital amount, and its barrier is intraday and reached at the level. A bonus certificate with a bonus level above 100%, observed on closes, would be a source for the greater-of version with upside.
- **JPMorgan, Single Observation Knock-Out Digital Notes** ([no. 671, 2012](https://www.sec.gov/Archives/edgar/data/0000019617/000095010312004776/dp32861_424b2-3p420.htm); [no. 311, 2012](https://www.sec.gov/Archives/edgar/data/0000019617/000095010312001928/dp29945_424b2-ps311.htm)). Despite the name, the knock-out is tested on the observation date only, so it is a digital return observed on the final date, which is already modelled.

## What the sources imply for a build (not agreed)

1. **A worst-of basket.** Both fitting sources are worst-of, and their 60% trigger is itself a downside barrier observed on every close of a worst-of basket, which the reference blocks today. One lowest-close input is still enough for a worst-of basket: its lowest close is the lowest of each asset's own lowest close. That does not hold for a weighted or best-of basket. This bears on open question 4 in [daily-observation.md](daily-observation.md).
2. **Consistent tests.** The digital barrier is met while every close is at or above it, and a knock-in happens on a close strictly below its level. Both fitting sources say exactly that, and it agrees with the existing rules.
3. **A possible sample:** modelled on the 2025 JPMorgan note, with synthetic indices. A 16.25% digital return with its barrier at 70% observed on every close, a knock-in at 60% observed on every close, and the filing's table as a domain test.

## Open

- Agree the source, and the worst-of scope. *Proposal written on 12 December 2026* in [digital-return.md](digital-return.md), under Proposal: a digital barrier observed on every close; the 2025 filing was re-read there and its table agrees with the mapping above.
- The filings are not yet saved under `docs/sources/`. The SEC refused a plain download, so they need to be fetched another way. As with the other sources, the app and the book link the public SEC URLs, never the repository's copies.
