# The underlier model

The underlier is what the payoff reads. Its job is to produce one return, which the payoff turns into a payment. To do that it needs:

1. which asset or assets it tracks,
2. how each asset's change is measured, from its initial level to its final level (the determination), and
3. for a basket only, how those changes are combined into one return.

The Structure JSON and the outline show the same shape. Keeping them identical is a rule for this project: the JSON is how we test whether a product can be expressed correctly.

## Shape

A single underlier, as built:

```json
"underlier": {
  "kind": "single",
  "components": [
    { "asset": { "kind": "equity-index", "name": "Synthetic Index" } }
  ],
  "determination": {
    "initial": { "kind": "given", "level": 100 },
    "final": { "kind": "final-date" }
  }
}
```

The determination has two ends. The initial end is `given` (a level stated as a term) or `lookback` ([lookback.md](lookback.md)). The final end is `final-date`, `averaging` ([averaging.md](averaging.md)) or `cliquet` ([cliquet.md](cliquet.md)). Given at the start and final-date at the end is point-to-point. Lookback and averaging each state how many levels they read, and no level of their own. Lookback reads the level on the pricing date and one on each of its dates after pricing, all of them scenario inputs:

```json
"determination": {
  "initial": { "kind": "lookback", "observationCount": 3 },
  "final": { "kind": "averaging", "observationCount": 5 }
}
```

A rate, added on 7 December 2026 for the wedding cake ([wedding-cake.md](wedding-cake.md)), is a third variant. It has no components and no determination, since it has no initial level, and is read once on the final date:

```json
"underlier": {
  "kind": "rate",
  "name": "Synthetic 6-month rate",
  "final": { "kind": "final-date" }
}
```

A basket adds components and a rule that combines them. The weighted basket is proposed in [basket.md](basket.md), where each initial level and each weight refers to its component. Worst-of and best-of are two more rules, and have no weights ([worst-of.md](worst-of.md)). Rank-weighted is a fourth, whose weights belong to ranks and sit on the rule ([rank-weighted.md](rank-weighted.md)).

The outline nests the same parts. A JSON list is shown as repeated rows without a heading row of its own, as the payoff features already are:

```
├ Underlier  Single ▾
│  ├ Asset  Equity index ▾ · Name
│  └ Determination
│     ├ Initial level  Fixed ▾ · Level
│     └ Final level  Final date ▾
```

## Decisions

