# SPIRe

**Structured Products Interactive Reference** is a public learning project for exploring structured-product concepts from first principles. It is an interactive website where a learner can assemble a structure, see its contractual payoff, and understand the assumptions behind it, with a book that explains each part.

SPIRe uses generic public concepts and synthetic examples. It does not describe or reproduce any proprietary issuance platform.

## What it covers

The starting note is a bullet note linked to one equity index. It only repays principal, and the reader adds features one at a time. Each feature is a small, separate part of the structure, so a combination is composed rather than hard-coded as a product type.

- **Wrapper and term.** A **note**, a **certificate**, which is paid by the same rules as a note and differs in form, or a **deposit** that a bank repays in full at the end of its term. A note's **bullet** redemption is one payment at maturity. A deposit with upside participation, and optionally a cap or a minimum return, is a market-linked deposit.
- **Settlement.** Cash, or **delivery**, which hands over shares of the underlier where the holder bears a fall.
- **Underlier.** One equity, equity index, strategy index or fund; several of them as a weighted basket, a rank-weighted basket, a worst-of or a best-of; or an interest rate, which only a tiered range return reads. A product none of whose terms reads one, such as a callable fixed to floating rate note, has none. The determination method sets the levels the return is measured between: point to point, lookback (the initial level is the lowest of the pricing-date level and several later ones), averaging (the final level is the average of several levels), or a cliquet (the return is the sum of the returns of equal periods, each counted up to a cap).
- **Payoff at maturity.** Upside and downside participation, principal protection (the contractual floor on the maturity payment), a buffer against the first part of a fall, a barrier below which the whole fall counts (observed on the final date or on every close), a cap on the return, absolute return, an upside barrier, and a digital return (a fixed return paid as a floor while its own barrier is met, on the final date or on every close). Upside participation can be measured from the initial level or from the digital return. A **fixed payment** adds a stated share of principal at maturity, whatever the underlier does, on top of participation. Two more features replace participation: **barrier absolute return**, which pays a share of a rise or a fall alike until either of two barriers is reached, and a **tiered range return**, sold as a wedding cake, which pays a fixed return set by the narrowest of several nested ranges the final level is in. A note with none of them repays principal.
- **Reviews and early redemption.** A review schedule, with an **autocall** (the note redeems early when the underlier is at or above a trigger, which can step) reviewed at a regular frequency or on stated months, a first review month that sets a period with no calls, a call amount, an **issuer call** (the issuer's choice of review, at a regular frequency or on stated months), a **holder put** (the holder's choice of review, on a note that tracks its underlier one for one), and **amortization** (principal repaid in level instalments, each with a fixed coupon on what is outstanding). An **adjustment factor** scales the final level before the return is measured, on payoffs that test no level, such as a tracker.
- **Coupons.** A coupon on its own schedule, described by its type and its rate. Its type is non-contingent, paid on every review whatever the underlier does; contingent, paid when the underlier is at or above a coupon barrier, with optional memory of missed coupons; or range accrual, paid in proportion to the days of each period that a reference rate stays in range. Its rate is fixed, or floating: a reference rate plus a spread, within a floor and an optional cap, after a fixed rate for an initial period if there is one. A scenario states each review's reference rate or share of days in range.

Principal protection is a separate economic rule from participation: participation sets the payment above the floor. Contractual payment depends on the issuer's ability to pay. The concepts, with their definitions and assumptions, are in the book and in [docs/feature-map.md](docs/feature-map.md).

## Interface

The single-page application shows the product as an outline of its concepts: wrapper, redemption behavior, term, settlement, underlier (its asset, initial level and determination method), coupon, and payoff. Each term sits beside the concept it belongs to. The note starts with no payoff features, so it only repays principal, and the reader adds features one at a time.

Beside the outline the page shows a one-sentence summary of the note, a payoff diagram with draggable handles, a worked calculation of the payment, and the note's structure as JSON. A product with reviews also gets a review table, with what each date reads (a level, a reference rate or a share of days in range), and named paths such as a rise and a recovery where levels are read. Selecting a concept highlights it in each of them.

A menu beside the page heading, "Start from a sample", opens sample products grouped by family, from market-linked deposits to certificates, range accrual and amortizing notes. Each is modelled on a public product, with any underlier synthetic and a generic name. Each has its own link, such as `/spire/?example=dual-directional-buffered-note`; a visit with no link opens the starting note. While a sample is open, an ⓘ beside the menu links to the public document it is modelled on and says how the sample differs. The samples and their sources are in [docs/sample-products.md](docs/sample-products.md). A Start over button (↺) beside the Structure heading goes back to the starting note, and asks first when the terms have changed.

