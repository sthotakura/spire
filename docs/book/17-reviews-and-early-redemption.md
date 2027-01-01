# Reviews and early redemption

Some products are tested on a series of dates through their life, not only at the end. A **review** is one of those dates: the underlier is read, a condition is checked, and something may happen. The simplest thing that can happen is that the product ends early. This chapter explains the reviews of a product, the automatic early redemption, the autocall, the early redemption at the issuer's option, the issuer call, and the early redemption at the holder's option, the holder put, that the reference models. It ends with amortization, which repays principal in parts on the reviews instead of ending the product.

## Reviews

A review schedule says how often a call is reviewed. A coupon has a schedule of its own ([Coupons](18-coupons.md)), which can be the same or not. Public notes call these dates "observation dates" or "review dates". The reference calls them reviews to keep them apart from the observations that set the initial and final levels, such as the dates averaged into a final level, and from a barrier observed on every close. In public pricing supplements the reviews are listed as dates, roughly monthly or quarterly. The reference models them as a frequency and a count: the reviews are evenly spaced through the term and numbered from 1, and the last review is the end of the term. The first review is one period in, unless a call states a later one, as the section on a period with no calls describes. An autocall or an issuer call can instead list the months of its reviews, as the section on calls on stated months describes.

A 12-month term reviewed monthly has 12 reviews. A 36-month term reviewed quarterly has 12. The term must hold a whole number of periods: an 18-month term cannot be reviewed annually.

The reference starts a term with a frequency that keeps the review table readable: semi-annual above a year, quarterly from six months to a year, and monthly below six months, passing over any that does not divide the term into whole periods. The reader can choose another. Public notes can be reviewed more often, even weekly or daily; the reference offers monthly to annual.

Nothing is stated about calendar dates. The issue date, the dates payments are made and the maturity date belong to issuing the product, and the reference leaves them out.

## Autocall

An **autocall** is automatic early redemption. On each review before the last, if the underlier is at or above the **trigger**, the product ends at once. It repays principal plus the **call amount**, and nothing more is paid. If no review before the last reaches the trigger, the product runs to the end of its term and pays its maturity payoff as a bullet product does. The payoff's features never apply to a call, which pays principal plus the call amount only.

![A product that can redeem early: if the stated condition is met on a review the product ends and pays then, otherwise it continues to scheduled maturity](diagrams/early-redemption.svg)

Three terms describe it, and the sections below add three more:

- the **trigger**, a level as a share of the initial level, such as 100%;
- the **call amount**, paid above principal when the product is called, as a share of principal, such as 8%;
- the **review frequency**, which sets how many reviews there are.

The others are a **trigger step**, which moves the trigger on each review, whether the call amount is flat or a rate per year, and whether the last review is a call too.

The trigger is read at or above: a level exactly at it calls the product. By default the last review is not a call. It is the end of the term, so the maturity payoff reads the final level there, as it does for any product. A product can also be set so that the last review is a call too, as described below.

## Worked example

A synthetic note with principal of 1,000, a term of 12 months, monthly reviews, a trigger of 100%, a call amount of 8%, an initial level of 100 and 100% downside participation. A rise is not paid, so beyond a call the note pays principal when the underlier ends at or above its initial level.

| Scenario | What happens | Months | Payment |
| :--- | :--- | ---: | ---: |
| The level is 100 on review 1 | Called on review 1: principal plus 8% | 1 | 1,080 |
| Below 100 on reviews 1 to 6, then 102 on review 7 | Called on review 7: principal plus 8% | 7 | 1,080 |
| Below 100 on every review, then ends at 110 | Not called. The payoff pays principal on a rise | 12 | 1,000 |
| Below 100 on every review, then ends at 70 | Not called. Downside participation: 1,000 × (1 − 30%) | 12 | 700 |

The calculation also states the annualised return, which reads the months the product lasted and not the term. Called on review 7 after 7 months, the 8% is (1,080 ÷ 1,000)^(12 ÷ 7) − 1, or 14.1% a year. Called on review 1 it is the same 8% earned in one month, which annualises to 151.8% a year. A product that ran to the end of its term annualises over the whole term. A product that also paid coupons has several payments to read, as [Coupons](18-coupons.md) explains. The steps for the payoff are still shown after a call, under a heading that says they are what it would have paid at maturity, and none of it is paid.

In this example the call amount is the same whenever the product is called, so being called on review 7 pays no more than being called on review 1. That is the flat form. Some public notes pay more the longer they last, which the section on a call amount per year describes.

The payoff chart for a product with an autocall shows what it would pay if held to the end of its term, since that is what is read from the final level. The review table shows when it ends early. In the reference, the table has a row for each month on which a level is read, saying whether it is a call review, a coupon review ([Coupons](18-coupons.md)) or both, with the level each call review needs, the level the reader states, and the outcome of each test. Its last row is the end of the term: it shows the final level, and says Maturity unless the final review is a call too. Named paths, such as called on the first review, called late after a fall, never called and ending up, or never called and ending down, fill the review levels in one step. A path called before the last review leaves the final level alone, because a product that ended early never reaches it. The final level is dimmed then, since it no longer sets the payment, but it still sets the dot on the chart and the comparison with what the payoff would have paid at maturity.

## A trigger that steps

A trigger can change as the product ages. The **trigger step** is how much the trigger changes on each review after the first, as a share of the initial level. A negative step lowers it, so that a product that has not recovered becomes easier to call: a trigger of 100% with a step of −5% is 100% on review 1, 95% on review 2, 90% on review 3, and 75% on review 6. A positive step raises it, so each review asks for more than the one before: 100% with a step of +5% is 105% on review 2 and 110% on review 3. A step of zero keeps one trigger for every review. The step is added in percentage points of the initial level, not as a share of the trigger before it: a step of −5% takes 90% to 85%, not to 85.5%. The trigger must stay above zero, and at most 200% of the initial level, on every review that is tested. The public note read for this chapter steps down; the reference allows a step up as the same idea in the other direction.

