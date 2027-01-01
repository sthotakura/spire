# Barrier

A barrier is a threshold that controls whether another rule applies. This book
names each barrier after the participation it controls. The downside barrier
switches downside participation on when the underlier is observed strictly
below the threshold. An upside barrier switches upside participation off when
the underlier is observed strictly above it. A barrier can be observed on the
final observation date only, or on every close from pricing to that date. The
first sections use the final level; the last section observes every close.

Practitioners call a barrier that switches a feature on a knock-in barrier and
one that switches it off a knock-out barrier. The downside barrier here is a
knock-in barrier, and the upside barrier is a knock-out barrier.

A digital return has a barrier of its own, which decides whether a fixed return
is paid rather than whether a participation applies. The [Digital
return](14-digital-return.md) chapter explains it.

## A final-observation barrier

Assume principal of 1,000, initial level of 100, 100% downside participation,
and a barrier at 70% of the initial level. There is no protection floor or
absolute-return feature.

- Final level 80 is above the barrier: payment is 1,000.
- Final level 70 is exactly at the barrier: payment is 1,000.
- Final level 69 is below it: the whole 31% fall counts and payment is 690.
- Final level 50 gives payment of 500.

![Payoff with a 70% downside barrier observed on the final date, at a final level of 50](charts/barrier-final.svg)

