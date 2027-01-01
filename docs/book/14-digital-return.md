# Digital return

A digital return is a fixed return on principal that is paid only while the
determined final level is at or above its own level, the digital barrier. It is called digital because the
condition is on or off: one cent below the barrier, none of it is paid.

Public notes write it as principal plus the greater of the digital return and
whatever the rest of the payoff would pay. So it acts as a floor that holds only
while the barrier is met. Below the barrier the payoff applies as if there were
no digital return.

Two things set its barrier apart from the downside and upside barriers of the
[Barrier chapter](12-barrier.md). It is **met at the level**: a final level exactly at the digital barrier earns the digital return, where a
downside barrier is reached only strictly below its level. And the digital
barrier belongs to the digital return, not to downside participation. It is
read on the final date or on every close, and its level can be at most 100% of the initial
level, so a barrier at the initial level itself can be written.

It is not [absolute return](13-absolute-return.md). Absolute return pays a share
of the size of a fall, so the more the underlier falls, the more it pays, until the buffer or barrier
is passed, and it never pays on a rise. A digital return pays the same amount at
every level from its barrier up, a rise included.

## Beside participation

Assume principal of 1,000, a worst-of basket of three indices that each start at
100, 100% upside participation, 100% downside participation, and a 26% digital
return with its barrier at 70% of each index's initial level. The worst index's
final level sets the payment.

```text
Worst index at 150 (+50%): participation pays 1,500, above the floor; payment = 1,500
Worst index at 126 (+26%): participation pays 1,260, the same as the floor; payment = 1,260
Worst index at 105 (+5%): barrier met; participation pays 1,050; the floor lifts it to 1,000 × (1 + 26%) = 1,260
Worst index at 100 (0%): barrier met; participation pays 1,000; payment = 1,260
Worst index at 90 (−10%): barrier met; participation pays 900; payment = 1,260
Worst index at 70 (−30%): at the barrier, met; participation pays 700; payment = 1,260
Worst index at 69.9 (−30.1%): below the barrier; the digital return is not paid; payment = 699
Worst index at 30 (−70%): below the barrier; payment = 300
```

![Payoff with 100% upside and downside participation and a 26% digital return at or above 70%, at a final level of 90](charts/digital-return.svg)

The payment is the same 1,260 from the barrier up to the point where
participation overtakes it, and then follows the worst index. Below the barrier
it follows the worst index down. On the final date, the worst index at or above
70% is the same test as every index at or above 70% of its own initial level.

## The only thing a rise pays

A digital return can also be the only thing a rise pays. Leave out upside
participation, and a rise leaves the payoff at principal, which the digital floor
then lifts to principal plus the digital return and no more. Assume principal of
1,000, a worst-of basket of two indices that each start at 100, 100% downside
participation, no upside participation, and an 8.08% digital return with its
barrier at 71%.

```text
Worst index at 140 (+40%): payment = 1,000 × (1 + 8.08%) = 1,080.80
Worst index at 90 (−10%): payment = 1,080.80
Worst index at 71 (−29%): at the barrier, met; payment = 1,080.80
Worst index at 70.99 (−29.01%): below the barrier; 100% of the fall counts; payment = 709.90
Worst index at 40 (−60%): payment = 400
Worst index at 0 (−100%): payment = 0
```

![Payoff with 100% downside participation, no upside participation and an 8.08% digital return at or above 71%, at a final level of 120](charts/digital-return-only.svg)

The most this note can pay is the digital return, however far the indices rise,
and a fall below the barrier is borne in full. The two examples follow the
payment rules of public notes, with synthetic indices, and are not valuations or
predictions. A digital return needs a note: it is not available on a deposit.
With a cap, its amount must be below the cap, so that participation can still
pay more than the floor.

## Beside a buffer, a basket and a call

A digital return can also sit beside participation, a buffer, a basket, averaging and a call. A two-year note on an equally
weighted basket of four stocks is called after one year if the basket is at or above its starting level, and pays
principal plus a 23.72% call premium. If it is not called, the final level is the average of five observed basket
levels. At or above the starting level the note pays the greater of a 47.44% digital return and 150% of the rise.
Between 85% and 100% it repays principal, and below 85% a 15% buffer applies at a loss rate of 1 ÷ 0.85, about
1.1765% for each 1% of fall. The digital barrier is at 100% of the starting level, and reads the averaged level.
With every stock observed at 120 on each date the note pays 1,474.40, because 150% of a 20% rise is only 30%; at 140
it pays 1,600. At 99.99 it pays 1,000, at 80 it pays 941.18, and at 0 it pays nothing.

