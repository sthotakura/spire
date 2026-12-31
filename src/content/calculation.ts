import { annualisedReturn, barrierLevelAt, type Barrier, deliveryFrom, downsideOf, type BarrierAbsoluteReturn, cliquetBreakdown, rankedReturns, repaymentOf, singleFinalLevel, type TieredRange, initialLevelFrom, upsideOf, type BasketBreakdown, type ParticipationDirection, type PaymentBreakdown, type Product, type SingleProduct } from '../domain/note'
import { inReturnWords } from './cliquet'
import type { ConceptId } from './concepts'
import { deliveryStep } from './settlement'

export interface CalculationStep {
  n: number
  title: string
  how: string
  value: string
  muted?: boolean
  result?: boolean
  concept?: ConceptId
  // A heading is not a step: it introduces the steps after it, has no number or value, and is not counted.
  heading?: boolean
}

const formatAmount = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 2 })
// Percentages are stated to at most two decimal places, such as 11.25% or 33.34%, so a step agrees with the amount it leads to.
const formatPercent = (value: number) => `${(value * 100).toLocaleString('en-US', { maximumFractionDigits: 2 })}%`
// A fixed payment can be a few hundredths of a percent of principal, so it is stated to four decimal places: 0.036%, not 0.04%.
export const fixedPaymentPercent = (value: number) => `${(value * 100).toLocaleString('en-US', { maximumFractionDigits: 4 })}%`
const signedPercent =(fraction: number) => `${fraction < 0 ? '−' : '+'}${formatPercent(Math.abs(fraction))}`

// Each direction is its own step, as in the payment rule, so a selected rate stays visible even when the return does not reach it.
function participationStep(note: Product, breakdown: PaymentBreakdown, direction: ParticipationDirection): Omit<CalculationStep, 'n'> {
  const title = direction === 'upside' ? 'Upside participation' : 'Downside participation'
  const rate = note.payoff.participations.find((candidate) => candidate.direction === direction)?.rate
  if (rate === undefined) {
    const how = direction === 'upside' ? 'Not added, so a rise leaves principal unchanged'
      : note.wrapper === 'deposit' ? 'Not on a deposit, which repays principal in full' : 'Not added, so a fall leaves principal unchanged'
    return { title, how, value: 'Not added', muted: true, concept: direction }
  }
  // A fall paid as a gain is absolute return's contribution, not downside participation's.
  // Above the upside barrier the rebate replaces upside participation, and its own step carries it.
  const knockedOut = direction === 'upside' && breakdown.upsideBarrierReached === true
  // Each step shows its own side's term: with an upside barrier observed daily and reached before a fall, the rebate is the upside's
  // and the loss the downside's, and the payment is their sum.
  const contribution = knockedOut ? 0 : direction === 'upside' ? (breakdown.direction === 'upside' ? breakdown.upsideTerm : 0) : (breakdown.direction === 'downside' && !breakdown.absoluteReturnApplies ? breakdown.downsideTerm : 0)
  const buffer = direction === 'downside' ? downsideOf(note)?.buffer : undefined
  const digitalMeasure = direction === 'upside' && breakdown.upsideThresholdLevel !== undefined ? note.payoff.digitalReturn?.amount : undefined
  if (digitalMeasure !== undefined) {
    const excess = `${signedPercent(breakdown.underlierReturn)} − ${formatPercent(digitalMeasure)}`
    return contribution === 0
      ? { title, how: `${formatPercent(rate)} × max(${excess}, 0) · applies only above ${formatAmount(breakdown.upsideThresholdLevel!)}, 100% plus the digital return`, value: '0%', muted: true, concept: direction }
      : { title, how: `${formatPercent(digitalMeasure)} + ${formatPercent(rate)} × (${excess}), above ${formatAmount(breakdown.upsideThresholdLevel!)}`, value: signedPercent(contribution), concept: direction }
  }
  const how = `${formatPercent(rate)} × ${direction === 'upside' ? 'max' : 'min'}(${signedPercent(breakdown.underlierReturn)}${buffer === undefined ? '' : ` + ${formatPercent(buffer)}`}, 0)`
  // The buffer and the barrier belong to downside participation, so only its step gives them as the reason.
  const reason = knockedOut ? 'the upside barrier is reached, so participation ends'
    : buffer !== undefined && breakdown.underlierReturn < 0 ? 'the buffer absorbs the whole fall'
    : direction === 'downside' && breakdown.barrierReached === false && breakdown.underlierReturn < 0 ? `the ${downsideOf(note)?.barrier?.observation === 'daily-close' ? 'lowest close' : note.underlier?.kind === 'basket' ? 'basket level' : 'final level'} is not below the downside barrier`
      : `applies only when the return is ${direction === 'upside' ? 'positive' : 'negative'}`
  return contribution === 0
    ? { title, how: `${how} · ${reason}`, value: '0%', muted: true, concept: direction }
    : { title, how, value: signedPercent(contribution), concept: direction }
}

