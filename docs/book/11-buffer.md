# Buffer

A buffer absorbs the first portion of an underlier's fall. In the form used
here, downside participation applies only to the fall beyond that portion.

## A 10% buffer

Assume principal of 1,000, initial level of 100, a 10% buffer, and 100%
downside participation. There is no absolute return or protection floor.

```text
At final level 95: a 5% fall is within the buffer; payment = 1,000
At final level 85: a 15% fall leaves 5% beyond it; payment = 950
At final level 50: a 50% fall leaves 40% beyond it; payment = 600
```

The buffer continues to remove the first 10% even on a large fall. A final
level of zero gives a 90% counted loss and a payment of 100 in this example.

![Payoff with a 10% buffer and 100% downside participation, at a final level of 85](charts/buffer.svg)

## Rate matters

The downside rate applies after removing the buffer. With a 150% rate, a 15%
fall and 10% buffer produce a 7.5% loss, giving 925. Products with other loss
rates can have different maximum losses even when their buffers are identical.

## The airbag: losing faster past the buffer

With a 20% buffer and a 100% downside rate, a fall to zero still repays 200 of 1,000. An **airbag**
commonly gives that up: past the buffer, the loss runs faster, so that a fall to zero loses everything.

The rate that does this follows from the buffer. A fall to zero leaves 1 − buffer beyond it, and that part must cost
all of the principal:

```text
rate × (1 − buffer) = 100%
rate = 1 ÷ (1 − buffer)
     = 1 ÷ (1 − 20%) = 125%
```

The return on principal, with each rate past the same 20% buffer:

| Underlier return | Ordinary buffer, 100% rate | Accelerated, 125% rate |
| ---: | ---: | ---: |
| −10% | 0% | 0% |
| −20% | 0% | 0% |
| −30% | −10% | −12.5% |
| −50% | −30% | −37.5% |
| −100% | −80% | −100% |

![Payoff with 100% upside participation, a 20% buffer and 125% downside participation, at a final level of 50](charts/airbag.svg)

The accelerated note never pays less than holding the underlier itself after a fall: at −50%, it loses 37.5%. The two meet
only when the underlier reaches zero. The payment has no jump at the buffer, unlike one with a [barrier](12-barrier.md).

In SPIRe this is not a separate feature. It is three terms already met: 100% upside participation, a
20% buffer, and 125% downside participation. Swiss documents describe the same shape by two levels: an upper strike, here 100% of the
initial level, and a lower strike, here 80%. [UBS's example](https://microsites.ubs.com/spfinder/en/products-detail/airbag-certificate.html) has a 90% loss
threshold and a downside rate of 111.11%, which is 1 ÷ 0.9.

The name does not fix the rate. [One bank's prospectus](https://www.bcv.ch/content/dam/bcv-configuration/applications/structured-products/legal-documents/prospectusdebase_en.pdf)
lets an airbag certificate share in losses below the lower strike one for one, faster or more slowly, and lets a cap limit the rise.
Read the terms, not the title.

## In the builder

The [Capped buffered note](https://sthotakura.github.io/spire/?example=capped-buffered-note) has a 15% buffer, and a
downside rate of 1 ÷ 0.85 ≈ 1.1765, so that a fall to zero loses the whole 1,000. Its upside is 140% of a rise, capped
at 30.87%, so the most it pays is 1,308.70 at 1,000 of principal. At a final level of 75, the 25% fall leaves 10% beyond the
buffer, and 10% × 1.1765 ≈ 11.76% is lost: the payment is about 882.35.

## Buffer, barrier, and floor

A buffer removes an initial portion of loss. A barrier decides whether the
whole fall counts. A floor limits the final payment's loss. [FINRA compares
buffers and barriers](https://www.finra.org/investors/insights/structured-notes-principal-protection)
using a 10% buffer and a 50% fall.

The buffer is measured from the determined initial level. In this example it
is tested against the final determined level, rather than intermediate prices.
