# Underliers

The underlier is the reference whose performance the payoff reads. An asset
kind answers what is tracked, such as an equity, an equity index, a strategy
index or an exchange-traded fund. A single underlier or basket answers how the reference is composed.
A third kind, a rate, is read as a level and not as a change: see [A rate](#a-rate) below.
A product none of whose terms reads an underlier can have [none](#a-product-with-no-underlier).

## A single underlier

A note linked to Synthetic Index tracks one reference. With an initial level
of 100 and final level of 110, its measured return is:

```text
110 ÷ 100 − 1 = 10%
```

Owning the note does not mean owning the index or its constituents. The note's
payment follows its own contractual rules.

## A weighted basket

A weighted basket combines component returns, each measured from its own
initial level. Suppose Synthetic Index A starts at 100 and ends at 130,
while Synthetic Equity B starts at 40 and ends at 36. Each has a 50% weight.

```text
A return = 130 ÷ 100 − 1 = +30%
B return = 36 ÷ 40 − 1 = −10%
Basket return = 50% × 30% + 50% × (−10%) = +10%
Basket final level = 100 × (1 + 10%) = 110
```

Raw levels of 130 and 36 are not directly averaged. Their units and starting
points differ; their returns make them comparable. The basket's starting
level of 100 is a normalisation, not a price paid to buy its assets.

## Worst-of and best-of

Some notes read one asset's return and ignore the rest. A worst-of note uses
the return of the asset that performs worst, so a fall in any one asset counts
in full, even when the others rise. Nothing is weighted. A best-of rule is the
mirror: it uses the return of the asset that performs best.

Take Synthetic Index A, starting at 100 and ending at 130, and Synthetic
Index B, starting at 50 and ending at 40.

```text
A return = 130 ÷ 100 − 1 = +30%
B return = 40 ÷ 50 − 1 = −20%
Worst-of return = lowest of +30% and −20% = −20%
Worst-of basket level = 100 × (1 − 20%) = 80
Best-of return = highest of +30% and −20% = +30%
Best-of basket level = 100 × (1 + 30%) = 130
```

The payoff then reads the basket level as it reads a single asset's level, so
a barrier or buffer on it works unchanged. A downside barrier at 70% of the
basket level is reached by a worst-of basket exactly when some asset ends below
70% of its own initial level, which is how term sheets state it.

Averaging each asset first and then comparing returns is not the same as
comparing on each date and averaging. With both assets starting at 100, if A
is 80 then 140 and B is 120 then 100, each averages 110, so the worst-of return
is +10%. The worst asset on each date is 80 then 100, which averages −10%. This
reference averages each asset first.

The worst-of rule is public: pricing supplements call the result the "lesser
performing" or "worst performing" asset's return. No public note linked to the
single best performing asset was verified, so best-of is shown as the mirror
rule, not as a description of a public product.

## Weights decided by rank

A rank-weighted basket has weights too, but each one belongs to a rank and not
to an asset. The weights are fixed when the note is priced. On the final date
the asset returns are put in order, from best to worst, and each is multiplied
by the weight of its rank. Until then nobody knows which asset will count for
most.

Take three synthetic indices. A starts at 100, B at 50 and C at 200, and the
weights are 60% for the best return, 30% for the second and 10% for the worst.
They end at 130, 55 and 180.

```text
A return = 130 ÷ 100 − 1 = +30%   best, 60%
B return = 55 ÷ 50 − 1 = +10%     second, 30%
C return = 180 ÷ 200 − 1 = −10%   worst, 10%
Basket return = 60% × 30% + 30% × 10% + 10% × (−10%) = +20%
Basket final level = 100 × (1 + 20%) = 120
```

If A and B had swapped returns, ending at 110 and 65, the ranks would swap with
them and the basket would still end at 120. In a weighted basket with 60% on A
and 30% on B it would end at 114.

The rule favours the holder, because the largest weight goes to the best return.
It is not protection. If the three end at 90, 40 and 100, their returns are
−10%, −20% and −50%, and the basket still falls, by 17%.

A weight can be 0%. A note that gives 86% to the best, 14% to the second and 0%
to the worst ignores its worst performer, however far that falls. Two assets with
the same return can take their ranks in either order, since the sum is the same.

The public notes read here rank their indices once, on the final date. So the
reference does not combine this rule with averaging, an autocall, a contingent
coupon or a daily barrier, each of which would need the assets ranked on other
dates, by a rule no note has shown. A holder put and delivery are not combined
with it either.

## Strategy indices

Not every index tracks a set of shares. A **strategy index** follows published
rules to hold and rebalance exposure to other instruments, and its level is the
result of those rules. The note reads the level and nothing else, so a buffer,
barrier or trigger works on a strategy index exactly as on any index. What the
rules change is how the level moves.

Three rules are common:

- **Excess return.** The index holds futures, not the shares. A futures
  position earns the market's move less the cost of financing it, and no
  dividends, so it tends to rise less than the share index it follows.
- **Volatility target.** The index scales its exposure to aim at a target
  volatility. It sets the exposure from a measure of expected volatility, such
  as the implied volatility of the share index, so when the market is expected
  to be calm it holds more than 100% of the futures, and when it is expected to
  be volatile, less. The target is an aim, not a result: the index's actual
  volatility can be above or below it. The exposure is also reset on a
  schedule, so it lags the market: exposure set in a calm week is still held if
  the market falls sharply the week after.
- **Decrement.** A fixed percentage rate a year, such as 6%, is deducted from
  the index's level, whatever the market does.

A decrement compounds against the holder. Take Synthetic Strategy Index,
starting at 100, on a market that ends a year exactly where it started, with
a decrement of 6% a year:

```text
Level after one year = 100 × (1 − 6%) = 94
Return = 94 ÷ 100 − 1 = −6%
```

Over ten flat years the deduction alone takes the level to 100 × 0.94^10, about
54, if it is taken once a year. Public indices deduct it daily at the yearly
rate, which gives a slightly different figure. A note whose trigger is the starting level then
needs the market to rise just to be called. The reference does not model the
rules: a scenario states the strategy index's level, as it does any other.

## Exchange-traded funds

An **exchange-traded fund** is a security that holds other assets, often to
follow an index, and whose shares trade on an exchange like a stock's. A note
can be linked to a fund on the S&P 500 rather than to the index itself. The
payoff then reads the fund's closing price, which tracks the index only
approximately: the fund pays fees, holds what it holds, and its price can differ
from the value of its holdings, its net asset value. The reference reads the
level a scenario states and does not model any of these.

What a fund adds is that its shares can be delivered. A note on an index can only
pay cash, but a note on a fund can hand over fund shares by the same rule as a
stock's, as the [Settlement](19-settlement.md) chapter explains. Offering
documents treat the two alike: one covers "an underlying common stock or ...
shares of an exchange traded fund" under one name, and computes the shares
delivered the same way for either. Where they differ is in what happens to the
asset during the term, such as a fund that is delisted and replaced by another
that follows the same index. The reference does not model those events, for a
fund or a stock. The examples here use funds on equity indices.

## A rate

An interest rate can also be the underlier, as six-month LIBOR was for a public
2007 note. A rate is not measured as a change from an initial level: it can be
zero or negative, so a percentage change in it means nothing, and a rate of 5%
is the level the terms test. A rate underlier therefore has no initial level and
no determination. It is read once, on the final date, and the payoff reads the
rate itself.

Only a [tiered range return](14-digital-return.md#on-a-rate) reads a rate,
because its ranges can be stated as rates. Every other payoff feature in this
book measures a return from an initial level. Like any other underlier's level,
the rate is a scenario input, here from −5% to 20% a year. For the same reason a
note on a rate cannot be autocalled or pay a contingent coupon, whose trigger and
barrier are shares of an initial level; a coupon that reads no level, or a call
at the issuer's choice, can sit beside the ranges.

A rate that decides a coupon, such as a floating coupon's reference rate or a
range accrual's, is not the underlier: the rate sits on the coupon
([Coupons](18-coupons.md)), and the payoff reads the underlier, if the product has one.

## A product with no underlier

A product needs an underlier when one of its terms reads one:

- upside or downside participation, absolute return in both directions, a digital
  return or a tiered range return;
- an autocall, whose trigger tests a level, or a holder put, which pays the
  maturity formula at a level;
- a contingent coupon, whose barrier tests a level;
- delivery, which hands over the underlier;
- an adjustment factor other than 100%, which multiplies the final level.

Nothing else reads one. A fixed, floating or range accrual coupon does not, nor
does an issuer call, amortization, principal protection or a deposit's minimum
return. A product made only of these can have no underlier, and no level enters
any of its payments. A coupon's reference rate does not change this. It sets how
much interest is paid; the maturity payment does not follow it.

Take a three-year note of 1,000 that pays 4.10% a year for its first year and
then a reference rate plus 0.75% a year, quarterly, and may be called by its
issuer from month 24. With the reference rate at 4% on every later review, and no
call:

```text
Fixed coupons     4 × 1,000 × 4.10% × 3 ÷ 12           =    41.00
Floating coupons  8 × 1,000 × (4% + 0.75%) × 3 ÷ 12    =    95.00
Principal                                                1,000.00
Total                                                    1,136.00
```

Without a call, a range accrual or amortization, such a product is ordinary debt:
a plain fixed-rate or floating-rate note. Those three terms are what make one
worth describing here. None of these products has a payoff to draw against a final
level, so the builder shows its calculation and payments instead.

A product can also state an underlier that no term reads, as the note the builder
opens with does until a feature is added. It pays the same with or without it.

## Assumptions

These examples fix every weight at pricing, for an asset or for a rank, and use
assets in the same currency. Currency conversion and rebalancing are not included. A barrier observed on
every close needs each asset's own closes, which this reference does not
calculate for a basket.

## Public example

A [pricing supplement for callable fixed to floating rate notes](https://www.sec.gov/Archives/edgar/data/19617/000121390026045560/ea0286836-01_424b2.htm)
repays principal at maturity or on a call and pays interest from a stated rate and then from SOFR. The builder
opens a note modelled on it, with no underlier: the
[Callable fixed to floating rate note](https://sthotakura.github.io/spire/?example=callable-fixed-to-floating-rate-note).

A [basket-linked note filing](https://www.sec.gov/Archives/edgar/data/96223/000114036126007335/ef20066780_424b2.htm)
illustrates the initial basket level of 100 and weighted component returns.
A [pricing supplement for a note linked to two funds](https://www.sec.gov/Archives/edgar/data/19617/000121390026108339/ea0308243-01_424b2.htm)
defines the "Lesser Performing Fund Return" as the lower of the two fund returns.
The builder opens a note modelled on it, on two synthetic indices: the
[Worst-of autocallable contingent coupon note with memory and a buffer](https://sthotakura.github.io/spire/?example=worst-of-autocallable-contingent-coupon-note).

A [pricing supplement for a note linked to three indices](https://www.sec.gov/Archives/edgar/data/19617/000121390026132556/ea0316490-01_424b2.htm)
weights the best performing at 86%, the second best at 14% and the worst at 0%,
and says the worst "will have no effect on the Final Basket Value". Issuers name
the rule differently: a [Morgan Stanley note](https://www.sec.gov/Archives/edgar/data/895421/000183988225026738/ms7849_424b2-14175.htm)
is based on a "Performance-Allocation Basket", and a
[Barclays note](https://www.sec.gov/Archives/edgar/data/312070/000095010326010362/dp249783_424b2-9186barc.htm)
has "Weighted Allocation" in its title. The builder opens a note modelled on the
first, on synthetic indices: the
[Rank-weighted basket return note](https://sthotakura.github.io/spire/?example=rank-weighted-basket-return-note).

A [pricing supplement for a note on the SPDR S&P 500 ETF Trust](https://www.sec.gov/Archives/edgar/data/947263/000114036125006567/ef20044740_424b2.htm)
reads the fund's closing price and, below a buffer, delivers its shares: the
principal divided by the buffer price, with any fraction of a share paid in cash.
The builder opens a note modelled on it, on a synthetic fund: the
[Buffered digital note delivering fund shares](https://sthotakura.github.io/spire/?example=buffered-digital-note-delivering-fund-shares).

A [pricing supplement for a ten-year autocallable note](https://www.sec.gov/Archives/edgar/data/200245/000191870426031411/form424b2.htm)
is linked to an index of S&P 500 futures that targets a volatility of 35%,
with exposure of up to 500%, reset weekly, and deducts 6% a year. The
supplement says the futures index it is built on "is expected to underperform
the total return performance of the S&P 500® Index", because of the cost of
the financed position, and that "the decrement will be a significant drag on
the performance of the Index". The builder
opens a note modelled on it, on a synthetic strategy index: the
[Long-dated snowball autocallable buffered note](https://sthotakura.github.io/spire/?example=long-dated-snowball-autocallable-buffered-note).