// How much of the fall the buffer absorbs. Downside participation then applies to what is left.
function bufferStep(buffer: number, breakdown: PaymentBreakdown): Omit<CalculationStep, 'n'> {
  const absorbs = breakdown.bufferAbsorbs ?? 0
  const title = 'Buffer'
  if (absorbs === 0) return { title, how: `Absorbs the first ${formatPercent(buffer)} of a fall · applies only when the return is negative`, value: '0%', muted: true, concept: 'buffer' }
  const how = absorbs < buffer ? 'absorbs the whole fall here' : `absorbs ${formatPercent(absorbs)} of the ${formatPercent(-breakdown.underlierReturn)} fall here`
  return { title, how: `Absorbs the first ${formatPercent(buffer)} of a fall · ${how}`, value: `+${formatPercent(absorbs)}`, concept: 'buffer' }
}

// A fall within the buffer, paid as a gain. Beyond the buffer, or on a rise, it pays nothing.
function absoluteReturnStep(rate: number, breakdown: PaymentBreakdown, withBarrier: boolean): Omit<CalculationStep, 'n'> {
  const how = `${formatPercent(rate)} × |${signedPercent(breakdown.underlierReturn)}|`
  const title = 'Absolute return'
  if (breakdown.absoluteReturnApplies) return { title, how, value: signedPercent(breakdown.downsideTerm), concept: 'absolute-return' }
  const past = withBarrier ? 'the level ends below the downside barrier' : 'the fall is beyond the buffer'
  if (breakdown.direction === 'downside') return { title, how: `${how} · ${past}, so it pays no gain`, value: '0%', muted: true, concept: 'absolute-return' }
  // On a rise there is no fall to pay, so the step states the feature, as the buffer step does.
  return { title, how: `Pays ${formatPercent(rate)} of a fall ${withBarrier ? 'that ends at or above the downside barrier' : 'within the buffer'} as a gain · applies only when the return is negative`, value: '0%', muted: true, concept: 'absolute-return' }
}

// Whether the final level, or for a barrier observed daily the lowest close, is below the barrier. Only then does downside participation apply, to the whole fall.
function barrierStep(barrier: Barrier, breakdown: PaymentBreakdown, finalName: string, finalLevel: number): Omit<CalculationStep, 'n'> {
  const { level } = barrier
  const barrierLevel = breakdown.barrierLevel ?? 0
  // A digital barrier observed daily also reports the lowest close, so the barrier's own observation decides which level it read.
  const [observedName, observedLevel] = barrier.observation === 'daily-close' ? ['lowest close', breakdown.lowestClose ?? 0] : [finalName, finalLevel]
  const how = `${formatPercent(level)} × ${formatAmount(breakdown.initialLevel)} · ${observedName} ${formatAmount(observedLevel)} is ${breakdown.barrierReached ? 'below it, so downside participation applies' : 'not below it, so a fall does not reduce principal'}`
  return { title: 'Downside barrier', how, value: formatAmount(barrierLevel), muted: !breakdown.barrierReached, concept: 'barrier' }
}

