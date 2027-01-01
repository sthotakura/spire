# Payoff diagrams and scenarios

A payoff diagram plots a contractual payment for each hypothetical measured
underlier return. A scenario picks one point on that rule: a hypothetical final
level, and any other levels the product reads. Neither assigns a probability to
those outcomes.

## Reading the axes

SPIRe's horizontal axis shows percentage change from the determined starting
level. Its vertical axis shows payment amounts. Zero change lies at the initial
level; repayment of principal is the baseline payment.

A 100% upside participation line rises by 10% of principal for each 10%
underlier rise. A cap flattens that line once the permitted contribution is
reached. A protection floor stops the payment falling below its stated amount.
The dashed 1:1 reference shows payment moving proportionally with the underlier.

## Jumps and endpoints

A final-observation barrier can produce a jump. At a 70% barrier, principal
may be repaid at −30% return while the whole fall counts just below it.
A filled point indicates the payment at the threshold; an open point marks
an excluded endpoint of the neighbouring branch.

An upside barrier jumps the other way. A line that rises with the underlier
drops at the barrier to the rebate level, or to principal when there is no
rebate. The filled point is the payment at the barrier, the top of the drop,
and the open point is the rebate level just above it, which the barrier level
itself does not pay.

There is no line connecting the branches. Such a line would imply intermediate
payments that the rule does not produce.

![Payoff with a 70% downside barrier observed on the final date, at a final level of 50](charts/barrier-final.svg)

## Two paths for a barrier observed on every close

When a barrier is observed on every close, the payment depends on more than the
final level. The solid line is the payment when no close reached the barrier.
A dashed line, in the barrier's colour, is the payment had a close reached it
earlier. For a downside barrier it runs between the barrier and the initial
level, where a recovered underlier still pays the whole fall. For an upside
barrier it runs below the barrier, where an earlier close has already earned the
rebate. The final-level marker sits on whichever line the scenario's lowest or
highest close puts it on, so it can sit on the dashed line. On a product with
reviews, a level below the barrier on a review puts it there too, and with a
contingent coupon both lines include the last coupon where the final level earns
it.

![The same barrier observed on every close: after a close at 65, a final level of 80 still pays the whole fall](charts/barrier-daily.svg)

## A V between two barriers

Absolute return in both directions draws a V. Between the barriers the payment
falls as the underlier rises from the lower barrier to the initial level, where
it is principal, and rises again as the underlier rises beyond it, since a fall
and a rise of the same size pay the same. Beyond each barrier the line is flat
at the fixed return, with a jump at the barrier. The filled point of each jump
is the payment at the barrier level, which is the absolute return, and the open
point is the fixed return just beyond it. If a barrier is observed on every
close, a dashed flat line at the fixed return shows the payment had a close gone
beyond a barrier earlier.

![Absolute return in both directions between barriers at 80% and 125%, with a 2% conditional return, at a final level of 110](charts/barrier-absolute-return.svg)

## A product with reviews

For a product with an autocall, the chart still plots payment against the final level, which is what the product pays if no earlier review called it. Reviews are shown in a table beside the calculation, not on the chart. When the last review is also a call, the line jumps at its trigger to principal plus the call amount, so an upside participation with a high trigger draws as a shark fin. [Reviews and early redemption](17-reviews-and-early-redemption.md) explains both.

With a [coupon](18-coupons.md), the chart shows the payment at the end of the
term, which includes the last review's coupon when the final level is at or
above the coupon barrier. A fixed coupon has no barrier: the last coupon is
added at every level, so the line moves up by one coupon.

An amortizing note has no payoff chart. None of its payments reads the final
level, so the line would be flat; the payments table shows each instalment
instead.

## Building the line rule by rule

The chart can build its line one rule at a time, in the order the calculation
applies them. It starts as a payment that moves 1:1 with the underlier, and
each rule, such as a buffer, a participation rate or a cap, reshapes the whole
line until it is the payoff line. The lines before the last are not payments:
they show what the rules applied so far would give, so the amount at the
scenario's point on them is part of a calculation, not something the product
pays.

While the line is being built, the final-level marker stays on the line being
drawn. For a barrier observed on every close it stays on the solid line, the
payment when no close reached the barrier, even when the scenario's lowest or
highest close would put the normal marker on the dashed line. A product that
can be called draws its last review, so the closing steps are the call on the
last review, if it can call there, and the last coupon.

The last step adds what the scenario pays that the line cannot show: a close
that reached the barrier, a call on an earlier review or by the issuer, coupons
paid on earlier reviews, and remembered coupons paid at the end.

## Choosing scenarios

Include a rise, no change, a modest fall, and a large fall. At a threshold,
also check equality and levels immediately on either side. For a basket,
one basket return can result from many different component performances.

With averaging or lookback, the chart uses the determined levels for the
assumed observations. A final-return diagram alone cannot show every possible
observation path. For a barrier observed on every close, the dashed line and the
scenario's lowest or highest close stand in for the path.
