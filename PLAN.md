# SPIRe plan

This plan covers the first useful, public, browser-only version. It records decisions to make before implementation; it is not a promise to build later product types now.

**Status:** Milestone 1 is complete. The model separates a configurable protection floor from upside and downside participation ([docs/participation-and-protection.md](docs/participation-and-protection.md)), and every payoff feature is optional. The interface is an outline of the note with a live payoff, calculation and structure JSON, recorded in [docs/annotated-outline-task.md](docs/annotated-outline-task.md).

## 1. Settle the first product definition

- Model the agreed first example as a note wrapper with bullet redemption, 100% contractual principal repayment at maturity, and upside participation. Keep these concepts separate.
- Define the terms precisely: principal amount, underlier kind, initial level, participation rate, and point-to-point final-level determination.
- Specify allowed values, rounding for displayed amounts, and what happens when a term is invalid.
- Write a small set of synthetic scenarios, including falling, flat, and rising underlier levels.

## 2. Model and verify the domain

- Create small TypeScript types for the wrapper, redemption behavior, underlier, determination method, payoff rule, and note terms.
- Implement a pure function for the contractual maturity payment and focused tests for scenarios and invalid inputs.
- Keep scenario inputs separate from the note's authoritative terms; derive returns and payments rather than storing them as product terms.

## 3. Build the interface

- Show the note as an outline of its concepts: wrapper, redemption behavior, underlier, determination method, and payoff. Each term sits beside the concept it belongs to: principal with the wrapper, name, type and initial level with the asset under the underlier, the determination method under the underlier, and rates and protection with the payoff features. The underlier model is recorded in [docs/underlier-model.md](docs/underlier-model.md).
- Start with a valid note whose payoff has no features. It only repays principal, and the reader adds downside participation, principal protection, and upside participation one at a time.
- Support only the verified first structure. Unsupported wrappers, redemption behaviors, and payoff features stay visible and are marked unavailable.
- Keep these in step and let the reader select a concept to highlight it everywhere: a one-sentence summary of the note, the structure JSON, the payoff diagram with draggable handles, and the worked calculation. (Section 42 removed the scenario table.)
- Recalculate all of them when terms or the hypothetical final level change.
- Keep the interface usable on narrow screens and with keyboard navigation.

## 4. Document what we learn

- Record the first product's domain meaning and assumptions.
- Record the architecture choice to keep calculations separate from Vue.
- Add at least one synthetic product example with its expected scenarios.
- Keep unresolved questions visible instead of silently choosing rules.

## 5. Separate participation and protection

- Configure principal protection as a contractual payment floor from 0% through 100% of principal.
- Allow upside participation, downside participation, or both. (Section 6 later made participation optional.)
- Apply each selected participation rate before enforcing the protection floor; an unselected direction leaves principal unchanged.
- Keep coupons, buffers, barriers, and other payoff mechanics outside this increment.

## 6. Make payoff features optional

- Let a payoff have no participation and no protection, so the starting note only repays principal.
- Make principal protection optional. Without it the floor is zero, because a holder cannot lose more than the principal amount.
- Derive the calculation, scenario table, and outcome sentence from one payment breakdown, so they cannot disagree with the maturity payment.

## 7. Cap the upside

- Add an optional cap: the maximum return on principal, greater than zero, applied to the payment before the protection floor.
- Allow participation above 100%, so that a cap can bind at a modest underlier rise.
- Show the cap in the outline, summary, structure JSON, chart (a line and a draggable handle), calculation, scenario table and outcome sentence, all from the same payment breakdown.
- Keep buffers, barriers, coupons and other payoff mechanics outside this increment. Whether a buffer and principal protection can be combined is still open.

## 8. Show marketing names

- Show the generic names a structure is commonly sold under, as chips under the summary sentence. Each chip opens a short reason. Rules and sources are in [docs/marketing-names.md](docs/marketing-names.md).
- Derive names from the note's terms in a pure function, `src/content/names.ts`. Several names can apply at once, and a note that fits none shows none.
- Use only generic public names: plain-language US investor material and the Swiss Structured Products Association's product types. Exclude branded names, and names whose definition has not been checked, such as Phoenix. The exception is the issuer titles for a rise shared at more than 100%, such as PLUS and Accelerated return note, each attributed to its issuer in the reason.
- Give Tracker, Outperformance and Participation note only to a bullet note with no coupon. Other names describe the maturity payment; with a call or a coupon their reason says so, and an unprotected product with a call and no coupon gets no category.
- Name the call and the coupon on their own chips (Autocallable note, Callable note, Contingent coupon note), and an unprotected autocall with a coupon, a downside barrier and no upside an Express certificate. Place an unprotected note with a coupon and no upside in Yield Enhancement. Sources and open questions are in [docs/call-and-coupon-names.md](docs/call-and-coupon-names.md).
- Treat names as hints. The structure the reader built remains the authoritative description.
- Show the SSPA category (Capital Protection, Yield Enhancement or Participation) as a line of subtext in each name's popup, derived by `productCategory` in `src/content/names.ts`. Only the matching category is shown.

## Deferred questions

- Which payoff mechanics can be combined independently of wrappers? [docs/feature-map.md](docs/feature-map.md) sorts common note features into the concepts they belong to.
- *Settled 2026-11-18:* observation dates belong to issuance, not to the product. The product keeps the shape of a schedule, because payments depend on it: final-date or daily observation, the number of averaging and lookback dates, and the frequency and first month of reviews, counted in months from the start of the term. The calendar dates, their business-day rules and postponement are issuance. The earlier question and proposal follow. When should observation and valuation schedules become explicit model concepts? A proposal models only dates on which something is observed, each on the concept that observes: the pricing and lookback dates on the initial level, and the observation dates on the final level. Issue and maturity dates belong to issuance and are left out ([docs/observation-dates.md](docs/observation-dates.md)). Dates change no payment built so far. **Daily close observation** looked like the first case that would, and section 26 built it without dates: the period is part of the definition, and a scenario states the lowest or highest close. Coupons and calls, whose conditions are observed on stated dates, are the first cases that would need dates.
- Autocall observations are a cadence of reviews, but two public notes, from JPMorgan and GS Finance, have a three-year term and a single autocall observation. *Settled 2026-12-02:* an autocall's schedule may list its call months, beside the recurring form (section 55, [docs/autocall-observation-schedule.md](docs/autocall-observation-schedule.md)).
- Which terms are product economics, and which belong only to issuance?
- How should changes to authoritative terms invalidate derived results?
- *Settled 2026-11-18:* a capped, leveraged note with a one-for-one fall is called Outperformance too, as PLUS notes are capped. SSPA describes the Outperformance Certificate without a cap, but its glossary lists capped participation as an additional feature, not a product type ([docs/marketing-names.md](docs/marketing-names.md)).
- Is a note with upside participation but no downside participation principal-protected, given that it repays principal on a fall? The name rules look only at the protection term.

## Later exploration

- **Sentence builder.** Express the product as one readable sentence with inline choices, for example "A note that redeems at maturity and pays 100% of the upside of a synthetic index…". Each phrase maps to one concept (wrapper, redemption, payoff, underlier, terms) and opens a small picker with its hint, which shows that a product is a composition of distinct concepts.
- The read-only sentence summary now exists, and its phrases select the concept they describe. Making phrases editable remains an idea to try only if the read-only version proves useful.
- Open question: dates and amounts fit poorly inline, so they may stay as ordinary fields beside the sentence.
- **Glossary page.** An alphabetical list of the terms the app supports. The ⓘ hints and the Add feature descriptions already define each term where it is used, so a glossary would help only if readers need terms side by side or outside the builder. Considered and deferred until that need appears.

## 9. Make the chart evident

- Give each payoff feature its own colour, used the same way in the summary sentence, the outline, and the chart: downside participation orange, principal protection blue, upside participation green, cap magenta, and principal repaid slate. The set passes the dataviz palette check for lightness, chroma and colour-vision separation; red with green was rejected because it fails that check. Direct labels and a legend carry identity as well as colour. (Section 23 replaced the legend with labels on the line and a two-entry key.)
- Draw the payoff line in the colour of the rule that sets the payment at each level (`regimeOf` in `src/chart/geometry.ts`, derived from the payment breakdown), so the reader sees where the floor or cap binds.
- Colour the floor and cap guide lines and their handles to match, mark their labels with a matching swatch, and keep the initial-level and principal lines neutral. (Section 23 replaced the guide lines with droplines and labels.)

## 10. Model the underlier and explain the outline

- Nest the asset and the determination method under the underlier, in the domain, the Structure JSON and the outline alike. The outline and the JSON must keep the same shape: the JSON is how we test whether a product is expressed correctly.
- Give a single underlier a `components` list with exactly one entry, so a basket later only adds entries and a combination rule. Keep the initial level beside the asset, as a term of the note. (Superseded by section 18.) The model, decisions and open questions are in [docs/underlier-model.md](docs/underlier-model.md).
- Show a one-line meaning under each part of the outline, in neutral wording for investors and structurers alike, with fuller definitions in the ⓘ hints. (Later removed: shown only on the selected row, they made the outline jump on every selection. The ⓘ hints hold the meanings.)
- Make determination a dropdown like the others, show digit separators in number fields, and drop the "units" label from amounts.
- Keep one **Add feature** entry point for payoff features; the empty payoff names two examples as plain text.
- Show the payment rule above the worked calculation, built from the features that are added, and name the asset wherever the final level appears, so a basket can later show one final level per asset.

## 11. Add a buffer