// Whether the final level, or for a barrier observed daily the highest close, has gone above the upside barrier. Above it, upside participation ends and the rebate, if there is one, is paid. At the barrier it still applies.
function upsideBarrierStep(level: number, breakdown: PaymentBreakdown, finalName: string, finalLevel: number): Omit<CalculationStep, 'n'> {
  const reached = breakdown.upsideBarrierReached === true
  const [observedName, observedLevel] = breakdown.highestClose === undefined ? [finalName, finalLevel] : ['highest close', breakdown.highestClose]
  const how = `${formatPercent(level)} × ${formatAmount(breakdown.initialLevel)} · ${observedName} ${formatAmount(observedLevel)} is ${reached ? 'above it, so upside participation ends' : 'at or below it, so upside participation applies'}`
  return { title: 'Upside barrier', how, value: formatAmount(breakdown.upsideBarrierLevel ?? 0), muted: !reached, concept: 'barrier' }
}

// The fixed return paid in place of upside participation once the upside barrier is reached.
function rebateStep(rebate: number, breakdown: PaymentBreakdown): Omit<CalculationStep, 'n'> {
  const title = 'Rebate'
  if (breakdown.upsideBarrierReached) return { title, how: 'Paid in place of upside participation', value: signedPercent(rebate), concept: 'barrier' }
  return { title, how: `Pays ${formatPercent(rebate)} in place of upside participation · the upside barrier is not reached`, value: '0%', muted: true, concept: 'barrier' }
}

// The two barriers of barrier absolute return, then the absolute return they end and the conditional return they pay. Each barrier
// reads the lowest or highest close when it is observed daily, and the final level otherwise.
function barrierAbsoluteSteps(bothWays: BarrierAbsoluteReturn, b: PaymentBreakdown, finalLevel: number): Array<Omit<CalculationStep, 'n'>> {
  const ba = b.barrierAbsolute!
  const percentOrZero = (value: number) => value === 0 ? '0%' : signedPercent(value)
  const barrierStepFor = (title: string, level: number, barrierLevel: number, seen: [string, number], word: 'below' | 'above', reached: boolean): Omit<CalculationStep, 'n'> => ({
    title,
    how: `${formatPercent(level)} × ${formatAmount(b.initialLevel)} · ${seen[0]} ${formatAmount(seen[1])} is ${reached ? `${word} it, so the absolute return ends` : `not ${word} it, so the absolute return applies`}`,
    value: formatAmount(barrierLevel),
    muted: !reached,
    concept: 'barrier',
  })
  const lowerSeen: [string, number] = bothWays.lowerBarrier.observation === 'daily-close' ? ['lowest close', b.lowestClose ?? finalLevel] : ['final level', finalLevel]
  const upperSeen: [string, number] = bothWays.upperBarrier.observation === 'daily-close' ? ['highest close', b.highestClose ?? finalLevel] : ['final level', finalLevel]
  const absolute = bothWays.rate * Math.abs(b.underlierReturn)
  const how = `${formatPercent(bothWays.rate)} × |${signedPercent(b.underlierReturn)}|`
  const steps: Array<Omit<CalculationStep, 'n'>> = [
    barrierStepFor('Lower barrier', bothWays.lowerBarrier.level, ba.lowerLevel, lowerSeen, 'below', ba.lowerReached),
    barrierStepFor('Upper barrier', bothWays.upperBarrier.level, ba.upperLevel, upperSeen, 'above', ba.upperReached),
    ba.reached
      ? { title: 'Absolute return', how: `${how} · a barrier is reached, so it ends`, value: '0%', muted: true, concept: 'absolute-return' }
      : { title: 'Absolute return', how, value: percentOrZero(absolute), concept: 'absolute-return' },
  ]
  if (bothWays.conditionalReturn !== undefined) {
    steps.push(ba.reached
      ? { title: 'Conditional return', how: 'Paid in place of the absolute return', value: percentOrZero(bothWays.conditionalReturn), concept: 'barrier' }
      : { title: 'Conditional return', how: `Pays ${formatPercent(bothWays.conditionalReturn)} in place of the absolute return · no barrier is reached`, value: '0%', muted: true, concept: 'barrier' })
  }
  return steps
}

// Whether the final level is at or above the digital barrier. Only then is the payment at least principal plus the digital return.
function digitalReturnStep(level: number, breakdown: PaymentBreakdown, finalName: string, finalLevel: number): Omit<CalculationStep, 'n'> {
  const digital = breakdown.digitalReturn!
  const binds = digital.reached && breakdown.unflooredPayment < digital.floor
  const reason = !digital.reached ? 'below it, so the digital return is not paid'
    : binds ? `at or above it, so the payment is at least ${formatAmount(digital.floor)}`
      : `at or above it, so the payment is at least ${formatAmount(digital.floor)} · not binding here`
  return { title: 'Digital return', how: `${formatPercent(level)} × ${formatAmount(breakdown.initialLevel)} = ${formatAmount(digital.barrierLevel)} · ${finalName} ${formatAmount(finalLevel)} is ${reason}`, value: formatAmount(digital.floor), muted: !binds, concept: 'digital-return' }
}

