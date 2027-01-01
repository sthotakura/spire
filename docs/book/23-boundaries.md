# Boundaries of the reference

SPIRe explains how explicitly stated terms produce contractual maturity
payments in synthetic scenarios. Its examples cover equities, equity indices,
strategy indices and exchange-traded funds, as a single underlier or a basket (weighted, rank-weighted,
worst-of or best-of), an interest rate read as a level, products with no underlier, and the determination and payoff rules described in this book.

## Contractual payment and market value

The illustrated payment is not the price at which a product could be bought
or sold today. Market valuation would require additional information and a
pricing model. The payoff diagrams and scenario tables supply neither.

Repayment also depends on the party that owes it. A contractual floor,
buffer, or barrier does not demonstrate that an issuer can meet its obligations.

## Observations and cash flows

The examples use hypothetical observed levels. They do not connect to live
market data. Observation counts stand in for schedules; actual calendar
dates and business-day conventions are not calculated. A term is a whole
number of months, from 1 to 120 in this reference.

The products illustrated pay at scheduled maturity or when an autocall, an
issuer call or a holder put ends them early, or repay principal in level instalments, and can also pay a fixed, a contingent, a floating or a range accrual coupon on
reviews of its own, one of them. A floating coupon can be contingent, without memory, and the
scenario states its reference rate for each review. A non-contingent one can pay a
fixed rate for an initial period first. A range accrual is at a fixed
rate, and the scenario states the share of each period's days in range. Reviews are numbered, and evenly spaced unless a call
lists its months, not dated, and a payment is made at its review. An issuer call is the issuer's choice
and a holder put the holder's, each stated by a scenario. A barrier can be observed on every close, but only through the
one lowest or highest close a scenario states, which does not say when it was reached. A downside
barrier observed that way can be combined with an autocall and a contingent coupon. An issuer call and
a holder put take none, and no other barrier observed that way is combined with an autocall or a
contingent coupon. Many contracts instead observe a barrier
continuously, on every level traded during the day, so a level touched and
recovered before the close reaches it; that is not modelled. A product pays in cash, or
delivers stocks where the holder bears a fall, as [Settlement](19-settlement.md)
explains, or delivers shares of an exchange-traded fund by the same rule. An index
cannot be delivered. Conditions observed on calendar dates would need
dated observations, which are not modelled.

## Reading other contracts

A familiar label does not establish an identical rule. Check the underlier,
determination method, threshold equality, observation period, rates, maximums,
and floors. For a basket, establish how component returns are combined.

A plain fixed-rate or floating-rate note or deposit can be stated, but it is
ordinary debt: the reference does not cover bonds as a subject.

Fees, taxes, dividends, currency conversion, corporate actions, and early-sale
proceeds are outside the worked examples. This reference is a way to learn
the stated mechanics, not a substitute for a product's contractual documents
or advice about an investment decision.
