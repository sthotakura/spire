# What is a structured product?

A structured product is a financial product whose payment is defined by a
combination of contractual terms and the behaviour of one or more underliers. An
underlier might be an equity, an equity index, a strategy index, an
exchange-traded fund, a basket of these, or an interest rate. The product does not simply pass through the
underlier's performance: its rules decide how that performance affects the
payment.

Some products sold beside these read no underlier: a callable note whose coupon
changes from a fixed to a floating rate repays principal whatever any market does.
SPIRe can state them too, and [Underliers](05-underliers.md#a-product-with-no-underlier) explains when a product needs none.

## The parts

SPIRe describes a product as several separate concepts:

- **Wrapper:** the contractual form, such as a note, certificate or deposit.
- **Redemption:** when the product ends, and whether it pays the maturity payoff or a call amount, or repays principal in instalments.
- **Term:** the scheduled length of the product, as a duration.
- **Underlier:** what the product reads, and how its change is determined. A product none of whose terms reads one has none.
- **Payoff:** the rules that turn that change into the contractual maturity payment.
- **Coupon:** any payment made on reviews during the term, fixed or contingent.
- **Settlement:** whether the product pays in cash or delivers shares of the underlier.

Keeping these parts separate matters. A note can have bullet redemption and be
linked to an equity index, but neither “note” nor “bullet” says whether a rise
or fall in the index increases or reduces the payment. That is the job of the
payoff.

## A small synthetic example

Suppose a synthetic note has principal of 1,000 and is linked to a synthetic
equity index. Its initial level is 100 and its hypothetical final level is
115. The index return is:

```text
115 ÷ 100 − 1 = 15%
```

If the payoff gives 100% upside participation and has no cap or other feature,
the illustrative payment is:

```text
1,000 × (1 + 100% × 15%) = 1,150
```

This is a contractual-payment illustration under stated assumptions. It is not
a market valuation, a prediction, investment advice, or a guarantee that an
issuer will pay.

## Categories and names

Two labels sit on top of the parts, and neither is a term of the product.

A **category** is a broad class. The Swiss Structured Products Association
groups products into Capital Protection, Yield Enhancement, Participation,
Leverage, and investment products with additional credit risk. SPIRe shows at
most one, and only when the terms place the note in it. Principal protection of at least 90% is Capital
Protection, the minimum in the [association's 2026 map](https://sspa.ch/wp-content/uploads/2026/01/en_sspaswissmap_2026.pdf).
A floor above 0% and below 90% shows no category, since the map does not say where
it belongs; US investor material still calls such a note partially
principal-protected. An unprotected note that pays a coupon, fixed or contingent, in
place of a share in a rise is Yield Enhancement, and an unprotected bullet note with no
coupon that follows the underlier is Participation. Other products, such as an
unprotected note with a call and no coupon, show no category. The model does
not place a product in the last two.

A **marketing name**, such as “principal-protected note”, is the label a seller
puts on a product. Several can apply to one note, and no single authority
defines them. Names such as “tracker” and “delta one” describe a note that only follows the
underlier, so a call or a coupon rules them out. Names that describe the
payment at maturity, such as “buffered note”, still apply, and their reason
says that a call can end the product earlier or that a coupon is paid as well.
The call and the coupon have names of their own: “autocallable note”,
“callable note” and “contingent coupon note”. One issuer puts the coupon’s
threshold in its title, so a contingent coupon is also a “coupon barrier note”. A note that shares a rise at more
than 100% is a “leveraged participation note”, or an “accelerated note” in the
word some issuers use. Both names describe only the upside, and “accelerated”
does not mean an earlier payment. It is also sold under issuers’ own titles: “PLUS”, “accelerated return
note” and “return enhanced note”, whose filings lose principal one for one on a
fall; “buffered PLUS” and “buffered return enhanced note” with a buffer; “trigger
PLUS”, “accelerated barrier note” and “enhanced return note” with a barrier. Beside
a fixed return at a 100% barrier it is a “leveraged market-linked step up note”.
That fixed return with a rise shared one for one is not leverage: one issuer
calls it an “upside payment” and titles a note with it, a buffer and absolute
return on a fall “dual directional buffered Jump securities”.
With a fall followed one for one, and no protection, buffer or barrier, it is what
the Swiss taxonomy calls an outperformance certificate. This reference shows that
name whether or not the rise is capped, since the taxonomy treats a cap as a
feature added to a product type rather than a type of its own.
These are the issuers’ titles, and
filings under one title can differ. An autocall whose call amount is a
rate for each year elapsed, so that each review it is not called adds to what the
next call pays, is what sellers call a “snowball autocall”; one issuer calls it an
autocallable note with a “step-up premium”. A fixed coupon in place of a share
in a rise, with shares of the underlier delivered where the holder bears a fall, is
a “reverse convertible” when that starts below a
strike, and a “barrier reverse convertible” when it waits for a barrier. Some
issuers use these names on notes that pay only cash; this reference shows them only
where shares are delivered, which the
[Settlement](19-settlement.md) chapter explains. A strike below the initial level appears here as a
buffer and a rate: a strike of 80% is a 20% buffer at a rate of 1 ÷ 0.8. An unprotected
autocall that pays contingent coupons instead of a share in a rise, with a
downside barrier, is what the Swiss taxonomy calls an Express certificate. A note whose downside barrier leaves
at least principal until it is reached, and then follows the underlier, is what that
taxonomy calls a bonus certificate, or a bonus outperformance certificate when the
rise is leveraged, and a twin-win certificate when a fall above the barrier is paid
as a gain. A fixed return paid as a minimum from a level up is a digital return,
which issuers put in the title as a digital return note. A note that repays its
principal in instalments is an amortizing note. A product with no underlier, as that note can be,
shows no category, because the Swiss categories describe how a payment follows one.

Both are hints. The structure remains the authoritative description of what the
product pays.

## What this model leaves out

SPIRe's model is intentionally small. It explains a static product with
synthetic levels and terms. It does not model pricing, live market data,
issuer credit analysis, booking, issuance workflows, regulatory processing,
or document generation.

The product's payment also depends on the issuer's ability to pay. A payoff
calculation explains what the terms say should be paid; it does not remove
that contractual or credit risk.