// How a single asset's levels give its return: the lookback level and the averaged final level when the note has them, then the return.
function singleSteps(note: SingleProduct, breakdown: PaymentBreakdown, observedLevels: number[], initialObservations: number[]): Array<Omit<CalculationStep, 'n'>> {
  const name = note.underlier.components[0].asset.name.trim()
  const { determination } = note.underlier
  const initialLevel = initialLevelFrom(determination.initial, initialObservations)
  // Each period's levels and returns are in the table of observed levels, so the step only adds up what counts.
  if (determination.final.kind === 'cliquet') {
    const { periods, cliquetReturn } = cliquetBreakdown(note, observedLevels)
    const signed = (value: number) => `${value < 0 ? '−' : value > 0 ? '+' : ''}${formatPercent(Math.abs(value))}`
    const how = periods.map(({ countedReturn }, index) => index === 0 ? signed(countedReturn) : `${countedReturn < 0 ? '−' : '+'} ${formatPercent(Math.abs(countedReturn))}`).join(' ')
    return [{ title: 'Cliquet return', how, value: signed(cliquetReturn), concept: 'final-level' }]
  }
  const finalLevel = singleFinalLevel(note, observedLevels)
  const steps: Array<Omit<CalculationStep, 'n'>> = []
  if (determination.initial.kind === 'lookback') {
    steps.push({ title: `Lookback level of ${name || 'the underlier'}`, how: `min(${initialObservations.map(formatAmount).join(', ')})`, value: formatAmount(initialLevel), concept: 'initial-level' })
  }
  if (determination.final.kind === 'averaging') {
    steps.push({ title: `Final level of ${name || 'the underlier'}`, how: `(${observedLevels.map(formatAmount).join(' + ')}) ÷ ${observedLevels.length}`, value: formatAmount(finalLevel), concept: 'final-level' })
  }
  steps.push({ title: `${name || 'Underlier'} return`, how: `${formatAmount(finalLevel)} ÷ ${formatAmount(initialLevel)} − 1`, value: signedPercent(breakdown.unadjustedReturn), concept: 'determination' })
  return steps
}

// How the asset returns make the basket return: each weighted and added, by asset or by rank, or the lowest or highest of them.
function basketReturnHow({ rule, components, rankWeights }: BasketBreakdown): string {
  if (rankWeights !== undefined) return rankedReturns(components).map((componentReturn, rank) => `${formatPercent(rankWeights[rank])} × ${signedPercent(componentReturn)}`).join(' + ')
  if (rule === 'weighted') return components.map(({ weight, componentReturn }) => `${formatPercent(weight!)} × ${signedPercent(componentReturn)}`).join(' + ')
  return `${rule === 'worst-of' ? 'min' : 'max'}(${components.map(({ componentReturn }) => signedPercent(componentReturn)).join(', ')})`
}

// How a basket's assets give its level: each asset's averaged final level when the note averages, each asset's return,
// then the basket return, by its rule, and the basket level it moves.
function basketSteps(basket: BasketBreakdown): Array<Omit<CalculationStep, 'n'>> {
  const steps: Array<Omit<CalculationStep, 'n'>> = []
  for (const { asset, observedLevels, finalLevel, initialLevel, componentReturn } of basket.components) {
    if (observedLevels.length > 1) steps.push({ title: `Final level of ${asset}`, how: `(${observedLevels.map(formatAmount).join(' + ')}) ÷ ${observedLevels.length}`, value: formatAmount(finalLevel), concept: 'final-level' })
    steps.push({ title: `${asset} return`, how: `${formatAmount(finalLevel)} ÷ ${formatAmount(initialLevel)} − 1`, value: signedPercent(componentReturn), concept: 'determination' })
  }
  steps.push(
    { title: 'Basket return', how: basketReturnHow(basket), value: signedPercent(basket.basketReturn), concept: 'basket-return' },
    { title: 'Basket level', how: `${formatAmount(basket.levels.initial)} × (1 ${basket.basketReturn < 0 ? '−' : '+'} ${formatPercent(Math.abs(basket.basketReturn))})`, value: formatAmount(basket.levels.final), concept: 'basket-return' },
  )
  return steps
}

