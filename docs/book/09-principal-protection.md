# Principal protection

Principal protection sets a contractual minimum payment at maturity as a
percentage of principal. Full protection is 100%; a 90% floor leaves up to
10% of principal exposed to the payoff's losses.

## A synthetic floor

Take principal of 1,000, 100% downside participation, and 90% protection.
There is no buffer or barrier.

- A 5% fall calculates 950, above the 900 floor: payment is 950.
- A 20% fall calculates 800, below the floor: payment is 900.
- A 50% fall calculates 500: payment is still 900.

![Payoff with 100% downside participation and a 90% protection floor, at a final level of 80](charts/principal-protection.svg)

The floor is not added to the participated payment. The larger of the two
amounts is paid. With 100% protection, downside participation cannot reduce
the maturity payment below principal.

## The same lowest payment from different terms

Four ideas are close to each other and worth keeping apart:

- **Principal protection** is a term: a floor the contract states.
- **Minimum redemption** is a result: the lowest repayment the whole payoff can produce.
- **Maximum principal loss** is the same result seen from the other side: principal less the minimum redemption.
- **Downside participation** is a term: the rate at which the holder shares in a fall.

Take two notes with principal of 1,000, paid once at maturity in cash, with the same upside
participation and no coupon, buffer or barrier. Note A shares in half of a fall.
Note B shares in all of it, above an explicit floor.

| | Note A | Note B |
| :--- | ---: | ---: |
| Downside participation | 50% | 100% |
| Explicit principal protection | Absent | 50% |
| Payment after a 20% fall | 900 | 800 |
| Payment after a 60% fall | 700 | 500 |
| Payment after a 100% fall | 500 | 500 |
| Minimum redemption | 500 | 500 |
| Maximum principal loss | 500 | 500 |

Both repay at least 500, for different reasons. Note A's payment falls
slowly and reaches 500 only if the underlier falls to zero: no term says 500, it is what half of a 100% fall leaves. Note B's
payment falls one for one until the underlier has lost 50%, and then the floor holds it at 500.
Between no fall and a fall to zero, note A pays more.

So a positive minimum redemption does not show that a note has principal
protection. SPIRe shows protection only when the note states it, and does not
work it out from the other terms. Note B is a partially principal-protected note
in US usage, and note A is not. Note B's 50% is below the 90% the Swiss taxonomy asks
for, so it is not in that taxonomy's Capital Protection category either
([Categories and names](01-what-is-a-structured-product.md#categories-and-names)).

## Protection and buffers

A floor limits the total contractual loss. A buffer removes an initial portion
of the underlier's fall before calculating a loss. These are different rules
and can produce very different payments for small and large falls.

## In the builder

The [Capped principal-protected note](https://sthotakura.github.io/spire/?example=capped-principal-protected-note) has
100% protection, 100% of a rise and a 20% cap, over 33 months. It pays between 1,000 and 1,200 at maturity: a 5% rise
pays 1,050, and any fall pays 1,000.

## What the promise covers

Protection in this example applies at maturity. It does not determine a resale
price before maturity, preserve purchasing power, or remove issuer credit
risk. [FINRA's explanation of principal protection](https://www.finra.org/investors/insights/structured-notes-principal-protection)
describes these contractual and credit distinctions.
