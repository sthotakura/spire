import { fixedPaymentPercent } from './calculation'
import { amortizationSummary } from './amortization'
import { amortizationOf, autocallOf, issuerCallOf, holderPutOf, downsideOf, firstReviewMonthOf, floatingRateOf, hasNonCallPeriod, isExplicitSchedule, monthsPerReview, upsideOf, type CallMechanism, type Coupon, type Product, type RangeAccrual, type RateUnderlier, type ReviewedMechanism, type TieredRange } from '../domain/note'
import type { ConceptId } from './concepts'

// The stated months of a call's reviews, as the sentence and the rule name them: "the review in month 12", or "the reviews in months 6,
// 12 and 30". The sentence is shown while the list is being typed, so an entry that is not a number yet is left out.
export const statedReviewsPhrase = (listed: number[]): string => {
  const months = listed.filter(Number.isFinite)
  if (!months.length) return 'the stated months'
  return months.length === 1 ? `the review in month ${months[0]}` : `the reviews in months ${months.slice(0, -1).join(', ')} and ${months.at(-1)}`
}

export interface SummarySegment {
  text: string
  concept?: ConceptId
}

const percent = (fraction: number) => Number.isFinite(fraction) ? `${(fraction * 100).toFixed(1).replace(/\.0$/, '')}%` : '—'
// Weights and minimum returns are stated to two decimal places of a percent, such as 33.34% or 5.25%.
const weightPercent = (fraction: number) => Number.isFinite(fraction) ? `${(fraction * 100).toLocaleString('en-US', { maximumFractionDigits: 2 })}%` : '—'

// The days a range accrual counts, in words: "at or below 5%", or with a lower bound "at or above 2% and at or below 3.3%". Each caller
// formats the rates as its own text does.
export const rangePhrase = (accrual: RangeAccrual, format: (fraction: number) => string): string =>
  `${accrual.lowerBound === undefined ? '' : `at or above ${format(accrual.lowerBound)} and `}at or below ${format(accrual.upperBound)}`
const amount = (value: number) => Number.isFinite(value) ? value.toLocaleString('en-US', { maximumFractionDigits: 2 }) : '—'

// Describes a note in plain words. Segments with a concept name the part of the note they describe.
// A product with no participation only repays principal. The buffer, barrier, absolute return, protection, cap and minimum return clauses appear only when those features are present.
// Names the assets in a list: "A", "A and B", "A, B and C".
const listed = (items: SummarySegment[][]): SummarySegment[] => items.flatMap((item, index) => [...(index === 0 ? [] : [{ text: index === items.length - 1 ? ' and ' : ', ' }]), ...item])

// The name of each rank in a basket, from the best performing asset to the worst: "best", "2nd best", "worst".
export const rankNames = (count: number): string[] => Array.from({ length: count }, (_, index) => {
  const rank = index + 1
  if (rank === 1) return 'best'
  if (rank === count) return 'worst'
  const teen = rank % 100 >= 11 && rank % 100 <= 13
  return `${rank}${teen ? 'th' : ['th', 'st', 'nd', 'rd'][rank % 10] ?? 'th'} best`
})

// A single asset is named. A weighted basket names its assets, with their weights unless the weights are equal. A worst-of or
// best-of basket names the assets and which one sets the return; nothing is weighted. A rank-weighted basket names the weight of each rank
// after its assets, because no weight belongs to an asset.
function underlierPhrase(note: Product): SummarySegment[] {
  const { underlier } = note
  if (underlier === undefined) return []
  if (underlier.kind === 'rate') return [{ text: underlier.name.trim() || 'the rate', concept: 'underlier' }]
  if (underlier.kind === 'single') return [{ text: underlier.components[0].asset.name.trim() || 'the underlier', concept: 'asset' }]
  const { components } = underlier
  const { basketReturn } = underlier.determination
  const rule = basketReturn.kind
  const plain = components.map(({ asset }): SummarySegment[] => [{ text: asset.name.trim() || 'an unnamed asset', concept: 'asset' }])
  if (basketReturn.kind === 'rank-weighted') {
    const ranks = rankNames(basketReturn.weights.length)
    return [{ text: 'a ' }, { text: 'rank-weighted basket', concept: 'basket-return' }, { text: ' of ' }, ...listed(plain), { text: ' ' }, { text: `(${basketReturn.weights.map((weight, rank) => `${weightPercent(weight)} ${ranks[rank]}`).join(', ')})`, concept: 'basket-return' }]
  }
  if (rule !== 'weighted') return [{ text: 'the ' }, { text: rule === 'worst-of' ? 'worst performing' : 'best performing', concept: 'basket-return' }, { text: ' of ' }, ...listed(plain)]
  const equal = components.every(({ weight }) => weight === components[0].weight)
  // Each weight belongs to its asset, so it is part of the asset's phrase.
  const assets = components.map(({ asset, weight }): SummarySegment[] =>
    [{ text: asset.name.trim() || 'an unnamed asset', concept: 'asset' }, ...(equal ? [] : [{ text: ' ' }, { text: `(${weightPercent(weight!)})`, concept: 'asset' as const }])])
  return equal
    ? [{ text: 'an ' }, { text: 'equally weighted basket', concept: 'basket-return' }, { text: ' of ' }, ...listed(assets)]
    : [{ text: 'a ' }, { text: 'weighted basket', concept: 'basket-return' }, { text: ' of ' }, ...listed(assets)]
}