// Each range of a tiered range return as levels of the underlier, whether the final level is in it, and which pays: the narrowest that
// holds it. A wider range that also holds it does not pay. Then the payment, which is principal outside every range.
// A rate's ranges are rates themselves, so they need no conversion; stated to three decimal places of a percent, such as 5.125%.
const ratePercent = (fraction: number) => `${(fraction * 100).toLocaleString('en-US', { maximumFractionDigits: 3 })}%`

function tieredRangeSteps(note: Product, tiered: TieredRange, b: PaymentBreakdown, finalName: string, finalLevel: number): Array<Omit<CalculationStep, 'n'>> {
  const t = b.tieredRange!
  const rate = note.underlier?.kind === 'rate'
  const steps = tiered.tiers.map(({ lowerBound, upperBound, amount }, index): Omit<CalculationStep, 'n'> => {
    const reason = index === t.tier ? 'inside it, the narrowest range that holds it, so it pays'
      : t.tier !== undefined && index > t.tier ? `inside it, but range ${t.tier + 1} is narrower` : 'outside it'
    const range = rate ? `${ratePercent(lowerBound)} to ${ratePercent(upperBound)} · ${finalName} ${ratePercent(finalLevel)} is ${reason}`
      : `${formatPercent(lowerBound)} to ${formatPercent(upperBound)} of ${formatAmount(b.initialLevel)} = ${formatAmount(barrierLevelAt(lowerBound, b.initialLevel))} to ${formatAmount(barrierLevelAt(upperBound, b.initialLevel))} · ${finalName} ${formatAmount(finalLevel)} is ${reason}`
    return { title: `Range ${index + 1}`, how: range, value: signedPercent(amount), muted: index !== t.tier, concept: 'tiered-range' }
  })
  steps.push({ title: 'Tiered range return', how: t.tier === undefined ? `${finalName} is outside every range, so nothing is added` : `The return of range ${t.tier + 1}`, value: t.amount === 0 ? '0%' : signedPercent(t.amount), muted: t.tier === undefined, concept: 'tiered-range' })
  steps.push({ title: 'Payment at maturity', how: `${formatAmount(note.principalAmount)} × (1 + ${formatPercent(t.amount)})`, value: formatAmount(b.payment), result: true })
  return steps
}

// The return over the whole term as a return a year, for one payment at maturity.
const annualisedStep = (note: Product, payment: number): Omit<CalculationStep, 'n'> => {
  const years = note.term.months / 12
  return { title: 'Annualised return', how: `(${formatAmount(payment)} ÷ ${formatAmount(note.principalAmount)})^(1 ÷ ${formatAmount(years)} ${years === 1 ? 'year' : 'years'}) − 1`, value: `${formatPercent(annualisedReturn(payment, note.principalAmount, note.term.months))} a year` }
}

// With no underlier nothing is measured: the product repays principal, and on a deposit any minimum return.
export function repaymentSteps(note: Product): CalculationStep[] {
  const { minimumReturn } = note.payoff
  const payment = repaymentOf(note)
  return [
    { title: 'Payment at maturity', how: minimumReturn === undefined ? 'Principal, repaid in full' : `${formatAmount(note.principalAmount)} × (1 + ${formatPercent(minimumReturn)})`, value: formatAmount(payment), result: true, concept: minimumReturn === undefined ? 'payoff' as const : 'minimum-return' as const },
    annualisedStep(note, payment),
  ].map((step, index) => ({ ...step, n: index + 1 }))
}

