import { describe, expect, it } from 'vitest'
import { paymentAtEnd, redemptionOutcome } from '../domain/autocall'
import { cliquetPeriodsOf, amortizationOf, issuerCallOf, basketBreakdown, basketStartingLevel, floatingRateOf, initialObservationCountOf, observationCountOf, paymentBreakdown, reviewDates, inInitialFixedPeriod, scheduleReviews, type DeterminedLevels, type Product } from '../domain/note'
import { couponClosingSteps, redemptionSteps } from './autocall'
import { calculationSteps } from './calculation'
import { sampleProducts } from './examples'
import { lineStages, scenarioAside } from './path'

// The line is drawn against an underlier, so a sample with none is given an index that nothing reads: such a product stays valid, and its
// line still draws its last coupon.
const index = sampleProducts.find(({ product }) => product.underlier?.kind === 'single')!.product.underlier!
const lined = sampleProducts.map((sample) => ({ ...sample, product: { ...sample.product, underlier: sample.product.underlier ?? index } }))

type Closes = { lowestClose?: number; highestClose?: number }

// Every level a product reads in a scenario: the initial level, set to 100 or a basket's starting level, the final level, and a level
// on each review before the last. The calculation list is built as the app builds it, so stages can be checked against its titles.
function scenario(note: Product, final: number, review: number, issuerCallsOnReview?: number, closes: Closes = {}) {
  const { underlier } = note
  if (underlier === undefined || underlier.kind === 'rate') throw new Error('Only a payoff read as a change of an underlier has a line drawn against one.')
  const initial = underlier.kind === 'basket' ? basketStartingLevel : underlier.determination.initial.kind === 'given' ? underlier.determination.initial.level : 100
  const finalLevel = final * initial / 100
  // A cliquet's levels are a path whose periods share the return equally.
  const { final: end } = underlier.determination
  const periods = end.kind === 'cliquet' ? cliquetPeriodsOf(note.term, end)! : 0
  const observed: number[] = end.kind === 'cliquet' ? Array.from({ length: periods }, (_, i) => initial * (1 + (final / 100 - 1) / periods) ** (i + 1)) : Array(observationCountOf(end)).fill(finalLevel)
  const initialObservations = underlier.kind === 'single' ? Array(initialObservationCountOf(underlier.determination.initial)).fill(initial) : []
  const basket = underlier.kind === 'basket' ? basketBreakdown(underlier, underlier.components.map(() => observed)) : undefined
  // A floating coupon reads a reference rate on each of its reviews after any initial fixed period: 4% a year on each here.
  const floats = note.coupon !== undefined && floatingRateOf(note.coupon) !== undefined
  const rates = floats ? Array<number>(scheduleReviews(note.term, note.coupon!.schedule)!.filter(({ month }) => !inInitialFixedPeriod(note.coupon!, month)).length - 1).fill(0.04) : undefined
  // A range accrual reads a share of days in range on each of its reviews: 80% on each here.
  const accrues = note.coupon?.accrual !== undefined
  const shares = accrues ? Array<number>(scheduleReviews(note.term, note.coupon!.schedule)!.length - 1).fill(0.8) : undefined
  const levels: DeterminedLevels = { initial, final: finalLevel, ...closes, ...(floats ? { lastReferenceRate: 0.04 } : {}), ...(accrues ? { lastAccrualShare: 0.8 } : {}) }
  const b = paymentBreakdown(note, levels)
  const reads = reviewDates(note).length > 0 || (issuerCallOf(note.redemption) !== undefined && note.coupon !== undefined)
  const outcome = note.redemption.kind !== 'bullet' || note.coupon ? redemptionOutcome(note, reads ? reviewDates(note).slice(0, -1).map(() => review * initial / 100) : [], levels, { issuerCallsOnReview, referenceRates: rates, accrualShares: shares }) : undefined
  const maturity = calculationSteps(note, b, observed, initialObservations, basket)
  const titles = outcome ? [...redemptionSteps(note, outcome), ...maturity, ...couponClosingSteps(note, outcome)].map(({ title }) => title) : maturity.map(({ title }) => title)
  return { initial, levels, b, outcome, titles, stages: lineStages(note, b, levels) }
}

const near = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(1e-6)
const finals = [0, 30, 55, 69, 70, 85, 100, 112, 140, 190, 260]

// The checks every line meets, whatever the product and final level: it starts on the 1:1 line, ends at what the chart draws, and
// names steps the calculation lists. A product has the same stages, with the same words, at every final level.
function checkLines(note: Product, closes: (final: number) => Closes = () => ({})) {
  const shape = (stages: ReturnType<typeof lineStages>) => stages.map(({ step, concept, detail }) => [step, concept, detail])
  let first: ReturnType<typeof shape> | undefined
  for (const final of finals) {
    const { levels, b, outcome, titles, stages } = scenario(note, final, 20, undefined, closes(final))
    near(stages[0].amount, note.principalAmount * (1 + b.underlierReturn))
    near(stages[stages.length - 1].amount, paymentAtEnd(note, levels))
    for (const stage of stages) {
      expect(Number.isFinite(stage.amount)).toBe(true)
      // A product called on its last review lists no closing coupon step; the line still draws that coupon. The list has no step for
      // the call on the last review, which is a rule of the line, not how the scenario ended.
      if (stage.step === 'Call on the last review') expect(titles).not.toContain(stage.step)
      else if (!(stage.step === 'Paid at maturity' && outcome?.calledAtReview !== undefined)) expect(titles).toContain(stage.step)
    }
    first ??= shape(stages)
    expect(shape(stages)).toEqual(first)
  }
}