## A call amount per year

The call amount can be stated in one of two ways. **Flat** pays the same amount whenever the product is called, as in the table above. **Per year** treats it as a rate for each year the product has lasted, as a term sheet states a call return of “10% per annum”, so the longer it runs, the more a call pays. With 10% per year and semi-annual reviews, a call after six months pays 5% above principal, after a year 10%, and after three years 30%. The time elapsed is the number of months to the review, divided by 12.

## A period with no calls

Some notes cannot be called at the start, even if the condition holds. One public note is reviewed monthly for a year but allows an automatic call only from the sixth month ([JPMorgan Chase Financial Company LLC, 424B2](https://www.sec.gov/Archives/edgar/data/19617/000121390026108339/ea0308243-01_424b2.htm)). Another, a ten-year note, has its first valuation date a year after pricing and one every quarter after that, 37 in all ([Citigroup Global Markets Holdings Inc., 424B2](https://www.sec.gov/Archives/edgar/data/200245/000191870426031411/form424b2.htm)). The months before the first call date are a **non-call period**.

The reference states it as the month of the **first review**. The call's reviews start there and follow the review frequency to the end of the term, so the period before it has no call review in it: nothing is tested there, and there is nothing to read. Without a stated first review, the first review is one period in, as in the first example. The first review must be a whole number of periods in, so a quarterly call can start in month 6 or month 12 but not month 4.

Take the first example with its first review in month 6. The call then has 7 reviews, in months 6 to 12, numbered from 1.

| Scenario | What happens | Months | Payment |
| :--- | :--- | ---: | ---: |
| Below 100 on every review, then ends at 110 | No review reaches the trigger, so it runs to the end and the payoff pays principal | 12 | 1,000 |
| The level is 100 on review 1, in month 6 | The first review is at the trigger: principal plus 8% | 6 | 1,080 |
| Below 100 on reviews 1 and 2, then 100 on review 3, in month 8 | Called on review 3: principal plus 8% | 8 | 1,080 |

Whatever the level does in months 1 to 5, the note cannot be called then, because it has no review. A trigger that steps moves from the first review, so a trigger of 95% that steps down by 5% is 95% in month 6 and 90% on the next review, as public notes state the threshold of each call date. The first review must leave at least one review that can call: the last but one, or the last when the final review is a call too. A call amount per year still counts the years from the start of the term, not from the first review: at 17% a year, a call on the Citigroup note's first valuation date, after a year, pays 17%. The JPMorgan note also pays a coupon every month, including the five months before its first call date. The coupon has reviews of its own, as [Coupons](18-coupons.md) explains, so those months are coupon reviews and not call reviews.

## Calls on stated months

Some notes state their call dates one by one, and a frequency cannot give them. One public note has a three-year term and a single call date, about a year in: "If the closing level of the underlier on the call date is greater than or equal to the starting level, the securities will be automatically called", paying principal plus 14%. If it is not called then, it runs to maturity, and "the closing level of the underlier on dates other than the call date will have no effect on whether your securities are automatically called" ([GS Finance Corp., 424B2](https://www.sec.gov/Archives/edgar/data/886982/000119312526482043/gs-20261130.htm)). Another, on three stocks, also has one call date a year into three years ([JPMorgan Chase Financial Company LLC, 424B2](https://www.sec.gov/Archives/edgar/data/19617/000121390026108070/ea0308125-01_424b2.htm)).

An annual review from month 12 does not describe the first note: it adds a review in month 24 that the note does not have. So an autocall can list the **stated months** of its reviews instead of a frequency. The listed months are the call's reviews, numbered from 1 in order, and the months before the first are a non-call period. The end of the term is always the final review after them, so it is never listed: whether it is a call too is the final review's own choice, described in the next section. A trigger that steps moves once per review, however many months lie between two reviews, and a call amount per year still counts the years from the start of the term.

Take the GS Finance note: principal of 1,000, a term of 36 months, one call in month 12 at 100% of the initial level, paying 14%. Not called, it pays 150% of any rise at maturity, repays principal down to 75% of the initial level, and below that loses one for one, a barrier on the final date. The initial level is 100.

| Scenario | What happens | Months | Payment |
| :--- | :--- | ---: | ---: |
| 110 in month 12 | Called: principal plus 14% | 12 | 1,140 |
| 95 in month 12, 120 in month 24, ends at 120 | Not called in month 12, and month 24 is not a review, so it runs to the end: 1,000 + 1,000 × 20% × 150% | 36 | 1,300 |
| 90 in month 12, ends at 80 | Not called; above the barrier, so it repays principal | 36 | 1,000 |
| 90 in month 12, ends at 60 | Not called; below the barrier, so it pays the fall: 1,000 × 60% | 36 | 600 |

The second row is the one an annual review would get wrong: it would call the note in month 24 and pay 1,140.

Stated months need not be evenly spaced. A schedule of months 6, 12 and 30 on a 36-month term, with a trigger of 100% stepping down 5% a review, a call amount of 10% a year and a final review that is a call too, has these reviews:

| Review | Month | Trigger | A call pays above principal |
| ---: | ---: | ---: | ---: |
| 1 | 6 | 100% | 5% |
| 2 | 12 | 95% | 10% |
| 3 | 30 | 90% | 25% |
| 4, the final review | 36 | 85% | 30% |

Not called on reviews 1 to 3, a final level of 85 or more pays 1,300, and one below 85 pays the maturity payoff. The listed months must be whole months, rising, each listed once, and before the end of the term. An issuer call can list its months in the same way, as [An issuer call](#an-issuer-call) shows. A holder put cannot in this reference.

## A call on the final review

The last review is the end of the term. By default it pays the maturity payoff. A product can instead treat it as a call too: a final level at or above the trigger on the last review pays principal plus the call amount, in place of the maturity payoff, and a final level below it pays the maturity payoff. The payment is made at maturity, so the product lasts the full term either way. The trigger on the last review is the trigger after any step, such as 75% after stepping down from 100%.

This makes the end of the product pay differently from a product without it. With a trigger that has stepped down, a final level between the last trigger and the initial level pays principal plus the call amount, where the maturity payoff alone could pay only principal.

### A second worked example

A synthetic note with principal of 1,000, a term of 3 years and reviews every six months, so six reviews. The trigger starts at 100% and steps down by 5% a review (a step of −5%), to 75% on review 6, which is also a call. A call pays 10% for each year elapsed. The payoff is a downside barrier at 50% of the initial level, read on the final date with 100% downside participation: it repays principal unless the final level is below 50%, and then it pays the fall. The initial level is 100.

| Scenario | What happens | Months | Payment |
| :--- | :--- | ---: | ---: |
| The level is 100 on review 1 | Called: trigger 100%. Principal plus 10% × 0.5 year | 6 | 1,050 |
| Below the trigger on reviews 1 and 2, then 90 on review 3 | Called: trigger 90%. Principal plus 10% × 1.5 years | 18 | 1,150 |
| Below the trigger on reviews 1 to 5, then 75 on review 6 | Called: trigger 75%. Principal plus 10% × 3 years | 36 | 1,300 |
| Below the trigger on reviews 1 to 5, then 70 on review 6 | Not called. Above the barrier, so the payoff repays principal | 36 | 1,000 |
| Below the trigger on reviews 1 to 5, then 40 on review 6 | Not called. Below the barrier, so the payoff pays the fall: 1,000 × 40% | 36 | 400 |

The payoff chart draws what the product pays at the end of its term against the final level. When the last review is a call, the line jumps at the last trigger to principal plus the call amount, and a label says so. The chart does not show an earlier call, which ends the product before the final level is read.

### Seen against the final level: a shark fin

When the last review is the only call, the chart is a shark fin. Take a note with 100% upside participation, a 24-month term, a trigger of 120% on the last review and a call amount of 10%, with the last review as a call. A final level below 120% pays the rise, up to 1,200. At 120% and above the final review calls the note and pays 1,100, so the line climbs to the trigger and then drops to the call amount.

![A note with 100% upside participation whose final review calls it at 120% and pays 110%: the payment rises with the underlier, then drops to the call amount at the trigger](charts/final-review-call.svg)

This is the same shape as an upside barrier with a rebate, where the call amount plays the part of the rebate. The difference is in the earlier reviews. An upside barrier is read once, so it is the whole story, while reviews before the last can also call the note, and a note that was never called on those reviews can still end at any level. The chart shows only the end of the term.

## An issuer call

An **issuer call** is the issuer's option to redeem a product early. An autocall is an obligation that follows from the underlier's level. An issuer call has no level test: on a review that can be called, the issuer may redeem the product in whole, and the underlier's level alone does not decide whether it will. The Swiss Structured Products Association calls this a softcall ([SSPA](https://sspa.ch/en/lab/)).

The reference models it with its reviews and a call amount. The reviews are a frequency and the month of the first review on which the issuer may call, or stated months. The call amount is paid above principal and stated as for an autocall, flat or per year. The last review is the end of the term and is not a call. Because the issuer's decision is not a term of the product, a scenario states it: the review the issuer calls on, or that it does not call.

Two public notes show the shape. In a callable contingent interest note on three indices, "We, at our election, may redeem the notes early", on any interest payment date except the first five and the last, with no condition on the index level ([JPMorgan Financial, 424B2](https://www.sec.gov/Archives/edgar/data/19617/000121390023083784/ea165015_424b2.htm)). In an issuer callable yield note on the S&P 500, the issuer may call quarterly from a first call date, at its "sole option", and the call right is not tied to the index level ([BofA Finance, 424B2](https://www.sec.gov/Archives/edgar/data/1682472/000148105724004907/form424b2.htm)). Both have a non-call period at the start, which is why the reference states a first review for an issuer call as it does for an autocall.

A third note gives the issuer one date only. It pays 5% a year for four years, and "On August 14, 2028 (the “Redemption Date”), we may redeem your notes, in whole but not in part, at a price equal to the principal amount being redeemed plus any accrued and unpaid interest" ([JPMorgan Chase, 424B2](https://www.sec.gov/Archives/edgar/data/19617/000121390026089327/ea0301996-01_424b2.htm)). That is two years in. A yearly review from month 24 would add a call in month 36 that the note does not have, so the issuer call lists its **stated months** in place of a frequency and a first review: here, month 24 alone. On principal of 1,000:

| Scenario | What is paid | Total |
| :--- | :--- | ---: |
| Not called | 50 in months 12, 24 and 36, and 1,050 in month 48 | 1,200 |
| Called in month 24 | 50 in month 12, and 1,050 in month 24 | 1,100 |

The holder of a called note receives less interest in all, and has the principal back two years sooner. The note has [no underlier](05-underliers.md#a-product-with-no-underlier): it is ordinary debt with a call.

The call price in that note includes accrued interest. On its one call date a coupon is also due, so the two are the same amount. The reference pays a coupon only on the coupon's own reviews. If a call falls on any other date, it pays principal and any call amount, and **interest accrued to that date is not added**; the calculation says so.

Some notes go further and write the decision into the terms as a rule. In a callable contingent income note on two indices, an early redemption "will occur ... if and only if" a risk neutral valuation model, run shortly before the observation date and fed with prevailing levels, volatilities and correlations and the issuer's credit spreads as of the pricing date, "indicates that redeeming on such date is economically rational for us as compared to not redeeming" ([Morgan Stanley Finance, 424B2](https://www.sec.gov/Archives/edgar/data/895421/000183988226049760/ms19348_424b2-33763.htm)). The call is then not at the issuer's discretion, but it is still not a level test: its inputs are market data and a model that the terms do not publish, so a holder cannot work out from the terms and the index levels whether the note will be called. Some judgment also remains: the calculation agent selects the business day the model is run on, any day from three business days before the observation date up to that date, and runs the model itself. The filing's risk factors draw the consequence: the issuer is "more likely" to redeem when the note is "paying an above-market coupon", that is, when holding on would be worth more to the holder. The reference has no pricing or market data, so it treats this kind of call as it treats an election: a scenario states the review called on.

### An example

A synthetic note with principal of 1,000, a term of 12 months, monthly reviews from month 3, a call amount of 2%, an initial level of 100 and 100% downside participation. The issuer can call on reviews 1 to 9, in months 3 to 11.

| Scenario | What happens | Months | Payment |
| :--- | :--- | ---: | ---: |
| The issuer does not call, and the level ends at 110 | The note runs to the end of its term. The payoff pays principal on a rise | 12 | 1,000 |
| The issuer does not call, and the level ends at 70 | Downside participation: 1,000 × (1 − 30%) | 12 | 700 |
| The issuer calls on review 3, in month 5, and the level is 70 | Called: principal plus 2%. The level does not matter | 5 | 1,020 |

A call after 5 months that pays 2% above principal annualises to 4.87% a year, because the return is read over the months the product lasted, as for an autocall. With no call amount a call repays principal only and annualises to 0%.

### An autocall and an issuer call together

A product can have both, each with its own reviews, trigger or choice, and call amount. Each keeps its own rule: the autocall tests the level on its reviews, and the issuer chooses a review of its own. Whichever comes first ends the product, and nothing after that date is read.

On a date that is on both schedules, the issuer's call comes first and the trigger is not tested. This is a stated assumption.

No note read has a level-triggered autocall on observation dates beside an issuer call, and offering documents usually treat them as alternatives: one product supplement says its notes "will either be callable by BofA Finance LLC at its option ... or automatically callable" ([BofA Finance, 424B2](https://www.sec.gov/Archives/edgar/data/70858/000119312523201261/d518933d424b2.htm)). SPIRe allows the combination because each part is already defined. The nearest public example is an exchange-traded note with an issuer call and an automatic repurchase on a 50% fall in its value. Where its issuer sends a call notice on the day the automatic call is triggered, the notice sets the valuation date ([Morgan Stanley, 424B2](https://www.sec.gov/Archives/edgar/data/895421/000095010311005435/dp27830_424b2-ps27.htm)). The same-date rule above follows that one filing.

A synthetic note with principal of 1,000, a term of 12 months, an initial level of 100 and 100% downside participation. Its autocall is reviewed quarterly with a 100% trigger and an 8% call amount. The issuer may call semi-annually with a 2% call amount.

| Scenario | How it ends | Months | Paid |
| :--- | :--- | ---: | ---: |
| The level is 105 in month 3, and the issuer would have called in month 6 | The autocall comes first. The issuer's call never happens | 3 | 1,080 |
| The level is 90 in month 3, and the issuer calls in month 6 | The issuer's call: principal plus 2% | 6 | 1,020 |
| The level is 90 in month 3 and 120 in month 6, and the issuer calls in month 6 | Both fall on month 6. The issuer's call comes first | 6 | 1,020 |
| The level is 90 in months 3 and 6 and 105 in month 9, and the issuer does not call | The autocall in month 9 | 9 | 1,080 |
| The level stays at 90, the issuer does not call, and the level ends at 70 | Neither ends it. Downside participation: 1,000 × (1 − 30%) | 12 | 700 |

### What the reference does not say

- **Why the issuer would call.** Two of the notes leave it to the issuer's election and give no reason. The third ties it to a valuation model whose inputs the reference does not have. Either way the reference leaves the decision to the reader to state, and does not calculate when a call would be rational.
- **A premium.** None of the three notes pays one above principal and the coupon, so the call amount starts at zero. A call price above principal is coherent, and the reference allows it, but no public note read for this chapter states one.
- **Coupons.** In all three notes the call price is principal plus that review's coupon when it was earned, and a call stops the remaining coupons. With a coupon ([Coupons](18-coupons.md)), a call on a coupon review pays principal, any call amount and that review's coupon.
- **Notice and dates.** All three notes state a notice period and a payment date after the review. The reference has no calendar dates.
- **An issuer call and an autocall on one note** are described below. No public note read has both.

An issuer call is not available with a barrier observed on every close or with barrier absolute return, because no public note was found with both. Lookback is allowed, since nothing is read on the reviews. Averaging is allowed, and the final level is read only if the issuer does not call.

## A holder put

A **holder put** is the holder's right to end a product early: on a review the holder chooses, the holder may require the issuer to redeem it. It is the mirror of an issuer call. The party who holds the option is different, so a scenario states the holder's choice, not the issuer's, and nothing tests the underlier: the holder may put on any review of its schedule, whatever the underlier does. Public documents call it an investor put, a holder's repurchase right, or a redemption at the option of the holder.

### What a put pays

Public products pay a put in one of two ways.

- **A stated price.** Some rate notes state a price for each put date. A Citigroup floating rate note due 2066 may be repurchased each year from May 2029, at $970 per $1,000 in 2029 and 2030, rising to $980, $990 and then $1,000 from 2037, plus accrued interest ([Citigroup Global Markets Holdings, 424B2](https://www.sec.gov/Archives/edgar/data/200245/000095010326008002/dp247495_424b2-26nir051422d.htm)). A BofA Finance floating rate note has the same stepped shape, from 97% to 100% of principal ([BofA Finance, 424B2](https://www.sec.gov/Archives/edgar/data/1682472/000191870425003048/form424b2.htm)). No equity-linked product read states a price for each put date.
- **Current value under the product's own formula.** The equity-linked products with a put pay what their own formula gives on the date of the put. A five-year Citigroup note on an equity strategy index pays, at maturity and on a put alike, `CA × Max[0, 1 + Leverage × Index Amount]`, with the index amount read on the date the holder's notice names ([Citigroup Global Markets Funding Luxembourg, pricing supplement](https://www.luxse.com/pdf-viewer/105692613)). Open-ended tracker certificates and exchange-traded notes do the same, sometimes less a fee ([UBS, termsheet](https://keyinvest-ch-fr.ubs.com/filedb/deliver/xuuid/g001b82e5defe78560eb1b87ce552da87a48/name/DE000UBS1SV7_Termsheet_en.pdf); [BCV, termsheet](https://www.bcv.ch/termsheet/54357232_en.pdf); [JPMorgan, 424B2](https://www.sec.gov/Archives/edgar/data/19617/000121390023097004/ea167102_424b2.htm)).

The reference models the second. A put pays the payment at maturity, worked out with the level on the put review as the final level, and the adjustment factor applies, since it is part of that formula. The level is read only to work out the payment. It is not a condition of the put.

### Why a tracker only

The reference allows a put on a **tracker** only: upside and downside participation at 100% each way, and no other payoff feature. That is what the equity-linked sources are, and it is where the formula read early means what it says.

A tracker's payment is a straight line in the underlier. At 120 its formula pays 1,200, and that is what the product is worth under its terms whether it is read today or at maturity. A payoff that bends is different. Take a note with a 70% barrier and the underlier at 75 in month 12. Its maturity formula says 1,000, because the level is above the barrier. But before maturity the underlier can still fall below 70, so a holder able to leave at 1,000 would escape that risk for nothing. What the note is worth on that date needs a pricing model, which the reference does not have. The same reasoning rules out a worst-of, best-of or rank-weighted basket, whose return bends; an averaged final level, which reads dates after the put; and delivery, which is defined at the final date. A weighted basket is allowed, since its level is a straight line in its assets.

### An example

A synthetic tracker with principal of 1,000, a term of 24 months, an initial level of 100, and put reviews every six months from month 12. The holder can put on reviews 1 and 2, in months 12 and 18.

| Scenario | What happens | Months | Paid |
| :--- | :--- | ---: | ---: |
| The holder puts in month 12, with the level at 120 | The payoff at 120: 1,000 × (1 + 20%) | 12 | 1,200 |
| The holder puts in month 18, with the level at 80 | The payoff at 80: 1,000 × (1 − 20%) | 18 | 800 |
| The holder does not put, and the level ends at 110 | The payment at maturity | 24 | 1,100 |
| With an adjustment factor of 99%, the holder puts in month 12 at 120 | 1,000 × 120 × 0.99 ÷ 100 | 12 | 1,188 |

A put can pay less than principal: the put in month 18 at 80 is a loss of 13.82% a year over the 18 months it lasted. The put does not protect the holder; it lets the holder leave at what the product is worth then.

### A holder put beside a call

A product can have a holder put beside an autocall, an issuer call or both, each on its own reviews. Whichever comes first ends the product. On a date that is on more than one schedule, the issuer's call comes first, then the holder's put, then the autocall. The issuer ahead of the holder is stated in two sources: one tracker certificate lets the investor terminate "provided that the Issuer has not already exercised its right of termination" ([BCV, termsheet](https://www.bcv.ch/termsheet/54357232_en.pdf)), and an exchangeable bond states that "the first of such notices to be given shall prevail" ([Citigroup Global Markets Funding Luxembourg, listing particulars](https://ise-prodnr-eu-west-1-data-integration.s3-eu-west-1.amazonaws.com/legacy/ListingParticulars_434c73cc-f762-4800-b534-50fe04c22078.PDF)). The holder ahead of the autocall is a stated assumption with no source: a party gives notice before the date, so its choice comes before an automatic test of that date's level.

The same synthetic tracker, now with an issuer call on the same reviews at no premium, or with a quarterly autocall at a 100% trigger paying 8%:

| Scenario | How it ends | Months | Paid |
| :--- | :--- | ---: | ---: |
| The issuer calls in month 12, and the holder would have put in month 18 | The issuer's call: principal | 12 | 1,000 |
| Both act in month 12, with the level at 120 | The issuer's call comes first | 12 | 1,000 |
| With the autocall, the level is 105 in month 3, and the holder would have put in month 12 | The autocall comes first | 3 | 1,080 |
| With the autocall's first review in month 12, the holder puts in month 12 at 120 | The holder's put comes first, and the trigger is not tested | 12 | 1,200 |

On a put review that is also an autocall or coupon review, the put reads that review's level, so the two cannot disagree. A coupon review on the put date pays with the put.

### A holder's right, not a trigger

Some of the same products also let the issuer end them when the underlier has fallen far. The Citigroup note above lets the issuer elect to redeem if the index closes at or below 50% of its strike level, and a basket certificate ends automatically below 60% of its start level ([Ensemble Investment Corporation, pricing supplement](https://www.luxse.com/pdf-viewer/105516177)). A level decides those, and they belong to the issuer or to the terms. The holder's put has no level test at all. The reference models neither of those issuer's rights, since its issuer call pays principal plus a call amount, not current value.

### What the reference does not model

- **A stated put price**, as on the rate notes above.
- **Conditions of exercise.** Real puts set a minimum amount, such as $10,000 of principal; whether part of a holding can be put, or only all of it; a notice period, such as fifteen business days or one; and that a notice cannot be revoked once given. These govern how a holder exercises the right, not what a note pays, and the reference models one note.
- **Fees.** Several sources deduct a running fee, and two a charge of 0.125% on a put. The Citigroup note's execution cost of 0.80% on the way in and out is a fixed ratio, which the adjustment factor states.
- **A put on any business day.** The Citigroup note can be put on any index business day; the reference's finest schedule is monthly.
- **Leverage.** A leveraged certificate pays a rate above 100% of the move both ways, down to a floor at zero. The Citigroup formula has the shape, with its leverage at 100%. It needs a downside rate above 100%, which the reference does not have.

### A survivor's option

A **survivor's option**, also called a death put or an estate put, lets the estate of a holder who has died require the issuer to repay the holder's notes before maturity. It is a holder's right, like the put above, but it differs in three ways. Only the estate of a holder who has died can use it, not any holder. It can be used when the holder dies, not on the reviews of a schedule. And it pays principal, not the product's formula.

The public notes read are rate notes. A Barclays callable step-up fixed rate note repays "100% of the principal amount of the deceased beneficial owner's beneficial interest in the Notes plus accrued and unpaid interest" ([Barclays Bank PLC, pricing supplement](https://www.sec.gov/Archives/edgar/data/0000312070/000110465911049796/a11-23412_64424b2.htm)). A Royal Bank of Canada fixed to floating rate note marks it "Applicable", and its product supplement repays 100% of the principal plus accrued interest ([Royal Bank of Canada, preliminary pricing supplement](https://www.sec.gov/Archives/edgar/data/0001000275/000121465914001705/o33140424b2.htm)). A Lloyds retail note programme offers it for each series whose terms say so ([Lloyds TSB Bank plc, prospectus supplement](https://www.sec.gov/Archives/edgar/data/0001160106/000095010313003584/dp38362_424b2-retailnotes.htm)). On those notes, principal is what maturity pays anyway, so the option brings the repayment forward and changes nothing else. On a tracker it would be different: an estate paid principal with the underlier at 70 would have a protection worth something that the product's formula does not give.

Most of a survivor's option's terms govern who may use it and how much it repays in a year, not what a note pays.

- **A holding period.** The holder must have held the note for a time before dying or before the request: six months on the Barclays and Lloyds notes, a year on the Royal Bank of Canada note.
- **Limits a year.** The issuer may limit what it repays in a calendar year, for each holder who has died and for all of them together. On the Barclays note the limits are $250,000 for each holder and 2% of the notes outstanding. On the Royal Bank of Canada note they are $100,000 for each holder, and in all the greater of $250,000 and 1% of the notes outstanding. A request over a limit is carried to the next year on the Barclays note, may be carried over if it is reaffirmed on the Lloyds note, and is not accepted later on the Royal Bank of Canada note.
- **The request.** It needs evidence of the death and of the representative's authority, and it cannot be withdrawn. The notes say how a joint holding, a holding in trust and a nominee's holding count, and the smallest amount that can be repaid, $1,000.
- **When it pays.** On a later interest date or a set payment date, at least 20, 30 or 60 days after the request is accepted, depending on the note.

The reference does not model a survivor's option. Its payment would need a mechanism of its own, beside a payoff the reference has not yet found it on, and a scenario stating when the holder dies. Its holding period, limits and request belong to the issuance and administration of notes, not to the product's terms, as the conditions of exercise of a holder put do.

## Amortization

An **amortizing** note repays its principal in parts during its term, not in one amount at the end. Each part is an **instalment**: interest on the principal still outstanding, for the period that ends on the review, and a repayment of principal with the rest. The principal still owed after an instalment is the **outstanding principal**, and the next coupon is measured on it, so the coupons fall as the principal is repaid. The reference lists amortization under early redemption because each instalment repays part of the principal before maturity. Unlike a call, it ends nothing: the note runs to the end of its term.

The reference models a **level payment**, in which every instalment is the same amount. Interest takes less of each one as the principal falls, and principal more, so that nothing is outstanding after the last. The instalment is

```text
Instalment = Principal × i ÷ (1 − (1 + i)^−n)
```

where i is the coupon rate a year × the months between reviews ÷ 12, and n is the number of reviews. Each review's coupon is the outstanding principal × i, and the principal it repays is the instalment less that coupon.

Two public notes show the shape. A Barclays note pays "an amount per Note of US$100 payable on each Payment Date", made up of an interest component, "the Effective Interest Rate times the Outstanding Principal Amount times the applicable Day Count Fraction", and a principal component, "$100 minus the Interest Component Amount". Its 180 monthly payments of $100.00 repay $13,900 at 3.59231% a year: the first is $41.61 of interest and $58.39 of principal, and the last $0.30 and $99.70, which leaves nothing ([Barclays Bank PLC, pricing supplement](https://www.sec.gov/Archives/edgar/data/0000312070/000119312510201959/d424b2.htm)). The amortizing note in a Novanta tangible equity unit pays quarterly installments of $0.8125, each "a payment of interest (at a rate of 6.30% per annum) and a partial repayment of principal" on its $8.74 ([Novanta Inc., pricing term sheet](https://www.sec.gov/Archives/edgar/data/1076930/000119312525270993/d23003dfwp.htm)). Neither note reads an underlier. The Novanta unit's link to its share price is a separate purchase contract.

### An example

A synthetic note with principal of 1,000, a term of 12 months and a fixed coupon of 6% a year, amortized quarterly. The rate a review is 6% × 3 ÷ 12 = 1.5%, and the instalment is 1,000 × 1.5% ÷ (1 − 1.015^−4) = 259.44.

| Month | Outstanding before | Coupon | Principal | Paid | Outstanding after |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 3 | 1,000.00 | 15.00 | 244.44 | 259.44 | 755.56 |
| 6 | 755.56 | 11.33 | 248.11 | 259.44 | 507.44 |
| 9 | 507.44 | 7.61 | 251.83 | 259.44 | 255.61 |
| 12 | 255.61 | 3.83 | 255.61 | 259.44 | 0.00 |

It pays 1,037.78 in all: 1,000 of principal and 37.78 in coupons. That is a total return of 3.78%, and 6.14% a year, which is the coupon rate compounded quarterly, 1.015^4 − 1. A bullet note with the same fixed coupon pays 60 in coupons over the year, because its whole principal stays outstanding. The final level changes nothing: every amount above is the same whatever the underlier does.

### What it combines with

Amortization needs a fixed coupon on the same reviews, since each instalment pays that coupon. It cannot be combined with a payoff feature, because nothing is outstanding at maturity for one to apply to, and it is available on notes only, since a deposit is repaid in full at the end of its term. In this reference it is the only mechanism of its redemption. The Barclays note's pricing supplement refers to redemption at the company's option, but neither it nor the documents it refers to states call terms for the note: they give a template for a call and a redemption for tax reasons at 100% of the principal amount. So whether a call after some instalments pays a call amount on the original or the outstanding principal is open.

Because no payment reads the underlier, an amortizing note on its own is fixed-rate debt, not a structured product. The reference includes it to show the opposite of bullet repayment, and how a coupon depends on what is outstanding.

## A barrier on every close, and a call

A downside barrier can be read on every close from pricing to the final date ([Barrier](12-barrier.md)). Beside an autocall, the two are read at different times. The call is tested on each review. The barrier matters only at the end: if the product was never called and any close was below the barrier, the holder bears the fall. One public note, on a single stock with a contingent coupon, says the loss applies "If the notes have not been automatically called and (i) the Final Value is less than the Initial Value and (ii) a Trigger Event has occurred", where a Trigger Event is a close below 70% of the starting price on any day ([JPMorgan Chase Financial Company LLC, 424B2](https://www.sec.gov/Archives/edgar/data/19617/000089109217007413/e76088_424b2.htm)). Three things follow:

- **A call does not depend on the barrier.** A product that closed below its barrier and recovered to the trigger by a review is called, and pays what it would have paid otherwise.
- **A recovery short of the initial level does not restore the protection.** The holder bears the whole fall from the initial level, even when the final level is back above the barrier.
- **A coupon goes by its own review.** After the barrier is reached, a review at or above the coupon barrier still pays, so the last coupon can be paid beside a loss.

Take principal of 1,000, an initial level of 100, 12 months and quarterly reviews. A contingent coupon of 8% a year pays 20 on each review at or above 70. The product is called at or above 100 in months 6 and 9. The downside barrier is at 70 on every close.

| Months 3, 6 and 9 | Final level | Lowest close | Coupons | Redemption | In all |
| :--- | ---: | ---: | ---: | ---: | ---: |
| 90, 85, 88 | 85 | 85 | 80 | 1,000 | 1,080 |
| 90, 85, 88 | 85 | 65 | 80 | 850 | 930 |
| 90, 65, 88 | 85 | 65 | 60 | 850 | 910 |
| 90, 85, 88 | 105 | 65 | 80 | 1,000 | 1,080 |
| 90, then 102: called | | 65 | 40 | 1,000 | 1,040 |

The first two rows have the same levels on every review. One close at 65 between two reviews costs 150. A barrier read on the final date only would pay 1,080 in both.

The level on a review is a close too, so a scenario's lowest close cannot be above any of them: in the third row, a review at 65 has already reached the barrier. If no lowest close is set, it is the lowest level the scenario states.

## Underliers and other features

- **A basket** is read as its basket level. For a worst-of basket that is the worst performing asset's level, so one asset below the trigger holds the call back. The reader states the level of each asset on each review, and the basket level is worked out from them by the basket's rule. A [rank-weighted basket](05-underliers.md#weights-decided-by-rank) is read on the final date only, so it takes no autocall.
- **Averaging** is allowed. The averaging dates that set the final level are not tied to the review dates, so the final level is an average of the levels a reader states, not of the reviews. When the last review is a call, the averaged final level is the one tested on it.
- **Lookback** is allowed with an autocall on one assumption: the lookback period ends before the first review. The trigger is a share of the lookback level, which is then known when the first review tests it. A real note would set its dates so; the reference counts the lookback dates without dating them, so it states the assumption rather than checking it.
- **A downside barrier observed on every close** is allowed with an autocall, as the section above explains. An upside or digital barrier observed that way is not, because no public note was found with one. Any of them read on the final date is available.
- **Barrier absolute return** is not available with an autocall. No public note was found with both.

## In the builder

These samples open in the builder, on synthetic underliers, with the terms of the
public notes they are modelled on:

- [Worst-of step-down autocallable note](https://sthotakura.github.io/spire/?example=worst-of-step-down-autocallable-note):
  the worst of three indices, reviewed every six months for three years, with a
  trigger of 100% that steps down by 5% to 75% on the last review, which is a
  call too. A call pays 37.5% for each year elapsed: 1,187.50 on review 1, up to
  2,125 on the last. Not called, a downside barrier at 50% applies.
- [Long-dated snowball autocallable buffered note](https://sthotakura.github.io/spire/?example=long-dated-snowball-autocallable-buffered-note):
  ten years on a synthetic strategy index ([Underliers](05-underliers.md)), reviewed every quarter from month 12,
  so 37 reviews. It is called at or above its starting level, including on the last review, and a call pays 17%
  for each year elapsed: 1,170 after a year, up to 2,700 at the end of the term. Not called, a 40% buffer
  applies, so it repays principal down to 60% of the starting level and loses at most 60%.
- [Autocallable barrier note with leveraged upside and a single call](https://sthotakura.github.io/spire/?example=autocallable-barrier-note-with-a-single-call):
  three years on a synthetic index, with one call, in month 12, at or above the starting level, paying 14%.
  Not called, it pays 150% of any rise at maturity, repays principal down to 75% of the starting level, and
  below that loses one for one.
- [Worst-of autocallable accelerated barrier note](https://sthotakura.github.io/spire/?example=worst-of-autocallable-accelerated-barrier-note):
  three years on the worst of three synthetic stocks, with one call, in month 12, if every stock is at or above
  95% of its starting level, paying 61.5%. Not called, it pays 200% of any rise of the worst stock at maturity,
  repays principal while that stock is at or above 50% of its starting level, and below that loses one for one.
- [Autocallable dual directional barrier note](https://sthotakura.github.io/spire/?example=autocallable-dual-directional-barrier-note):
  two years on a synthetic index, with one call, in month 12, at or above the starting level, paying 26.50%.
  Not called, it pays 150% of any rise at maturity, pays a fall down to 70% of the starting level as a gain,
  as the [Absolute return chapter](13-absolute-return.md) describes, and below that loses one for one.
- [Autocallable contingent coupon note with a daily barrier](https://sthotakura.github.io/spire/?example=autocallable-contingent-coupon-note-with-a-daily-barrier):
  the note above, 15 months on a synthetic stock. It is called at or above the starting level in months 6, 9 and
  12. Each quarterly review at or above 70% pays 15.875, and a downside barrier at 70% is read on every close.
  Ending at 80 with a lowest close of 75 it repays 1,000 at maturity; with a lowest close of 69.99, 800. Either
  way the last coupon is paid beside it.
- [Worst-of autocallable floating contingent coupon note](https://sthotakura.github.io/spire/?example=worst-of-autocallable-floating-contingent-coupon-note):
  five years on the worst of two synthetic funds, reviewed every six months, called from month 12 at or above the
  starting levels. Each review at or above 65% pays a coupon at that review's reference rate plus 2.75% a year,
  as the [Coupons chapter](18-coupons.md) describes, and a call pays principal with that review's coupon.
- [Autocallable basket note with a buffer and a digital return](https://sthotakura.github.io/spire/?example=autocallable-basket-note-with-buffer-and-digital-return):
  an equally weighted basket of four stocks over two years, called after the first annual review if the basket is
  at or above its starting level, paying 23.72%. Not called, the final level averages five dates and a digital
  return of 47.44% and a 15% buffer apply, as the [Digital return chapter](14-digital-return.md) describes.
- [Callable contingent coupon note](https://sthotakura.github.io/spire/?example=callable-contingent-coupon-note): three
  years, which the issuer may call on any quarterly review from month 6. The
  coupon of 8.20% a year is reviewed monthly at a 70% barrier, without memory,
  and a downside barrier at 70% applies at the end of the term.
- [Worst-of callable contingent coupon note](https://sthotakura.github.io/spire/?example=worst-of-callable-contingent-coupon-note):
  the worst of three indices, two years, which the issuer may call on any
  monthly review from month 6. The coupon of 11.30% a year is paid at a 75%
  barrier, without memory, and a downside barrier at 70% applies.
- [Tracker with a holder put](https://sthotakura.github.io/spire/?example=tracker-with-a-holder-put):
  five years on a synthetic strategy index, one for one both ways, which the
  holder may put on any monthly review. A put in month 24 with the level at 130
  pays 1,300. The Citigroup note it follows deducts 0.80% on the way in and
  out, an adjustment factor of about 98.41% that can be set under Redemption,
  at which the same put pays 1,279.37.
- [Level-pay amortizing note](https://sthotakura.github.io/spire/?example=level-pay-amortizing-note):
  the last ten years of the Barclays note above, from the 10,068.58 it has
  outstanding after five years. It pays 100.00 a month at 3.59231% a year: the
  first payment is 30.14 of coupon and 69.86 of principal, and the last 0.30
  and 99.70, as in the filing.

## Assumptions and sources

- The calls and reviews follow public auto-callable notes, such as an auto-callable contingent interest note whose automatic call can occur only from a later date ([JPMorgan Chase Financial Company LLC, 424B2](https://www.sec.gov/Archives/edgar/data/19617/000121390026108339/ea0308243-01_424b2.htm)), a ten-year autocallable note first valued after a year and quarterly after that ([Citigroup Global Markets Holdings Inc., 424B2](https://www.sec.gov/Archives/edgar/data/200245/000191870426031411/form424b2.htm)), and a step-down trigger autocallable note whose call threshold falls on each observation date, whose call return grows with time, and whose final valuation date is also tested for a call ([UBS AG, 424B2](https://www.sec.gov/Archives/edgar/data/1114446/000183988225047092/ubs_424b2-26373.htm)).
- A holder put pays the maturity formula at the level on the put review, on a tracker only. The sources are recorded in the reference's research notes, with a five-year Citigroup note on an equity strategy index as the sample ([Citigroup Global Markets Funding Luxembourg, pricing supplement](https://www.luxse.com/pdf-viewer/105692613)). The order of an issuer's call, a holder's put and an autocall on one date is partly sourced and partly assumed, as the section above says.
- An issuer call can be an election or a rule read from a valuation model. The reference states the call in a scenario either way, and does not model the decision ([Morgan Stanley Finance, 424B2](https://www.sec.gov/Archives/edgar/data/895421/000183988226049760/ms19348_424b2-33763.htm)).
- The Swiss Structured Products Association describes an autocall as an obligation to repay early when the underlyings are above the trigger on a predetermined observation date, and a softcall as an issuer option on such dates ([SSPA](https://sspa.ch/en/lab/)).
- The reviews are whole numbers of months, evenly spaced unless a call lists its months. Public notes list dates that shift with weekends and holidays.
- The call amount is either one flat amount, or a rate per year. Public notes that pay more the longer they last state it as a rate and a table of call prices; the reference states the rate, and works out the price for each review.
- The trigger moves by the same step on each review. Public notes list a threshold for each date, which can step by uneven amounts.
- A final review that is a call is tested on the final level the payoff reads.
- Postponement for market disruptions is not modelled.
- Amortization amounts are not rounded. The Barclays schedule agrees to the cent with an unrounded schedule, and drifts from one rounded to the cent on each row.

## What is not modelled

A trigger that steps by uneven amounts, a premium on an issuer call that a source states, an issuer call at current value, a holder put at a stated price or beside a payoff that is not a tracker, a survivor's option, notice periods, and a schedule of payments. Each would be added on top of the reviews described here. For amortization: instalments that are not level, a short first period such as the Novanta note's, amortization beside a call, and terms beyond the reference's 120 months, such as the Barclays note's 180.

## Related concepts

Redemption behaviour introduces bullet and early redemption. Term gives the scheduled length that the reviews divide. Determination selects the observations the payoff reads at the end. Barrier explains observation on the final date and on every close.
