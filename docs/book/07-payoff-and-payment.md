# Payoff and payment

A payoff is a set of rules. A payment is the amount those rules produce for
particular observations. Changing a hypothetical final level changes the
payment, while leaving the product's terms in place.

## From observations to an amount

In this book's maturity examples, the calculation follows this sequence:

- Determine the initial and final levels, and then the underlier return.
- On a rise, apply upside participation and any upside cap. If an upside
  barrier has been reached, participation ends and any rebate is paid instead.
- On a fall, apply the downside rule, including any buffer, barrier, or
  absolute-return feature.
- Add the resulting contribution to principal.
- Apply the contractual payment floor: the protection percentage on a note, or
  on a deposit its principal or its minimum return. A digital return whose
  barrier is met is a floor too, and the higher floor applies.
- Add any [fixed payment](#fixed-payment).

The applicable direction is chosen from the measured return. Upside and
downside participation do not both apply to the same nonzero return. A
payoff of absolute return in both directions replaces the participation steps
above; the [Absolute return chapter](13-absolute-return.md) covers it.

## Example

A synthetic note has principal of 1,000, 150% upside participation, a 20%
upside cap, and 90% principal protection. Its underlier rises 30%.

```text
Upside contribution = 150% × 30% = 45%, limited to 20%
Payment before the floor = 1,000 × (1 + 20%) = 1,200
Floor = 1,000 × 90% = 900
Payment = the greater of 1,200 and 900 = 1,200
```

## Fixed payment

Some notes pay a stated share of principal at maturity whatever the underlier
does, on top of the rest of the payoff. It is added after the floor, so it is
paid even when everything else is lost:

```text
Payment = the rest of the payoff, not below zero + Principal × Fixed payment
```

A synthetic 13-month note has principal of 1,000, 100% downside participation
past a 20% buffer, no upside participation, and a 5% fixed payment:

| Final return | Rest of the payoff | Payment |
| ---: | ---: | ---: |
| +30% | 1,000 | 1,050 |
| −20% | 1,000 | 1,050 |
| −25% | 950 | 1,000 |
| −40% | 800 | 850 |
| −100% | 200 | 250 |

![Payoff with a 20% buffer, 100% downside participation and a 5% fixed payment](charts/fixed-payment.svg)

The payment lifts the whole line by 50, so this note pays less than principal
only when the underlier falls by more than 25%, not 20%. It is not principal
protection: it is an addition, and here a fall to zero still costs 750.

It is not a coupon either. A [coupon](18-coupons.md) is a rate a year, paid on
each review of its schedule, and the public notes with a fixed payment say they
pay no interest. A coupon paid once, on a term of exactly one coupon period,
would give the same cash flow.

Three public notes have one: [Buffered Cliquets](https://www.sec.gov/Archives/edgar/data/1053092/000104746908009542/a2187588z424b2.htm)
of 2008, [Return Notes](https://www.sec.gov/Archives/edgar/data/19617/000089109210001948/e38740_424b2.htm)
of 2010, and [Buffered Securities due May 2023](https://www.sec.gov/Archives/edgar/data/1053092/000095010322006469/dp171088_424b2-k1971.htm),
the last of which is where the name comes from. SPIRe combines it with what those notes use:
participation, a buffer and a [cliquet](06-determination.md#cliquet-a-sum-of-capped-periodic-returns).
The builder has a sample of each: the
[Buffered cliquet note with a fixed payment](https://sthotakura.github.io/spire/?example=buffered-cliquet-note-with-a-fixed-payment),
the
[Return note with a fixed payment](https://sthotakura.github.io/spire/?example=return-note-with-a-fixed-payment)
and the
[Buffered note with a fixed payment](https://sthotakura.github.io/spire/?example=buffered-note-with-a-fixed-payment).

The Return Notes show how small it can be. They follow an index one for one, add
$5.86 per $1,000 in place of interest and deduct $5.50 as an index fee. Both
amounts are fixed, so together they are one fixed payment of $0.36, or 0.036%:
the note pays 1,050.36 after a 5% rise and 0.36 if the index falls to zero.

## Empty payoff

In SPIRe's synthetic starting example, no participation and no other payment
feature means repayment of principal. That is an explicit example rule, not
a claim that every financial product with unspecified terms repays principal.

The calculated amount is due under the assumed terms. Market value before
maturity and issuer payment capacity are separate questions.