describe('the calculation path', () => {
  // An amortizing note has no payoff line: its payments read no level, so the panel draws no chart. A rate is read as a level, so its
  // chart is drawn against the rate, with no line built from a change.
  for (const { name, product } of lined.filter(({ product }) => amortizationOf(product.redemption) === undefined && product.underlier.kind !== 'rate')) {
    it(`builds the payoff line of ${name}`, () => checkLines(product))
  }

  it('builds a buffered, capped note rule by rule', () => {
    const note: Product = {
      wrapper: 'note', principalAmount: 1000, term: { months: 12 }, redemption: { kind: 'bullet' }, underlier: sampleProducts[0].product.underlier,
      payoff: { participations: [{ direction: 'downside', rate: 1, buffer: 0.1 }, { direction: 'upside', rate: 1.5, cap: 0.2 }] },
    }
    const at = (final: number) => scenario(note, final, 0).stages.map(({ step, amount }) => [step, Math.round(amount * 100) / 100])
    expect(at(60)).toEqual([['Synthetic Index return', 600], ['Buffer', 700], ['Downside participation', 700], ['Upside participation', 700], ['Cap', 700], ['Payment at maturity', 700]])
    expect(at(120)).toEqual([['Synthetic Index return', 1200], ['Buffer', 1200], ['Downside participation', 1200], ['Upside participation', 1300], ['Cap', 1200], ['Payment at maturity', 1200]])
  })

  it('takes a principal-only note at a large rise back to principal', () => {
    const note: Product = { ...sampleProducts[0].product, wrapper: 'note', redemption: { kind: 'bullet' }, coupon: undefined, payoff: { participations: [] } }
    expect(scenario(note, 180, 0).stages.map(({ step, amount }) => [step, amount])).toEqual([
      ['Synthetic Index return', 1800], ['Downside participation', 1800], ['Upside participation', 1000], ['Payment at maturity', 1000],
    ])
  })

  // An autocall that calls on its last review, with a remembered coupon: the line draws the call and the last coupon, not the memory.
  const memory: Product = {
    wrapper: 'note', principalAmount: 1000, term: { months: 12 },
    redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'quarterly' }, trigger: 1, firstReviewMonth: 3, triggerStep: 0, callAmount: 0, callAmountBasis: 'flat', callOnFinalReview: true }] },
    coupon: { schedule: { frequency: 'quarterly' }, rate: 0.08, barrier: 0.7, memory: true },
    underlier: { kind: 'single', components: [{ asset: { kind: 'equity-index', name: 'Synthetic Index' } }], determination: { initial: { kind: 'given', level: 100 }, final: { kind: 'final-date' } } },
    payoff: { participations: [{ direction: 'downside', rate: 1, barrier: { level: 0.6, observation: 'final' } }] },
  }
  it('closes with the call on the last review and its coupon', () => {
    checkLines(memory)
    const { levels, outcome, stages } = scenario(memory, 110, 50)
    expect(stages.slice(-3).map(({ step, amount }) => [step, amount])).toEqual([['Payment at maturity', 1000], ['Call on the last review', 1000], ['Paid at maturity', 1020]])
    expect(scenarioAside(memory, levels, outcome)).toBe('In this scenario it pays 1,080: it adds coupons remembered from earlier reviews, which the line does not show.')
  })

  // The list's Redemption step says the scenario was called on review 1; the line's call is the one on the last review, so the two
  // must not share a title, or choosing the step would show the other rule.
  it('keeps the call on the last review apart from an earlier call in the list', () => {
    const { titles, stages } = scenario(memory, 110, 120)
    expect(titles).toContain('Redemption')
    expect(stages.map(({ step }) => step)).not.toContain('Redemption')
    expect(stages.map(({ step }) => step)).toContain('Call on the last review')
  })

  it('says when the scenario pays what the line does not show', () => {
    // Called on the first review.
    const early = scenario(memory, 110, 120)
    expect(scenarioAside(memory, early.levels, early.outcome)).toBe('In this scenario it is called on review 1 and pays 1,020, which the line does not show.')
    // Not called, every coupon paid: the earlier ones are not on the line.
    const paid = scenario(memory, 90, 80)
    expect(scenarioAside(memory, paid.levels, paid.outcome)).toBe('It also pays 60 in coupons on earlier reviews.')
    // The issuer's call reads no level and is never on the line.
    const sample = sampleProducts.find(({ product }) => issuerCallOf(product.redemption) !== undefined)!.product
    const issuer = scenario(sample, 100, 20, 2)
    expect(scenarioAside(sample, issuer.levels, issuer.outcome)).toMatch(/^In this scenario the issuer calls it on review 2 and pays [\d,.]+, which the line does not show\./)
  })

  it('names a barrier reached on a review, when no lowest close is stated', () => {
    const note = sampleProducts.find(({ slug }) => slug === 'autocallable-contingent-coupon-note-with-a-daily-barrier')!.product
    const levels = { initial: 100, final: 85 }
    const outcome = redemptionOutcome(note, [90, 65, 88, 88], levels)
    expect(scenarioAside(note, levels, outcome)).toBe('In this scenario it pays 865.88: a close reached a barrier, which the line does not show. It also pays 47.63 in coupons on earlier reviews.')
  })

  // Synthetic features no sample has: barriers observed on every close, with a rebate and protection, and a deposit's minimum return.
  const single = index
  const daily: Product = {
    wrapper: 'note', principalAmount: 1000, term: { months: 12 }, redemption: { kind: 'bullet' }, underlier: single,
    payoff: {
      principalProtection: 0.8,
      participations: [
        { direction: 'downside', rate: 1, barrier: { level: 0.7, observation: 'daily-close' } },
        { direction: 'upside', rate: 0.9, barrier: { level: 1.3, observation: 'daily-close', rebate: 0.03 } },
      ],
    },
  }
  it('draws the line for barriers observed on every close, and says when a close reached one', () => {
    checkLines(daily)
    checkLines(daily, (final) => ({ lowestClose: Math.min(50, final), highestClose: Math.max(140, final) }))
    const quiet = scenario(daily, 90, 0, undefined, { lowestClose: 85, highestClose: 110 })
    expect(scenarioAside(daily, quiet.levels)).toBe('')
    const breached = scenario(daily, 90, 0, undefined, { lowestClose: 50, highestClose: 110 })
    expect(scenarioAside(daily, breached.levels)).toBe('In this scenario it pays 900: a close reached a barrier, which the line does not show.')
  })

  it('raises a deposit to its minimum return', () => {
    const deposit: Product = { wrapper: 'deposit', principalAmount: 1000, term: { months: 12 }, redemption: { kind: 'bullet' }, underlier: single, payoff: { minimumReturn: 0.02, participations: [{ direction: 'upside', rate: 0.5, cap: 0.2 }] } }
    checkLines(deposit)
    expect(scenario(deposit, 90, 0).stages.at(-2)).toMatchObject({ step: 'Minimum return', amount: 1020 })
  })
})