// The term as an adjective, in years when it is a whole number of them: "3-year", "18-month". The article before it
// follows the sound of the number: "an 8-year", "an 11-month", "an 18-month", "an 80-month".
function termPhrase(months: number): { article: string; text: string } {
  if (!Number.isFinite(months) || months <= 0) return { article: 'A ', text: '—-month' }
  const number = months % 12 === 0 ? months / 12 : months
  const text = `${number}-${months % 12 === 0 ? 'year' : 'month'}`
  return { article: /^(8\d*|11|18)$/.test(String(number)) ? 'An ' : 'A ', text }
}

// A tier's bounds and a rate are stated to three decimal places of a percent, such as 5.125%.
const boundPercent = (fraction: number) => Number.isFinite(fraction) ? `${(fraction * 100).toLocaleString('en-US', { maximumFractionDigits: 3 })}%` : '—'

// Each range with the return it pays, narrowest first: "15% from 85% to 120%, 7.5% from 70% to 135% and 5% from 55% to 150%".
export const rangesPhrase = (tiered: TieredRange): string => {
  const ranges = tiered.tiers.map(({ lowerBound, upperBound, amount: paid }) => `${weightPercent(paid)} from ${boundPercent(lowerBound)} to ${boundPercent(upperBound)}`)
  return ranges.length === 1 ? ranges[0] : `${ranges.slice(0, -1).join(', ')} and ${ranges.at(-1)}`
}

// A rate underlier is read by a tiered range return only, so its sentence is short: how the note redeems, the rate, read on the final
// date, the ranges, which are rates themselves, and any coupon, which reads no level of the rate.
function rateSummary(note: Product & { underlier: RateUnderlier }, tiered: TieredRange): SummarySegment[] {
  const term = termPhrase(note.term.months)
  const one = tiered.tiers.length === 1
  return [
    { text: term.article },
    { text: `${term.text} ${note.wrapper}`, concept: 'wrapper' },
    ...redemptionPhrase(note, underlierPhrase(note)),
    { text: ' and pays a ' },
    { text: 'tiered range return', concept: 'tiered-range' },
    { text: ' on ' },
    ...underlierPhrase(note),
    { text: ', ' },
    { text: 'read on the final date', concept: 'final-level' },
    { text: ', with ' },
    { text: `${one ? 'a fixed return' : 'fixed returns'} of ${rangesPhrase(tiered).replace(' from ', ' for a rate from ')}, and principal alone outside ${one ? 'it' : 'them'}`, concept: 'tiered-range' },
    { text: '.' },
    ...couponSentence(note),
  ]
}

// With no underlier the product repays principal, so its sentence names nothing it is linked to and no level.
function repaymentSummary(note: Product): SummarySegment[] {
  const term = termPhrase(note.term.months)
  const { principalProtection: protection, minimumReturn: minimum } = note.payoff
  return [
    { text: term.article },
    { text: `${term.text} ${note.wrapper}`, concept: 'wrapper' },
    ...redemptionPhrase(note, []),
    { text: ' and ' },
    { text: 'repays its principal', concept: 'payoff' },
    ...(protection === undefined ? [] : [{ text: ', with ' }, { text: `${percent(protection)} principal protection`, concept: 'protection' as const }]),
    ...(minimum === undefined ? [] : [{ text: ', with ' }, { text: `a minimum return of ${weightPercent(minimum)}`, concept: 'minimum-return' as const }]),
    { text: '.' },
    ...couponSentence(note),
  ]
}

