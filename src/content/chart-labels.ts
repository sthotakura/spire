import { autocallOf, callAmountAtReview, callReviewCount, cliquetOf, couponPerReview, downsideOf, maturityPayment, triggerAtReview, upsideOf, type Product } from '../domain/note'
import { inReturnWords } from './cliquet'
import type { ConceptId } from './concepts'

const amount = (value: number) => Number.isFinite(value) ? value.toLocaleString('en-US', { maximumFractionDigits: 2 }) : '—'
const percent = (fraction: number) => Number.isFinite(fraction) ? `${(fraction * 100).toLocaleString('en-US', { maximumFractionDigits: 2 })}%` : '—'
// A rate applied to a 1% move, so 150% participation reads as 1.5%.
const perPoint = (rate: number) => Number.isFinite(rate) ? `${rate.toLocaleString('en-US', { maximumFractionDigits: 4 })}%` : '—'

// What the chart says beside each piece of the payoff line, keyed by the concept that sets the payment there, so the chart
// explains itself without a colour key. Each says what the piece does, in the product's own terms. `lowest` labels the
// payment at a fall to zero when nothing floors it above zero.
// `upside-barrier` labels the piece an upside barrier sets. It is the barrier concept, but a note can also have a barrier on
// downside participation, and each piece needs its own label.
// `breach` labels the dashed line a barrier observed on every close adds: the payment had the barrier been reached on an earlier close.
// `event-below` and `event-above` label the flat pieces barrier absolute return pays beyond each barrier.
// `upside-breach` is the label for an upside barrier's other path when a downside barrier has one too, so each side says its own.
export type PayoffLabelKey = ConceptId | 'lowest' | 'upside-barrier' | 'breach' | 'upside-breach' | 'event-below' | 'event-above'