// A scenario held to maturity reads the last review's reference rate or share of days in range, and a rate underlier's final rate, from
// the levels; the aside must pass them on when it works out what the line pays. Each review reads a different rate and share.
describe('the aside at maturity', () => {
  const floats = (note: Product) => note.coupon !== undefined && floatingRateOf(note.coupon) !== undefined
  const accrues = (note: Product) => note.coupon?.accrual !== undefined
  const reads = lined.filter(({ product }) => product.underlier.kind === 'rate' || floats(product) || accrues(product))

  it('covers a floating coupon, a range accrual and a rate underlier', () => {
    expect(reads.some(({ product }) => floats(product))).toBe(true)
    expect(reads.some(({ product }) => accrues(product))).toBe(true)
    expect(reads.some(({ product }) => product.underlier.kind === 'rate')).toBe(true)
  })

  it.each(reads.map(({ slug, product }) => [slug, product] as const))('explains %s held to maturity', (_, note) => {
    const before = note.coupon === undefined ? 0 : scheduleReviews(note.term, note.coupon.schedule)!.filter(({ month }) => !inInitialFixedPeriod(note.coupon!, month)).length - 1
    const levels: DeterminedLevels = {
      initial: 100, final: 100,
      ...(floats(note) ? { lastReferenceRate: 0.061 } : {}),
      ...(accrues(note) ? { lastAccrualShare: 0.9 } : {}),
      ...(note.underlier?.kind === 'rate' ? { finalRate: 0.042 } : {}),
    }
    const options = {
      referenceRates: floats(note) ? Array.from({ length: before }, (_, i) => 0.03 + 0.001 * i) : undefined,
      accrualShares: accrues(note) ? Array.from({ length: before }, (_, i) => 0.5 + 0.01 * i) : undefined,
    }
    const outcome = note.redemption.kind !== 'bullet' || note.coupon ? redemptionOutcome(note, reviewDates(note).slice(0, -1).map(() => 90), levels, options) : undefined
    expect(outcome?.calledAtReview).toBeUndefined()
    const earlier = outcome ? outcome.totalPaid - outcome.payment : 0
    const amount = earlier.toLocaleString('en-US', { maximumFractionDigits: 2 })
    expect(scenarioAside(note, levels, outcome)).toBe(earlier > 0 ? `It also pays ${amount} in coupons on earlier reviews.` : '')
  })
})
