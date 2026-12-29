# Determination methods

Determination specifies how the initial and final levels are obtained. A rate
underlier has none: it is read as a level on the final date, as the
[Underliers](05-underliers.md#a-rate) chapter explains. For every other
underlier the two levels produce the return that the payoff uses, except for a
[cliquet](#cliquet-a-sum-of-capped-periodic-returns), which adds up several returns:

```text
Return = determined final level ÷ determined initial level − 1
```

## Point-to-point

The pricing date is the date on which the starting level is set. With a fixed
initial level and a level on one final observation date, the measurement is
point-to-point. Starting at 100 and ending at 110 gives +10%.
Intermediate rises and falls do not enter this measurement.

## Averaging the final level

Averaging out uses the arithmetic mean of levels observed on specified dates.
For synthetic observations of 100, 100, 100, 100, and 150:

```text
Final level = (100 + 100 + 100 + 100 + 150) ÷ 5 = 110
Return from an initial level of 100 = +10%
```

Using only the last observation would give +50%. Averaging can dilute a late
rise or soften a late fall; it does not always improve the holder's payment.
Each observation has equal weight in this example.

## Lookback on the initial level

The lookback form used here takes the lowest level on the pricing date and
several observations after it. With levels of 100, 97, 92, and 95, the
determined initial level is 92. A final level of 110 gives:

```text
110 ÷ 92 − 1 ≈ 19.57%
```

All payoff thresholds measured from the initial level use 92 too. The lowest
level observed over a stated period is the relevant concept; the count of
observations is only the simplified way this example expresses that period.

## Cliquet: a sum of capped periodic returns

A cliquet divides the term into equal periods and measures each period's return
from the level at the end of the period before, so the starting point resets.
Each return counts up to a periodic cap, and a fall counts in full. The payoff
reads the sum of the counted returns in place of the return above:

```text
Periodic return = level at the end of the period ÷ level at its start − 1
Return          = sum of min(periodic return, periodic cap)
```

Take four quarterly periods, a periodic cap of 5%, and a synthetic index that
starts at 100:

| Quarter | Level | Periodic return | Counted |
| --- | ---: | ---: | ---: |
| 1 | 120 | +20% | +5% |
| 2 | 96 | −20% | −20% |
| 3 | 115.2 | +20% | +5% |
| 4 | 92.16 | −20% | −20% |
| Sum | | | −30% |

Point-to-point, the index has fallen 7.84%. The cliquet return is −30%, because
the cap cuts each rise and nothing cuts the falls. The sum does not compound, so
the order of the returns does not matter, and it can even be below −100%.

![Payoff of a cliquet of four quarterly returns, each counted up to 5%, with 100% participation both ways, at a sum of −30%](charts/cliquet.svg)

The horizontal axis is the cliquet return, not the change in the index. The line
ends at +20%, the most four returns of 5% can add up to. With 100% participation
both ways, the payment on principal of 1,000 is 700 here, and 921.60 measured
point-to-point.

The builder's
[Principal-protected cliquet note](https://sthotakura.github.io/spire/?example=principal-protected-cliquet-note)
is modelled on a [public note](https://www.sec.gov/Archives/edgar/data/312070/000119312511020240/d424b2.htm)
that adds up 20 quarterly returns, each counted up to 4.25%. It repays principal
in full at maturity when the sum is negative, and pays at most 85% above it, the
20 caps together. It also pays a fixed coupon of 1% a year.

A cliquet need not protect principal. The
[Buffered cliquet note with a fixed payment](https://sthotakura.github.io/spire/?example=buffered-cliquet-note-with-a-fixed-payment)
adds up 13 monthly returns, each counted up to 3.15%, and takes a loss when the
sum is below −10%. Its 9% [fixed payment](07-payoff-and-payment.md#fixed-payment)
is added after that loss, so the note pays less than principal only when the sum is
below about −18.1%. The fixed payment is also the least it pays.

## Combining the methods

The initial and final ends are separate choices. A single underlier can use
lookback at the start and averaging at the end. A basket in SPIRe
uses fixed initial levels and can average each component's final levels before
combining their returns: weighted, or the lowest (worst-of) or highest
(best-of) of them. A basket whose weights are decided by rank is read on the
final date only, with no averaging. Basket lookback is not assigned a rule here. A cliquet needs
a single underlier with a fixed initial level, and is not combined with lookback
or averaging.

## Public example

A [lookback pricing supplement](https://www.sec.gov/Archives/edgar/data/19617/000121390026052623/ea0289438-01_424b2.htm)
defines the starting level from observations over a specified lookback period.
The builder's [Lookback barrier note](https://sthotakura.github.io/spire/?example=lookback-barrier-note) is modelled on a
public note of this kind: it starts from the lowest of the levels on the pricing
date and six dates after it, pays 170% of a rise, and has a downside barrier at
70% of that lowest level, read on the final date. The public note reads every
close for about six weeks; six dates stand in for that period.
