# Coupons

A **coupon** is a payment made to the holder during a product's life, on its reviews, separate from the repayment of principal. This chapter explains the kinds the reference models: the **fixed coupon**, paid on every review whatever the underlier does; the **contingent coupon**, paid only on reviews that meet a condition, with the **memory** feature that some contingent coupons add; the **floating coupon**, paid on every review at a rate reset from a reference rate; and the **range accrual** coupon, paid on every review in proportion to the days a reference stayed within a range. A product has one coupon. The reference gives the coupon its own reviews, so it goes with any redemption: a bullet note, an autocall or an issuer call. Amortization needs a fixed coupon.

## When it is paid, and its rate

Two separate terms describe a coupon. The first is **when it is paid**. A **non-contingent** coupon, also called unconditional, is paid on every review. A **contingent** coupon is paid only on reviews that meet a condition. A **range accrual** coupon is paid on every review, but only for the share of the period's days on which a condition held. The second is **its rate**. A **fixed** rate is set in the terms. A **floating** rate is reset each period from a reference rate plus or minus a spread, sometimes with a floor or a cap. A coupon can also be [fixed first and float later](#a-fixed-rate-first-then-a-floating-one). One public note pays compounded SOFR plus a spread ([BofA Finance LLC, 424B2](https://www.sec.gov/Archives/edgar/data/1682472/000191870425003048/form424b2.htm)). Older notes used LIBOR, which has been discontinued.