- **Determination sits inside the underlier.** It is the method that turns observed levels into a return, and the underlier is where that return is produced.
- **A single underlier also uses `components`, with exactly one entry.** Code reads assets in one way for both kinds, and a basket only adds entries. The type `[UnderlierComponent]` allows exactly one component for a single underlier.
- **`kind` is stated, not inferred from the number of components.** Single or basket is a contractual fact, and the outline offers it as a choice.
- **The basket return exists only on a basket.** Worst-of on a single asset cannot be written.
- **The initial level belongs to the determination.** The asset is only what is tracked. A fixed initial level is a term of this note, stated as `level` on the initial end: two notes on the same index can start from different levels. Lookback states no level, because the level on the pricing date is observed like the later ones. This replaces an earlier decision that kept the initial level beside the asset. With lookback that showed "Initial level 100" under the asset and a lookback initial level under the determination: one name for two different values.
- **One determination for the whole underlier.** Averaging normally uses the same dates for every component. Per-component methods wait for a product that needs them.
- **Each end of the determination is set on its own.** The payment reads the two levels the ends produce, so a lookback initial level can combine with an averaged final level, and the payoff does not depend on how either was measured.
- **A cliquet is a final end that reads every period.** Added on 25 December 2026. It sums capped periodic returns, and its final level is a calculated number, initial level × (1 + the sum), which can be negative and is never shown as a level of the underlier. It is the exception to the decision above: it needs a single underlier with a given initial level. Final-date and averaging are `LevelDetermination`, the only kinds a basket can state, so the type and the schema refuse a cliquet on a basket.
- **Each level is its own concept.** The outline nests Initial level and Final level under Determination, as the JSON nests `initial` and `final`. Each has its own colour (#8b4f2b and #6b6412, in the determination's family and checked against the downside and upside colours they sit beside on the chart) and highlights its own summary phrase, JSON lines, payment-rule line, calculation step and chart line. Selecting the determination or the underlier highlights both.
- **A rate is an underlier variant, not an asset kind.** An asset kind changes the label, and the payoff still reads a return from an initial level. A rate has no initial level, so `SingleUnderlier` and its determination cannot hold it. The variant states only a name and the final date. Its rate on the final date is a scenario input, `finalRate`, from −5% to 20% a year, the limits this reference sets on a reference rate. Only a tiered range return reads it; validation refuses it with any other payoff, a coupon, early redemption, delivery or an adjustment factor other than 100%.
- **Asset kind and underlier kind are separate choices.** "Equity index" answers what is tracked; "single" answers how many.
- **A strategy index is an asset kind.** Added on 1 November 2026 for a ten-year Citigroup autocallable note on an index of S&P 500 futures with a 35% volatility target and a 6% a year decrement ([424B2](https://www.sec.gov/Archives/edgar/data/200245/000191870426031411/form424b2.htm)). It changes the label and the explanation, not the payment: the payoff reads its level as it reads any other. Its rules (excess return, volatility target, decrement) are explained in book chapter 5 and not modelled; a scenario states the level.
- **An exchange-traded fund is an asset kind.** `'fund'`, added on 20 November 2026 so that a note can deliver fund shares, as the TD note on the SPDR S&P 500 ETF Trust does ([settlement.md](settlement.md), decision 7). Like a strategy index it changes the label and the explanation, not the payment: the payoff reads its closing price. Unlike an index it can be delivered. Its fees, holdings, the gap to its net asset value and events such as a substitute fund are not modelled. Nothing checks what a fund holds; the examples use funds on equity indices.

## Assumptions

- A fixed initial level is given as a term. In practice it is usually observed on the pricing date, sometimes averaged over several dates. With lookback no level is stated: the pricing-date level is one of the observed levels, and the level the return is measured from can be lower.
- The asset kinds are equity, equity index, strategy index and exchange-traded fund. The initial level is fixed or by lookback; the final level is on the final date, averaged, or worked out by a cliquet. A rate is read on the final date only.

## Open questions

- Where do observation dates belong? They look like part of the determination, which would replace the earlier expectation that schedules belong to the payoff. Averaging and lookback state a count of observations but not their dates. A proposal is in [observation-dates.md](observation-dates.md).
- A basket has one fixed initial level per asset, but one determination. [basket.md](basket.md) settles that each level refers to its component, and that each weight sits on its component.
- **A product with no underlier.** *Settled* on 31 December 2026: the underlier is required only when a term reads it, and `underlier` is absent otherwise ([no-underlier.md](no-underlier.md)). Before that every product had one, and a fixed deposit was dropped rather than make it optional ([deposit.md](deposit.md)).
- **Cash as an underlier.** Cash can become an underlier during a product's term. When an equity underlier is taken private for cash, as Twitter was in October 2022, a note linked to it may go on to reference what holders received. Public product supplements call it "exchange property" after a "reorganization event"; one values cash at "the value, as determined by the calculation agent, as of the date of receipt, of such cash received for one share of such underlying stock, as adjusted by the adjustment factor" ([Morgan Stanley, 424B2](https://www.sec.gov/Archives/edgar/data/895421/000183988225008098/ms6494_424b2-04225.htm)). The rules vary by issuer: others may substitute a successor stock or redeem early. Open: cash as an underlier kind, whose level is fixed once received; and whether replacing an underlier during the term is a lifecycle event outside structuring.
- **An underlier per observing concept.** A floating coupon observes a reference rate, which is a different underlier from the one the payoff reads ([coupon.md](coupon.md)). The underlier may belong to the concept that observes it, as the observation-dates proposal places dates, rather than to the product.