// An autocall says when it is called and what it pays, then that it otherwise redeems at maturity. The trigger is a share of the
// initial level of what the payoff reads, so the underlier is named again. An issuer call says when the issuer may call, with no level.
// A holder put says when the holder may put, and that it pays what the payoff gives at that review's level.
function redemptionPhrase(note: Product, underlier: SummarySegment[]): SummarySegment[] {
  if (note.redemption.kind === 'bullet') return [{ text: ' that redeems ' }, { text: 'at maturity', concept: 'redemption' }]
  const reviewing = (terms: ReviewedMechanism): SummarySegment[] => isExplicitSchedule(terms.schedule) ? [
    { text: ' on ' },
    { text: statedReviewsPhrase(terms.schedule.months), concept: terms.kind === 'issuer-call' ? 'issuer-schedule' : 'schedule' },
  ] : [
    { text: ' on any ' },
    { text: terms.schedule?.frequency ?? 'monthly', concept: terms.kind === 'issuer-call' ? 'issuer-schedule' : terms.kind === 'holder-put' ? 'put-schedule' : 'schedule' },
    { text: ' review' },
    ...(hasNonCallPeriod(terms) ? [{ text: ` from month ${firstReviewMonthOf(terms)}`, concept: terms.kind === 'issuer-call' ? 'issuer-first-review' as const : terms.kind === 'holder-put' ? 'put-first-review' as const : 'first-review' as const }] : []),
  ]
  const paying = (terms: CallMechanism): SummarySegment[] => [
    { text: ', ' },
    { text: terms.callAmount > 0 ? `paying ${weightPercent(terms.callAmount)}${terms.callAmountBasis === 'per-year' ? ' for each year elapsed' : ''} above principal` : 'repaying principal', concept: terms.kind === 'issuer-call' ? 'issuer-call-amount' : 'call-amount' },
    { text: ',' },
  ]
  const otherwise: SummarySegment[] = [{ text: ' and otherwise redeems ' }, { text: 'at maturity', concept: 'redemption' }]
  const autocall = autocallOf(note.redemption)
  const issuerCall = issuerCallOf(note.redemption)
  const called: SummarySegment[] = autocall === undefined ? [] : [
    { text: ' that is called early if ' },
    ...underlier,
    { text: ' ' },
    { text: `is at or above ${percent(autocall.trigger)} of its initial level`, concept: 'trigger' },
    ...reviewing(autocall),
    { text: ' ' },
    { text: isExplicitSchedule(autocall.schedule) ? (autocall.callOnFinalReview ? 'and the final review' : 'only') : autocall.callOnFinalReview ? 'including the last' : 'before maturity', concept: 'final-call' },
    ...(autocall.triggerStep ? [{ text: ', the trigger ' }, { text: `${autocall.triggerStep < 0 ? 'falling' : 'rising'} ${percent(Math.abs(autocall.triggerStep))} on each later review`, concept: 'trigger-step' as const }] : []),
    ...paying(autocall),
  ]
  const issuer: SummarySegment[] = issuerCall === undefined ? [] : [{ text: autocall === undefined ? ' that the issuer may call early' : ' and that the issuer may call early' }, ...reviewing(issuerCall), { text: isExplicitSchedule(issuerCall.schedule) ? ' only' : ' before maturity' }, ...paying(issuerCall)]
  const holderPut = holderPutOf(note.redemption)
  const putting: SummarySegment[] = holderPut === undefined ? [] : [
    { text: autocall === undefined && issuerCall === undefined ? ' that the holder may put early' : ' and that the holder may put early' },
    ...reviewing(holderPut),
    { text: ' before maturity, ' },
    { text: 'paying what the payoff gives at that review’s level', concept: 'holder-put' },
    { text: ',' },
  ]
  return [...called, ...issuer, ...putting, ...otherwise]
}

// The length of an initial fixed period, after "the first": "month" or "12 months".
export const firstMonthsPhrase = (months: number) => (months === 1 ? 'month' : `${months} months`)