// A floating coupon's last coupon is at the last review's reference rate, `lastReferenceRate`, and a range accrual's at the last period's
// share of days in range, `lastAccrualShare`, which the scenario gives.
export function payoffLabels(product: Product, lastReferenceRate?: number, lastAccrualShare?: number): Partial<Record<PayoffLabelKey, string>> {
  const labels: Partial<Record<PayoffLabelKey, string>> = {}
  const principal = product.principalAmount
  const upside = upsideOf(product)
  const downside = downsideOf(product)
  const { principalProtection, minimumReturn } = product.payoff

  const { fixedPayment } = product.payoff
  labels.payoff = fixedPayment === undefined ? `Repays principal ${amount(principal)}` : `Pays ${amount(principal * (1 + fixedPayment))}`
  // A tiered range return pays a fixed amount in each range, narrowest first, and principal outside them.
  const tiered = product.payoff.tieredRange
  if (tiered !== undefined) {
    const paid = tiered.tiers.map(({ amount: tierAmount }) => amount(principal * (1 + tierAmount)))
    labels['tiered-range'] = paid.length === 1 ? `Pays ${paid[0]} in its range` : `Pays ${paid.slice(0, -1).join(', ')} or ${paid.at(-1)} by range`
  }
  // Barrier absolute return pays the absolute return between the barriers and a fixed return beyond them.
  const bothWays = product.payoff.barrierAbsoluteReturn
  if (bothWays !== undefined) {
    const fixed = bothWays.conditionalReturn !== undefined && bothWays.conditionalReturn > 0 ? `pays a fixed ${amount(principal * (1 + bothWays.conditionalReturn))}` : 'adds nothing'
    labels['absolute-return'] = `Each 1% move, up or down, adds ${perPoint(bothWays.rate)}`
    labels['event-below'] = `Below −${percent(1 - bothWays.lowerBarrier.level)} it ${fixed}`
    labels['event-above'] = `Above +${percent(bothWays.upperBarrier.level - 1)} it ${fixed}`
    if (bothWays.lowerBarrier.observation === 'daily-close' || bothWays.upperBarrier.observation === 'daily-close') labels.breach = `If a close went beyond a barrier, it ${fixed}, even after a return inside the range`
  }
  if (upside) {
    const barrier = upside.barrier
    const digitalMeasure = upside.measuredFrom === 'digital-return' ? product.payoff.digitalReturn?.amount : undefined
    labels.upside = digitalMeasure !== undefined ? `Each 1% rise beyond +${percent(digitalMeasure)} adds ${perPoint(upside.rate)}`
      : `Each 1% rise${barrier === undefined ? '' : ` up to +${percent(barrier.level - 1)}`} adds ${perPoint(upside.rate)}`
    // The rebate, or nothing added, from the barrier level on.
    // Observed on every close, the barrier is reached by any close at the level, so the dashed line is the payment after one did.
    if (barrier !== undefined) {
      const fixed = barrier.rebate === undefined ? 'adds nothing' : `pays a fixed ${amount(principal * (1 + barrier.rebate))}`
      labels['upside-barrier'] = barrier.rebate === undefined ? `Above +${percent(barrier.level - 1)} a rise adds nothing` : `Above +${percent(barrier.level - 1)} it pays a fixed ${amount(principal * (1 + barrier.rebate))}`
      if (barrier.observation === 'daily-close') labels[downside?.barrier?.observation === 'daily-close' ? 'upside-breach' : 'breach'] = `If a close went above +${percent(barrier.level - 1)}, it ${fixed}, even after a fall`
    }
    // The horizontal axis ends at +100%. A cap reached beyond it is said where it is reached.
    if (upside.cap !== undefined) {
      const reachedAt = digitalMeasure !== undefined ? digitalMeasure + (upside.cap - digitalMeasure) / upside.rate : upside.cap / upside.rate
      labels.cap = `Capped at ${amount(principal * (1 + upside.cap))}${reachedAt > 1 ? `, reached at +${percent(reachedAt)}` : ''}`
    }
  }
  if (downside) {
    const { buffer, barrier, absoluteReturn, rate } = downside
    if (buffer !== undefined) {
      labels.buffer = `A fall of up to ${percent(buffer)} ${fixedPayment === undefined ? 'repays principal' : `pays ${amount(principal * (1 + fixedPayment))}`}`
      labels.downside = `A fall past ${percent(buffer)} loses ${perPoint(rate)} per 1% beyond it`
    } else if (barrier !== undefined) {
      labels.barrier = barrier.observation === 'daily-close' ? `A fall of up to ${percent(1 - barrier.level)} repays principal if no close went past it` : `A fall of up to ${percent(1 - barrier.level)} repays principal`
      labels.downside = `A fall past ${percent(1 - barrier.level)} loses ${perPoint(rate)} per 1% of the whole fall`
      if (barrier.observation === 'daily-close') labels.breach = `If a close fell past ${percent(1 - barrier.level)}, every 1% fall loses ${perPoint(rate)}`
    } else labels.downside = `Each 1% fall loses ${perPoint(rate)}`
    // Absolute return pays the falls downside participation does not reach: up to the buffer, or down to the barrier.
    const reach = buffer ?? (barrier !== undefined ? 1 - barrier.level : undefined)
    if (absoluteReturn !== undefined && reach !== undefined) {
      labels['absolute-return'] = absoluteReturn.rate === 1 ? `A fall of up to ${percent(reach)} is paid as a gain` : `A fall of up to ${percent(reach)} pays ${percent(absoluteReturn.rate)} of it as a gain`
    }
    // The lowest payment is at a fall to zero. Without a floor it can still be above zero, as with a buffer.
    const lowest = maturityPayment(product, { initial: 1, final: 0 })
    // A cliquet's sum can be below −100%, so what a return of −100% pays is not its lowest payment.
    if (principalProtection === undefined && lowest > 0 && cliquetOf(product) === undefined) labels.lowest = `Lowest payment ${amount(lowest)}`
  }
  // A final review that is also a call pays principal plus the call amount at and above its trigger, in place of the payoff.
  const autocall = autocallOf(product.redemption)
  const reviews = callReviewCount(product)
  if (autocall !== undefined && autocall.callOnFinalReview && reviews !== undefined) {
    labels['final-call'] = `At or above ${percent(triggerAtReview(autocall, reviews))} of the initial level the final review calls it, paying ${amount(principal * (1 + callAmountAtReview(autocall, product.term.months)))}`
  }
  if (principalProtection !== undefined) labels.protection = `Never below ${amount(principal * principalProtection)}`
  const digital = product.payoff.digitalReturn
  if (digital !== undefined) {
    const daily = digital.barrier.observation === 'daily-close'
    labels['digital-return'] = `At or above ${percent(digital.barrier.level)} of the initial level it pays at least ${amount(principal * (1 + digital.amount))}${daily ? ' if no close went below it' : ''}`
    // The dashed path takes every daily barrier as reached, so with a daily downside barrier its label already says what that path pays.
    if (daily && labels.breach === undefined) labels.breach = `If a close fell below ${percent(digital.barrier.level)}, the digital return is lost`
  }
  if (minimumReturn !== undefined) labels['minimum-return'] = `Never below ${amount(principal * (1 + minimumReturn))}`
  // The line at the end of the term adds the last review's coupon at and above the coupon barrier, so the pieces that repay principal or
  // state a fixed amount say so: a cap of 1,300 is drawn at 1,350 with a coupon of 50.
  if (product.coupon !== undefined) {
    const { barrier } = product.coupon
    const plus = `, plus the last coupon ${amount(couponPerReview(product, lastReferenceRate, lastAccrualShare))}${barrier === undefined ? '' : ` at or above ${percent(barrier)}`}`
    for (const key of ['payoff', 'buffer', 'barrier', 'cap', 'digital-return', 'upside-barrier', 'event-below', 'event-above'] as const) if (labels[key] !== undefined) labels[key] += plus
  }
  for (const [key, text] of Object.entries(labels)) labels[key as PayoffLabelKey] = inReturnWords(product, text)
  return labels
}