Equality matters. This example treats the barrier as breached only below 70.
A small move from 70 to just below 70 produces a large drop in payment.
A [public barrier note](https://www.sec.gov/Archives/edgar/data/19617/000121390026049358/ea0288297-01_424b2.htm)
illustrates the inclusive repayment threshold and whole-fall loss below it.

## Contrast with a buffer

A 30% buffer would pay 990 at final level 69, because only the 1% fall beyond
the buffer counts. The 70% barrier pays 690 because none of the fall is
deducted once breached.

## An upside barrier

A barrier can also end a feature. An upside barrier sits above the initial
level. Upside participation applies while the determined final level is at or
below it. Above it, participation ends and the holder receives a fixed amount
instead: a rebate, stated as a return on principal. A note may have no rebate,
in which case principal is repaid. The rebate is paid once, at maturity. It is
not a coupon, which would be a series of payments over the term.

Assume principal of 1,000, initial level of 100, 80% upside participation, an
upside barrier at 130% of the initial level, a 2% rebate, and 100% principal
protection. There is no downside participation.

```text
Final level 150 (+50%): barrier reached; payment = 1,000 × (1 + 2%) = 1,020
Final level 131 (+31%): barrier reached; payment = 1,020
Final level 130 (+30%): at the barrier, not reached; 1,000 × (1 + 80% × 30%) = 1,240
Final level 129 (+29%): not reached; 1,000 × (1 + 80% × 29%) = 1,232
Final level 120 (+20%): not reached; 1,000 × (1 + 80% × 20%) = 1,160
Final level 100 (0%): not reached; payment = 1,000
Final level 80 (−20%): not reached; no downside participation, so 1,000
```

The largest payment is at the barrier: a final level of 130 pays 1,240. Just
above it the payment drops to 1,020, so a higher final level can pay less.
Without a rebate, the first two rows would pay 1,000.

![Payoff with 80% upside participation, a 130% upside barrier and a 2% rebate, at a final level of 150](charts/upside-barrier.svg)

This example treats a final level exactly at 130 as not reaching the barrier,
as the downside barrier above treats a level exactly at its threshold. One
public note tests its upper barrier the same way, as strictly greater than.
Each product states its own rule, so check the equality in the contract.

Public educational material describes notes with this shape, often called
shark fin notes ([Hubbis](https://www.hubbis.com/article/swimming-with-sharks-capital-protected-structured-solutions-for-uncertain-times);
[my-structured-products.com](https://www.my-structured-products.com/index.php/know-how/capital-guarantee/36-shark-notes)).
Those descriptions observe the barrier on every trading day. This example reads
only the final level, so it describes a different contract; the next section
observes every close.

## Observing a barrier on every close

Many public notes observe a barrier on every trading day, using closing levels,
from the pricing date to the final observation date. The barrier is then reached
if any close crosses it, and it stays reached even if the underlier later
recovers. One daily-monitored note has a knock-in event "if the closing level of
either Index on any eligible trading day during the observation period is less
than its threshold level" ([SEC
424B2](https://www.sec.gov/Archives/edgar/data/72971/000138713119008969/wfcr1924-424b2_112119.htm)).
Another note watches both sides: its event occurs if, on any day in the period,
the closing level "is greater than the Upper Barrier or less than the Lower
Barrier", and the holder then receives a fixed return on principal whatever the
final level ([SEC
424B2](https://www.sec.gov/Archives/edgar/data/19617/000161577418007603/s111907_424b2.htm)).
That note pays the absolute value of the underlier's return on a rise as well as
a fall until the event, which the [Absolute return
chapter](13-absolute-return.md) covers.

SPIRe states this as the barrier's observation, `daily-close`. A scenario then
needs one more number than the final level: the lowest close for a downside
barrier, or the highest close for an upside barrier. Whether any close crossed
the threshold is the same as whether that extreme close did, so no list of
daily levels is needed. This reference assumes the initial level is the close
on the pricing date, which is never past either kind of barrier, so the start
of the period changes nothing.

Take the downside barrier above: principal of 1,000, initial level of 100, a
barrier at 70%, 100% downside participation, and no protection. The barrier is
reached only by a close strictly below 70.

```text
Final  Lowest  Barrier   Payment         Payment observed
level  close   reached?  observed daily  on the final date
100    65      yes       1,000           1,000
80     80      no        1,000           1,000
80     65      yes         800           1,000
65     65      yes         650             650
```

The third row is what daily observation adds. The underlier recovered to 80,
but it closed at 65 earlier, so the whole 20% fall counts. Observed on the
final date, the same note pays 1,000. In the first row the barrier was reached
but there is no fall left to count, so nothing is deducted.

![The same barrier observed on every close: after a close at 65, a final level of 80 still pays the whole fall](charts/barrier-daily.svg)

Now take the upside barrier above: 80% upside participation, a barrier at 130%,
a 2% rebate, and 100% principal protection. The barrier is reached by any close
above 130.

```text
Final  Highest  Barrier   Payment         Payment observed
level  close    reached?  observed daily  on the final date
120    125      no        1,160           1,160
120    135      yes       1,020           1,160
150    150      yes       1,020           1,020
90     135      yes       1,020           1,000
```

In the second row a single close at 135 ended participation, so the rebate
replaces the 16% gain although the final level is below the barrier. In the
last row the rebate is paid although the underlier fell back below the initial
level. This is the behaviour public descriptions give for a shark fin note: the
rebate is paid once the barrier is reached, whatever the final level.

Both barriers can be observed on every close on one note. Take the downside
barrier at 70% with 100% downside participation, and the upside barrier at 130%
with 80% upside participation, with no rebate and no protection:

```text
Final level 100, no close beyond a barrier: payment = 1,000
Final level 120, highest close 120: 1,000 × (1 + 80% × 20%) = 1,160
Final level 120, highest close 135: the upside ended; payment = 1,000
Final level 90, lowest close 90, highest close 135: upside ended, downside barrier held; payment = 1,000
Final level 90, lowest close 65, highest close 135: upside ended, the whole 10% fall counts; payment = 900
Final level 65, lowest close 65, highest close 135: payment = 650
```

With a 2% rebate, the third and fourth examples pay 1,020, the fifth pays 920
(the rebate of 2% less the 10% fall), and the sixth pays 670. The two sides do
not cancel or override each other: each is read on its own and the terms are
added.

A downside barrier can also be observed on every close of a basket. The lowest
close is then a basket level, from the starting level of 100. On a worst-of
basket it is the worst asset's lowest close: whether any asset closed below its
own barrier is the same test as whether the lowest of their lowest closes did,
which is why one number is still enough. On a weighted basket it is the lowest
of the basket's weighted closing levels. A public note on an equally weighted
basket of 12 stocks has a knock-out event "if, on any day during the Monitoring
Period, the Basket Closing Level is less than the Starting Basket Level by more
than the Knock-Out Buffer Amount" of 25.57%, and a knock-out takes away its
principal repayment on a fall ([SEC
FWP](https://www.sec.gov/Archives/edgar/data/19617/000089109211002007/e42858fwp.pdf)).
In this reference's terms that is a downside barrier at 74.43% observed on every
close of the weighted basket, beside 100% of a rise capped at 20%:

```text
Basket   Lowest   Barrier   Payment
level    close    reached?
115      95       no        1,150
95       80       no        1,000
95       74.42    yes         950
74.43    74.43    no        1,000
74.43    74.42    yes         744.30
50       50       yes         500
```

A best-of basket takes no daily barrier: its lowest level is not the lowest of
any one asset's closes, and no public note was found with one. A rank-weighted
basket takes none either, because its ranking could change on every close.

Assumptions and limits of this version:

- Only closing levels count. Intraday levels, and monitoring on other schedules
  such as weekly, are not modelled.
- The lowest and highest close are hypothetical scenario inputs, not terms of
  the product. Every level the scenario states is a close: the initial level, the
  levels the final level is read from, and the levels on any reviews. So the
  lowest close cannot be above any of them, nor the highest close below the
  initial level or a level the final level is read from.
- A daily barrier is available on a single underlier with a fixed initial level.
  A daily downside barrier is also available on a worst-of or a weighted basket;
  a daily upside barrier is not available on any basket. Neither is combined with
  lookback, and neither is available on a best-of or a rank-weighted basket. Nor is a daily downside barrier
  combined with the absolute return on a fall, which the public trigger note
  reads on the final date. Absolute return in both directions is a separate
  payoff that carries its own daily barriers, described in the
  [Absolute return chapter](13-absolute-return.md).
- A daily downside barrier can be combined with an autocall and with a contingent
  coupon, as [Reviews and early redemption](17-reviews-and-early-redemption.md#a-barrier-on-every-close-and-a-call)
  explains. It is not combined with an issuer call, and no other daily barrier is
  combined with a call or a contingent coupon: no public note was found with
  either.
- A daily upside barrier may be combined with downside participation, and each
  side keeps its own rule. An upside barrier reached on any close ends the upside,
  and pays the rebate if there is one, whatever the final level. The downside
  participation still reads the final return. With a rebate, the note can pay the
  rebate and a downside loss together. This is a combination of two parts that
  are each defined on their own, rather than a copy of one public note.
- The test is the same as above: a downside barrier is reached strictly below
  the threshold and an upside barrier strictly above it, as the two-sided note
  above tests its upper barrier. A close exactly at either barrier does not
  reach it. Each contract states its own equality rule.

## Barriers this reference does not model

Two other kinds of barrier appear in the literature on structured products,
for example in Andreas Blümke's *How to Invest in Structured Products*. Neither
is modelled here. They are noted so that a reader who meets one knows the
barriers above are not the only shape.

**A different barrier for each asset.** A worst-of reverse convertible can
state a barrier level for each asset, and the levels need not be the same
percentage of each initial level. With one percentage for every asset, a
barrier on the worst-of basket level is the same test as a barrier on each
asset, as the [Underliers chapter](05-underliers.md) shows. With different
percentages it is not. Take Synthetic Share A with a barrier at 60% of its
initial level and Synthetic Share B with one at 70%, both starting at 100, the
barrier read on the final date:

```text
A ends  B ends  Worst return  A reached?  B reached?  Single 70% barrier reached?
65      90      −35%          no          no          yes
75      68      −32%          no          yes         yes
55      68      −45%          yes         yes         yes
62      68      −38%          no          yes         yes
```

In the first row the worst asset fell 35%, but it stayed above its own barrier,
so a note with these barriers repays principal where one with a single 70%
barrier would not. In the second and third rows the asset that reached its
barrier is also the worst. In the fourth it is not: B reached its barrier, but
A fell further without reaching its own. Whether the 38% fall of the worst
asset counts, or the 32% fall of the asset that reached its barrier, is a term
of the contract, and this reference does not decide it.

**A barrier on one asset's return against another's.** Every barrier in this
chapter watches the asset the payment reads. A threshold can instead watch how
one asset performs relative to another. J.P. Morgan's [Alpha Express
certificate on the DivDAX and the DAX, 2008/13](https://gateway.mdgms.com/cdbi/file.html?ID_FILE=210755)
reads a "Relevant Performance": 100% plus the DivDAX price index's performance
minus the DAX performance index's, "subject to a minimum of 0%", where each
performance is the index's closing level divided by its initial level. The
certificate is tested each year against a threshold the terms call a
barrier, and pays a fixed amount when the Relevant Performance is "equal to or
above" it:

```text
Year  Threshold  Paid per 1,000 if at or above it
1     97%        1,110, and the certificate ends
2     94%        1,220, and the certificate ends
3     91%        1,330, and the certificate ends
4     88%        1,440, and the certificate ends
5     85%        1,550; below it, 1,000 × Relevant Performance
```

If both indices fall, the DivDAX by 10% and the DAX by 20%, the Relevant
Performance is 100% − 10% + 20% = 110%, so the certificate pays a gain although
both indices fell. If the DivDAX rises 5% and the DAX 10%, it is 95%, short of
the first year's 97% although both rose.

In this reference's terms the thresholds are the triggers of an [automatic early
redemption](17-reviews-and-early-redemption.md) that steps down 3 points a year.
What is new is what they read: not one asset's level but the difference between
two assets' returns. That difference is a rule for the underlier rather than a
kind of barrier, and this reference does not model it.

A barrier observed on one asset while the payment follows another, such as a
share whose fall counts only if an index falls below a threshold, is a third
reading of the phrase "a barrier relative to another asset". No public note of
that kind has been verified.

## In the builder

The [Capped barrier note](https://sthotakura.github.io/spire/?example=capped-barrier-note) has a final-date barrier at
80% of the initial level over 12 months, with 100% of a rise capped at 11.25%. A 5% rise pays 1,050, and a rise of 20%
pays 1,112.50. A fall to 85 pays 1,000, because the barrier is not reached; a fall to 70 reaches it, and the whole
30% fall counts: the payment is 700.

The [Worst-of leveraged barrier note](https://sthotakura.github.io/spire/?example=worst-of-leveraged-barrier-note)
reads the worst of three indices over 42 months, with 141.5% of a rise and no cap, and the same final-date barrier at 80%.
Each index starts at 100. If the worst ends at 110, the note pays 1,141.50, whatever the other two did. If the worst
ends at 85 it pays 1,000; at 70 it reaches the barrier, and the whole 30% fall counts: the payment is 700. On the final
date, the worst index below 80% is the same test as any one index below 80% of its own initial level.

The [Capped basket note with a daily barrier](https://sthotakura.github.io/spire/?example=capped-basket-note-with-a-daily-barrier)
is the knock-out note above, on twelve synthetic stocks over 12 months. Its lowest close is a basket level, set in the
scenario: with the basket ending at 95, a lowest close of 80 pays 1,000 and one of 74.42 pays 950.