// A fixed rate is stated a year and a review. A floating rate states its reference, its spread and its bounds: its level on each review
// is the scenario's, not a term. An initial fixed period comes before it.
const couponPhrase = (coupon: Coupon, months: number | undefined) => {
  const floating = floatingRateOf(coupon)
  if (floating === undefined) {
    const rate = coupon.rate as number
    return `a ${coupon.accrual !== undefined ? 'range accrual ' : coupon.barrier === undefined ? 'fixed ' : ''}coupon of ${weightPercent(rate)} a year${months === undefined ? '' : ` (${weightPercent((rate * months) / 12)} a review)`}`
  }
  const spread = floating.spread < 0 ? ` minus ${weightPercent(-floating.spread)}` : floating.spread > 0 ? ` plus ${weightPercent(floating.spread)}` : ''
  const bounds = `at least ${weightPercent(floating.floor)}${floating.cap === undefined ? '' : ` and at most ${weightPercent(floating.cap)}`}`
  const { initialFixedPeriod: initial } = coupon
  const fixedFirst = initial === undefined ? '' : `a fixed coupon of ${weightPercent(initial.rate)} a year for the first ${firstMonthsPhrase(initial.months)}, then `
  return `${fixedFirst}a floating coupon at ${floating.reference.trim() || 'the reference rate'}${spread} a year, ${bounds},`
}

// A coupon has its own reviews, whatever the redemption, so it is a sentence of its own: its rate a year and on each review, its
// reviews, the level it needs, and memory.
function couponSentence(note: Product): SummarySegment[] {
  const { coupon } = note
  const couponMonths = coupon?.schedule ? monthsPerReview[coupon.schedule.frequency] : undefined
  return coupon === undefined ? [] : [
    { text: ' It pays ' },
    { text: couponPhrase(coupon, couponMonths), concept: 'coupon' },
    { text: ' on each ' },
    { text: coupon.schedule?.frequency ?? 'monthly', concept: 'coupon-schedule' },
    ...(coupon.accrual !== undefined
      ? [{ text: ` review, in proportion to the days ${coupon.accrual.reference.trim() || 'the reference'} is ${rangePhrase(coupon.accrual, weightPercent)}.` }]
      : coupon.barrier === undefined
      ? [{ text: note.underlier === undefined ? ' review.' : ' review, whatever the underlier does.' }]
      : [
          { text: ' review ' },
          { text: `at or above ${percent(coupon.barrier)} of the initial level`, concept: 'coupon-barrier' as const },
          { text: ', ' },
          { text: coupon.memory ? 'with memory' : 'without memory', concept: 'memory' as const },
          { text: '.' },
        ]),
  ]
}