Notes call a non-contingent coupon at a fixed rate a **fixed coupon**. The fixed coupon is non-contingent and the contingent coupon is not; both have a fixed rate. The floating coupon below is non-contingent at a floating rate. A floating rate can also be paid only when a condition holds, as [one public note](#a-floating-rate-on-a-contingent-coupon) does. No note read for this chapter pays a range accrual at a floating rate, so the reference allows a range accrual only at a fixed rate; for a similar reason it allows memory only at a fixed rate. In the builder the Coupon has a Type row, Non-contingent, Contingent or Range accrual, which says when and how much a review pays, and a Rate row, Fixed or Floating.

## A fixed coupon

A fixed coupon is paid on every coupon review until the product ends, whatever the underlier does. No level is read for it. One public note pays "a quarterly coupon at an annual rate of 11.72%" on each coupon payment date unless it has been redeemed early ([Morgan Stanley Finance LLC, 424B2](https://www.sec.gov/Archives/edgar/data/1666268/000095010319017010/dp117426_424b2-ps2983.htm)). Each coupon is the rate a year times the months between reviews, divided by 12: about 29.30 a quarter on 1,000.

The reference states a fixed coupon with two terms: the **rate**, a share of principal a year, and its **reviews**. It has no coupon barrier and no memory, since no review can miss. On an amortizing note the rate is a share of the principal still outstanding, so the coupon falls as principal is repaid ([Reviews and early redemption](17-reviews-and-early-redemption.md#amortization)).

A fixed coupon does not protect principal. In the public fixed coupon notes read for this chapter, the holder receives every coupon and can still lose most of the principal at the end of the term: one pays 536.05 on 1,000, half the principal and its last coupon of 36.05, when the worst of its stocks ends at half its initial level ([Barclays Bank PLC, 424B2](https://www.sec.gov/Archives/edgar/data/312070/000095010326010923/dp250300_424b2-9273ms.htm)). The coupon is high because the holder bears that loss. Both issuers describe each coupon, for tax purposes, as partly interest and partly a premium for an option the holder has in effect sold: the right to hand the holder the fall in the underlier. That is how the issuers characterise the payment, not a price; the reference does not price anything.

Issuers put the words in the title of such notes: one is sold as "Autocallable Fixed Coupon Notes" ([Barclays Bank PLC, 424B2](https://www.sec.gov/Archives/edgar/data/312070/000191870425021058/form424b2.htm)). The reference shows the name **fixed coupon note** where a fall can cost principal and the holder has no share in a rise. It is not an ordinary bond, whose principal does not depend on an underlier.

## A contingent coupon

A contingent coupon is paid on a review only if a condition holds. The condition is a **coupon barrier**: a level of the underlier, as a share of its initial level. On each review the level is compared with it. At or above the barrier, the coupon for that review is paid. Below it, the coupon is missed.

The condition is what makes the coupon contingent. A fixed coupon is paid on every review whatever the underlier does. A contingent coupon can pay on some reviews and not others, or on none.

A public note states the coupon as a rate a year and the amount paid on each review. One note pays "17.35% per annum, payable at a rate of 1.44583% per month" when its stock closes at or above 50% of its strike on a review ([JPMorgan Chase Financial Company LLC, 424B2](https://www.sec.gov/Archives/edgar/data/19617/000121390026045661/ea0286921-01_424b2.htm)). Another pays 11.50% a year, 2.875% a quarter, at or above 70% ([JPMorgan Chase & Co., 424B2](https://www.sec.gov/Archives/edgar/data/19617/000089109212004122/e49253_424b2.pdf)). The amount on each review is the rate a year times the months between reviews, divided by 12.

The reference states the coupon with three terms:

- the **rate**, a share of principal a year, such as 12%;
- the **coupon barrier**, a share of the initial level, such as 70%, read at or above;
- **memory**, on or off.

It is tested on its own **reviews**, a frequency such as monthly or quarterly, as the call's are. Each coupon review the product reaches is tested, including those before a call's first review, which cannot call but can pay a coupon, and the last review, which reads the final level. The coupon's reviews can be the same as the call's, and in the three notes above they are, but they need not be: a coupon can be reviewed monthly beside a quarterly call.

## Memory

Without memory, a missed coupon is lost. With memory it is remembered, and paid on the next review at or above the barrier, with that review's own coupon. The note at 50% above says that a review at or above the barrier pays, "in addition to the Contingent Interest Payment with respect to that Review Date, any previously unpaid Contingent Interest Payments for prior Review Dates". The note at 70%, from the same issuer, says a missed coupon "will not be accrued and subsequently paid". Memory is a term of the note, not part of what a contingent coupon is.

Memory does not change the condition. It only lets a missed coupon be paid late. If no later review meets the barrier, the remembered coupons are never paid.

## A floating rate

A floating coupon's rate is not known when the product is issued. On each review it is the level of a **reference rate** for the period, plus a **spread**: a fixed number of percentage points a year, which can be negative. A **floor**, or minimum interest rate, stops the coupon rate falling below a level, and a **cap**, or maximum interest rate, stops it rising above one. Both bound the whole coupon rate, the reference rate plus the spread, not the reference rate alone. Each review then pays principal × that review's rate × months between reviews ÷ 12, as a fixed coupon does.

One public note on the worst of two indices pays, on each quarterly coupon date, "the reference rate with respect to the related observation period plus the spread, subject to the minimum interest rate": SOFR compounded daily, plus 2.75%, at least 0.00% ([Citigroup Global Markets Holdings Inc., 424B2](https://www.sec.gov/Archives/edgar/data/831001/000095010323006091/dp192618_424b2-us2327427.htm), preliminary). It pays the coupon "regardless of the performance of either underlying", so the coupon is non-contingent. Its table of a single coupon on $10 shows the floor at work:

| Reference rate | Coupon rate | Coupon on $10 |
| ---: | ---: | ---: |
| 4.00% | 6.75% | $0.1688 |
| 0.00% | 2.75% | $0.0688 |
| −2.00% | 0.75% | $0.0188 |
| −3.00% | 0.00% | $0.0000 |

Each is 10 × max(0%, reference rate + 2.75%) ÷ 4, rounded to four decimals. Below −2.75% the floor holds the coupon at zero: the coupon can be nothing, but never negative. Two other public notes, without equity, show a cap: one floats at SOFR plus 0.25% between 0.00% and 7.00% ([Morgan Stanley, 424B2](https://www.sec.gov/Archives/edgar/data/895421/000183988225015645/ms6751_424b2-08126.htm)), another at SOFR plus 0.17% with a floor of 0.10% and no cap ([Morgan Stanley, 424B2](https://www.sec.gov/Archives/edgar/data/895421/000095010324004958/dp209499_424b2-ps1703.htm)).

Drawn against the reference rate, the coupon rate is flat at the floor, rises one for one above floor − spread, and with a cap is flat again from cap − spread. The chart below is synthetic: the Citi terms with a 7% cap added, which the Citi note does not have, so that both corners show. Each dot is a review of a scenario with reference rates of −4%, 1%, 3% and 6%: the first is held at the floor and the last at the cap. The dashed line is the reference rate plus the spread with neither bound. The builder draws this chart under the payoff chart for any floating coupon, or on its own when the product has no underlier.

![Coupon rate of a floating coupon at the reference rate plus 2.75% a year, with a 0% floor and a 7% cap, and four quarterly reviews](charts/floating-coupon-rate.svg)

SOFR, the Secured Overnight Financing Rate, is an overnight rate published each business day. A coupon period is longer than a day, so the notes compound the daily rates over the period into one rate a year, and set it a couple of business days before the period ends: the coupon is known only shortly before it is paid. Other reference rates are fixed once, at the start of the period: a 10-year swap rate, for example, is read on one date and sets the coupon paid at the period's end. How the rate is compounded, observed and fixed changes what is paid. The reference does not model that: a scenario states the rate the period ended up with, for each review, as it states a level for each review of a contingent coupon. The reference rate is a name, and its levels are the scenario's, not market data.

## A fixed rate first, then a floating one

A **fixed to floating** coupon pays a stated rate for an initial period and a floating rate after it. The change is by date and is set when the product is issued: nothing is observed and nobody chooses it. In the initial period the reference rate does not matter. After it, each review pays as a floating coupon does. The holder knows the first coupons, and takes on the movement of rates only after them.

Two public notes pay this way, both quarterly and both repaying principal at maturity. One pays 4.10% a year for the first of its three years, then compounded SOFR plus 0.75%, at least 0.00%, and its issuer may call it on any quarterly date from the end of the second year to three months before maturity ([JPMorgan Chase & Co., 424B2](https://www.sec.gov/Archives/edgar/data/19617/000121390026045560/ea0286836-01_424b2.htm)). The other pays 6.00% a year for the first of its five years, then compounded SOFR plus 0.25% between 0.00% and 7.00%, and has no call ([Morgan Stanley, 424B2](https://www.sec.gov/Archives/edgar/data/895421/000183988225015645/ms6751_424b2-08126.htm)). In both the floor, and in the second the cap, applies only to the floating rate.

A coupon is paid at the end of its period, so a review in or before the last month of the initial period pays the fixed rate. With a 12-month period and quarterly reviews, months 3, 6, 9 and 12 are fixed and month 15 is the first to float. In the builder it is the Initial fixed period row, under a floating rate on a non-contingent coupon. The scenario states a reference rate for the floating reviews only.

## A floating rate on a contingent coupon

The two terms of a coupon can combine. The underlier decides **whether** a review pays, as for any contingent coupon. The reference rate decides **how much** it pays, as for any floating coupon. A review can meet the barrier when rates are low and pay little, or miss it when rates are high and pay nothing.

One public note on the lesser of two exchange-traded funds pays a coupon on each semiannual observation date if the closing price of each fund "is equal to or greater than their respective Coupon Barrier Prices", 65% of its initial price ([Barclays Bank PLC, 424B2](https://www.sec.gov/Archives/edgar/data/312070/000119312514270787/d758304d424b2.htm), preliminary, 2014). Its coupon rate is "0.50 times" the 10-year CMS rate, a swap rate, plus an additional percentage of 2.75%, each rate fixed on the observation date before. Its examples read that as half a year at the reference rate plus the spread: at a rate of 2.00%, 0.50 × (2.00% + 2.75%) × $1,000 = $23.75. A missed coupon "will not accrue or be payable", so it has no memory. It is called on any date from the second at or above both initial prices, paying $1,000 plus that date's coupon. Not called, it repays $1,000 if the lesser fund ends at or above 65%, and otherwise bears the whole fall.

Its third example is never called. Over ten dates at a rate of 2.00%, the lesser fund is at or above 65% on five of them, the eighth exactly at 65%. It pays $23.75 on each of those five and ends at 70%, so the holder receives $1,000 plus $118.75 in coupons: $1,118.75.

What memory would pay for a missed floating coupon, the rate of its own period or that of the review that pays it, is not stated by any note read. The reference allows memory only at a fixed rate. The note states no floor in the text read, and the reference requires one; its sample takes 0%, which applies only if the rate falls below −2.75%.

## A range accrual

A range accrual coupon is tested on every day of the period, not on one review date. A day is **in range** when a reference is within a range stated in the terms; each review then pays principal × rate × the share of the period's days in range × months between reviews ÷ 12. A period entirely in range pays the full coupon, and one entirely out of range pays nothing. A contingent coupon is all or nothing on its review; a range accrual pays in proportion, so it never misses in whole and has no memory.

One public note pays, after a first year at a fixed rate, 10.25% a year for each day the 10-Year Treasury constant maturity rate, the CMT rate, is "equal to or less than 5.00%" ([JPMorgan Chase Financial Company LLC, 424B2](https://www.sec.gov/Archives/edgar/data/1665650/000121390026006269/ea0273634-01_424b2.htm)). Its examples are for a period of 90 days:

| Days in range | Interest rate for the period | Coupon on $1,000 for a quarter |
| ---: | ---: | ---: |
| 81 of 90 | 10.25% × 81 ÷ 90 = 9.225% | $23.0625 |
| 90 of 90 | 10.25% | $25.625 |
| 0 of 90 | 0.00% | $0 |

The holder is in effect paid a high coupon for bearing the risk that the rate rises above the bound. The note repays principal at maturity whatever the rate does, and reads no equity. The issuer may call it on any quarterly payment date after the first year, at principal plus that quarter's coupon. An issuer is most likely to call when the coupon is expensive to pay, while the rate stays in range, so the holder tends to keep the note when its coupon has fallen.

The rate is read on business days, and a day it is not published takes the level of the business day before. For the last five business days before each payment the rate is frozen at the level of the day before them. These rules decide which days count. They belong to issuing and calculating the note, not to the product, which says only what is counted: the days in range against its bounds. The reference leaves them out, and a scenario states the share of each period's days in range that the counting produced, as it states the reference rate of a floating coupon. The reference is a name, and the bound is a term the scenario's share counts against, not market data the reference reads.

A range can also have a **lower bound**. Two more public notes count a day only when the rate is within two levels, inclusive at both ends: "greater than or equal to 0.00% and less than or equal to 5.20%" on the 10-year CMT rate ([BofA Finance LLC, 424B2](https://www.sec.gov/Archives/edgar/data/70858/000191870426013583/form424b2.htm)), and "greater than or equal to 2.00% and less than or equal to 3.30%" on CORRA, a Canadian overnight rate ([The Bank of Nova Scotia, final terms](https://www.scotiabank.com/content/dam/scotiabank/canada/en/documents/about/investors-shareholders/funding-programs/CA06418Y6F08.pdf)). With a lower bound a fall can stop the coupon accruing as surely as a rise: the holder is paid for the rate staying in a band. The reference states an upper bound, read at or below, and an optional lower bound, read at or above. A range on an equity index is not modelled.

## The coupon and the call

A contingent coupon and an autocall test different levels. The call trigger is usually higher, such as 100% of the initial level, and the coupon barrier lower, such as 70%. A review at or above the barrier and below the trigger pays its coupon and the product continues. A review at or above the trigger calls the product, which repays principal plus that review's coupon, and with memory any remembered coupons, and ends. No later coupon is paid.

When the two have different reviews, the dates are taken in order of month. A coupon review that falls on the date of a call pays with the call. A call on a date that is not a coupon review pays principal and any call amount, and the coupons tested before it have been paid on their own dates. Beside a fixed, floating or range accrual coupon, interest accrued to that date is not added. With a monthly coupon and a quarterly call, a call in month 6 pays the month 6 coupon with it; with a quarterly coupon and a monthly call, a call in month 4 pays no coupon, the month 3 coupon having been paid already.

In the public notes read for this chapter a call pays principal and the coupon and nothing more, so the call amount described in [Reviews and early redemption](17-reviews-and-early-redemption.md) is zero. The reference still allows a call amount beside a coupon, since the two are coherent together.

If the product is not called, the last review pays the maturity payoff with its coupon: a contingent coupon if the final level is at or above the coupon barrier, a fixed coupon whatever the final level.

The coupon barrier is its own level, apart from the trigger and from the downside barrier or buffer of the payoff. In the 70% note the coupon barrier and the downside barrier are both 70%. In the 50% note the downside barrier is lower, at 40%, so a final level between 40% and 50% repays principal and pays no coupon. The order can also run the other way: a coupon barrier below the downside level leaves a band where the last review pays its coupon beside a loss, as the next section's buffered note shows.

## Worked example: a contingent coupon

A synthetic note with principal of 1,000, a term of 12 months, monthly reviews and an initial level of 100. The coupon is 12% a year, so 10 a review, with a 70% barrier. The autocall has a 100% trigger, no call amount and its first review in month 4, so months 1 to 3 are coupon reviews only. The payoff is 100% downside participation with a 60% downside barrier read on the final date.

| Month | Level | Barrier met | Paid with memory | Paid without memory |
| ---: | ---: | :--- | ---: | ---: |
| 1 | 95 | Yes | 10 | 10 |
| 2 | 65 | No | 0 | 0 |
| 3 | 102 | Yes; not a call review, so no call | 20 | 10 |
| 4 | 68 | No; not called | 0 | 0 |
| 5 | 104 | Yes; called | 1,000 + 20 | 1,000 + 10 |

With memory the note pays 1,050 over five months, 50 of it in coupons. Without memory it pays 1,030. In month 3 the level is above the trigger, but the call's first review is in month 4, so month 3 pays its coupon and the note continues.

If the note is never called, the last review decides two things at once. Say the earlier coupons have been paid. A final level of 75 is above the downside barrier, so the payoff repays 1,000, and it is above the coupon barrier, so the last coupon of 10 is paid with it: 1,010, plus any remembered coupons. A final level of 55 is below the downside barrier, so the payoff pays 550, and it is below the coupon barrier, so the last coupon is missed and any remembered coupons are lost.

## Worked example: a fixed coupon

A synthetic note with principal of 1,000, a term of 18 months, quarterly reviews and an initial level of 100, shaped like the 11.72% note. The fixed coupon is 12% a year, so 30 a review over six reviews. The autocall's first review is in month 6, and its trigger is 95% stepping down 5% a review: 95% in month 6, 90% in month 9, down to 80% in month 15. It has no call amount, and the last review is not a call. The payoff is 100% downside participation with a 60% downside barrier read on the final date.

| Month | Level | Trigger | Call | Paid |
| ---: | ---: | ---: | :--- | ---: |
| 3 | 80 | — | No; not a call review | 30 |
| 6 | 92 | 95% | No | 30 |
| 9 | 91 | 90% | Yes | 1,000 + 30 |

The note pays 1,090 over nine months, 90 of it in coupons. Month 3 pays its coupon, and would have at any level.

If the note is never called, it has paid five coupons, 150, before the last review, which pays the payoff and the last coupon of 30:

| Final level | Payoff | Paid at the end of the term | Total paid |
| ---: | ---: | ---: | ---: |
| 75 | 1,000 | 1,030 | 1,180 |
| 60 | 1,000 | 1,030 | 1,180 |
| 50 | 500 | 530 | 680 |

At 60 the downside barrier is not reached, since it is reached only below its level. At 50 the holder bears the whole 50% fall and still receives every coupon.

## Worked example: a floating coupon

A synthetic note with principal of 1,000, a term of two years, quarterly coupon reviews and an initial level of 100 for each of two indices, shaped like the Citi note. The coupon is the reference rate + 2.75% a year, at least 0%. The issuer may call on any quarterly review, and the payoff is 100% downside participation with a 60% downside barrier on the worst index, read on the final date. The scenario states a reference rate for each review:

| Review | Month | Reference rate | Coupon rate | Coupon |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 3 | 4.00% | 6.75% | 16.875 |
| 2 | 6 | 3.00% | 5.75% | 14.375 |
| 3 | 9 | 1.50% | 4.25% | 10.625 |
| 4 | 12 | −1.00% | 1.75% | 4.375 |
| 5 | 15 | −3.25% | 0.00%, the floor | 0 |
| 6 | 18 | 0.00% | 2.75% | 6.875 |
| 7 | 21 | 2.00% | 4.75% | 11.875 |
| 8 | 24 | 3.00% | 5.75% | 14.375 |

Each coupon is 1,000 × coupon rate × 3 ÷ 12. Not called, with the worst index at 75, the note pays 1,000 + 14.375 at the end and 79.375 in coupons in all, 1,079.375. With the worst index at 50 it pays 500 + 14.375 at the end. If the issuer calls in month 6, the note pays 1,000 + 14.375 then, after 16.875 in month 3, and the rates the scenario states for later reviews are not read. A cap of 6% would pay 15.00 in month 3, at 6.00% in place of 6.75%, and the other reviews as before.

## Worked example: a fixed to floating coupon

A synthetic note with principal of 1,000, a term of two years and quarterly coupon reviews, repaying principal in full at maturity. The coupon is 5.00% a year for the first 12 months, then the reference rate + 1.00% a year, at least 0%. The issuer may call on any quarterly review from month 15. The scenario states a reference rate for each floating review:

| Review | Month | Reference rate | Coupon rate | Coupon |
| ---: | ---: | ---: | ---: | ---: |
| 1 to 4 | 3 to 12 | not read | 5.00%, fixed | 12.50 each |
| 5 | 15 | 3.00% | 4.00% | 10.00 |
| 6 | 18 | 1.00% | 2.00% | 5.00 |
| 7 | 21 | −1.50% | 0.00%, the floor | 0 |
| 8 | 24 | 2.00% | 3.00% | 7.50 |

Not called, the note pays 1,007.50 at the end and 72.50 in coupons in all, 1,072.50. If the issuer calls in month 18, it pays 1,005.00 then, after 60.00 in earlier coupons, 1,065.00 in all.

## Worked example: a range accrual

A synthetic note with principal of 1,000, a term of ten years and quarterly coupon reviews. The coupon is 8% a year, accruing on each day a synthetic 10-year rate is at or below 5%. The issuer may call on any quarterly review from month 12, and the note repays principal at maturity. The scenario states the share of each quarter's days in range:

| Review | Month | Days in range | Coupon |
| ---: | ---: | ---: | ---: |
| 1 | 3 | 100% | 20.00 |
| 2 | 6 | 90% (81 of 90) | 18.00 |
| 3 | 9 | 50% | 10.00 |
| 4 | 12 | 0% | 0.00 |
| 5 | 15 | 100% | 20.00 |

Each coupon is 1,000 × 8% × share × 3 ÷ 12. If the issuer calls in month 15, the note pays 1,000 + 20.00 then, after 48.00 in months 3 to 9; month 12 pays nothing, so it is not a payment date. In all it pays 1,068. The shares the scenario states for later quarters are not read.

## Seen against the final level

A product with [no underlier](05-underliers.md#a-product-with-no-underlier) has no final level, so it has no payoff chart: its coupons are in the payments table, and a floating or range accrual coupon has the review table too. What follows is for a product with one.

The payoff chart draws what the product pays at the end of its term, if no earlier review called it, against the final level. With a contingent coupon the line steps up at the coupon barrier by one coupon, the last review's own. The remembered coupons depend on the path, so they are not drawn; the review table and the calculation show them. The review table works out the coupon of each review, such as 1,000 × 10% × 3/12 = 25 for a quarterly review, or 2 × 1,000 × 10% × 3/12 = 50 when a remembered coupon is paid with it. Only the result is rounded, so the sum is the one paid. The last review is in the table too: it reads the final level, which is set with the payoff's levels, so its row shows that level and the coupon it pays, beside the maturity payment. The calculation works out every coupon the same way.

When the coupon barrier equals the downside barrier, the two steps are at the same level and add up. With quarterly reviews over a year, an 11.50% coupon (28.75 a review) and both barriers at 70%, a final level just below 70 pays 699.90 and a final level of 70 pays 1,028.75, as the 70% note's table of payments shows.

![A note with 100% downside participation, a 70% downside barrier and an 11.5% contingent coupon at a 70% barrier: below 70% the payment follows the fall, and at 70% it jumps to principal plus the last coupon](charts/contingent-coupon.svg)

When the coupon barrier is below the downside level, the two steps part, and between them the last coupon is paid beside a loss. A five-year note with monthly reviews pays 1.1667% of principal, 11.667, on each review at or above 70%, with memory, and has a 15% buffer at a rate of 1, so its buffer threshold is 85%. Not called, with the earlier coupons paid:

| Final level | Payoff | Last coupon | Paid at the end |
| ---: | ---: | ---: | ---: |
| 110 | 1,000 | 11.667 | 1,011.667 |
| 85 | 1,000 | 11.667 | 1,011.667 |
| 78 | 1,000 + 1,000 × (−22% + 15%) = 930 | 11.667 | 941.667 |
| 70 | 1,000 + 1,000 × (−30% + 15%) = 850 | 11.667 | 861.667 |
| 69.99 | 849.90 | 0 | 849.90 |
| 20 | 1,000 + 1,000 × (−80% + 15%) = 350 | 0 | 350 |

From 85 down to 70 the payoff loses 1% of principal for each 1% of fall past the buffer while the last coupon is still paid, and below 70 the coupon stops too. The line bends at the buffer threshold and steps down by one coupon at the coupon barrier.

The band says more about the path than about the end. Each coupon reads its own review, so a level that stays between 70% and 85% for all five years without reaching the trigger pays all 60 coupons, 700.02 in all, the last with a payoff of 930 at a final level of 78. Over the term that is 1,630.02 for 1,000, though the payoff alone has lost 70. A level below 70% on a review pays no coupon there, and with memory it is paid later only if a later review is at or above 70%; a final level below 85% costs principal whatever the coupons were. The table shows contractual payments under these levels, not what the note is worth or how likely any path is.

![The buffered note with a coupon barrier below the buffer: 100% downside participation past a 15% buffer and a 14% contingent coupon paid monthly at a 70% barrier; the line bends at 85% and steps down by the last coupon at 70%](charts/coupon-barrier-below-buffer.svg)

A fixed coupon has no barrier, so the last coupon is added at every final level. The line keeps the shape of the payoff and sits one coupon higher.

![The fixed coupon worked example: 100% downside participation with a 60% downside barrier and a 12% fixed coupon paid quarterly; the payment at the end of the term is the payoff plus the last coupon of 30 at every final level](charts/fixed-coupon.svg)

## The calculation

The calculation lists the coupon on each review the product reached, then the call tests, then how it ended. Three or more reviews in a row with the same result read as one step, such as "Coupons on reviews 2–4 of 12, months 2–4" when each was below the coupon barrier and three coupons are remembered; the review table shows each of them. A review that changes something, such as one that pays remembered coupons, and the last review are always steps of their own. A called product's total is what it paid on earlier reviews plus the call. A product that ran to the end adds the last coupon to the payoff payment, and then gives the total.

The **total return** is what was paid less principal, as a share of principal, over the months the product lasted. In the worked example, called after five months with memory, the note pays 1,050 in all, a total return of 5% over 5 months. A total return over 5 months cannot be compared with one over 3 years without saying so, which is what a return a year is for.

## What it pays, and when

Coupons arrive on many dates, and the same total can arrive early or late. The Payments table lists each date that pays, and the **annualised return** reads them all. It is the rate a year at which the payments, each discounted from its month, add up to the principal paid at the start. For one payment this is the formula in [Term](04-term.md). It is the same calculation as a bond's yield to maturity, or its yield to call when the bond is called, which [FINRA describes](https://www.finra.org/investors/insights/bond-yield-and-return) as a discount rate that makes the future payments equal the price.

The worked example, called in month 5, with and without memory:

| | Payments | Total paid | Total return | A year |
| :--- | :--- | ---: | ---: | ---: |
| With memory | 10 in month 1, 20 in month 3, 1,020 in month 5 | 1,050 | +5% | 12.63% |
| Without memory | 10 in month 1, 10 in month 3, 1,010 in month 5 | 1,030 | +3% | 7.44% |

Timing matters even when the total does not change. Three notes of 1,000 that each pay 1,120 over 12 months:

| What it pays | A year |
| :--- | ---: |
| 10 every month, and 1,000 at month 12 | 12.68% |
| Nothing for six months, then 70 in month 7 by memory, 10 a month after that, and 1,000 at month 12 | 12.45% |
| All 1,120 at month 12 | 12.00% |

The first row shows why a 12% coupon repaid at par reads 12.68% and not 12%. The headline rate is the annual rate times the period, with no compounding. The annualised return compounds once a year, like the figure for one payment, and reads 10 received in month 1 as worth more than 10 received in month 12. A call in month 3 with three coupons also reads 12.68%, though its total return is only 3%: the rate was the same, and it was earned for less time.

The figure also has limits:

- **It describes one path.** It is what this scenario would return, not an expected return, a valuation or a guarantee of issuer payment.
- **It treats the coupons as earning the same rate.** A holder can spend a coupon or reinvest it at another rate, and would then earn something else, so the figure is an estimate, as a bond's yield is.
- **It assumes a start at principal.** The holder pays the principal at the start of the term, with no fee and no later purchase. Months are twelfths of a year, and each payment falls in its review's month.
- **A short life reads large.** A call after one month that paid 8% reads about 152% a year, because it annualises what was earned in a month. The calculation says how many months it read.
- **This is the reference's reading.** Notes headline the coupon's rate, and the reference has not found one that states a return a year over its coupons.

## Underliers and other features

- **A basket** is read as its basket level, as the call is. For a worst-of basket, a contingent coupon is paid only if every asset is at or above the barrier, which is the worst asset at or above it. The note in [Reviews and early redemption](17-reviews-and-early-redemption.md) on two funds pays its coupon this way. A rank-weighted basket is read on the final date only, so it takes no contingent coupon. A fixed coupon reads no level, on a basket or otherwise.
- **Averaging** is allowed. The last review reads the averaged final level, as the maturity payment does.
- **A trigger that steps down** below the coupon barrier can call the product on a review that misses its coupon. The reference then pays principal and any call amount, with no coupon on that review, and remembered coupons are lost. No public note read states this case.
- **A bullet note** with a contingent coupon reads a level on each coupon review and nothing else, and pays the last coupon with its maturity payment. With a fixed coupon it reads no level before the final date.
- **An issuer call** with a contingent coupon reads a level on each coupon review; the issuer's decision reads none, and neither does a fixed coupon. A call on a coupon review pays principal, any call amount and that review's coupon, as the issuer call notes in [Reviews and early redemption](17-reviews-and-early-redemption.md) do.
- **Lookback** is allowed, on the assumption that the lookback period ends before the first coupon review, as with an autocall. The coupon barrier is then a share of the lookback level.
- **A downside barrier observed on every close** is allowed with a contingent coupon. The coupon goes by the level on its own review, before and after the barrier is reached, so a last coupon can be paid beside a loss. The levels on the coupon reviews are closes, so the lowest close a scenario states is never above one of them. [Reviews and early redemption](17-reviews-and-early-redemption.md#a-barrier-on-every-close-and-a-call) works through an example. An upside or digital barrier observed that way is not available with a contingent coupon, because no public note was found with one. A fixed coupon reads no level and is paid whatever the closes do, so a bullet note with one can have any of them.

## In the builder

These samples open in the builder with the terms of the public notes they are
modelled on, on synthetic indices:

- [Autocallable contingent coupon note with memory](https://sthotakura.github.io/spire/?example=autocallable-contingent-coupon-note):
  the 50% note. Three years of monthly reviews, a coupon of 17.35% a year at a
  50% barrier with memory, a call at 100% from month 6, and a downside barrier
  at 40%.
- [Worst-of autocallable contingent coupon note with memory and a buffer](https://sthotakura.github.io/spire/?example=worst-of-autocallable-contingent-coupon-note):
  the note on two funds. Twelve monthly reviews of the worst of two indices, a
  coupon of 14.15% a year at an 80% barrier with memory, a call at 100% from
  month 6, and a 20% buffer at a rate of 1.25, so the loss reaches 100% when
  the worst index falls to zero.
- [Worst-of autocallable contingent coupon note with memory and a barrier](https://sthotakura.github.io/spire/?example=worst-of-autocallable-contingent-coupon-note-with-memory-and-a-barrier):
  three years on the worst of two funds and an index, a coupon of 11.70% a year
  (9.75 a month) reviewed every month at an 80% barrier with memory, a call at
  100% reviewed only every third month, in months 3 to 33, and a downside
  barrier at 60%. The coupon barrier is above the downside barrier: at
  maturity, with every earlier coupon paid, a worst level of 80 pays 1,009.75,
  one of 70 pays 1,000, principal without the last coupon, and one of 50 pays
  500.
- [Worst-of autocallable contingent coupon note without memory](https://sthotakura.github.io/spire/?example=worst-of-autocallable-contingent-coupon-note-without-memory):
  six monthly reviews of the worst of three indices, a coupon of 12% a year at
  an 83.5% barrier without memory, a call at 100% in months 2 to 5, and a
  16.5% buffer at a rate of 1 ÷ 0.835. The coupon barrier and the buffer
  threshold are both 83.5%: at maturity, a worst index at 83.5% pays 1,010,
  principal and the last coupon, and one just below it pays just under 1,000.
- [Autocallable contingent coupon note with a daily barrier](https://sthotakura.github.io/spire/?example=autocallable-contingent-coupon-note-with-a-daily-barrier):
  15 months on a synthetic stock, five quarterly reviews, a coupon of 6.35% a
  year (15.875 a quarter) at a 70% barrier without memory, a call at 100% in
  months 6 to 12, and a downside barrier at 70% on every close. If a close was
  below 70, a final level of 80 pays 815.875: 800 and the last coupon.
- [Quarterly autocallable contingent coupon note without memory](https://sthotakura.github.io/spire/?example=quarterly-autocallable-contingent-coupon-note-without-memory):
  three years of quarterly coupon reviews, twelve in all, a coupon of 15.3% a
  year (38.25 a quarter) at a 60% barrier without memory, a call at 100% in
  months 6 to 33, and a downside barrier at 60%. Month 36 is a coupon review
  but not a call. The coupon barrier and the downside barrier are both 60%: at
  maturity, a final level at 60% pays 1,038.25, principal and the last coupon,
  and one just below it pays just under 600.
- [Autocallable contingent coupon note with a coupon barrier below the buffer](https://sthotakura.github.io/spire/?example=autocallable-contingent-coupon-note-with-a-coupon-barrier-below-the-buffer):
  five years of monthly reviews, a coupon of 1.1667% a month (about 14% a
  year) at a 70% barrier with memory, a call at 100% in months 6 to 59, and a
  15% buffer at a rate of 1. Month 60 is a coupon review but not a call. The
  coupon barrier is below the 85% buffer threshold: at maturity, a final level
  of 78 pays 941.667, a loss with the last coupon, and one of 20 pays 350.
- [Worst-of fixed coupon autocallable note](https://sthotakura.github.io/spire/?example=worst-of-fixed-coupon-autocallable-note):
  a fixed coupon of 11.72% a year paid every quarter for 18 months on the worst
  of three indices, a call from month 6 at 95% stepping down 5% a review to
  80%, and a downside barrier at 60%.
- [Monthly worst-of fixed coupon autocallable note](https://sthotakura.github.io/spire/?example=monthly-worst-of-fixed-coupon-autocallable-note):
  a fixed coupon of 14.50% a year paid every month for three years on the worst
  of three indices, a call at 100% from month 6, and a downside barrier at 50%.
- [Worst-of callable floating coupon note](https://sthotakura.github.io/spire/?example=worst-of-callable-floating-coupon-note):
  the Citi note. Two years on the worst of two indices, a coupon each quarter at
  the reference rate + 2.75% a year, at least 0%, an issuer call on any
  quarterly review, and a downside barrier at 60%. The reference rate for each
  quarter is set in the review table.
- [Callable fixed to floating rate note](https://sthotakura.github.io/spire/?example=callable-fixed-to-floating-rate-note):
  the JPMorgan note above. Three years, a coupon each quarter of 4.10% a year
  for the first 12 months, then the reference rate + 0.75% a year, at least 0%,
  an issuer call on any quarterly review from month 24, and principal at
  maturity. It has no underlier, and nor do the range accrual notes below. The reference rate for each floating quarter is set in the review
  table.
- [Callable fixed rate note](https://sthotakura.github.io/spire/?example=callable-fixed-rate-note):
  a JPMorgan note with no underlier. Four years, a fixed coupon of 5% paid
  once a year, an issuer call in month 24 only, and principal at maturity.
- [Worst-of autocallable floating contingent coupon note](https://sthotakura.github.io/spire/?example=worst-of-autocallable-floating-contingent-coupon-note):
  the Barclays note. Five years on the worst of two funds, a coupon each half
  year at the reference rate + 2.75% a year, at least 0%, paid at or above 65%
  without memory, a call at 100% from month 12, and a downside barrier at 65%.
  The level and the reference rate for each review are set in the review table.
- [Callable range accrual note](https://sthotakura.github.io/spire/?example=callable-range-accrual-note):
  the JPMorgan note, over ten years in place of twenty. A coupon each quarter
  of 10.25% a year × the share of days the reference rate is at or below 5%,
  from the first quarter, an issuer call on any quarterly review from month
  12, and principal at maturity. The share of each quarter's days in range is
  set in the review table.
- [Callable range accrual note from year three](https://sthotakura.github.io/spire/?example=callable-range-accrual-note-from-year-three):
  the BofA note. Ten years, a coupon each quarter of 8.80% a year × the share
  of business days the 10-year rate is within 0.00% to 5.20%, and an issuer
  call on any quarterly review from month 36.
- [Range accrual note on an overnight rate](https://sthotakura.github.io/spire/?example=range-accrual-note-on-an-overnight-rate):
  the Scotiabank note. Two years with no call, a coupon each quarter of 3.90%
  a year × the share of days an overnight rate is within 2.00% to 3.30%, and
  principal at maturity.
- [Callable contingent coupon note](https://sthotakura.github.io/spire/?example=callable-contingent-coupon-note): a
  coupon reviewed monthly on a note the issuer may call quarterly, as described
  in [Reviews and early redemption](17-reviews-and-early-redemption.md).

## Assumptions and sources

- The coupon, its barrier read at or above, memory and the call that pays principal plus the coupon follow four public auto-callable contingent interest notes: the 50% note with memory, the 70% note without it, a note on two funds at 80% with memory ([JPMorgan Chase Financial Company LLC, 424B2](https://www.sec.gov/Archives/edgar/data/19617/000121390026108339/ea0308243-01_424b2.htm)), and a note on three indices at 83.5% without memory ([JPMorgan Chase Financial Company LLC, 424B2](https://www.sec.gov/Archives/edgar/data/19617/000121390026112963/ea0309828-01_424b2.htm)).
- The coupon has its own schedule. The four contingent notes use one list of review dates for both. A fixed coupon note lists its coupon payment dates and its call dates separately, but each call falls on a coupon date from the sixth month on, so the call is a monthly schedule from month 6 beside a monthly coupon ([BofA Finance LLC, 424B2](https://www.sec.gov/Archives/edgar/data/70858/000148105723007689/form424b2.htm)). An issuer callable contingent coupon note does review its coupon monthly and can be called only quarterly ([BofA Finance LLC, 424B2](https://www.sec.gov/Archives/edgar/data/1682472/000148105724004907/form424b2.htm)).
- The fixed coupon, paid on every review until a call or the end of the term and with the payment on the review the product ends, follows three public fixed coupon autocallable notes on the worst of several stocks: the 11.72% note, a monthly note at 12.90% a year or more ([Morgan Stanley Finance LLC, 424B2](https://www.sec.gov/Archives/edgar/data/1666268/000183988224003876/ms997_424b2-02307.htm)), and the note that pays 536.05 at half its initial level. A fourth, monthly at 14.50% a year, is described in the next point. In all four the coupon and the call share one schedule, and a call pays principal plus that review's coupon and nothing more.
- The coupon on a review is the rate a year times the months between reviews, divided by 12. The reference does not round it; public notes state a rounded amount, which is a matter of calculating the note rather than of the product. Two of the fixed coupon notes state a 30/360 day count, which over whole months gives the same amount. A day count such as Actual/360, which counts the actual days in a period, is likewise part of calculating the note, so the reference does not model it.
- The floating coupon, its floor applied to the reference rate plus the spread, and the call that pays principal plus that review's coupon follow the Citi note; the two Morgan Stanley notes show a cap and a floor with no cap. All three were read through a summarising fetch tool, and the Citi coupon table was checked against the filing's text. The scenario's reference rate is the rate for the whole period, after its compounding; Citi and the 6.00%-then-floating Morgan Stanley note count 30/360, which over whole months is months ÷ 12.
- The initial fixed period, its fixed rate outside the floor and the cap, and the call that pays principal plus that quarter's coupon follow the filings of the JPMorgan fixed to floating note and the 6.00%-then-floating Morgan Stanley note. Both count 30/360. The JPMorgan formula for compounding SOFR is an image and was not read, so its payments are checked from a stated rate for each quarter. Neither note can be called in its fixed period; the reference pays such a call as any other, principal plus that review's coupon.
- The floating rate on a contingent coupon, its barrier read at or above on the lesser of two funds, and the call that pays principal plus that date's coupon follow the Barclays note, read through a summarising fetch tool. Its coupon rate is printed as "(a) 0.50 times (b) the Reference Rate ... plus the Additional Percentage"; the reference follows its examples, 0.50 × (rate + 2.75%). The note is preliminary, its additional percentage was to be at least 2.75%, and the text read states no floor: the sample takes 2.75% and a floor of 0%.
- The range accrual, read at or below its bound, and the call that pays principal plus that quarter's coupon follow the JPMorgan note, read through a summarising fetch tool. Its formula is printed as an image; the reference follows its three worked examples, Variable Days ÷ Actual Days of the period times the full rate. The note pays a fixed 10.25% for its first year before the accrual starts; the sample accrues from the first quarter.
- The reviews are evenly spaced whole numbers of months, and payments are made at the review. Public notes pay a few days after. The Citi note's first period, from settlement, is two days longer than a quarter; its own examples take a quarter.

## What is not modelled

Memory on a floating coupon, a fixed rate for an initial period followed by a range accrual or by another fixed rate, or on a contingent coupon, a range accrual with a lower bound only, on an equity index, at a floating rate or on two references at once (a dual range accrual), a coupon without a floor, a fixed and a contingent coupon on one product, a coupon barrier that steps, a coupon barrier set differently for each asset, and payment dates. A coupon is always paid in cash, even on a product that delivers shares at the end of its term ([Settlement](19-settlement.md)).

## Related concepts

Reviews and early redemption explains the schedule, the autocall and the first review of a call, before which the coupon is still read. Barrier explains a level read on the final date, as the downside barrier at the end of the term is. Underliers explains how a basket level is read.