// The worked calculation of the maturity payment from the observed levels: those on the final dates and, for lookback, those
// from the pricing date on. A basket's levels come measured, asset by asset, in its breakdown. Every number comes from the
// payment breakdown.
export function calculationSteps(note: Product, breakdown: PaymentBreakdown, observedLevels: number[], initialObservations: number[], basket?: BasketBreakdown): CalculationStep[] {
  const b = breakdown
  const principal = note.principalAmount
  if (note.underlier === undefined) return repaymentSteps(note)
  // A rate is read as it is on the final date, by a tiered range return, the only payoff it takes.
  if (note.underlier.kind === 'rate') {
    const tiered = note.payoff.tieredRange
    if (tiered === undefined || b.tieredRange === undefined) return []
    const name = note.underlier.name.trim() || 'the rate'
    return [
      { title: `${name[0].toUpperCase()}${name.slice(1)} on the final date`, how: 'The rate the ranges read, as a rate a year', value: ratePercent(b.tieredRange.level), concept: 'final-level' as const },
      ...tieredRangeSteps(note, tiered, b, 'the rate', b.tieredRange.level),
      annualisedStep(note, b.payment),
    ].map((step, index) => ({ ...step, n: index + 1 }))
  }
  const { principalProtection } = note.payoff
  const cap = upsideOf(note)?.cap
  const buffer = downsideOf(note)?.buffer
  const barrier = downsideOf(note)?.barrier
  const upsideBarrier = upsideOf(note)?.barrier
  const absoluteReturn = downsideOf(note)?.absoluteReturn
  const withCap = cap !== undefined
  const withProtection = principalProtection !== undefined
  const hasDownside = downsideOf(note) !== undefined
  const steps = note.underlier.kind === 'basket' ? basketSteps(basket!) : singleSteps({ ...note, underlier: note.underlier }, b, observedLevels, initialObservations)
  const finalLevel = note.underlier.kind === 'basket' ? basket!.levels.final : singleFinalLevel({ ...note, underlier: note.underlier }, observedLevels)
  // A tiered range return is a payoff of its own, with no participation, cap or floor beside it.
  const tiered = note.payoff.tieredRange
  if (tiered !== undefined) {
    steps.push(...tieredRangeSteps(note, tiered, b, basket ? 'basket level' : 'final level', finalLevel))
    steps.push(annualisedStep(note, b.payment))
    return steps.map((step, index) => ({ ...step, n: index + 1 }))
  }
  const factor = note.redemption.adjustmentFactor ?? 1
  if (factor !== 1) {
    steps.push({ title: 'Adjusted return', how: `${formatAmount(finalLevel)} × ${formatPercent(factor)} ÷ ${formatAmount(b.initialLevel)} − 1`, value: signedPercent(b.underlierReturn), concept: 'adjustment-factor' })
  }
  const bothWays = note.payoff.barrierAbsoluteReturn
  if (bothWays !== undefined) steps.push(...barrierAbsoluteSteps(bothWays, b, finalLevel))
  if (buffer !== undefined) steps.push(bufferStep(buffer, b))
  if (barrier !== undefined) {
    steps.push(barrierStep(barrier, b, basket ? 'basket level' : 'final level', finalLevel))
  }
  // Absolute return comes after the buffer or barrier that decides whether it pays.
  if (absoluteReturn !== undefined) steps.push(absoluteReturnStep(absoluteReturn.rate, b, barrier !== undefined))
  // The upside barrier decides whether upside participation applies, so it comes before the participation steps.
  if (upsideBarrier !== undefined) {
    steps.push(upsideBarrierStep(upsideBarrier.level, b, basket ? 'basket level' : 'final level', finalLevel))
    if (upsideBarrier.rebate !== undefined) steps.push(rebateStep(upsideBarrier.rebate, b))
  }
  // A deposit's floor is its minimum return; a note's is its protection, raised by the digital return while its barrier is met.
  const deposit = note.wrapper === 'deposit'
  const minimum = note.payoff.minimumReturn
  const digital = note.payoff.digitalReturn
  const withFloor = deposit ? minimum !== undefined : withProtection || b.digitalReturn?.reached === true
  steps.push(
    ...(bothWays !== undefined ? [] : [participationStep(note, b, 'downside'), participationStep(note, b, 'upside')]),
    // With nothing selected the step only restates principal, so it is muted like the steps above it. Without a cap or protection there is no
    // limit for it to come before, so it is named for what it adds up.
    { title: withCap ? 'Payment before cap' : deposit ? 'Payment before minimum' : withProtection ? 'Payment before protection' : bothWays !== undefined ? 'Payment from absolute return' : 'Payment from participation', how: `${formatAmount(principal)} × (1 ${b.participatedReturn < 0 ? '−' : '+'} ${formatPercent(Math.abs(b.participatedReturn))})`, value: formatAmount(b.uncappedPayment), muted: bothWays === undefined && upsideOf(note) === undefined && !hasDownside },
  )
  if (withCap) steps.push({ title: 'Cap', how: `${formatAmount(principal)} × (1 + ${formatPercent(cap)}) · ${b.capApplies ? 'applies here' : absoluteReturn !== undefined && b.direction === 'downside' ? 'limits a rise only' : 'not binding here'}`, value: formatAmount(b.capAmount ?? 0), muted: !b.capApplies, concept: 'cap' })
  if (deposit) {
    steps.push(minimum !== undefined
      ? { title: 'Minimum return', how: `${formatAmount(principal)} × (1 + ${formatPercent(minimum)}) · ${b.floorApplies ? 'applies here' : 'not binding here'}`, value: formatAmount(b.floor), muted: !b.floorApplies, concept: 'minimum-return' }
      : { title: 'Minimum return', how: 'Not added. A deposit repays principal in full, so the payment is never below it', value: 'Not added', muted: true, concept: 'minimum-return' })
  } else {
    // The digital return is a floor of its own, so the protection step states only the protection's.
    // Observed on every close it reads the lowest close in place of the final level.
    if (digital !== undefined) {
      const [seenName, seenLevel] = digital.barrier.observation === 'daily-close' ? ['lowest close', b.lowestClose ?? 0]
        : [basket ? 'basket level' : 'final level', finalLevel]
      steps.push(digitalReturnStep(digital.barrier.level, b, seenName, seenLevel))
    }
    const protectionFloor = principal * (principalProtection ?? 0)
    steps.push(withProtection
      ? { title: 'Protection floor', how: `${formatPercent(principalProtection)} × ${formatAmount(principal)} · ${protectionFloor > b.unflooredPayment ? 'applies here' : 'not binding here'}`, value: formatAmount(protectionFloor), muted: !(protectionFloor > b.unflooredPayment), concept: 'protection' }
      : { title: 'Protection floor', how: hasDownside ? `Not added, so some or all of the principal can be lost${b.fixedPayment === undefined ? '' : ', but not the fixed payment'}` : 'Not added. Without downside participation, a fall does not reduce principal', value: 'Not added', muted: true, concept: 'protection' })
  }
  // The closing step names the amounts it combines, in the payment rule's words. Without a floor, a note's payment cannot fall
  // below zero; a deposit's cannot fall below principal, which nothing reduces.
  const limits = [
    withCap ? `capped at ${formatAmount(b.capAmount ?? 0)}` : '',
    withFloor ? `floored at ${formatAmount(b.floor)}` : deposit ? '' : 'not below zero',
  ].filter(Boolean)
  const combine = limits.length ? `${formatAmount(b.uncappedPayment)}, ${limits.join(' and ')}` : `Same as the payment before minimum`
  if (b.fixedPayment === undefined) steps.push({ title: 'Payment at maturity', how: combine, value: formatAmount(b.payment), result: true })
  else {
    // Added after the floor, so what the rest pays is stated first.
    const rest = formatAmount(Math.max(b.floor, b.unflooredPayment))
    steps.push(
      { title: 'Payment before the fixed payment', how: combine, value: rest },
      { title: 'Fixed payment', how: `${fixedPaymentPercent(note.payoff.fixedPayment!)} × ${formatAmount(principal)}, whatever the underlier does`, value: `+${formatAmount(b.fixedPayment)}`, concept: 'fixed-payment' },
      { title: 'Payment at maturity', how: `${rest} + ${formatAmount(b.fixedPayment)}`, value: formatAmount(b.payment), result: true },
    )
  }
  if (note.settlement === 'delivery') steps.push(deliveryStep(note, deliveryFrom(note, b, finalLevel, basket)))
  // Derived from the term, as issuers state an annual yield beside each payment. It is not a term of the product.
  steps.push(annualisedStep(note, b.payment))
  return steps.map((step, index) => ({ ...step, how: inReturnWords(note, step.how), n: index + 1 }))
}