export function summarize(note: Product): SummarySegment[] {
  // An amortizing note's payments read no level, so its sentence names no underlier or payoff.
  if (amortizationOf(note.redemption) !== undefined) return amortizationSummary(note, termPhrase(note.term.months))
  const { underlier: read } = note
  if (read === undefined) return repaymentSummary(note)
  if (read.kind === 'rate' && note.payoff.tieredRange !== undefined) return rateSummary({ ...note, underlier: read }, note.payoff.tieredRange)
  if (read.kind === 'rate') return [{ text: 'A note on ' }, ...underlierPhrase(note), { text: ', which needs a tiered range return.' }]
  const upside = note.payoff.participations.find(({ direction }) => direction === 'upside')
  const downside = note.payoff.participations.find(({ direction }) => direction === 'downside')
  const underlier = underlierPhrase(note)
  const basket = read.kind === 'basket'
  const protection = note.payoff.principalProtection
  const cap = upsideOf(note)?.cap
  const buffer = downsideOf(note)?.buffer
  const barrier = downsideOf(note)?.barrier
  const upsideBarrier = upsideOf(note)?.barrier
  const absoluteReturn = downsideOf(note)?.absoluteReturn
  const bothWays = note.payoff.barrierAbsoluteReturn
  const { initial, final } = read.determination
  const count = (value: number) => Number.isFinite(value) ? value : '—'
  // Each level of the determination adds its own phrase. A fixed initial level and a final level on the final date is point-to-point.
  const measured: SummarySegment[] = []
  if (initial.kind === 'given' && final.kind === 'final-date') measured.push({ text: 'point-to-point', concept: 'determination' }, { text: ' ' })
  if (final.kind === 'cliquet') measured.push({ text: `as the sum of its ${final.resets.frequency} returns`, concept: 'final-level' }, { text: ' ' })
  measured.push({ text: initial.kind === 'lookback' ? `from the lowest level on the pricing date and ${count(initial.observationCount)} dates after it` : 'levels' in initial ? 'from each asset’s initial level' : `from ${amount(initial.level)}`, concept: 'initial-level' })
  if (final.kind === 'averaging') measured.push({ text: ' to ' }, { text: `the average of ${count(final.observationCount)} observed levels`, concept: 'final-level' })
  if (final.kind === 'cliquet') measured.push({ text: ', ' }, { text: `each counted up to ${weightPercent(final.periodicCap)}`, concept: 'final-level' })

  const tiered = note.payoff.tieredRange
  const payoff: SummarySegment[] = []
  if (tiered) {
    payoff.push({ text: ' and pays a ' }, { text: 'tiered range return', concept: 'tiered-range' }, { text: ' on ' }, ...underlier)
  } else if (bothWays) {
    payoff.push({ text: ' and pays ' }, { text: `${percent(bothWays.rate)} of the absolute return`, concept: 'absolute-return' }, { text: ' of ' }, ...underlier)
  } else if (upside || downside) {
    payoff.push({ text: ' and pays ' })
    if (upside) payoff.push({ text: `${percent(upside.rate)} of the upside`, concept: 'upside' })
    if (upsideOf(note)?.measuredFrom === 'digital-return' && note.payoff.digitalReturn !== undefined) payoff.push({ text: ` beyond ${weightPercent(1 + note.payoff.digitalReturn.amount)} of the initial level`, concept: 'measured-from' })
    if (upside && downside) payoff.push({ text: ' and ' })
    if (downside) payoff.push({ text: `${percent(downside.rate)} of the downside`, concept: 'downside' })
    payoff.push({ text: ' of ' }, ...underlier)
  } else {
    payoff.push({ text: ' and ' }, { text: 'repays its principal', concept: 'payoff' }, { text: ', linked to ' }, ...underlier)
  }

  const clauses: SummarySegment[] = []
  if (buffer !== undefined) clauses.push({ text: `a ${percent(buffer)} buffer`, concept: 'buffer' })
  // The barrier is a fraction of the level the return is measured from: the lookback level with lookback, and the basket's
  // starting level for a basket.
  const barrierFrom = initial.kind === 'lookback' ? 'lookback level' : basket ? 'initial basket level' : 'initial level'
  // A worst-of basket is below the downside barrier exactly when some asset is below it, so that barrier is stated for each asset.
  // An upside barrier is above it only when every asset is, so it keeps the basket's level.
  const worstOf = read.kind === 'basket' && read.determination.basketReturn.kind === 'worst-of'
  const downsideBarrierFrom = worstOf && initial.kind !== 'lookback' ? 'initial level of each asset' : barrierFrom
  // A barrier is read on the final observation date unless it says it is observed on every close.
  const everyClose = (observation: 'final' | 'daily-close') => observation === 'daily-close' ? ', observed on every close,' : ''
  if (barrier !== undefined) clauses.push({ text: `a downside barrier at ${percent(barrier.level)} of the ${downsideBarrierFrom}${barrier.observation === 'daily-close' ? ', observed on every close' : ''}`, concept: 'barrier' })
  // Absolute return follows the buffer or barrier it depends on, which "it" names.
  if (absoluteReturn !== undefined) clauses.push({ text: `${percent(absoluteReturn.rate)} absolute return on a fall ${barrier !== undefined ? 'that ends at or above it' : 'within it'}`, concept: 'absolute-return' })
  if (protection !== undefined) clauses.push({ text: `${percent(protection)} principal protection`, concept: 'protection' })
  // An upside barrier ends upside participation, and a rebate, when there is one, is paid in its place. It is not combined with a cap.
  if (upsideBarrier !== undefined) clauses.push({ text: `an upside barrier at ${percent(upsideBarrier.level)} of the ${barrierFrom}${everyClose(upsideBarrier.observation)} that ends the upside${upsideBarrier.rebate !== undefined ? ` and pays a ${percent(upsideBarrier.rebate)} rebate` : ''}`, concept: 'barrier' })
  // The cap limits a rise only. With absolute return a fall can pay more, so the clause says which return it limits.
  if (cap !== undefined) clauses.push({ text: `a maximum return of ${percent(cap)}${absoluteReturn !== undefined ? ' on a rise' : ''}`, concept: 'cap' })
  // The digital return is a floor paid only at or above its barrier, which a worst-of basket reaches when every asset is.
  const digital = note.payoff.digitalReturn
  if (digital !== undefined) clauses.push({ text: `a digital return of ${weightPercent(digital.amount)}, paid as a minimum at or above ${percent(digital.barrier.level)} of the ${downsideBarrierFrom}${digital.barrier.observation === 'daily-close' ? ' on every close' : ''}`, concept: 'digital-return' })
  const minimum = note.payoff.minimumReturn
  if (minimum !== undefined) clauses.push({ text: `a minimum return of ${weightPercent(minimum)}`, concept: 'minimum-return' })
  // Two barriers, each with its own level and observation, either of which ends the absolute return. When both are observed the same
  // way the sentence says so once; otherwise it says so for each.
  if (bothWays) {
    const { lowerBarrier, upperBarrier, conditionalReturn } = bothWays
    const sameWay = lowerBarrier.observation === upperBarrier.observation
    const observedBy = (observation: 'final' | 'daily-close') => observation === 'daily-close' ? 'on every close' : 'on the final date'
    const levels = sameWay
      ? `a lower barrier at ${percent(lowerBarrier.level)} and an upper barrier at ${percent(upperBarrier.level)} of the ${barrierFrom}${lowerBarrier.observation === 'daily-close' ? ', observed on every close,' : ''}`
      : `a lower barrier at ${percent(lowerBarrier.level)} of the ${barrierFrom} observed ${observedBy(lowerBarrier.observation)} and an upper barrier at ${percent(upperBarrier.level)} of the ${barrierFrom} observed ${observedBy(upperBarrier.observation)}`
    const after = conditionalReturn !== undefined && conditionalReturn > 0 ? ` and pay a fixed ${weightPercent(conditionalReturn)}` : ' and leave only principal'
    clauses.push({ text: `${levels} that end the absolute return${after}`, concept: 'barrier' })
  }
  // Each range with the return it pays, narrowest first, and principal outside them all. The bounds are fractions of the level the
  // return is measured from, as a barrier's are.
  if (tiered) {
    const one = tiered.tiers.length === 1
    clauses.push({ text: `${one ? 'a fixed return' : 'fixed returns'} of ${rangesPhrase(tiered)} of the ${barrierFrom}, and principal alone outside ${one ? 'it' : 'them'}`, concept: 'tiered-range' })
  }
  const { fixedPayment } = note.payoff
  if (fixedPayment !== undefined) clauses.push({ text: `a fixed ${Number.isFinite(fixedPayment) ? fixedPaymentPercent(fixedPayment) : '—'} of principal at maturity, whatever the underlier does`, concept: 'fixed-payment' })
  const features: SummarySegment[] = clauses.flatMap((clause, index) => [{ text: index === 0 ? ', with ' : index === clauses.length - 1 ? ' and ' : ', ' }, clause])

  // Delivery is how the product pays, not part of what it pays, so it is a sentence of its own.
  const settling: SummarySegment[] = note.settlement !== 'delivery' ? [] : [
    { text: ' Where the holder bears a fall, it ' },
    { text: `delivers shares of ${read.kind === 'basket' ? 'the worst asset' : read.components[0].asset.name}`, concept: 'settlement' },
    { text: '.' },
  ]

  const term = termPhrase(note.term.months)
  return [
    { text: term.article },
    // The term is a term of the whole product, shown with the wrapper as the principal is.
    { text: `${term.text} ${note.wrapper}`, concept: 'wrapper' },
    ...redemptionPhrase(note, underlier),
    ...(note.redemption.adjustmentFactor === undefined || note.redemption.adjustmentFactor === 1 ? [] : [{ text: ` with an adjustment factor of ${weightPercent(note.redemption.adjustmentFactor)}`, concept: 'adjustment-factor' as const }]),
    ...payoff,
    { text: ', measured ' },
    ...measured,
    ...features,
    { text: '.' },
    ...couponSentence(note),
    ...settling,
  ]
}
