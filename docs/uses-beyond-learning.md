# What else could SPIRe be useful for?

Discussion notes, 1 January 2027. These are open questions to revisit as feedback comes in. The [project plan](../PLAN.md) remains the place for agreed work.

SPIRe began with a question about a common schema. Could the same language describe the economics of products sold under different names? The visualiser and modeller grew out of that question. Comparing two products would put the original idea to a practical test.

## The idea worth exploring first

Someone pastes two links to public pricing supplements and asks **“Under what circumstances would these products pay me different amounts, and why?”**

A useful comparison would show the relevant terms side by side, point back to the clauses they came from and give a worked example where the payments diverge. A reader should be able to tell which terms are provisional, which assumptions were made and where the documents leave a question open. Different maturities or observation schedules can limit what a shared scenario tells us.

There are two separate questions to test. Do people find the comparison useful once the terms are understood? How much of the value comes from saving them the work of reading and entering those terms? A manually prepared comparison can test the first question before investing in automatic document reading. A marketplace is a separate idea.

### A comparison to try with the existing app

Open **Capped barrier note** and **Capped buffered note** from the [sample library](sample-products.md) in separate tabs. Ask a reader to predict what happens if each synthetic index finishes at 80% of its initial level, then slightly below that. Let them use the worked calculations to explain their answer.

The interesting question is whether the reader notices both the barrier boundary and the rate of loss beyond the buffer. The samples have different terms of 12 and 26 months. The exercise compares payment rules at each maturity, without ranking the investments.

## Who might care enough to use or buy it?

| Audience | Possible use | Reason to be sceptical |
| --- | --- | --- |
| Analyst reading an unfamiliar supplement | Translate a worst-of autocallable with memory into a few paths showing missed coupons, recovery and early redemption | Reading and resolving the terms may take most of the time |
| Adviser or paraplanner | Explain why two similar-looking offers behave differently | Existing research tools and issuer illustrations may already answer the question |
| Small distributor or independent platform | Compare products across issuers or check a difficult payoff | A platform may prefer to build and maintain this capability itself |
| Issuer or software QA team | Obtain independent expected cash flows for boundary cases | Issuers have strong reasons to run their own checks. A costly possible error alone says little about demand for another tool |
| Training provider or reader | Use worked examples and interactive exercises alongside the book | Interest in learning does not establish a budget for licensing material |

Independent verification remains an open commercial question. [LexiFi Diagnose](https://www.lexifi.com/features/diagnose/) compares captured products with term sheets. [LPA](https://www.l-p-a.com/dataanalytics/) describes automated checks and specialist review. [Structured Edge](https://www.structurededge.com/os/quickstart.cfm) offers adviser research. These examples show existing alternatives. What, if anything, do smaller organisations still struggle to do?

The “three hours to ten minutes” idea needs a timed example. For an analyst preparing scenarios, measure time spent understanding the supplement, entering terms, calculating payments and checking the result separately. Ask what their current tools already handle.

## Publishing the book

Publishing [the book](book-outline.md) is a goal in its own right. It is a way to contribute to the subject as an author and demonstrate understanding of product economics alongside software development. Readers can try a worked example at their own pace and give feedback in writing. Live teaching is an option to explore separately.

## Evidence to gather before building

Invite a few colleagues to try the existing public app individually, using synthetic examples. A short written invitation could be enough.

> Could you try two examples in SPIRe and tell me where you got stuck? I'd like to know what you found useful, what you disliked or found confusing, and what you would normally use to answer the same question. Please stick to the public examples.

Ask what they expected before they saw the calculation. If they describe a recurring task, ask when they last did it, how long it took and what they had to check by hand. An unsolicited request to compare another pair would be a reason to try a second example.

### Notes for the next visit

No feedback recorded yet. Keep observations anonymous and omit employer-specific details.

| Date | Task tried | What helped or confused the reader | Current alternative | What to test next |
| --- | --- | --- | --- | --- |