Under the summary, "Often marketed as" lists generic names a structure like this is commonly sold under, such as a principal-protected note, a capped participation note, a bonus certificate, a digital return note or an Express certificate. They are hints drawn from public sources, not definitions, and a note that fits none shows none. Each name's popup also names the broad category the terms place the note in, where they place it in one: Capital Protection, Participation or Yield Enhancement. The rules are recorded in [docs/marketing-names.md](docs/marketing-names.md).

The reference supports only the combinations we can define and test precisely. Other choices are visible and marked unavailable, without suggesting they already work, and a combination that is not supported is said to be so rather than given invented behavior. A fixed and a contingent coupon on one product, for example, are not combined, since no public note with both was found ([docs/coupon.md](docs/coupon.md)). The interface design is recorded in [docs/annotated-outline-task.md](docs/annotated-outline-task.md).

## Book and technology

The reader-facing book, **Structured products, built from their parts**, is
written in `docs/book/` and rendered by the book view. Its chapter navigation
is generated from the numbered Markdown files. See
[docs/book-outline.md](docs/book-outline.md) for chapter status and the working
research behind each chapter. Locally, open `/book/`; the production base path
places it under `/spire/book/`. The builder and the book are routes of one
client-side routed app (`/` and `/book/<chapter>`), sharing one header; the Pages
workflow serves `index.html` as `404.html` so a direct visit to a chapter reaches
the router. The book view has a search box (press `/`): it matches every word of a
query against chapter titles, headings and text, and a result opens its chapter at
the heading. Every chapter is still a draft.

SPIRe is a static single-page application built with TypeScript, Vue and Vite. Payoff logic and validation are framework-independent TypeScript modules in `src/domain/`. There is no backend.

## Boundaries

SPIRe does not cover real market pricing, volatility, Greeks, live data, trade booking, document generation, issuance workflows, security identifiers, regulatory processing, or AI. Scenarios illustrate contractual payments, not market value or investment outcomes.

See [PLAN.md](PLAN.md) for the work so far, later directions and open questions.

## Schema and working notes

The structure the page shows as JSON has a JSON Schema in [docs/schema/product.schema.json](docs/schema/product.schema.json) (also served by the site at `product.schema.json`, linked under the JSON), generated from the domain types with `npm run schema`. It lists every variant and feature, with descriptions, numeric limits and example products. Some of the rules that tie fields together are written into it; the validator enforces all of them, and the schema's description lists which is which.

The definitions, sources and decisions behind each concept are in working notes under `docs/`. [docs/book-outline.md](docs/book-outline.md) lists the notes behind each chapter.

## Run locally

```sh
npm install
npm run dev
```

Use `npm test` for the tests of the domain rules, the page's text and the schema, `npm run test:coverage` for the same tests with a coverage report of the TypeScript modules (it fails below the thresholds in `vite.config.ts`; the HTML report is written to `coverage/`), and `npm run build` for type checking and a static production build. Amounts displayed in the interface are rounded to two decimal places; the calculator uses JavaScript numbers for this learning example and is not a production money calculation. The calculator reads synthetic scenario levels, not market data.

## After adding or changing a feature

Two generated outputs are not updated by `npm test` or `npm run build`, so regenerate them by hand and commit the result:

```sh
npm run schema        # docs/schema/product.schema.json, from the domain types
npm run book-charts   # docs/book/charts/*.svg, drawn from the running app
```

`npm run book-charts` needs a browser once: `npx playwright install chromium`. It also needs an entry in `scripts/book-charts.ts` for any chart a new feature should show, and the chart embedded in its chapter with `![caption](charts/name.svg)`. The schema has a test that fails when it is stale; the charts do not, so this step is easy to forget.

## GitHub Pages

The workflow in `.github/workflows/pages.yml` tests and builds the site on pushes to `main`, then deploys `dist` to GitHub Pages. In the repository's **Settings → Pages**, set **Build and deployment → Source** to **GitHub Actions**. The workflow builds with `/spire/` as the asset base for the repository site at `https://sthotakura.github.io/spire/`.

## Analytics

The published site counts visits with [GoatCounter](https://www.goatcounter.com/), which records aggregate page views without cookies or personal data. Visits from `localhost` are not counted.