One further shape measures the rise from somewhere else. A public five-year note on the worst of two metal funds pays a digital
payment of 96.5% if both are at or above their starting values, and adds 150% of the rise beyond 196.5% of the
starting value. It repays principal between 80% and 100%, and loses one for one below 80%. Its rise is measured
from the digital return, the form the next section describes, where it is a sample.

## A digital barrier observed on every close

Some notes read the digital barrier on every close from pricing to the final
date, as the [Barrier chapter](12-barrier.md) describes for the other barriers. One
close below it loses the digital return for good, even if the underlier recovers.
A public 15-month note on the least performing of three indices pays a 16.25%
digital return unless "the closing level of any Index is less than its Digital
Barrier" of 70% on any day, and bears the worst index's loss if any closes below
a Trigger Value of 60% and one ends below its initial value ([SEC
424B2](https://www.sec.gov/Archives/edgar/data/19617/000121390025033399/ea0238775-01_424b2.htm)).
It has no upside participation. In this reference's terms it is a digital return
whose barrier is at 70% on every close, and downside participation at 100% with
a barrier at 60% on every close, on a worst-of basket.

Both barriers read one scenario number, the lowest close, which on a worst-of basket
is the worst index's lowest close. With principal of 1,000:

| Final level | Lowest close | Payment |
| ---: | ---: | ---: |
| 180 | 70 | 1,162.50 |
| 95 | 70 | 1,162.50 |
| 70 | 70 | 1,162.50 |
| 180 | 65 | 1,000 |
| 69.99 | 60 | 1,000 |
| 100 | 55 | 1,000 |
| 95 | 55 | 950 |
| 59.99 | 55 | 599.90 |

A lowest close exactly at 70 still pays the digital return, since the digital
barrier is met at its level, and one exactly at 60 does not reach the trigger,
which is reached only strictly below it. The fourth row is what daily observation
adds: the indices ended well above 70, but one close at 65 lost the digital return.

A daily digital barrier is not combined with a call or a contingent coupon,
because no public note was found with one. A daily downside barrier can be
combined with an autocall and a contingent coupon. Nor is a daily digital barrier combined with upside participation measured
from the digital return, described in the next section: that rise pays the digital
return once it passes it, without testing the barrier, and no public note shows
what is paid after a breach.

## Leverage above a digital return

A digital return beside leveraged upside participation can be written two ways,
with different payments. The difference is what the rise is measured from.

**From the initial level**, the rate applies to the whole rise, and the digital
return is a minimum beneath it. The payment is the greater of the two. This is
the form of the examples above.

**From the digital return**, the payment stays at the digital return until the
underlier has risen by that much, and the rate applies only to the rise beyond
that level, added to the digital return. That level is 100% plus the digital
return. Issuers state it as a term of the note, the upside leverage threshold or
the upside threshold value. A public note with a 56% digital return pays 56%
from 100 to 156, and above 156 it pays the 56% plus 150% of the rise beyond 156:
`$1,000 + ($1,000 × Contingent Digital Return) + [$1,000 × (Return − Contingent Digital Return) × Upside Leverage Factor]`.
The [worst-of digital note with leverage above the digital return](https://sthotakura.github.io/spire/?example=worst-of-digital-note-with-leverage-above-the-digital-return) follows it.
The [worst-of fund digital note with leverage above the digital return](https://sthotakura.github.io/spire/?example=worst-of-fund-digital-note-with-leverage-above-the-digital-return)
has the same form on two exchange-traded funds, with a 96.5% digital return, so
its rate applies beyond 196.5%, and a downside barrier at 80%.

Assume principal of 1,000, an index that starts at 100, 150% upside
participation, a 20% digital return with its barrier at 100%, and a 70% downside
barrier at 100% downside participation. The threshold is 120.

| Final level | From the digital return | From the initial level |
| ---: | ---: | ---: |
| 69 | 690 | 690 |
| 70 | 1,000 | 1,000 |
| 99 | 1,000 | 1,000 |
| 100 | 1,200 | 1,200 |
| 110 | 1,200 | 1,200 |
| 120 | 1,200 | 1,300 |
| 140 | 1,500 | 1,600 |
| 160 | 1,800 | 1,900 |

![Payoff with 150% upside participation measured from a 20% digital return at or above 100%, and a 70% downside barrier, at a final level of 140](charts/digital-return-leverage.svg)

From the digital return, the line leaves the floor at 120, with no jump. From the
initial level it leaves at about 113.33, where 150% of the rise overtakes 20%,
which is not a term of the note. From 120 up the gap is a constant 100: principal
× digital return × (rate − 1). At a rate of 100% there is no gap, and the two are
the same payoff.

In every note the reference has read, the threshold is 100% plus the digital
return, so the reference works it out and it is not a term of its own. A flat
range with no digital return, or a threshold at another level, cannot be written.
No public note read has a cap with this form. The reference allows one, and it
limits the whole payment.

## Fixed returns in nested ranges

A digital return pays one fixed amount on one side of one level. A **tiered
range return** pays a fixed amount inside a range of levels, and several
ranges can be nested, each inside the next and wider. The narrowest range that
holds the final level pays, and each wider range pays less, so the payment is
highest in the middle and steps down on both sides. Outside every range the
note repays principal alone. Plotted against the final level, the steps look
like the tiers of a cake from the side, and issuers have sold such notes as
wedding cake notes.

Each range includes its bounds, so a final level exactly on a bound pays the
narrowest range it closes. The ranges are read once, on the final date: a level
outside them during the term does not count. This reference does not model a
range that is watched during the term.

It is a payoff of its own. Nothing is paid for the size of a rise or a fall,
so there is no participation, protection floor, digital return or minimum
return beside it, and principal is never at risk from the level. It is on a
note paid in cash. A coupon can be paid beside it, as issuers' programmes allow
a wedding cake redemption to have a coupon of its own. A note can also be called
early: this reference assumes, as for every other payoff, that a called note
pays its call amount and its ranges are never read.

Assume principal of 1,000, an index that starts at 100, and three ranges: 15%
from 85% to 120% of the initial level, 7.5% from 70% to 135%, and 5% from 55% to
150%.

```text
Index at 100: inside all three; the narrowest, 85% to 120%, pays; payment = 1,000 × (1 + 15%) = 1,150
Index at 120: on the first range's upper bound, inside it; payment = 1,150
Index at 122: outside the first range, inside the second; payment = 1,075
Index at 60: inside the third range only; payment = 1,050
Index at 150: on the third range's upper bound, inside it; payment = 1,050
Index at 160: outside every range; payment = 1,000
```

![Payoff of a tiered range return: 15% from 85% to 120% of the initial level, 7.5% from 70% to 135% and 5% from 55% to 150%, at a final level of 122](charts/tiered-range.svg)

The level is read the way the rest of the payoff reads it. An averaged final
level is the average, and a basket's level is its starting level of 100 moved by
the basket return. A worst-of or best-of basket reads the worst or best
performer, and a rank-weighted basket the sum of its ranked returns. These are
assumptions of this reference, since the public notes read one asset or one
rate.

### On a rate

The ranges can also read an interest rate, which is not measured as a change
from an initial level: a rate can be zero or negative, so the ranges are rates
themselves. A public one-year note from 2007 read six-month USD LIBOR, since
discontinued, five business days before maturity, and paid 10% from 5.25% to
5.50%, 8% from 5.125% to 5.625% and 6% from 4.75% to 5.75%, and principal outside
them. Its examples, at 1,000 a note:

| Rate on the final date | Range that pays | Payment |
| ---: | :--- | ---: |
| 5.375% | First | 1,100 |
| 5.60% | Second | 1,080 |
| 5.05% | Third | 1,060 |
| 4.625% | None | 1,000 |

![Payment of a tiered range return on a rate: 10% from 5.25% to 5.5%, 8% from 5.125% to 5.625% and 6% from 4.75% to 5.75%, at a rate of 5.6%](charts/tiered-range-rate.svg)

A rate underlier is read only by a tiered range return. Every other feature in
this book measures a return from an initial level, which a rate does not have.
The [Wedding cake note](https://sthotakura.github.io/spire/?example=wedding-cake-note)
is this note on a synthetic rate, over 12 months.

## In the builder

The [Worst-of barrier digital note](https://sthotakura.github.io/spire/?example=worst-of-barrier-digital-note) is the
first example above, over 36 months. The
[Worst-of fixed-return barrier note](https://sthotakura.github.io/spire/?example=worst-of-fixed-return-barrier-note) is
the second, over 13 months. The
[Worst-of daily digital barrier note](https://sthotakura.github.io/spire/?example=worst-of-daily-digital-barrier-note) is
the note with both barriers on every close, over 15 months. The
[Leveraged barrier digital note](https://sthotakura.github.io/spire/?example=leveraged-barrier-digital-note) takes the
first example with 150% of a rise, on one index over 60 months, and a 30% digital return from 60%: an end at 160 pays
1,900, at 120 the digital return's 1,300, and at 59.99 the whole fall, 599.90. In the builder, a digital return is added from the Add feature menu, and its barrier sits
beneath it in the outline. A tiered range return is added from the same menu, with
its ranges beneath it, narrowest first; once it is added, Rate can be chosen as the underlier.

The [Autocallable basket note with a buffer and a digital return](https://sthotakura.github.io/spire/?example=autocallable-basket-note-with-buffer-and-digital-return)
is the two-year basket note.