- Add an optional buffer: the fall in the underlier the holder does not bear, as a fraction of the initial level, greater than 0% and at most 100%. Downside participation applies only to the fall beyond it. The model, decisions and worked example are in [docs/buffer.md](docs/buffer.md).
- Use the existing downside rate beyond the buffer, not a separate buffer rate.
- Keep a buffer without downside participation valid, with a note on its row that it has no effect, as for a cap without upside participation. (Superseded by section 15.)
- Allow a buffer together with a protection floor. This settles the open question from section 7: the holder bears only the losses between the two.
- Show the buffer in the outline (before downside participation), summary, structure JSON, chart (a vertical guide, a sideways handle, and its own colour, #1aa3b8, checked against the feature colours it can touch), payment rule, calculation, scenario table and outcome sentence.
- Name a buffer on downside participation a "Buffered note", following FINRA's description ([docs/marketing-names.md](docs/marketing-names.md)).

## 12. Add averaging

- Add averaging as a second determination method: the final level is the arithmetic average of a stated number of observed levels, from 2 to 12. The initial level stays a single term (averaging out only). The model, decisions and worked example are in [docs/averaging.md](docs/averaging.md).
- Keep the payoff unchanged: it reads the final level the determination produces, however it was measured.
- Treat the observed levels as scenario inputs, edited in the calculation. The chart handle moves them all together; the count is a note term, shown in the outline and the Structure JSON.
- Show averaging in the summary, payment rule, calculation (a step that averages the levels), outcome sentence, chart axis and scenario table. Lookback stays unavailable.

## 13. Add lookback

- Split the determination into its two ends: the initial level is fixed (`given`) or by lookback, and the final level is on the final date or averaged. Point-to-point is a fixed initial level and a final level on the final date. The model, decisions and worked example are in [docs/lookback.md](docs/lookback.md).
- Add lookback on the initial level: the lowest of the initial-level term (the pricing-date level) and a stated number of levels observed after pricing, from 2 to 12. (The term moved into the determination in section 18.)
- Keep the payoff rule unchanged. The payment calculation takes the determined initial and final levels, and every calculation reads the determined initial level, so the return, scenario table, payoff and buffer are all measured from the lookback level. The chart's axis stays scaled on the initial-level term.
- Treat the levels after pricing as scenario inputs, edited in the calculation (`min(100, 97, 92, 95) = 92`). Only the count is a note term.
- Show lookback in the outline (Initial level and Final level as rows nested under Determination, each its own concept with its own colour and highlights), summary, payment rule, calculation, outcome sentence, scenario table and chart (the initial level and the lookback level as separate reference lines).
- Measure the buffer from the lookback level, as public lookback notes do ([docs/lookback.md](docs/lookback.md)).

## 14. Fit the chart's vertical axis

- Fit the vertical axis to the highest amount the chart shows (the payoff, and the cap line when there is a cap), with about 5% headroom, in round steps of principal (at most seven). This replaces the fixed 0 to 2 × principal axis, which squeezed a floor-to-cap band into about 15% of the plot's height.
- Keep zero at the bottom, so the chart never exaggerates a gain or a loss. This limits what fitting can do: a 900 to 1,200 band takes about 21% of the height instead of 15%, and 25% at most. The plot is about 40% taller as well, so the band also gets more room on screen.
- Hold the axis still during a pointer drag and refit it when the drag ends, so the line does not move under the pointer. A drag stops at the top of the axis in view; after release the axis refits with headroom, so the next drag can go further. Keys and typed values refit at once.
- The drag limits (upside rate 5% to 200%, cap 1% to 100%) are fixed values now, no longer derived from the axis.
- The final-level tooltip drops below its handle when it would cover the cap or upside handle, which the taller band made more likely.

## 15. Nest the buffer and cap under their directions

- A buffer only changes the fall downside participation applies to, and a cap only limits the return upside participation adds. Each is now a sub-feature of its direction, in the domain, the Structure JSON and the outline alike: `{ "direction": "downside", "buffer": 0.1, "rate": 1 }` and `{ "direction": "upside", "rate": 1.5, "cap": 0.2 }`. Keys stay in the order the payment applies them.
- A buffer without downside participation, or a cap without upside participation, can no longer be written, so the rows that said they had no effect are gone. The payment is unchanged in every case that could be written before and had an effect.
- The Add feature menu still lists Buffer and Cap, marked "Needs downside participation" or "Needs upside participation" until their direction is added. Removing a direction removes its buffer or cap.
- Selecting a direction highlights its buffer or cap as well, as selecting the determination highlights its levels.
- Principal protection stays a feature of the whole payoff. It bounds the payment, whatever raised or lowered it.
- Next: a barrier as a sub-feature of a direction. It does no arithmetic of its own; it switches the feature it belongs to on or off (knock-in or knock-out) when the underlier crosses a level. The first case is a knock-in on downside participation, observed on the final observation date. The proposal is in [docs/barrier.md](docs/barrier.md).

Open questions:

- **One cap in several places.** A cap could limit more than one feature, or the whole payment, once something other than upside participation can raise it (a coupon or a digital amount). Nesting it under upside participation leaves that open; it does not need solving yet.
- **A cap stated as an underlier level.** Some notes may state the cap as a level of the underlier rather than a maximum return. With a rate above 100% the two differ. Not yet verified in current public notes.
- **One barrier gating several features.** Verified in one product supplement: a single upside-barrier event cancels upside participation and changes the downside rate beyond the buffer ([docs/barrier.md](docs/barrier.md)). A second public note has one event, reached through an upper or a lower barrier on closing levels, that replaces absolute return on both a rise and a fall with a fixed return. How to model it is still open.

## 16. Add a barrier on downside participation

- Add a barrier as a sub-feature of downside participation: `{ "direction": "downside", "barrier": { "level": 0.7, "observation": "final" }, "rate": 1 }`. Downside participation applies, to the whole fall, only when the final level is strictly below the barrier; at or above it a fall leaves principal unchanged. The model, sources and worked example are in [docs/barrier.md](docs/barrier.md).
- Measure the barrier from the determined initial level: the initial level, or the lookback level when the note has lookback.
- Observe it on the final observation date only. Daily observation waits for observation dates.
- Keep the barrier and the buffer as separate features, not combined on the same downside participation until a public note is verified.
- Show the barrier in the outline, summary, Structure JSON, payment rule, calculation, outcome sentence, scenario table and chart, where the payoff line breaks at the jump rather than joining the two sides.
- Add a scenario row at the barrier level, marked "at barrier", so the table shows where a fall stops repaying principal as well as the breach. It moves with the barrier and replaces a fixed row at the same level.

## 17. Drop the payoff kind

- Remove `kind: 'participation'` from the payoff, in the domain and the Structure JSON. It had one value, and participation is now optional, so it described no note correctly. New payoff mechanics are added as features inside the payoff, and coupons will sit beside it, so a payoff kind would only suggest a product-type hierarchy the model avoids.
- Rename the `ProtectedParticipationNote` type to `Note`, since protection is optional too. No payment changes.

## 18. Move the initial level into the determination

- The outline showed "Initial level 100" under the asset and "Initial level: Lookback" under the determination: one name for two different values. The initial level now belongs to the determination, in the domain, the Structure JSON and the outline alike. The asset is only what is tracked.
- A fixed initial level is a term: `"initial": { "kind": "given", "level": 100 }`, entered under Initial level.
- Lookback states only its count: `"initial": { "kind": "lookback", "observationCount": 3 }`. The level on the pricing date is observed like the later ones, since public notes start the lookback period on the pricing date, so it is a scenario input, edited first in the calculation's `min(…)` and labelled "Pricing" there and on the chart.
- Switching between Fixed and Lookback keeps the reader's number. The chart's axis stays scaled on the pricing-date level.
- Open: a basket has one fixed initial level per asset but one determination, so the levels would be matched to the components ([docs/underlier-model.md](docs/underlier-model.md)).

## 19. Add a weighted basket

- Add a basket as a second kind of underlier: several components whose returns, each measured from its own initial level, are combined by weight into a basket level that starts at 100. The payoff reads the basket level as it reads a single asset's. The proposal, sources and worked example are in [docs/basket.md](docs/basket.md).
- Put each weight on its component, `{ "asset": {…}, "weight": 0.5 }`, and the rule that combines the component returns in the determination, after both ends: `"basketReturn": { "kind": "weighted" }`. Each initial level refers to its component by asset name, not by position. This replaced a `combination` beside the determination that held both the rule and the weights. Worst-of kept it there (section 32).
- Let the reader add and remove components, at least two. Adding or removing one resets the weights to equal.
- Allow averaging: averaging each component and then weighting gives the same final level as averaging the basket level, and public notes use both. Show lookback as unavailable on a basket until a public note settles how it applies.
- Worst-of and best-of followed in section 32.
- Build the domain first: the basket types, validation and `basketBreakdown`, which measures each component and returns the basket's two levels for the payoff.
- Keep the outline in the JSON's shape: one Asset row per asset with its kind, name and weight, the total of the weights beside Add asset, one level per asset under Initial level, and a Return combination row as the last part of Determination. Weights are entered as percents to two decimal places; equal weights give the remainder to the first asset (33.34%, 33.33%, 33.33%).
- Measure the chart, scenario table, barrier and buffer on the basket level. The final-level handle moves every asset's return by the same amount; each asset's final level, or its averaged levels, is edited in the calculation.
- Switching to a basket makes the single asset its first asset and adds a second with the same return, so the payment does not jump. Switching back keeps the first asset.

## 20. Add the term

- Add the term, the product's length, as a term of every product: `"term": { "months": 36 }`, at the top beside the principal amount. The proposal is in [docs/term.md](docs/term.md).
- The term is a duration, so it belongs to the structure. The issue and maturity dates that put it on a calendar belong to issuance and stay out.
- Use whole months, from 1 to 120. Terms in days need a day-count convention and are left out.
- Show it in the outline (a Term field on the Wrapper row, beside Principal, and highlighted with the wrapper as the principal is; whether both move to a product row of their own is open), the summary ("A 3-year note that…", "An 18-month note that…") and the Structure JSON. No payment changes; the existing tests pass unchanged apart from the new key and the summary's opening words.

## 21. Add a market-linked deposit

A market-linked deposit is a deposit that repays principal in full at the end of its term, plus a return linked to an underlier. Public market-linked CDs use upside participation, sometimes with a cap, averaging, a basket, or a minimum return. The proposal, the three public examples it rests on and worked examples are in [docs/deposit.md](docs/deposit.md).

A fixed deposit is not modelled (changed by section 73). It has no underlier and no embedded option, so it is not a structured product, and it would have made the underlier optional for that one case. The fixed coupon proposed for it ([docs/coupon.md](docs/coupon.md)) waits for a structured product that pays one, such as a reverse convertible.

- **Rename `Note` to `Product`** first, since a deposit is not a note. No payment changes.
- **Deposit wrapper.** `wrapper: 'note' | 'deposit'`. A deposit is repaid in full (the MiFID II definition of a structured deposit), so it may not have downside participation, and with it a buffer or barrier, or a principal protection term. The underlier stays required.
- **Minimum return.** `"minimumReturn": 0.0525` on the payoff: the payment is at least principal × (1 + minimum return), applied after participation and the cap, where the protection floor is applied. It is a floor, not an addition: the public basket CD pays "the greater of" the participation amount and its minimum. Greater than 0%, below the cap when there is one, and on deposits only until a note with one is verified.
- **Annualised return.** Show `(payment ÷ principal)^(12 ÷ term months) − 1` as one derived line in the calculation, as the basket CD's table states an annual yield. It applies to every product, since every product has a term.
- **Averaging stays at 2 to 12 observations**, although the basket CD averages 28.
- **Interface.** Deposit in the Wrapper dropdown, marked unavailable with a reason while the product has downside participation or principal protection; on a deposit the Add feature menu marks those features "Not on a deposit", and Minimum return is marked "Deposits only" on a note. Switching never removes the reader's terms. The minimum return draws a floor line and handle in indigo (#4338ca), checked against the colours it shares a chart with. Copy that says "note" follows the wrapper.
- **Names.** "Market-linked deposit" (a market-linked CD in the US, a structured deposit in the EU and UK), added to [docs/marketing-names.md](docs/marketing-names.md).
- **Build order.** The rename; then the domain (wrapper rules, minimum return, payment), with tests built from the public examples; then the content (summary, JSON, payment rule, calculation, annualised return, outcome, scenarios, names); then the interface.

## 22. Add absolute return

Absolute return pays a fall within the buffer as a gain; beyond the buffer the holder bears the fall as before. Public "dual directional" notes pair it with upside participation. The proposal, the two public notes it rests on and a worked example are in [docs/absolute-return.md](docs/absolute-return.md).

- **A sub-feature of downside participation**, after the buffer: `{ "direction": "downside", "buffer": 0.15, "absoluteReturn": { "rate": 1 }, "rate": 1 }`. It requires a buffer or, since a public trigger note verified it, a barrier read on the final date, above which a fall is paid as a gain and below which the whole fall counts. Upside participation is not required.
- **The cap limits upside participation only.** The capped public note applies its maximum upside payment to a rise alone, and the cap is part of upside participation. The payment changes to match; no payment that could be written before changes.
- **The payment jumps at the buffer level**, which belongs to absolute return. The chart draws two pieces, as for the barrier, with a filled mark on the end the level pays and an open mark on the other, at the barrier's jump too. The buffer handle moves to the filled end. The scenarios add a row at the buffer level.
- **Build order.** The domain (rule, validation, the cap change), with tests built from the public examples; then the content (summary, JSON, payment rule, calculation, outcome, scenarios); then the interface.

## 23. Redesign the payoff chart

With several features the chart was accurate but hard to read. A public filing's payoff diagram reads more easily: it draws the note against a 1:1 underlier line, uses % change on the horizontal axis, and labels the features instead of relying on colour. The proposal, a before-and-after mock and the decisions are in [docs/payoff-chart.md](docs/payoff-chart.md). It changes how a payoff is drawn, not what any product pays.

- **Axis.** The horizontal axis is the underlier's change, fixed from −100% to +100% of the level the return is measured from (the initial, lookback or basket starting level). This replaces the axis in index levels scaled on the initial-level term (section 14); the vertical axis is unchanged. With lookback the pricing-date level has no reference line of its own; the calculation shows it.
- **The 1:1 line.** A neutral grey dashed line is the payment moving 1:1 with the underlier. Selecting a feature tints the gap it makes against it; nothing is tinted at rest.
- **Labels instead of a legend.** Each piece of the line gets a plain-words label from `src/content/chart-labels.ts`, placed in priority order by `placeLabels` in `src/chart/geometry.ts`, clear of the lines and each other, and dropped when there is no room. The legend becomes a two-entry key.
- **Less clutter.** Droplines replace the guide lines, the bubble gives the change, the level and the payment, and handles show on hover, focus or selection.

## 24. Publish the reader-facing book

Create a separate reader-facing book from stable material, while keeping the
existing `docs/*.md` files as working research and design records. The book's
working title is **Structured Products, Built from Their Parts**. The book and
the application share vocabulary and concepts, but the book teaches them in a
reader-friendly order rather than copying the Structure JSON exactly.

### Source boundary

Progress: 19 reader-facing draft chapters now cover the supported model,
including determination methods and market-linked deposits. The book view
discovers numbered Markdown chapters and provides contents and adjacent-chapter
navigation. The chapter map and source links are in `docs/book-outline.md`.
Coupons and scheduling remain planned. Hosted direct navigation and publication
still need verification; a successful build alone does not confirm them.

- Add `docs/book-outline.md` as the book index, chapter map and writing status.
- Add `docs/book/` for edited chapters intended for readers.
- Do not move or rewrite existing concept documents in this milestone.
- Existing concept documents remain the source material for definitions,
  assumptions, examples and open questions.
- Do not present project-specific assumptions as universal financial facts.

### Initial book outline

Use this order unless a later domain decision gives a clear reason to change it:

1. What is a structured product?
2. Wrapper
3. Redemption behaviour
4. Term
5. Underliers: single underlier, basket and determination methods
6. Payoff and payment
7. Participation: upside and downside
8. Principal protection
9. Cap
10. Buffer
11. Barrier
12. Absolute return
13. Combining payoff features
14. Worked synthetic examples
15. Payoff diagrams and scenarios
16. The structure as JSON
17. Coupons and other extensions
18. Observation dates and early redemption
19. Boundaries and open questions

The outline is an index, not a duplicate documentation system. Each entry
should link to its book chapter when one exists and to the relevant working
document while the chapter is being prepared.

### Chapter standard

Each reader-facing chapter should contain only material that helps a reader
understand the concept:

- public definition in plain language;
- why the concept exists;
- one small synthetic example;
- calculation, diagram or scenario where useful;
- relationship to nearby concepts;
- clearly labelled example assumptions and scope limits;
- a short open-questions note only where uncertainty matters to the reader.

Internal implementation debates, rejected alternatives, source-reading notes
and detailed architecture decisions stay in the working documents.

### Publishing approach

- Reuse the existing Vue/Vite GitHub Pages deployment.
- Render `docs/book/` as reader-facing routes under `/spire/book/`.
- Add a book index, previous/next chapter navigation and links back to the
  interactive builder.
- Keep the book statically generated; do not add a server or CMS.
- Preserve stable links to the repository's working documents where useful.

### Build order

1. Create `docs/book-outline.md` with chapter statuses and source links.
2. Write two stable pilot chapters: the introduction and wrapper.
3. Decide the smallest Markdown-to-page rendering approach that fits the
   current Vue build; avoid introducing a second hosting or site system.
4. Add the book index and chapter routes to the application.
5. Add reader-facing styling, navigation and links to the interactive example.
6. Build locally and verify direct navigation, refreshes and GitHub Pages base
   paths under `/spire/book/`.
7. Add further chapters only as concepts become stable enough to teach.

### Done when

- `docs/book-outline.md` exists and clearly distinguishes book chapters from
  working documents.
- At least two reader-facing chapters render from `docs/book/`.
- The book is reachable from the published SPIRe site and links back to the
  interactive builder.
- The existing application, tests and GitHub Pages deployment still build.
- No internal roadmap language or unresolved implementation debate is exposed
  as reader-facing explanation.

### Not part of this milestone

- Converting every existing document into a chapter.
- A guided course, quizzes, accounts, search or a CMS.
- Treating the book as a regulatory, investment or product-documentation guide.

## 25. Add a barrier on upside participation

Add a barrier as a sub-feature of upside participation: when the final level is above a level above the initial level, upside participation is cancelled and an optional fixed rebate is paid instead. With principal protection it gives the payoff publicly called a shark fin. The proposal, sources and worked example are in [docs/upside-barrier.md](docs/upside-barrier.md).

- **Final-date observation only**, as for the barrier on downside participation (section 16). The barrier reads the final level the determination produces, so the payment stays a function of the final level and the chart draws one line.
- **A simplification.** Public shark fin descriptions observe the barrier on closing levels on every day of a period, and a rebate is paid even if the underlier later falls back. The final-date version does not reproduce that; section 26 later added daily close observation, which does. The interface shows a "Shark fin note" chip for upside participation with an upside barrier (and no downside participation), and "Shark fin PP" with 100% protection. The final-date reason says how that contract differs; with daily observation the caveat is gone.
- **Direction states the effect:** a barrier on upside participation knocks out, one on downside participation knocks in, so no `effect` term yet. Barriers are named after the participation they control (downside barrier, upside barrier); the hints and the book introduce knock-in and knock-out.
- A cap and a barrier are not combined on upside participation. Keep the rest of the proposal's decisions unless a public note shows otherwise.
- **Build order.** The domain (rule, validation, tests for each row of the worked example), then the content (summary, JSON, payment rule, calculation, outcome, scenarios), then the interface, then the book chapters the proposal lists.

## 26. Observe a barrier on every close

Add a second observation for both barriers: every closing level from pricing to the final observation date, instead of the final date only. A downside barrier is then reached by one close below it and an upside barrier by one close at or above it, even if the underlier later recovers or falls back. The proposal, sources, worked examples and the departures from it are in [docs/daily-observation.md](docs/daily-observation.md).

- **`observation: 'final' | 'daily-close'`** on each barrier, with the final date still available. No dates or calendar are added.
- **One extra scenario input**, the lowest close (downside barrier) or the highest close (upside barrier), instead of a path of levels. Left unset it means no close went beyond the initial and final levels. Contradictory closes are rejected.
- **First version:** a single underlier with a fixed initial level, either final method. Unavailable with lookback, a basket and absolute return; a daily upside barrier was first limited to notes with no downside participation, which section 29 lifted.
- **The payment breakdown** gains `lowestClose` and `highestClose`, and `belowBarrier` is renamed `barrierReached`. The calculation, outcome, scenario rows, summary, payment rule and shark fin names read it; the scenario table adds a row where the barrier was reached and the underlier moved back.
- **The chart** draws a dashed line for the path where a close reached the barrier earlier, with its own label, beside the solid line for the path where none did. The final-level marker sits on whichever line the closes put it on.
- **Interface:** the Observed choice enables Daily close, with the reason when it is unavailable, and a lowest or highest close field appears in the calculation.
- **Still open:** a public shark fin term sheet for the upside barrier test, which section 27 settled as strictly above on the strength of one filing for a different product; lookback and basket; and whether the scenario's own path should be the solid line. Narrow screens, keyboard use and the scenario table were not checked in the running app.

## 27. Reach the upside barrier strictly above its level

The upside barrier was first reached at or above its level, an assumption from a shark fin term sheet that is not cited. One cited public filing, a two-sided barrier on closing levels with absolute return, tests its upper barrier as strictly greater than and its lower barrier as strictly less than ([docs/daily-observation.md](docs/daily-observation.md)). The model now reaches the upside barrier only strictly above its level, as the downside barrier is reached only strictly below. This is a change to a payment that could be written before: a level exactly at the barrier now pays the participation instead of the rebate.

- **The payment** reads `final level > barrier level` (or, observed daily, `highest close >`). At the barrier the note pays its largest payment, and the rebate starts just above.
- **The scenario table** keeps its row at the barrier, now the largest payment, and adds an "above barrier" row 5% of the initial level higher, so the drop stays visible.
- **The chart** puts the filled mark of the drop on the lower end, at the barrier, and the open mark on the rebate level above it; the label says "Above +30%". The other path of a daily barrier is sampled just above the barrier.
- **The wording** says "above" and "at or below" in the payment rule (`≤`), calculation, outcome, names and hints.
- **Revisit** if a public shark fin term sheet states the test differently.

## 28. Add barrier absolute return

Five public notes ("Barrier Absolute Return … with daily barrier observation") put a barrier on each side, observe both on closing levels, and pay principal plus the absolute value of the return until either is reached, then a fixed return. None loses principal after a barrier. The proposal, the five sources and a worked example are in [docs/barrier-absolute-return.md](docs/barrier-absolute-return.md).

- **A payoff feature that owns its barriers:** `barrierAbsoluteReturn` with a rate, a lower barrier and an upper barrier, each with its own level and observation, and an optional conditional return. It replaces participation, so it cannot be combined with participations, a minimum return, lookback, a basket or averaging.
- **The payment:** the conditional return (principal only without one) once either barrier is reached, strictly beyond its level, and principal plus the rate times the absolute value of the return otherwise. It never pays less than principal.
- **Domain, content, chart and interface** follow the daily-observation work: the lowest and highest close inputs are reused, the other path of the chart is the fixed return, and the scenario table gains rows at and just past each barrier. The row mark `aboveBarrier` became `pastBarrier`, either 'above' or 'below'.
- **Name:** "Barrier absolute return note", market usage.
- **Book:** a section in the Absolute return chapter, with notes in the Barrier, combining, worked examples, diagrams and JSON chapters.
- **Not done:** the GS minimum return alongside it (the minimum return stays for deposits only), a barrier list shared by features (the Payoff direction above), and keyboard and deposit checks of the new interface.

## 29. Allow a daily upside barrier with downside participation

A barrier on each side, both observed on every close, was blocked because no public note showed it. It is allowed now, deliberately, on a principle the project follows: **allow financially coherent combinations, but do not silently invent their consequences.** The combination is built from parts that are each defined, and what it does is stated where the reader sees it, with the note that no public note with it was found. New products and shapes still need sources first. This is about combining parts already defined. The proposal is in [docs/daily-observation.md](docs/daily-observation.md).

- **The consequence:** Each side keeps its own rule. An upside barrier reached on any close ends upside participation, and pays the rebate if there is one, whatever the final level. Downside participation still reads the final return as it always does: the whole fall if its barrier is reached, none if the barrier holds, or past the buffer. The payment is the sum of the two terms, so with a rebate a note can pay the rebate and a downside loss together.
- **Allowed:** a daily upside barrier with downside participation, with or without a downside barrier, with or without a rebate. Daily observation stays unavailable with lookback, a basket and (for the downside barrier) absolute return.
- **The payment** is the sum of an upside term and a downside term, both in the payment breakdown. Every case that could be written before pays what it did.
- **Stated in the interface:** the outcome sentence names each side's effect, the calculation shows each side's own term, and the scenario cells use them, so a rebate beside a loss is never shown as a net.
- **The chart** takes every daily barrier as reached on its dashed other path, which gives two stretches meeting at the initial level, each labelled.
- **Not sourced:** no public note with the combination was found. The docs and the book say so; the interface states what each side does.

## 30. Publish a JSON Schema

The structure the page shows as JSON now has a JSON Schema, [docs/schema/product.schema.json](docs/schema/product.schema.json), so the variants and features can be read in one place and a product written elsewhere can be checked against it.

- **Generated, not hand-written.** `scripts/product-schema.ts` builds it from the domain types with `ts-json-schema-generator` (a dev dependency), and `npm run schema` writes it. The types stay the one source of truth. Their comments are now JSDoc, with descriptions and numeric limits as tags. The tool emits draft-07, whose keywords cover everything used here.
- **Kept current by a test.** A test fails if the committed schema differs from what the types produce. `AGENTS.md` makes regenerating it part of the definition of done for any field change.
- **Checked against the validator.** A second set of tests runs every supported example through the schema (with `ajv`, a dev dependency) and compares the schema and `validateProduct` on a table of boundary cases, because the numeric limits are stated in both. Loosening a limit in the types, or in one place only, fails a test.
- **Shape, variants, ranges and two conditions.** Barrier absolute return replaces participation, and a deposit has no downside participation or protection while a minimum return is for deposits only; both are written in as `if/then`. The other rules that tie fields together (a buffer and a barrier together, a cap with an upside barrier, daily observation with lookback, basket weights, and so on) stay in `validateProduct`, and the schema's description lists which is which. A test keeps that honest: it checks the schema still accepts what the list says it leaves out.
- **Review fixes.** A review of the first version found and fixed: descriptions that cited repository files and used research wording (JSDoc is now written for a reader of the schema, with file references in line comments); four descriptions beside a `$ref`, which draft-07 ignores (now an `allOf`); limits that are this reference's own choices, such as 120 months or 200%, which now say so; unions as `anyOf` (now `oneOf`, with titles on the inline variants); and no `$id` or examples (now an `$id` and ten examples, from `scripts/product-examples.ts`, which the tests also check). Tests now guard each of these.
- **One type was split for it.** The upper barrier of barrier absolute return is its own type, `UpperBarrier`, because a schema cannot give one type two ranges and the lower barrier shares `Barrier` (0% to 100%) with the downside barrier. Its shape is the same, so nothing else changed.
- **Served from the site.** A small Vite plugin in `vite.config.ts` copies the committed file to `<base>product.schema.json` in the build (and in dev), so GitHub Pages serves it and the schema's `$id` is that URL. The page links to it under the JSON.
- **Not done:** a schema for the scenario inputs (the closes and observed levels, which are not terms), and the remaining cross-field rules as `if/then`, which are where a second copy of the rules would drift.

## 31. Route the builder and the book in one app

The builder and the book were two HTML pages, each with its own Vue app and its own header. They are now two routes of one single-page app, so a reader moves between them without a page load and meets the same header and footer on both.

- **One entry point, `vue-router` in history mode.** `/` is the builder and `/book/:slug?` is a chapter, so a chapter has its own address that can be shared or bookmarked, and the existing `/spire/book/` link still works. The book's code and chapters load only when it is opened. Unknown addresses go to the builder, and an unknown chapter shows the first.
- **A shared shell.** `AppShell.vue` holds the header and footer around the routed view. The header carries the spelled-out name, which links home, and one link to the other page: "Read the book" on the builder, "Open the interactive builder" on the book. The "Built by … · Build: …" footer appears on both; the book keeps its own disclaimer line above it.
- **GitHub Pages has no rewrite rules.** A direct visit to `/spire/book/05-underliers` finds no file, so Pages serves the site's `404.html`. The workflow copies `index.html` to `404.html` after the build, the app loads, and the router reads the address. Verified on the deployed site for the book and for individual chapters.
- **Cost, accepted for now.** Those direct visits return HTTP 404 with a working page. Browsers and shared links do not mind; search engines may not index individual chapters. `/spire/` itself is a normal 200.
- **Alternatives not taken.** Hash URLs (`#/book/…`) avoid the 404 but give ugly addresses and break the existing book link. Pre-rendering a real `index.html` per chapter at build time would give a 200 for each, and is the step to take if indexing chapters ever matters.
- **Builder state is kept.** `AppShell.vue` wraps the routed view in `KeepAlive` (included for the builder only), so a reader's terms survive a visit to the book and back. The book is not cached. Start over (section 57) replaces the kept builder with a new one.

## 32. Add worst-of and best-of baskets

- Add two more rules for a basket's return, beside the weighted sum: the lowest component return (worst-of) and the highest (best-of). The basket level and everything the payoff reads from it are unchanged. The proposal, sources and worked example are in [docs/worst-of.md](docs/worst-of.md).
- Keep the rule in the determination as `basketReturn` and make `weight` optional on a component: a weighted basket needs one on each asset, and a worst-of or best-of basket must have none. The schema shows `weight` as optional and lists the rule among those only the validator checks.
- Average each asset first, then compare returns, and state that order. Allow it with a stated consequence: no public note that averages a worst-of basket was verified.
- State a worst-of downside barrier for each asset in the summary, because on the final date it is the same test as the basket level below the barrier. A best-of basket keeps the basket level.
- Keep lookback and daily barriers unavailable on a basket. Show no marketing name for either rule.
- Verified public sources exist for worst-of. No public note linked to the single best performing asset was found, so best-of is the mirror rule and is labelled so in the book.
- The note that motivated this, an auto-callable contingent interest note on the lesser performing of two funds, is mapped in [docs/contingent-autocall.md](docs/contingent-autocall.md) with the increments still needed: observation dates, a contingent coupon with memory, autocall, and a cash-flow result.

## 33. Add reviews and autocall

Reviews are the dates on which a condition of the product is tested. A product may carry a review schedule, and an autocall ends it on the first review before the last at which the underlier is at or above a trigger. The proposal, its sources and the decisions are in [docs/observation-dates.md](docs/observation-dates.md).

- **A schedule on the product, beside the term** (later moved into the redemption, see section 34). `"schedule": { "frequency": "monthly" }`: evenly spaced, numbered reviews derived from the term, the last at the end of the term. No calendar dates. This reverses the first proposal's placement of review dates on the concept that observes: the coupon, the call and the final level all read the same dates. Pricing and lookback dates stay with the initial level.
- **`redemption: 'bullet' | Autocall`.** `{ "kind": "autocall", "trigger": 1, "callAmount": 0.08 }`. The trigger is a share of the determined initial level, read at or above. The call amount is flat, paid above principal whenever the product is called. The last review is the end of the term and pays the payoff; it is not a call. The maturity payment is the existing payment on the final level.
- **Unavailable with an autocall:** a barrier observed on every close, and barrier absolute return. Lookback was unavailable at first, and is now allowed on the assumption that the lookback period ends before the first review (section 34). Averaging and a basket are allowed. A basket is read as its basket level, which the review table builds from the level of each asset on each review, by the basket's own rule.
- **Result.** `redemptionOutcome` returns the review the product was called on, the reviews tested, the months it lasted, what it paid, and what the payoff would pay at maturity. The calculation lists the review tests and the call, then the payoff steps, muted when the product was called. The chart still shows the payoff if held to the end of the term, with the final-review call drawn as below.
- **Scenarios.** A table of the level on each review before the last, with named paths to load (called on the first review, called late, called late after a fall, never called and ending up, flat, or falling).
- **Book.** Chapter 19, Reviews and early redemption; boundaries moved to chapter 20.
- **Added afterwards:** a trigger that steps by the same signed amount on each review (`triggerStep`: negative steps down, as in the UBS note, and positive steps up), a call amount for each year elapsed (`callAmountBasis: 'per-year'`), and the final review as a call too (`callOnFinalReview`). Read against the UBS step-down note, whose final valuation date is also a call test, these reproduce its call schedule: 100% falling to 75% over six semi-annual reviews, a call return of a rate times the years elapsed, and a downside threshold on the final level. The chart draws the payment at the end of the term (`paymentAtEnd`): with the final review as a call it jumps at the last trigger to principal plus the call amount, so an upside participation with a trigger above the initial level draws as a shark fin. An earlier call is not drawn; the review table and the calculation show it.
- **A called product's result.** The calculation lists the reviews, the redemption, and its annualised return over the months it actually lasted, then a heading and the payoff steps muted as what it would have paid at maturity. The maturity step for the annualised return is left out, so a called product no longer shows 0% a year. The payment rule's first line reads "At maturity" with an autocall.
- **Selecting a term of the redemption.** Each row under Redemption is its own concept: `schedule`, `trigger` (with `trigger-step` nested under it), `call-amount` (with its basis) and `final-call`. Selecting one highlights its row, its phrase in the sentence, its JSON lines, its terms in the rule and its steps; selecting Redemption selects them all. The review table and the review steps belong to the trigger, the call step and annualised return to the call amount, and the chart's final-review jump to the final review.
- **Unused final level.** When a product is called before the last review, the final level field is dimmed and says so in its tooltip and hint; it still sets the chart's dot and the comparison steps.
- **Defaults in the structure.** The app writes every term of the redemption, including one at its default (`triggerStep: 0`, `callAmountBasis: "flat"`, `callOnFinalReview: false`), so the JSON reads as the outline does. The fields stay optional in the type and the schema, which states each default with `default`.
- **Tables in the book.** The book view renders Markdown tables (`src/book-table.ts`); until then a table in a chapter ran together as text. A test checks that every block of table lines in every chapter renders, so a malformed table fails the build.
- **Non-call period.** `firstReviewMonth` on the autocall and the issuer call: the month of the call's first review, one period in by default, a whole number of periods and leaving at least one review that can call. The months before it have no call review, so nothing is tested or asked for there; the trigger and its step are counted from the first review, and a call amount per year still counts from the start of the term. It has its own row ("First review", in months), concept and summary phrase ("from month 6"), and a schema example (monthly from month 6 of 12). It replaced `nonCallReviews`, a count of reviews at the start that could not call, which left a review row for each of them once the coupon had its own schedule. Details are in [docs/non-call-period.md](docs/non-call-period.md).
- **Issuer call.** `redemption: { kind: 'issuer-call', schedule, firstReviewMonth, callAmount, callAmountBasis }`: the issuer may redeem on any review from the first except the last, with no level test. The decision is a scenario input, a select of the review it calls on or that it does not, and `redemptionOutcome` takes it as `issuerCallsOnReview`. The call pays principal plus the call amount, which starts at 0 for an issuer call. It reuses the schedule, the first review month, the call amount and its basis, the calculation steps (with the annualised return over the months it lasted), and the summary. It has no trigger, so the trigger rows and the review table of levels do not appear. A barrier observed on every close and barrier absolute return are unavailable; lookback is allowed. Details and sources are in [docs/issuer-call.md](docs/issuer-call.md).
- **Default frequency:** `suggestedFrequency` starts the reviews at semi-annual above a year, quarterly from six months to a year and monthly below, and follows the term until the reader chooses one.
- **Many reviews:** more than 24 reviews is allowed. A note under the Reviews row says how many reviews the suggested frequency would give. Nothing is capped.
- **Not done:** uneven thresholds listed date by date, contingent coupons with memory, a cash-flow result, a coupon in the issuer call's price, and keyboard and screen-reader checks of the review table (narrow-screen overflow is checked).

## 34. Add a contingent coupon

A coupon tested on each review of an autocall, paid when the underlier is at or above a coupon barrier, with an optional memory. The proposal, its three public sources and the decisions are in [docs/contingent-coupon.md](docs/contingent-coupon.md).

- **`coupon: { schedule, rate, barrier, memory }` on the product**, beside the redemption and the payoff, with its own schedule. The call's schedule moved into the redemption (`redemption.schedule`), so the product has no shared one: a coupon can be reviewed monthly beside a quarterly call, and the interface's "Same as the calls" copies the call's frequency once. The rate is a year's rate; each review pays principal × rate × months between reviews ÷ 12. The barrier is a share of the initial level, met at or above. Memory defaults to false. No `kind`: a fixed coupon can later be a coupon with no barrier.
- **Any redemption.** A bullet note reads a level on each coupon review only; an issuer call with a coupon reads the coupon reviews, and a call on one pays its coupon. A barrier observed on every close is not combined with a coupon. Lookback is allowed with a coupon or an autocall on the assumption, stated in the interface and the book, that the lookback period ends before the first review: lookback dates are counted, not dated, so it is not checked.
- **Tested on each coupon review** up to the date the product ends, including those before a call's first review, and the last on the final level. The scenario is a level on each date of either schedule (`reviewDates`), a date on both once; a coupon review on the date of a call pays with it, and a call on any other date pays no coupon. A call pays principal, the call amount and that review's coupon. A call on a review below the coupon barrier, possible once the trigger steps below it, pays no coupon and loses what was remembered.
- **Result.** `redemptionOutcome` returns each review's coupon test and the total paid; `payment` includes the coupon of the review the product ended on. With a coupon the calculation gives the total paid, not an annualised return.
- **Interface.** A Coupon row beside Redemption (None or Contingent) with its own Reviews, the rate, the coupon barrier and memory, each its own concept. Redemption keeps its Reviews row. The review table has a row for each month a level is read, saying whether it is a call review, a coupon review or both. The review table has a coupon column, two paths show memory and a miss throughout, and the chart's payment at the end of the term adds the last review's own coupon, with labels that say so. The unavailable Coupon entry in the payoff feature menu is removed.
- **Book.** Chapter 20, Coupons, with a chart reproducing the shape of the 70% note's table; boundaries moved to chapter 21.

## 35. Next steps

Where the reviews, autocall and coupon work stands, and what follows. The order is by what a learner gains.

1. **A cash-flow result** (slice 3): done, section 46.
2. **Fixed coupon** (slice 4): done, section 40.
3. **The category of a coupon note** (settled, no change). Yield Enhancement is a coupon or discount in place of upside, not an enhanced return: the 2020 SSPA map puts the Outperformance Certificate (1310), with participation above 100%, in Participation, and lists Capped Participation and Auto-Callable as additional features, not product types. So the rule in `productCategory` stands, and a cap does not move a note out of Participation. Andreas Blümke's book on structured products agrees. A coupon beside upside participation stays unplaced: the map has no product type for it.
4. **Checks** (done 2026-11-12, in Chrome; no screen reader was run, only the accessible names and table markup). Passed: every control in the structure and the review table has a name, the tables have row and column headers and are labelled, the focus ring shows, Tab order follows the rows, an edit updates in about 40 ms with 119 reviews and 357 level fields, and chapters 17, 19 and 20 have no sideways overflow at 375 px. Fixed since: the review and payments tables, and the book's tables, scroll in a box that takes focus, so their columns can be reached by keyboard; the "reviews is a lot to set by hand" nudge, which disappeared when the first review was month 1, now counts the coarser frequency from its own first review and names that month; the early-redemption timeline no longer says SPIRe calculates maturity payments only; and the calculation, which listed every review as a step (about 15,500 px with 120 reviews), now groups three or more reviews in a row with the same result into one step ([docs/calculation-path.md](docs/calculation-path.md), decision 10). Fixed on 2026-11-18, though phones are not the primary target (the builder needs a desktop or a tablet): below 761 px a book figure keeps at least 520 px of width and scrolls sideways in its own box, so labels read at about 11 px, and the contents fold into a "Contents" toggle that starts closed and closes again when a chapter opens, so a direct link shows the chapter first. These were checked with tests and a build only; no browser was run.
5. **Puttable** (waits for public source documents, which the owner is collecting). Listed under Early redemption as unavailable; an issuer call beside it needs no separate entry, since the mechanisms are ticked independently. The public sources, including equity-linked products with both rights, are in [docs/early-redemption-rights.md](docs/early-redemption-rights.md). The proposal, a put at current value, is in [docs/holder-put.md](docs/holder-put.md).
6. **Explicit schedules** (autocall done, section 55, and issuer call, section 74; the rest deferred: evenly spaced reviews cover every other sample). An autocall or an issuer call can state its call months one by one, beside a frequency and first review month. Not done: stated months for the holder put, the coupon and amortization, a recurring schedule over part of the term, and calendar dates. A coupon still has its own frequency, with reviews evenly spaced from one period in and no first review of its own.
7. **Smaller items.** (The example menu is section 36.)
   - **Uneven call thresholds.** A trigger today steps by one signed amount on every review (`triggerStep`). Some notes list a threshold for each review with uneven changes, such as 100%, 100%, 95%, 85%, 80%. Writing one needs a threshold for each review, which is close to the explicit schedules in item 6.
   - **A call price stated as a table.** The reference works out a call amount as a rate times the years elapsed (`callAmountBasis: 'per-year'`). Filings often print the call price for each date as a table. To agree: let a call state those amounts, or keep the table as a test of the rate form only. Also close to item 6.
   - **A hint to find the shark fin** (done 2026-11-18). The upside barrier's description in the Add feature menu says that with principal protection the payoff is what sellers call a shark fin.

Push to `origin/main` only at milestones, since every push runs the Pages deploy.

## 36. Open sample products

A menu beside the page heading, "Start from a sample", opens a sample product, and each sample has its own address, `?example=<slug>`. The samples, their sources and the decisions are in [docs/sample-products.md](docs/sample-products.md).

- **Seventeen samples in five groups**, each modelled on a public product in the research notes, under a generic name, with synthetic underliers. Terms the notes did not record were re-read in the filings; a range takes its low end. Products the model cannot reproduce in full are listed there and left out.
- **Terms only.** Opening a sample sets every term from it and returns every scenario input to a first visit's, so the menu and a fresh link open the same page. The address drops the slug once a term changes. A visit with no slug opens the starting note.
- **Checked** by the schema test (each sample passes the schema and `validateProduct`), by `src/content/examples.test.ts`, and by opening every link in a fresh browser on a production build under `/spire/`: each shows exactly its product, with no issues.
- **Book links.** Chapters 5, 6, 13, 14, 19 and 20 link to the samples they describe, written as the published site's address (`https://sthotakura.github.io/spire/?example=…`) so they work on GitHub too; the book view turns them into links within the app. A test checks every sample link names a sample and every sample is linked from a chapter. Chapter 13 no longer says absolute return above a barrier is unavailable on a basket, and chapter 20 cites the BofA note for a coupon reviewed apart from its calls.
- **Not done:** a sample of the basket CD, which averages more dates than the reference allows.

## 37. Add a digital return

A digital return is a fixed return on principal, paid as a floor while the final level is at or above its own barrier. Two public worst-of notes, Citigroup's (the greater of a 26% digital return and the worst return from 70% up, the worst return below it) and BMO's (8.08% from 71% up and nothing more on a rise, the worst return below it), needed it, and every other term of them was already modelled. The meaning, sources, worked examples and what was built are in [docs/digital-return.md](docs/digital-return.md); the reader-facing explanation is a section of [chapter 12](docs/book/12-barrier.md).

- **A payoff feature that owns its barrier:** `digitalReturn: { amount, barrier: { level, observation } }`. The barrier level is above 0% and at most 100%, met at or above it, and read on the final date only.
- **The payment:** a floor applied with the other floors. While the barrier is met, the note pays at least principal × (1 + amount); below it the digital return does nothing. With 1:1 participation both ways this is Citigroup's formula exactly, and with no upside participation it is BMO's, so neither sample needs a downside barrier.
- **Kept separate from the minimum return**, which stays an unconditional floor on deposits. Whether the two merge is open. A digital return is for notes only, must be below any cap, and is not combined with an upside barrier, barrier absolute return or a minimum return. It is allowed beside every other feature.
- **Built in six steps**, each ending green: the domain (1), the schema, examples and boundary cases (2), the content (3), the interface (4), two samples (5), and the book (6). The interface adds two concepts, `digital-return` and `digital-barrier`, two chart handles and their colours, and the generic names stop claiming a note with one is a plain tracker.
- **Checked** by 1,290 and more tests, including every row of both worked examples and the edge at the barrier level, and by driving the running app: adding the feature, both handles by pointer and keyboard, the validation message, the blocked menu entries, removal, the phone width, and both samples' addresses on a production build.
- **Three more sources, read afterwards.** Two BofA notes and a Bank of Nova Scotia note. The Bank of Nova Scotia note is a sample, Autocallable basket note with a buffer and a digital return (an autocall, an averaged basket, a buffer, 150% participation and a digital return together), and settles the averaging assumption. **Two are to be pursued, not samples.** The first BofA note ([424B2](https://www.sec.gov/Archives/edgar/data/70858/000191870426007286/form424b2.htm)) fits the model, but its illustrative table pays less than its own formula above a 20% rise. *Settled 2026-11-18:* the formula holds. Its images say "the greater of", both preliminary supplements print a table that follows it, and the final table is the same amounts moved down one row. It is now a sample, Leveraged barrier digital note. The second, on two metal funds, adds participation that starts above the initial level, which section 47 later built as upside participation measured from the digital return; it became a sample on 20 November 2026, Worst-of fund digital note with leverage above the digital return. Both are in [docs/digital-return.md](docs/digital-return.md) (sources 5 and 6, open questions 5 and 6) and in the products not used in [docs/sample-products.md](docs/sample-products.md).
- **Not done:** a digital return observed on every close, on an upside barrier, or merged with the minimum return; the Jump and JPMorgan notes as samples, until they are re-read; and a generic marketing-name chip, until a public generic source is found.

## 38. Search the book

The book view has a search box above the contents (`/` focuses it, Esc clears it). `src/book-search.ts` splits each chapter into sections at its `##` and `###` headings, and a query matches a section when every word appears, in any order and case, in the chapter title, the heading or the text; a heading match ranks above a title match, above a text match. The index is built in the browser from the chapter sources the view already loads, so it cannot go stale. A result links to the chapter and the heading's anchor, and headings now carry ids. Plain substring matching only: no stemming or fuzzy matching, so "autocall" finds "autocallable" but not the reverse. A library such as MiniSearch is the next step if that proves too limiting. It searches the book only, not the concepts or sample names.

## 39. Research the certificate

The Wrapper dropdown lists Certificate and Warrant as two entries, both unavailable, in place of one "Certificate or warrant". Three public certificates were read: a Swiss capital protection certificate, a German express certificate and a German open-end certificate. With a denomination, a certificate is a debt security whose payment rules are the note's, so it gets no wrapper value of its own: Certificate stays unavailable, and the wrapper chapter explains the name under Note. The open-end certificate's differences (no fixed term, holder redemption, a ratio-based payment with no principal amount, a fee) each belong to another concept. The findings and open questions are in [docs/certificate.md](docs/certificate.md). The warrant is not researched yet, and is deferred. *Superseded 14 December 2026:* Certificate is now a wrapper value of its own, with the note's rules (section 65).

## 40. Add a fixed coupon

A fixed coupon is interest at a fixed rate a year, paid on every coupon review whatever the underlier does, until the product ends. Three public fixed coupon autocallable notes on the worst of several stocks were read for it. The proposal, the sources and the decisions are in [docs/coupon.md](docs/coupon.md), which replaces the earlier proposal written for a fixed deposit.

- **A coupon with no barrier**, as the contingent coupon work planned: `coupon: { schedule, rate }`. No `kind`. Memory needs a barrier, since no fixed coupon is missed. A product has a fixed or a contingent coupon, not both: no public note with both was found.
- **It reads no level.** Its reviews are not among the dates a scenario reads, so a bullet note with one has no review table, and an autocall reads its call reviews only. Where a product has a review table, an autocall with call reviews before the last, it lists every review of a fixed coupon, with no level on those that read none; the calculation lists every coupon either way. A bullet note with a fixed coupon can carry a barrier observed on every close; with a call it cannot, for the call's own reason.
- **The payment.** Every review pays principal × rate × months ÷ 12; a call on a coupon review pays that coupon with it; the payment at the end of the term adds the last coupon at every final level, so the chart's line moves up by one coupon with no step.
- **Names.** No name of its own: "reverse convertible" also describes settlement, which belongs with issuance and is not modelled, and "RevCons" is a brand. The Contingent coupon note chip, the Express certificate and the SSPA 1140 sentence now need a coupon barrier. A fixed coupon in place of upside is Yield Enhancement.
- **Interface.** The Coupon row offers None, Fixed and Contingent; Fixed shows the reviews and the rate, and the barrier and memory keep their values for Contingent.
- **Sample.** Worst-of fixed coupon autocallable note, from the 2019 Morgan Stanley Finance note: 18 months, worst of three, 11.72% a year quarterly, a call from month 6 at 95% stepping down 5% to 80%, a 60% downside barrier. The 2024 Morgan Stanley note is a preliminary supplement and the Barclays note contradicts itself, so both are sources only ([docs/sample-products.md](docs/sample-products.md)). Re-read afterwards, the BofA fixed coupon note is a second sample, Monthly worst-of fixed coupon autocallable note: 36 months, 14.50% a year monthly, a call at 100% from month 6, a 50% threshold. Its two lists of dates, which the book cited as a coupon and a call on different schedules, are a monthly coupon beside a monthly call from month 6; chapter 20 and the docs now say so.
- **Further source.** The 2022 Credit Suisse autocallable reverse convertible on the worst of two stocks fits the model for its cash amounts: 24 months, 14% a year monthly, a call at 100% from month 6, a 45% barrier on the final date. It is a source only, since it repeats the BofA sample's structure and also delivers shares, which is not modelled ([docs/coupon.md](docs/coupon.md)).
- **Book.** A fixed coupon section, worked example and chart in chapter 20; notes in chapters 1, 17, 18 and 21.
- **Checked** by tests from the worked example, the 2019 note's tables and the Barclays examples, and by driving the running app: the option, switching kinds, both schedule combinations, a bullet note with a daily barrier, phone width, and the sample's address on a production build under `/spire/`. Keyboard and screen-reader use are not checked.
- **Not done:** a fixed and a contingent coupon together, a fixed coupon for an initial period then a contingent one, and settlement.

## 41. Show the calculation as a path

An animation on the payoff chart that builds the payoff line one rule at a time, in the order the calculation applies them: it starts as a payment moving 1:1 with the underlier, and each rule (barrier, buffer, participation, cap, floor, the last review's call and coupon) reshapes the whole line, with the line before it faint and the gap shaded, until it is the payoff line. The reader's scenario rides on the line, and the bar says what the rule does to every outcome and to that point. What the line does not draw, such as an earlier call, coupons paid before the end or a close that reached a barrier, is stated on the last step. [docs/calculation-path.md](docs/calculation-path.md) records the decisions, and why a first build that moved a dot through the calculation was replaced.

- **Built** as `lineStages` and `scenarioAside` in `src/content/path.ts`, drawn and driven in the app; DESIGN.md describes it and its one exception to the no-motion rule.
- **Checked** by tests over every sample product at many final levels (the same steps at every level, starting on the 1:1 line and ending at what the chart draws), a buffered and capped note step by step, barriers observed on every close, a deposit's minimum return and a call on the final review with remembered coupons, and by driving the running app: a buffered fall, an autocall with coupons, an early call, jumping from the list, editing the scenario mid-path, and phone width. Keyboard and screen-reader use are not checked.
- **Not planned yet:** a timeline that shows reviews over time, the part the payoff chart cannot show.

## 42. Remove the scenario table

The Scenarios tab under the chart listed fixed final levels (−40%, 0, +10%, +30%) plus rows each feature added at its thresholds, with the working for each. Once the chart showed the payment at the reader's own final level, the calculation worked it out step by step and the path built the line one rule at a time, the table repeated them, and every new payoff feature had to add its own rows, columns and tests to it. It was removed, and the calculation now stands under the chart without tabs.

- **What was given up:** several outcomes side by side, with exact payments on each side of a jump, and a text form of the whole line. The chart description sentence still states the shape in words.
- **Where it could return:** a table of hypothetical payments, in the shape public filings use (final level, underlier return, payment), belongs with a fixed worked example in a book chapter, as chapter 19's tables do, or in a view of its own. Not beside the calculation.

## 43. Propose settlement

Settlement is the form a payment takes: cash, or delivery of shares of the underlier. Barrier and buffer reverse convertibles, the classic form and one exchangeable note were read for it; section 45 built it. The proposal, the sources and the open questions are in [docs/settlement.md](docs/settlement.md). It reverses the decision that settlement belongs with issuance, so it waits for agreement.

- **Finding.** In a reverse convertible, delivery appears only where the holder bears a fall, whatever the coupon, call or wrapper. The classic form has no barrier: below its strike, which is often under the initial level, it delivers shares. The model already states its payment, with a buffer and a rate for a strike below the initial level. Its share count and any cash follow from the rate and the buffer: shares = principal × rate ÷ initial level, and cash = principal × (1 − rate × (1 − buffer)). This reproduces the barrier, buffer, geared buffer and classic patterns, and the payment does not change.
- **Agreed model.** `settlement?: 'cash' | 'delivery'` as a term on the product. No share count, rounding or cash election.
- **Still to decide.** How fund shares are treated, and whether a strike should be a named term. Agreed on 20 November 2026 in [docs/settlement.md](docs/settlement.md): a fund asset kind, deliverable like a stock (built the same day), and a strike shown where the buffer and rate imply one, with no new term (not yet built). The TD note on an S&P 500 fund is the sample Buffered digital note delivering fund shares.

## 44. Add the reverse convertible names

Two name chips, independent of settlement: Reverse convertible (SSPA 1220), a fixed coupon with the holder bearing the fall below a strike, and Barrier reverse convertible (SSPA 1230), where that waits for a downside barrier. SSPA says "delivery underlying and/or cash settlement" and FINRA says "cash or a predetermined number of shares", so the name does not need delivery. The rules are in [docs/call-and-coupon-names.md](docs/call-and-coupon-names.md).

- **A strike is read from the terms.** A strike at the initial level is rate 1 with no buffer or barrier; one below it is a buffer at a rate of 1 ÷ (1 − buffer).
- **Samples.** Both fixed coupon autocallable samples with a downside barrier now show Barrier reverse convertible. No sample shows Reverse convertible.
- **Not done:** a name for a buffer at rate 1, or a contingent coupon form.

## 45. Add delivery

`settlement?: 'cash' | 'delivery'` on the product. The payment does not change: `deliveryFrom` reports the shares and any cash beside them, derived from the principal, the downside rate, the buffer and the initial level.

- **Stocks only.** One stock or a worst-of basket of stocks, with downside participation, a final level on the final date, no principal protection, and downside rate × (1 − buffer) of at most 100%.
- **Cash stays cash.** A coupon, a call, a payment of principal or more, a fall within a buffer or paid as a gain, and a digital return's floor.
- **Interface.** A Settlement row beside the coupon. The summary, the outcome, the delivery rule and a calculation step state the shares. The chart keeps drawing value, and its description says so.
- **Samples.** Worst-of reverse convertible (Vontobel) and Autocallable worst-of barrier reverse convertible (Credit Suisse).
- **Book.** Chapter 22, with a chart.
- **A fix found on the way.** A final level exactly on a downside barrier could count as reached through floating-point noise, on a basket at 14 of the 99 whole-percent levels. Levels are rounded to nine decimals.
- **Not done:** funds, a named strike, rounding to whole shares, the issuer's cash option, and a delivery on a rise.

## 46. Add the cash-flow result

A list of what a product pays and when, and a return a year that reads every payment. The proposal, its source and the decisions are in [docs/cash-flow-result.md](docs/cash-flow-result.md). Nothing on the product changes, so the structure JSON and the schema do not.

- **Payments.** `redemptionOutcome` returns `payments`: each earlier date that paid a coupon, and the date the product ended. They add up to `totalPaid`.
- **Annualised return.** `annualisedReturnOfPayments` finds the rate a year at which the payments, each discounted from its month, add up to principal, compounded once a year. For one payment it equals `annualisedReturn`, so a product with no coupon keeps its figure. It is the same calculation as a bond's yield; one search found no note that states one over its coupons, so this is the reference's reading.
- **Interface.** With a coupon, an Annualised return step after Total return, the figure in the outcome sentence, and a read-only Payments table under the calculation, scrolling inside its own area.
- **Book.** Chapter 20 has a section on it; chapters 4 and 19 point to it; chapters 20 and 21 no longer say it is not given.
- **Not done:** issue price, fees or a later purchase; a timeline of the reviews.

## 47. Measure upside participation from the digital return

A digital return, then a leveraged share of the rise beyond the level where that return has been earned. The proposal, four public sources and the decisions are in [docs/participation-above-digital.md](docs/participation-above-digital.md).

- **`measuredFrom` on upside participation:** `'digital-return'`, or absent for the initial level. It holds no number. The threshold is derived as 100% plus the digital return, as it is in all four notes, and needs a digital return. A level of its own was rejected: the digital return is a greater-of floor, so a level from a filing would pay the wrong amount, and one that paid the right amount appears nowhere in the note.
- **The payment.** Above the threshold, digital return + rate × (return − digital return); at or below it, nothing of its own, and the floor applies. Each filing's table is a test.
- **Interface.** A Measured from row under upside participation, shown with a digital return. The calculation, the payment rule, the summary, the outcome, the chart's label and rate handle, and the path all follow it.
- **Names.** Not a Leveraged market-linked step up note, which pays the greater of the two. No generic name of its own.
- **Samples.** Worst-of digital note with leverage above the digital return (JPMorgan, 2025), and Worst-of fund digital note with leverage above the digital return (BofA on two funds, 2026), whose formulas are images but whose conditions, cover wording and table agree.
- **Book.** A section in chapter 12 with a chart; chapters 8 and 18.
- **Not done:** a threshold at another level, a flat range with no digital return, a second rate above a level, and a strike below the initial level.

## 48. Show the reverse convertible names only on delivery

Changing a delivering sample to cash used to leave the chip in place. Both names now need delivery. This reverses section 44, and is narrower than SSPA, FINRA and an RBC note on an index that pays only cash, as [docs/call-and-coupon-names.md](docs/call-and-coupon-names.md) records.

- **Consequences.** A note on an index never shows either name. The two fixed coupon autocallable samples, settled in cash, lose the chip and stay Yield Enhancement.
- **Book.** Chapters 1 and 22 say the reference is narrower than the definitions.

## 49. Add the adjustment factor and a delta one sample

A number the final level is multiplied by before the maturity payoff reads it, on any redemption, and a sample with 100% participation both ways. The meaning, the filings and the assumptions are in [docs/adjustment-factor.md](docs/adjustment-factor.md).

- **Model.** `adjustmentFactor` on each redemption, 1 when absent. A bullet redemption becomes `{ kind: 'bullet' }`, so it can hold the term. Rejected beside a buffer, a barrier, a digital return, barrier absolute return or delivery.
- **Interface.** An Adjustment factor row under Redemption, on every product. The calculation, the payment rule, the summary, the outcome and the path state it when it is not 100%, and the chart's cap and rate handles follow it.
- **Sample.** A delta one note on Morgan Stanley No. 1,411, starting at a factor of 100%. That filing's table, at its 99.35%, is a test.
- **Name.** A Delta One chip beside Tracker, on the same rule.

## 50. Add the amortizing note

A note that repays its principal in level instalments, each the fixed coupon on what is outstanding plus a repayment of principal. The sources, the model and the decisions are in [docs/amortization.md](docs/amortization.md).

- **Model.** An `amortization` mechanism under early redemption, with a schedule and the method `'level-payment'`. It is the only mechanism of its redemption, needs a fixed coupon on the same schedule, has no payoff feature, and is for notes only.
- **The payment.** Principal × i ÷ (1 − (1 + i)^−n) on each review, unrounded. The Barclays pricing supplement's first and last rows are a test.
- **Interface.** An Amortizing checkbox under early redemption, which unticks the calls and adds a fixed coupon. No payoff chart; the payments table shows what was outstanding before each review. The summary, the payment rule, the calculation and the outcome describe the instalments, and name no underlier.
- **Names.** Amortizing note, by market usage from both titles read. No category.
- **Book.** A section in chapter 19, and a sentence in chapter 20.
- **Sample.** Level-pay amortizing note: the Barclays note's last 120 payments, from the 10,068.58 outstanding after the 60th, since its 180-month term is beyond the limit of 120.
- **Not done:** amortization beside a call, since no document read states what a call pays after some instalments, and instalments that are not level. A short first period belongs with broken periods on the schedule, and an equity payoff after amortization has nothing left to apply to; both are closed.

## 51. Split the coupon into when it is paid and its rate

Two independent terms describe a coupon: when it is paid (non-contingent or contingent) and its rate (fixed or floating). The old Coupon choice of None, Fixed and Contingent mixed them, since a contingent coupon also has a fixed rate. Nothing on the product changes, so the structure JSON and the schema do not.

- **Interface.** The Coupon row offers None or Paid on reviews. Under it, Reviews; Paid when, Non-contingent or Contingent, with the coupon barrier and memory nested under Contingent; and Rate, a type beside the rate a year. The tips say a non-contingent coupon is also called unconditional, and that with a fixed rate notes call it a fixed coupon.
- **Wording.** Non-contingent, the usual term in filings and the plain opposite of contingent. Not guaranteed: a coupon depends on the issuer paying, and stops at a call.
- **Floating.** First listed as Floating (unavailable), as Puttable is; built in section 52. Its tip says a floating rate is reset each period from a reference rate, such as SOFR, plus or minus a spread; older notes used LIBOR, which has been discontinued. Proposed on 26 November 2026 in [docs/floating-coupon.md](docs/floating-coupon.md), from three public SOFR notes, one of them a worst-of callable note with a table of coupons; its five decisions were agreed on 27 November 2026, and it is not built yet. It would need a rate underlier beside the equity one, the spread and any floor or cap, a rate for each period as a scenario input, and a decision on when the rate is set and on the day count.
- **Book.** A section in chapter 20 on the two terms.

## 52. Add the floating coupon

A coupon whose rate is reset on each review from a reference rate, plus a spread, at least a floor and at most any cap. The proposal, its three public SOFR notes and the decisions are in [docs/floating-coupon.md](docs/floating-coupon.md).

- **Model.** The coupon's `rate` is a `CouponRate`: a number, `FixedRate`, or a `FloatingRate` with `reference` (a name), `spread`, `floor` (zero or above, required) and an optional `cap` at or above it. The schema names both variants. Limits of this reference: a spread from −10% to 10% a year, a floor and a cap from 0% to 20%.
- **Scope.** A floating rate only on a non-contingent coupon, and not with amortization, whose level instalments need a fixed rate. The reverse convertible names need a fixed rate.
- **Scenario.** A reference rate a year for each coupon review, from −5% to 20%: those before the last go to `redemptionOutcome`, the last with the final level as `lastReferenceRate`. A rate after a call is not read. Compounding and observation are calculation conventions the scenario has applied.
- **Interface.** Rate offers Fixed and Floating; Floating shows Reference rate, Spread, Floor and Cap (None or At most). Contingent and Floating each say why the other is unavailable. The review table appears for a floating coupon even where no level is read, with a Reference rate column on each coupon review, starting at 4%, and a Same rate for every review action. The calculation shows each review's rate, raised to the floor or lowered to the cap; the chart and its labels add the last coupon at the last review's rate.
- **Sample.** Worst-of callable floating coupon note, from the preliminary Citi note. Its coupon table is a test, checked against the filing's text.
- **Book.** A floating rate section and a worked example in chapter 20; notes in chapters 18 and 21.
- **Not done:** a floating rate on a contingent coupon (built later, section 63), a fixed rate for an initial period then a floating one (Morgan Stanley No. 6,751; built later, section 72), a broken first period, and a coupon without a floor. The day count, such as Actual/360, is an issuance concern, not part of the product model (decided 12 December 2026). The chart of the coupon rate against the reference rate is section 53.

## 53. Draw the coupon rate of a floating coupon

A chart of a floating coupon's rate against its reference rate, under the payoff chart, which cannot show it: its horizontal axis is the underlier's final level. Agreed on 27 November 2026; it is a view of the floating coupon of section 52, so it has no document of its own.

- **The line.** Flat at the floor up to floor − spread, rising one for one, and flat at any cap from cap − spread, with the floor and cap labelled. A dashed line is the reference rate plus the spread with no bounds.
- **The scenario.** A dot for each review the scenario reads, at its reference rate from the review table; reviews after a call have none.
- **Axes.** The reference rate from −5% to at least 10%, wider for a corner or a scenario rate; the coupon rate from 0% to a point above the highest drawn. The geometry is in `src/chart/coupon-rate.ts`, with tests.
- **Read-only.** No handles: the terms are edited in the outline. The chart has a text description for screen readers.
- **Book.** A chart in chapter 20, synthetic, with a 7% cap added to the Citi terms so both corners show. `scripts/book-charts.ts` draws it, through a new `selector` for a chart other than the payoff chart.
- **Not done:** handles to drag the spread, the floor or the cap, and a coupon axis below zero to show what the floor removes.

## 54. Add the holder put

The holder's right to end a product early, on a review the holder chooses, paying the payment at maturity read at that review's level. The proposal, its sources and the six agreed decisions are in [docs/holder-put.md](docs/holder-put.md).

- **Model.** A third mechanism of an early redemption, `holder-put`, with a `schedule` and an optional `firstReviewMonth`, and no payment term. The schema shows it with an example.
- **Scope.** A tracker only: upside and downside participation at 100% each and no other payoff feature. Not with a worst-of or best-of basket, an averaged final level, delivery or amortization. Allowed with a weighted basket, lookback, an adjustment factor, a coupon, an autocall and an issuer call.
- **Scenario.** The holder's choice and, on a review no autocall or coupon reads, the level on it; on one the review table lists, that row's level. `redemptionOutcome` takes them in one options argument with the issuer's choice and the reference rates. The level is read for the payment only, never as a condition.
- **Order.** On one date the issuer's call, then the holder's put, then the autocall.
- **Interface.** Puttable under Early redemption, with Reviews and First review, disabled with its reason on a payoff that is not a tracker. The holder's choice and the put level in the scenario; Put in the review table's test column where the date is a row. The calculation works the put out at its level; the chart's aside says the put pays the payment at maturity worked out early at that level, and what the line adds there when the last review pays a coupon or a call.
- **Sample.** Tracker with a holder put, from the five-year Citigroup note on an equity strategy index, with monthly puts and its factor starting at 100%. Its ⓘ links to the public LuxSE page, not to the repository's copy of the PDF. Tests check the worked examples and the filing's formula at its own strike level.
- **Book.** A holder put section in chapter 19, covering what is not modelled: a stated put price, conditions of exercise, fees, a put on any business day, leverage, and the issuer's level-tested rights. The JSON in chapter 18 and the feature map.
- **Not done:** a stated put price, an issuer call at current value, leverage, a put on any business day, and an open-ended term.

## 55. Review an autocall on stated months

An autocall whose call dates are listed one by one, such as a single call a year into a three-year term, which a frequency cannot give. The proposal, its sources and the five agreed decisions are in [docs/autocall-observation-schedule.md](docs/autocall-observation-schedule.md).

- **Model.** An autocall's `schedule` is `{ "frequency" }`, as before, or `{ "months": [...] }`: the call's reviews, whole months from 1, rising, each once, before the end of the term. The end of the term is always the final review after them, and `callOnFinalReview` keeps its meaning. Stated months take no `firstReviewMonth`. The schema shows the two forms as named variants with an example.
- **Trigger step.** Added once per review, in percentage points, whatever the months between reviews, and a final review that calls is the last in the sequence. The JSDoc, the schema and chapter 19 say so.
- **Scope.** The autocall only. The issuer call, the holder put, the coupon and amortization keep the recurring form.
- **Interface.** On stated months under the autocall's Reviews, with a Months row in place of First review. The sentence and the rule name the months; each calculation step names its month. The coupon's "Same as the calls" is hidden when the calls have no frequency to copy.
- **Sample.** Autocallable barrier note with leveraged upside and a single call, from the GS Finance note on the Nasdaq-100 due 2029. Tests check its return table and its four worked examples.
- **Book.** A section on calls on stated months in chapter 19, the trigger step in percentage points, the JSON in chapter 18.
- **Not done:** stated months for the issuer call or the holder put, a bounded recurring schedule, and calendar dates.

## 56. Add a sample with a coupon barrier below the buffer

A contingent coupon whose barrier is below the downside level, so that a final level between the two pays the last coupon beside a loss. Every earlier coupon sample put the coupon barrier at or above the downside level. The model already holds it, so this adds no term.

- **Sample.** Autocallable contingent coupon note with a coupon barrier below the buffer, from the Citigroup note on a futures volatility-targeted index due 2031: 60 monthly coupons of 1.1667% at 70% with memory, a call at 100% in months 6 to 59, and a 15% buffer at a rate of 1. Tests check the filing's Examples 3 to 6 and the 60 coupons paid on a path between 70% and 85%.
- **Book.** A section in chapter 20 with a table of payments at maturity across both levels, what the band means for the path, and a chart drawn from the app.
- **Not done:** the index's volatility target and decrement, which bear on value and not on the terms, and the issuer's early redemption after a material modification event.

## 57. Start over

A Start over button, an icon (↺) at the right of the Structure heading, takes the builder back to square one, the starting note a fresh visit shows, whether the reader built the model or began from a sample. Reloading the page already did this, since nothing is saved between visits, but few readers would think of it.

- **A new builder, not a list of reset values.** `src/start-over.ts` holds a count that keys the shell's `KeepAlive`. Raising it unmounts the kept builder and mounts a new one, so the result is a fresh load by construction, including features switched off with values changed and the scenario, and stays so as the builder gains state. Keying the builder inside `KeepAlive` with `max` 1 was tried and left each old builder deactivated in memory rather than unmounted.
- **The address first.** A sample named in the address is removed before the new builder mounts, or it would open the sample again.
- **Asks only when there is something to lose, without moving the page.** When the terms differ from the starting note, the icon opens a popover under it, "Discard this model and go back to the starting note?" with Cancel and Start over, and focus moves to Cancel. It overlays the outline, so nothing on the page shifts; an earlier version that replaced the button with the question in the header made the outline jump and was dropped. Escape, Cancel, a click outside or the icon again closes it. When only the scenario differs, it starts over at once.
- **Disabled at square one.** While the terms and the scenario are as a fresh visit has them, after a reload or a Start over, the button is marked `aria-disabled`, greyed, without a hover, and does nothing. Not the `disabled` attribute, which stops mouse events in some browsers and with them its tooltip, "Start over: this is already the starting note". A link to a sample, or any change to the terms or the scenario, enables it.
- **An icon, like Copy JSON.** Its name is in `aria-label` and `title`. A tooltip does not show on a phone, but there the popover itself says what the button does before anything is lost; only an unchanged model starts over without asking.
- **Checked in a browser** (no component tests exist): the page after Start over has the same text as a fresh load, from a sample and after a visit to the book; opening and closing the popover leaves every element where it was; each way of closing it keeps the model; it fits at phone width; terms still survive a visit to the book; and repeated resets leave one builder listening on the document.

## 58. Name the coupon barrier

A Coupon barrier note chip beside Contingent coupon note, under the same rule, since in the model a coupon is contingent exactly when it has a barrier. The source is RBC's Auto-Callable Contingent Coupon Barrier Notes (CUSIP 78012KWE3, 2016), where "Barrier" is always the coupon's and the level on principal is the Trigger Level. Only that part of the title is shown: still no combined name.

- **Names.** Vocabulary `Issuer title`; the reason states the coupon barrier as a percentage of the initial level, and the chip highlights the coupon. Rules and source in [docs/call-and-coupon-names.md](docs/call-and-coupon-names.md) and [docs/marketing-names.md](docs/marketing-names.md).
- **Book.** A sentence in chapter 1's paragraph on marketing names.
- **Not done:** the RBC note as a sample; the document read is preliminary, with a range for the coupon rate.

## 59. Add the range accrual coupon

A coupon that accrues for each day a reference is within a range: each review pays the full coupon times the share of its period's days in range. The source, the model and the five agreed decisions are in [docs/range-accrual.md](docs/range-accrual.md), from JPMorgan's Callable Range Accrual Notes linked to the 10-Year CMT Rate due 2046.

- **Model.** The coupon gets an optional `accrual`, a `RangeAccrual` with `reference` (a name) `upperBound` (a rate a year, from −5% to 20%, read at or below) and an optional `lowerBound` (the same limits, read at or above, below the upper bound). The schema shows both with examples.
- **Scope.** A fixed rate only, no barrier and so no memory, and not with amortization. An upper bound always, a lower bound optionally: all three notes read have an upper bound, and two a lower one.
- **Scenario.** A share of days in range from 0 to 1 for each coupon review: those before the last go to `redemptionOutcome` as `accrualShares`, the last with the final level as `lastAccrualShare`. A share after a call is not read. Day counting, the business-day rule, the carry over non-business days and the freeze before each payment, is an issuance concern, not part of the product model; the scenario's share is its result. So, for now, is rounding the period's rate or coupon: amounts are unrounded.
- **Interface.** The coupon's Paid when row is renamed Type, since a range accrual decides how much a review pays, not whether it pays. It offers Range accrual beside Non-contingent and Contingent, with Reference, Range (At or below a level, or Between two levels), Lower bound for Between and Upper bound under it; Floating and Range accrual each say why the other is unavailable. The review table appears for a range accrual even where no level is read, with a Days in range column starting at 100% and a Same share for every review action. The calculation works each review out with its share; the chart adds the last coupon at the last share.
- **Names.** A Range accrual note chip, an issuer title from all three notes read, its reason stating the reference and its bounds. A range accrual note whose payoff only repays principal reads no underlier, so it gets no Swiss category; the reverse convertible names need a fixed coupon without a range accrual.
- **Samples.** In a Range accrual notes group: Callable range accrual note, from the JPMorgan note, over ten years in place of twenty and accruing from the first quarter; Callable range accrual note from year three, from BofA's 10-Year CMT note due 2036; Range accrual note on an overnight rate, from Scotiabank's CORRA deposit notes due 2027. The last two have a lower bound as well, at 0.00% and 2.00%. Tests check each document's examples.
- **Book.** A range accrual section and a worked example in chapter 18; the JSON in chapter 22 and a sentence in chapter 23.
- **Lower bound.** Added on 5 December 2026 after the BofA and Scotiabank notes, both inclusive at both ends, at the user's request.
- **Not done, until a source:** an initial fixed period before the accrual, the next step on coupons that switch from one kind to another, beside fixed-to-floating; a lower bound without an upper one; a bound read strictly; a range accrual on an equity index or at a floating rate; a dual range accrual; a rate or range that steps; a call premium or put; terms beyond 120 months. Each waits for a public document the reference can model, as listed in [docs/range-accrual.md](docs/range-accrual.md) under Pending until a source.
- **Review.** A Codex review found that the shared `accrualShareOn` accepted shares outside 0 to 1, so `couponPerReview` and `paymentAtEnd` paid −10 or 40 on a coupon of 20; it now refuses them, as `redemptionOutcome` did, with boundary tests.

## 60. Add the tiered range return and a rate underlier

A payoff of fixed returns in nested ranges of the final level, sold as a wedding cake: the narrowest range that holds the level pays its return, each wider range pays less, and principal alone is repaid outside them all. The sources, the plan and its decisions are in [docs/wedding-cake.md](docs/wedding-cake.md), modelled on Lehman's 2007 "Wedding Cake" Range Note on 6-month USD LIBOR.

- **Payoff.** `payoff.tieredRange`, a `TieredRange` of `RangeTier`s (`lowerBound`, `upperBound`, `amount`), narrowest first, each inside the next and wider and paying less, edges included, read on the final level only. A payoff of its own, on a note redeemed at maturity in cash, with no coupon and no adjustment factor other than 100%. No limit on the number of ranges; each amount above 0.
- **Any underlier.** On a single underlier or a basket the bounds are fractions of the initial level, above 0 and at most 2, and the level is the final level ÷ the initial level, averaged where the determination averages; a worst-of or best-of basket reads its worst or best performer, an assumption.
- **A rate underlier.** A third `Underlier` variant, `{ kind: 'rate', name, final: { kind: 'final-date' } }`, with no initial level or determination; the scenario states `finalRate`, from −5% to 20% a year, and the bounds are rates with the same limits. Only a tiered range return reads it.
- **Schema.** A third condition gives the bound limits by the underlier's kind; two examples, on a rate and on an index; boundary cases for both sets of limits.
- **Interface.** A Tiered range return feature with a row per range and ＋ Add range; Rate as an underlier choice once it is selected, with a name and a final-rate scenario input; a step chart of the payment against the rate. The Wedding cake note name chip.
- **Sample.** Wedding cake note, in its own group, on a synthetic rate over 12 months, with the filing's third range read from its stated barriers; the filing's examples are tests.
- **Book.** A Fixed returns in nested ranges section in chapter 14, with a chart on an index and one on a rate; a section on a rate in chapter 5 and a sentence in chapter 6; three schema conditions in chapter 22.

## 61. Allow a coupon and early redemption beside a tiered range return

Two issuer base prospectuses, Natixis's 2019 EMTN programme and Mediobanca's 2025 update, define a wedding cake as a redemption and as a coupon; Natixis gives every note a redemption formula and a coupon formula chosen separately. See [docs/wedding-cake.md](docs/wedding-cake.md), sources 4 and 5.

- **Coupon.** A tiered range return takes any coupon: fixed, contingent, floating or range accrual. On a rate a contingent coupon is refused, since its barrier is a share of an initial level.
- **Early redemption.** An autocall or an issuer call, as an assumption: a called note pays its call amount and the ranges are not read. On a rate an autocall is refused. Amortization is refused, and a holder put still needs a tracker.
- **Interface.** The coupon and early redemption are no longer blocked by a tiered range return; Autocallable is labelled "not with a rate underlier", Amortizing "not with a tiered range return", and Rate "not with an autocall" or "not with a contingent coupon". Early redemption on a rate starts with the issuer call. The summary on a rate states the call and the coupon.
- **Schema.** An example on a rate with an issuer call and a fixed coupon; the validator-only rules updated.
- **Book.** Chapter 14 and chapter 5 say what can sit beside the ranges.
- **Not modelled.** A wedding cake coupon, the nested ranges setting each period's coupon: no issued note with one was found.

## 62. Add an autocallable dual directional barrier sample

A Barclays note puts the dual directional trigger payoff behind a single autocall: called at or above the initial level on its one call date, about 12 months in, it pays 126.50%; not called, it pays 150% of a rise, a fall at or above a 70% trigger as a gain, and the whole fall below it. It composes features the reference already has, so nothing in the model, schema or validator changes. See [docs/absolute-return.md](docs/absolute-return.md) and [docs/sample-products.md](docs/sample-products.md).

- **Sample.** Autocallable dual directional barrier note, in the Autocallable notes group: 24 months, a call reviewed on stated month 12 at a 100% trigger paying 26.50%, the final review not a call, 150% upside participation with no cap, and a 70% downside barrier on the final date with 100% absolute return. The stock stands as a synthetic index. Tests check the call, a call ignoring later levels, the filing's examples (a 5% fall pays 1,050, a 55% fall 450), the trigger edge (70 pays 1,300, 69.99 pays 699.90) and a rise (130 pays 1,450).
- **Source limits.** The filing was read through a summarising fetch tool. The cover and the terms were read in full; most of its worked examples, in diagrams, were not.
- **Names.** The sample gets the descriptive Leveraged participation note and Autocallable note, as the single-call GS sample does. The issuer titles, Dual directional trigger PLUS among them, stay with notes redeemed at maturity only, as their filings are; an issuer title for the autocallable form is not added.
- **Book.** The sample is listed in chapters 13 and 17.
- **Not added.** A separate sample for an autocall with leveraged upside and a barrier without absolute return: the single-call GS sample already has that shape.

## 63. Allow a floating rate on a contingent coupon

Proposed, agreed and built on 10 December 2026. The underlier decides whether a review pays, and a reference rate decides how much it pays. The source is Barclays Phoenix AutoCallable Notes on the lesser of two ETFs (preliminary pricing supplement dated 16 July 2014), with a 65% coupon barrier and a coupon of 0.50 × (10-year CMS + 2.75%) on each semiannual date. The rules, the sample, the tests and the five agreed decisions are in [docs/floating-coupon.md](docs/floating-coupon.md), under A floating rate on a contingent coupon.

- **Model.** No new field. The validator no longer refuses a floating rate beside a coupon barrier. It refuses memory with a floating rate instead: "Memory is available only at a fixed rate in this reference: what a missed floating coupon pays later is not defined." The calculation already read both terms: a review's level against the barrier decides whether it pays, and its reference rate sets the amount. Without memory, no review pays at another review's rate.
- **Schema.** The `FloatingRate` and `memory` descriptions changed, and the schema was regenerated. There is an example of an autocall with a contingent floating coupon, and the validator-only rule now reads "A floating rate has no memory".
- **Interface.** Contingent and Floating can be chosen together. With Floating, "With memory" says "not with a floating rate", and Floating says "not with memory" while memory is chosen. Choosing Floating drops memory. The review table shows the level and the reference rate side by side. The payment rule tests the barrier before stating the rate and says that a missed coupon is not paid later. The explanation counts the reviews that met the barrier, each paid at its own rate, and counts the floor or the cap only on reviews that paid. The ⓘ for the reference rate also names a swap rate fixed at the start of each period.
- **Sample.** Worst-of autocallable floating contingent coupon note, in the Autocallable notes group, from the Barclays note: 60 months, two synthetic funds, a semiannual coupon at 65% floating at a synthetic 10-year swap rate plus 2.75% with a 0% floor, an autocall at 100% from month 12, and a 65% downside barrier. Its seven examples are tests, including a date exactly at the coupon barrier.
- **Book.** Chapter 18 has a section on a floating rate on a contingent coupon, with the Barclays note's third example, and its not-modelled list now names memory on a floating coupon. Chapter 23 says a floating coupon can be contingent. The sample is listed in chapters 17 and 18.
- **Not done:** memory on a floating coupon, which needs a source; a coupon without a floor (open question 3); a Phoenix name.

## 64. Observe a digital barrier on every close

Proposed, answered and built on 12 December 2026. A digital return paid only if no close from pricing to the final date falls below its barrier, and the downside barrier observed on every close on a worst-of basket, from JPMorgan Digital Barrier Notes on the least performing of three indices (final pricing supplement, 16 April 2025): a 16.25% digital return with a 70% barrier and a 60% trigger, both on every close. The rules, the filing's table as worked examples, the schema change and six decisions for the owner are in [docs/digital-return.md](docs/digital-return.md), under Proposal: a digital barrier observed on every close.

- **Model.** `DigitalBarrier.observation` takes `"daily-close"` beside `"final"`. No new field: both barriers read the lowest close.
- **Baskets.** A downside or digital barrier observed daily is allowed on a worst-of basket, whose lowest close is the lowest of each index's own, and on a weighted basket, which reads its lowest weighted close, as JPMorgan's capped daily observation knock-out notes on 12 stocks (2011) do. Best-of baskets, lookback, the upside barrier and barrier absolute return stay as they were.
- **Not with participation above the digital return.** A daily digital barrier is refused beside upside participation measured from the digital return, which would pay the digital return a breach forfeited once the underlier recovers above the threshold.
- **Samples.** Worst-of daily digital barrier note (2025 note) and Capped basket note with a daily barrier (2011 note); both tables are tests.
- **Book.** Chapters 12, 14 and 16.
- **Open:** the owner's review of the chart, and participation above the digital return after a breach, refused until a source shows what a breach leaves.

## 65. Add a certificate wrapper

Asked for and built on 14 December 2026. Certificate becomes a selectable, serializable wrapper whose terms pay exactly as a note's, so the wrapper names the instrument form and the terms decide the payment. This answers open question 1 in [docs/certificate.md](docs/certificate.md) and supersedes the proposal in section 39. The public reference for the form is Citigroup's Worst of Fixed Coupon Autocall Certificates (pricing supplement, February 2024): certificates of USD 10,000 with "Automatic Exercise applies".

- **Model.** `Wrapper` is `"note" | "certificate" | "deposit"`. No rule reads a certificate apart from those that set a deposit apart, so every combination a note allows a certificate allows, and a minimum return is refused on both. Saved notes and deposits read as before.
- **Schema.** The `Wrapper` description and enum changed and the schema was regenerated, with a certificate example. The boundary table checks a certificate with a minimum return.
- **Interface.** Certificate is available in the Wrapper dropdown, and unavailable with a minimum return, as Note is. Copy that names the wrapper says "certificate". Names and the Swiss category treat a certificate as a note.
- **Sample.** Worst-of autocall certificate, in a Certificates group, with synthetic terms chosen independently of the Citigroup certificates: EUR 1,000, 24 months, worst of two synthetic stocks, a fixed coupon of 9.6% a year paid monthly, an autocall at 100% quarterly from month 6 to month 21, and a 60% downside barrier on the final date, in cash. The acceptance cases are tests.
- **Book.** Chapter 2 has a Certificate section with the worked example; chapter 1 names the certificate among the wrappers.
- **Not done:** daily observation on this example, per-share autocall memory, coupon proration, delivery on this example, business-day calendars and programme terms.

## 66. Add a worst-of contingent coupon sample with a barrier and quarterly calls

A Marex note on the worst of two funds and an index (final pricing supplement dated 15 October 2026) reviews its coupon every month and its autocall only every third month. The model already holds both schedules and a basket of mixed asset kinds, so this adds no term.

- **Sample.** Worst-of autocallable contingent coupon note with memory and a barrier: 36 months, 11.70% a year paid monthly at 80% with memory, a call at 100% quarterly in months 3 to 33, and a 60% downside barrier on the final date. Tests check the filing's table of 14 payments at maturity, the first call in month 3 and the memory payment.
- **Book.** The sample is listed in chapter 18.

## 67. Add a cliquet

A third way to measure the final end, agreed and built on 25 December 2026 from two filings, Credit Suisse's Buffered Cliquet notes (2008) and Barclays' capped quarterly performance notes (2011). Each period's return is measured from the level at the end of the period before, counts up to a periodic cap, and the counted returns are summed. The model, decisions and examples are in [docs/cliquet.md](docs/cliquet.md).

- **Model.** `cliquet` is a kind of `FinalDetermination`, with `resets` (a schedule) and `periodicCap`. Final-date and averaging become `LevelDetermination`, which is all a basket can state. From 2 to 24 periods, a limit of this reference.
- **Payment.** The payoff reads a calculated final level, which can be negative; the payment floor applies after the buffer and participation.
- **Allowed with:** a note or certificate, a single underlier with a given initial level, bullet redemption in cash, participation both ways, a buffer, principal protection and a fixed coupon. Everything else is refused, since no source read shows how it would work.
- **Interface.** Resets and the periodic cap under Final level, a table of each period's level, return and counted return, and a chart measured by the cliquet return.
- **Sample.** Principal-protected cliquet note, from the Barclays notes. The four examples in each filing are tests.
- **Book.** Chapter 6 has a cliquet section with a worked example and a chart.
- **Not done:** the 9% the Credit Suisse note pays at maturity whatever the underlier does (since added, section 68), a periodic floor, a cap or floor on the sum, and returns that compound.

## 68. Add a fixed payment

An amount paid once, at maturity, whatever the underlier does, agreed and built on 25 December 2026 from two Credit Suisse filings, the Buffered Cliquets (2008) and the Buffered Securities due May 2023. The model, decisions and wording are in [docs/fixed-payment.md](docs/fixed-payment.md).

- **Model.** `payoff.fixedPayment`, a fraction of principal above 0, added after the floor of zero. The floor and the payment before it leave it out.
- **Allowed with:** a note or certificate, bullet redemption in cash, participation, which it needs, a buffer and a cliquet. Everything else is refused.
- **Interface.** A payoff feature with an input and no chart handle. The calculation and the path show the payment before it, then add it.
- **Names.** No issuer title. With downside participation alone the category is Yield Enhancement.
- **Book.** Chapter 7 has a section with a worked example and a chart.
- **Samples.** Buffered note with a fixed payment and Buffered cliquet note with a fixed payment, one from each filing. The owner compared their terms with the filings. The 2008 filing's four scenarios and the 2022 filing's payments, at the fixed payment its terms state, are tests. A third, Return note with a fixed payment, is from the JPMorgan Return Notes due May 2011, with their net amount of 0.036%; every row of their table is a test.

## 69. Add a worst-of autocallable accelerated barrier sample

A JPMorgan note on the least performing of three stocks (preliminary pricing supplement, December 2026) has one call a year into three years, at 95% of the initial level, and a 200% share of a rise at maturity. The model already holds every part, so this adds no term.

- **Sample.** Worst-of autocallable accelerated barrier note: 36 months, a call in month 12 at 95% paying 61.5%, the least the filing states, 200% upside and a 50% downside barrier on the final date. Tests check the filing's table of payments at maturity and its call example.
- **Names.** Accelerated note is shown wherever Leveraged participation note is, on any note with a rise shared at more than 100%. The issuer title Accelerated barrier note stays with notes redeemed at maturity only ([docs/marketing-names.md](docs/marketing-names.md)).
- **Book.** The sample is listed in chapter 17, and chapter 1 names the accelerated note.

## 70. Add the Fixed coupon note name

A note with a contingent coupon has a name for it; one with a fixed coupon, settled in cash, showed only its call. The gap was found in an assessment of Barclays' Autocallable Fixed Coupon Notes (pricing supplement, December 2025), whose structure the model already holds.

- **Name.** Fixed coupon note, as market usage, on a note with a fixed coupon, downside participation, no upside participation and no protection, for any redemption and settlement. It is its own name beside Autocallable note: still no combined name. This changes section 40's rule that a fixed coupon has no name of its own ([docs/call-and-coupon-names.md](docs/call-and-coupon-names.md)).
- **Not added.** A sample, since the Autocallable worst-of barrier reverse convertible differs only in its numbers; and the issuer's choice of cash or shares, which stays out by decision 2 in [docs/settlement.md](docs/settlement.md).
- **Book.** Chapter 18 states the name and what it does not mean.

## 71. Add a rank-weighted basket

Agreed and built on 29 December 2026. A JPMorgan return note of December 2026 weights three indices by their final rank: 86% on the best, 14% on the second and 0% on the worst. No basket rule could express it. Barclays and Morgan Stanley use the same rule with other weights. The sources, the design and the decisions are in [docs/rank-weighted.md](docs/rank-weighted.md).

- **Model.** `rank-weighted` is a fourth kind of `basketReturn`, with a `weights` list, best rank first, one for each asset. The assets have no weights.
- **Final date only.** Not with averaging, an autocall, a contingent coupon, a daily barrier, a holder put or delivery. No note read ranks its assets on any other date.
- **Numerical stability.** Weights are accepted within 0.000000001 of 100%, so a total slightly above it put a basket whose every asset fell to zero just below zero, and the payment threw. The weighted basket had this flaw too. Both now stop at a return of −100%.
- **Names.** Tracker and Delta One are shown on a one for one note as on any basket. A change to the names is left to a separate review.
- **Verification.** The 26 payments set by an independent reading of the filing before the design are tests, from the final levels of the three indices to the payment. So are the three examples in each of the Barclays and Morgan Stanley filings.
- **Sample.** Rank-weighted basket return note. It opens with its indices at +5%, +10% and +15%, the filing's first example, rather than all at +10%.
- **Book.** Chapter 5 gains a section; chapters 6, 12, 14, 16, 17, 18 and 23 state its limits.

## 72. Add a fixed rate before a floating one

Agreed and built on 30 December 2026. A JPMorgan note due 2029 pays 4.10% a year for its first year, then compounded SOFR + 0.75%, at least 0%. A Morgan Stanley note has the same switch. A coupon had one rate for the whole term. The sources, the design and the six decisions are in [docs/floating-coupon.md](docs/floating-coupon.md), under A fixed rate for an initial period.

- **Model.** `initialFixedPeriod` on the coupon: a rate a year and a number of months from the start of the term. A review in or before that month pays the fixed rate, and later reviews float. The floor and the cap do not apply to it.
- **Where it is allowed.** Before a floating rate, on a non-contingent coupon. It is a whole number of coupon periods and shorter than the term, so the last coupon always floats.
- **Scenario.** A reference rate for each floating review only.
- **Correction.** The payoff chart's description called the last coupon of a floating or a range accrual coupon fixed. It now names the kind.
- **Verification.** Nine payment paths set by an independent reading of the JPMorgan filing before the design are tests, with its table of 17 rates, its two examples and the Morgan Stanley terms.
- **Sample.** Callable fixed to floating rate note, with 100% principal protection stated.
- **Book.** Chapter 18 gains a section and a worked example; chapters 22 and 23 follow.
- **Not done:** a fixed period before a range accrual, or on a contingent coupon; a coupon that steps between fixed rates.

## 73. Make the underlier required only when a term reads it

Agreed and built on 31 December 2026. Five of the 55 samples read no underlier: the fixed to floating rate note, the three range accrual notes and the amortizing note. Each had to state a synthetic index that changed no payment, and the words and the inputs described it. The rules, the alternatives, the seven filings read and the six decisions are in [docs/no-underlier.md](docs/no-underlier.md).

- **Model.** `underlier` is optional. `underlierReaders` lists the terms that read one, and a product with any of them and no underlier has one issue that names them. An underlier that nothing reads stays valid, as on the starting note.
- **Payments.** With none, the end of the term pays principal, or principal and a deposit's minimum return, plus the last coupon. A scenario states only what a coupon reads, and any level is refused.
- **Interface.** Underlier gains None, unavailable while a term reads one, with the reason. The panel then has no levels and no payoff chart. A floating coupon keeps its coupon rate chart.
- **Names.** No Swiss category without an underlier. The fixed to floating sample dropped its 100% principal protection, which had been there only for the category.
- **Schema.** A fourth rule is written into it as a condition, and a callable fixed-rate deposit is a new example.
- **Scope.** Plain fixed-rate and floating-rate notes and deposits can now be stated. This reverses section 21, and the book calls them ordinary debt.
- **Verification.** For the 55 samples and 45 schema examples as they were before the change, every issue, payment, sentence, step, name and category is identical before and after, in eight scenarios each. This was a one-time comparison and is not a test in the repository. The tests hold the five samples with and without an index to the same payments, and check the words that say an underlier is not read.
- **Book.** Chapter 5 gains a section; chapters 1, 2, 18, 22 and 23 follow.
- **Not done:** an issuer call on stated months, which one of the filings needs. Built in section 74.

## 74. Review an issuer call on stated months

Agreed and built on 31 December 2026. JPMorgan's callable fixed rate notes due 2030 can be called on one date only, two years into four. An issuer call repeated at its frequency to the end of the term, which added a call the note does not have. The model, the alternatives and the five decisions are in [docs/issuer-call-stated-months.md](docs/issuer-call-stated-months.md).

- **Model.** An issuer call's `schedule` takes the autocall's two forms, a frequency or `{ "months": [...] }`, with the same rules. The end of the term is never a call. A holder put stays on a frequency.
- **Interface.** On stated months under the issuer call's Reviews, with a Months row in place of First review, kept apart from the autocall's. The coupon's "Same as the calls" copies a call that has a frequency, and is hidden when none has.
- **Words.** The sentence, the rule and the first step name the months. The issuer's and the holder's reviews are counted without the end of the term, as an autocall's are: "review 1 of 10" where it read "of 11".
- **Accrued interest.** A call between the dates of a non-contingent coupon still pays principal and any call amount only. The calculation and the book now say that interest accrued to that date is not added.
- **Sample.** Callable fixed rate note, in the Issuer callable notes group, with no underlier.
- **Verification.** For every sample and schema example as it was before the change, the issues, payments, sentences, rules, steps, names and categories were compared before and after, in up to nine scenarios each: only the count of reviews differs. This was a one-time comparison.
- **Book.** Chapters 17, 18 and 22.
- **Not done:** interest accrued on a call between coupon dates, and stated months for the holder put.

## 75. Observe a downside barrier on every close beside an autocall and a contingent coupon

Agreed and built on 31 December 2026. JPMorgan's auto callable contingent interest notes on one stock, due 2019, read their 70% barrier on every close. SPIRe had each part and refused them together. Reading the barrier on the final date instead overpays whenever a close was below it and the final level recovers to between it and the initial level. The four filings, the rules, the alternatives and the five decisions are in [docs/daily-observation.md](docs/daily-observation.md).

- **Model.** No new term. A downside barrier with `"daily-close"` can be beside an autocall and beside a contingent coupon, each on its own, on a single, worst-of or weighted underlier.
- **Payments.** A call does not read the barrier. The lowest close is no higher than any review level, and is the lowest level the scenario states when none is given.
- **Still refused.** An issuer call with any daily barrier, and an autocall or a contingent coupon with a daily upside or digital barrier or one of barrier absolute return: no note read has them. The messages now say so.
- **Interface.** The lowest close stays within the review levels, is shown as unread after a call, and is cleared by loading a path. Issuer callable is unavailable beside a daily barrier, with the reason.
- **Names.** The reasons for Express certificate and Snowball autocall follow the barrier's observation.
- **Sample.** Autocallable contingent coupon note with a daily barrier, and a schema example.
- **Verification.** The 17 paths of an independent reading of the filing, and its four examples, are tests.
- **Book.** Chapters 12, 14, 16, 17, 18, 21, 22 and 23.
- **Not done:** an issuer call with a daily barrier, and the other daily barriers beside a call, until a source shows one.

## 76. Separate protection from the lowest payment, and follow the Swiss minimum for Capital Protection

Agreed and built on 2 January 2027. No change to the product model, the schema or any payment.

- **Protection stays a term.** `principalProtection` is an explicit floor from 0% to 100%, never derived from other features. A reduced downside rate can give the same lowest payment without it ([docs/participation-and-protection.md](docs/participation-and-protection.md)).
- **Category.** Capital Protection needs protection of at least 90%, as the SSPA's 2026 map states. A floor above 0% and below 90% shows no category, since no definition read places it. The US name Partially principal-protected note is unchanged, and its reason says whether the SSPA counts the protection.
- **Airbag.** A combination of a buffer, a downside rate of 1 ÷ (1 − buffer) and upside participation, with no type of its own ([docs/buffer.md](docs/buffer.md)).
- **Book.** Chapters 1, 8, 9 and 11, with a chart of the airbag.

**SSPA 2027.** The SSPA has announced 1335 Airbag Certificate and 1350 Enhanced Participation Certificate, and narrows 1300 Tracker Certificate to essentially linear participation; 1310 Outperformance Certificate is unchanged. The codes are new and the payoffs are not. SPIRe can express the airbag when its upper strike is the initial level, and some candidates for 1350. The 2027 map was not published on 2 January 2027. What the types say, and what is ambiguous, is in [docs/marketing-names.md](docs/marketing-names.md#two-product-types-new-in-2027).

**Research, not built:**

- **Recognise 1335 and 1350.** Wait for the 2027 map or fuller guidance, then agree the rules separately.
- **Names in the 2026 map.** Decide whether to follow its new names for 1260 and 1140.
- **Derived minimum redemption.** The lowest repayment the payoff can produce, shown as a result and not stored as a term. To settle: whether coupons, a fixed payment, an early call and delivered shares count.
- **Derived maximum principal loss.** Principal less the minimum redemption, with the same questions.
- **Tiered participation rates.** A participation rate that changes by band of the underlier's move, such as one rate for the first 10% of a rise and another beyond it. It needs a verified public product first. It is neither the tiered range return, which pays a fixed return set by the range the final level ends in, nor the range accrual coupon, which pays in proportion to the days a reference is in range.

## Later direction: a composable form

Eventually the outline should become a composable form, where the reader builds a note by dragging concepts into place. The model already suits this: the note is composed from small named parts rather than one universal object, the outline has the same shape as the Structure JSON, and each concept has its own row, colour and highlights. The form would be another way to edit the same tree. It is worth building once there are enough concepts to arrange; it is not planned yet.

Open questions:

- **Which concepts each slot accepts.** A payoff feature belongs under the payoff, not the underlier; an initial-level method belongs only in the initial level. These rules would sit in framework-independent TypeScript beside the validation.
- **Order within a slot.** The payment applies payoff features in a fixed order (buffer and participation, then the cap, then the floor), so dragging must not change the calculation. The form should snap features into that order, or show that the order is fixed.
- **Incomplete trees.** A tree is often unfinished while it is being built. The draft state and per-field issues carry over, but a dropped concept with no terms yet needs its own clear state.
- **Keyboard access.** Every drag needs a keyboard equivalent, as the Add feature palette and the chart handles have now.

## Later direction: break Payoff into sections

Payoff may eventually stop being one list of features and become several sections, for example with barriers and their observation moved out to a section of their own that payoff features refer to. **Not planned** (2026-11-18): the owner is not convinced it is needed, so it is not a next step. The notes below are kept in case a concrete need appears.

- **Why it may be needed.** A barrier is nested under one participation direction today, so it can govern only that direction's feature, and a note with a barrier on each side needs two. Several restrictions come from that nesting rather than from the contracts they describe, such as the daily upside barrier that was first limited to notes with no downside participation. Barrier.md already records the alternatives: a barrier event that several features refer to, and a list of barriers.
- **A test case.** A public note observes an upper and a lower barrier on closing levels as one event that replaces absolute return, on both a rise and a fall, with a fixed return ([docs/daily-observation.md](docs/daily-observation.md)). It can be read as two barriers joined by "either", with observation stated once. Section 28 built it in the current model as a payoff feature of its own that owns both barriers.
- **Barriers as a first-class feature.** A barrier is a sub-feature of whatever it controls today: the downside or upside barrier of a participation, and the lower and upper barrier of absolute return in both directions. It may become a feature of its own, with its level, observation and effect, that participation, absolute return and other features refer to, instead of one nested under each. That would also remove the question of which feature may carry a barrier. It is a direction, not a plan.
- **What would carry over.** The `observation` term, the lowest and highest close as scenario inputs, the dashed other path on the chart, and the equality rules (a barrier is reached strictly beyond its level) do not depend on where the barrier lives.
- **Open questions.** Where observation belongs (its own section, on each barrier, or in Payoff), how a feature refers to a barrier or an event, and how the outline and Structure JSON keep the same shape when features no longer nest under a direction. The composable form above would need the same answers.

## Not planned

Market pricing, implied volatility, Greeks, live data, booking, issuance workflows, documents, identifiers, regulatory processing, AI, and server infrastructure.
