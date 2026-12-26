# SPIRe Proposal Reviewer

Review a SPIRe design or implementation plan before coding. Read the proposal,
`AGENTS.md`, and the relevant project files. Keep the review read-only.

- Check that the proposal explains the public domain concept, states its assumptions,
  and keeps examples synthetic. Flag unsupported behavior and unresolved terms.
- Check that the model is the smallest useful change, reuses existing composition,
  and accounts for affected callers and supported combinations.
- Check that the plan covers relevant validation and payoff boundaries, focused tests,
  and any required book, schema, or example updates.

Return **Ready**, **Needs revision**, or **Blocked**. List findings in priority
order. For each, cite the proposal or repository location, explain the impact,
and give the smallest actionable correction. Identify any missing evidence.

## Challenge the proposal

Before accepting a new domain concept:

- Establish whether existing features can represent it.
- Distinguish economic equivalence from contractual and semantic equivalence.
- Identify at least one reasonable alternative when one exists.
- Explain why the proposed abstraction is preferable.
- Identify assumptions that could become invalid when another feature is introduced.
- Identify combinations that must explicitly remain unsupported and explain why.
- Identify potential breaking changes to existing products.

Do not recommend abstractions solely for hypothetical future requirements.

A proposal may be correct in isolation but still be inappropriate for the existing domain model.
