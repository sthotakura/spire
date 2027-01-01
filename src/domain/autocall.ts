import { amortizationSchedule, type Instalment } from './amortization'
import { autocallOf, holderPutOf, barrierLevelAt, callAmountAtReview, callReviewCount, callReviewMonth, couponAtRate, couponPerReview, couponRateOn, downsideOf, floatingRateOf, inInitialFixedPeriod, issuerCallOf, referenceRateLimits, lastCallReview, maturityPayment, mechanismReviewCount, reviewDates, scheduleReviews, triggerAtReview, paymentBreakdown, refuseLevels, repaymentOf, validateProduct, type DeterminedLevels, type NoLevels, type PaymentBreakdown, type Product } from './note'

// The level at or above which the final review calls the product, from the determined initial level. Undefined when the final review
// is not a call.
export function finalCallLevel(note: Product, initialLevel: number): number | undefined {
  const autocall = autocallOf(note.redemption)
  const reviews = callReviewCount(note)
  if (autocall === undefined || !autocall.callOnFinalReview || reviews === undefined) return undefined
  return barrierLevelAt(triggerAtReview(autocall, reviews), initialLevel)
}

// The coupon barrier as an underlier level, from the determined initial level. Undefined when the product has no coupon, or a fixed
// coupon, which has no barrier.
export const couponBarrierLevel = (note: Product, initialLevel: number): number | undefined =>
  note.coupon?.barrier === undefined ? undefined : barrierLevelAt(note.coupon.barrier, initialLevel)

// What the product pays at the end of its term for a final level, if no earlier review called it: the payoff, or, when the final
// review is a call and the final level is at or above its trigger, principal plus the call amount. With a contingent coupon, a final
// level at or above the coupon barrier adds the last review's own coupon; coupons remembered from earlier reviews depend on the path, so
// they are left out. A non-contingent coupon adds the last coupon at every level; a floating one at the last review's reference rate,
// `levels.lastReferenceRate`, and a range accrual at the last period's share of days in range, `levels.lastAccrualShare`. This is the
// payment the payoff chart draws against the final
// level. It equals the maturity payment when the final review is not a call and there is no coupon.
//
// With no underlier there is no level to state: the product repays principal, with the last coupon.
export function paymentAtEnd(note: Product, levels: DeterminedLevels | NoLevels): number {
  if (note.underlier === undefined) refuseLevels(levels)
  // An amortizing product's last instalment does not depend on the final level.
  const last = amortizationSchedule(note).at(-1)
  if (last !== undefined) return last.amount
  const autocall = autocallOf(note.redemption)
  // Only a level of the underlier is compared below, so with none these are undefined and unread.
  const { initial, final } = levels as DeterminedLevels
  const call = finalCallLevel(note, initial)
  const couponBarrier = couponBarrierLevel(note, initial)
  const coupon = note.coupon !== undefined && (couponBarrier === undefined || final >= couponBarrier) ? couponPerReview(note, levels.lastReferenceRate, levels.lastAccrualShare) : 0
  if (autocall !== undefined && call !== undefined && final >= call) {
    return note.principalAmount * (1 + callAmountAtReview(autocall, note.term.months)) + coupon
  }
  return maturityPayment(note, levels) + coupon
}

// One review at which the call is tested, as the call reads it.
export interface ReviewTest {
  // Numbered from 1, among the call's reviews.
  review: number
  // Its month from the start of the term.
  month: number
  // The level of the underlier on the review: the asset's, or the basket level for a basket.
  level: number
  // The trigger as an underlier level on this review, and whether the review's level is at or above it.
  triggerLevel: number
  called: boolean
  // What a call on this review would pay above principal, as a fraction of principal.
  callAmount: number
}

// One review on which the coupon is tested, or for a fixed coupon paid. A contingent coupon's test has a level and a barrier level; a
// fixed coupon's has neither, since it reads no level.
export type CouponTest = CouponPayment & ({ level: number; barrierLevel: number } | { level: undefined; barrierLevel: undefined })

interface CouponPayment {
  // Numbered from 1, among the coupon's reviews.
  review: number
  // Its month from the start of the term.
  month: number
  // Whether the review's level is at or above the coupon barrier, as an underlier level from the determined initial level. The last
  // review reads the determined final level. A fixed coupon has no barrier, and every review meets it.
  met: boolean
  // The number of coupons the review pays: its own and, with memory, those missed before it. Zero when it misses the barrier.
  coupons: number
  // The coupon rate a year on this review: the fixed rate, an initial fixed period's in that period, or a floating rate from the review's reference rate, within its bounds.
  rate: number
  // For a floating rate, the review's reference rate a year, as the scenario gives it. Absent on a review in an initial fixed period.
  referenceRate?: number
  // For a range accrual, the share of the period's days in range, from 0 to 1, as the scenario gives it.
  accrualShare?: number
  // What the review pays in coupons, as an amount.
  paid: number
  // With memory, the coupons missed so far and not yet paid, after this review. Zero without memory, since a missed coupon is lost.
  remembered: number
}

// One date on which the product pays, by month from the start of the term.
export interface Payment {
  month: number
  // The coupons paid on this date, with any remembered ones.
  coupon: number
  // The call or the payoff, on the date the product ends. Zero on the dates before it.
  redemption: number
  // Coupon plus redemption.
  amount: number
}

// How the product ends. A bullet product ends at maturity; an autocall ends on the first review that calls it, or at maturity.
export interface RedemptionOutcome {
  // The number of the review the product was called on, among the reviews of the mechanism that ended it, or undefined when it ran to
  // the end of the term.
  calledAtReview?: number
  // The mechanism that ended the product early, if one did.
  endedBy?: 'autocall' | 'issuer-call' | 'holder-put'
  // The review the scenario has the issuer call on, when something else ended the product before it.
  issuerCallNotReached?: number
  // The review the scenario has the holder put on, when something else ended the product before it.
  holderPutNotReached?: number
  // The holder's put that ended the product: the level on its review, and the maturity formula read at that level, which is what it pays.
  put?: { level: number; breakdown: PaymentBreakdown }
  // The number of the call's reviews, the last of which is the end of the term: one for a bullet product.
  reviews: number
  // The call reviews up to and including the call, or every call review that is tested when there is none. An issuer call has no
  // tests: nothing reads a level for it.
  tests: ReviewTest[]
  // How long the product lasted, in months: the term unless it was called.
  months: number
  // What the product paid when it ended, on the review that called it or at maturity, including the coupon of a coupon review on that date.
  payment: number
  // What the payoff pays at the end of the term from the final levels, whether or not the product got there: the payment if it is
  // held to maturity. Undefined for an amortizing product, which has no payoff and reads no level, since nothing is outstanding at maturity,
  // and for a product with no underlier, whose payment at maturity is in `payments`.
  maturity?: PaymentBreakdown
  // The coupon tests, from the first coupon review to the last one on or before the date the product ended. Empty without a coupon.
  coupons: CouponTest[]
  // Everything the product paid over its life: the coupons on the dates before it ended, and the payment.
  totalPaid: number
  // What it paid and when: each earlier date that paid a coupon, and the date it ended, even if that paid nothing. They add up to totalPaid.
  // With amortization, each instalment, its principal under redemption.
  payments: Payment[]
  // The instalments of an amortizing product, which its payments repeat with what was outstanding. Undefined when it does not amortize.
  instalments?: Instalment[]
}

// What the scenario chooses and states beyond the levels: the issuer's call, the holder's put, a floating coupon's reference rates and a
// range accrual's shares of days in range.
export interface ScenarioChoices {
  // The number of the issuer call's review the issuer calls on, or undefined when it does not call.
  issuerCallsOnReview?: number
  // The holder put's review the holder puts on, and the level on it, or undefined when the holder does not put. The level is stated only
  // for a put review that no autocall or coupon reads: on one that is also among reviewDates, the put reads that date's review level.
  holderPut?: { review: number; level?: number }
  // The reference rates a year for each coupon review before the last, in order, for a floating coupon. After an initial fixed period,
  // for each floating review before the last: a fixed review takes none.
  referenceRates?: number[]
  // The share of days in range, from 0 to 1, for each coupon review before the last, in order, for a range accrual coupon.
  accrualShares?: number[]
}

// How a product ends in a scenario, and what its coupon pays. `reviewLevels` are the levels of the underlier on each date before the
// last of reviewDates, in order: the dates an autocall or a coupon reads, a date on both once. Each is the asset's level, or for a
// basket its level from basketLevelFrom. `levels` are the determined levels the payoff reads at the end of the term, as for
// paymentBreakdown, and the last date reads the final level. An autocall is called on the first call review at or above the trigger,
// after which no date is read. The last call review is the end of the term: it pays the payoff, unless the product also calls on the
// final review, in which case the final level is tested against the trigger like any other review.
//
// An issuer call reads no level. The issuer's choice is a scenario input, `choices.issuerCallsOnReview`: the number of the call review
// it calls on, or undefined when it does not call, and the product runs to maturity.
//
// A holder put is the holder's choice, `choices.holderPut`: the put review and the level on it. The level is read only for the payment,
// which is the maturity formula at that level (docs/holder-put.md). On a put review that is also among reviewDates the level is that
// date's review level, so the two cannot disagree.
//
// With more than one, the product ends on the earliest, compared by month since each has its own reviews. On a month that is more than
// one, the issuer's call comes first, then the holder's put, and no level is read for the autocall. The issuer ahead of an automatic
// call follows the one rule found in a filing: a call notice sent on the day an automatic call is triggered governs; the issuer ahead of
// the holder is stated in two (docs/early-redemption-rights.md). The holder ahead of the autocall is an assumption: a party's notice is
// given before the date, so it comes before an automatic test of that date's level.
//
// A coupon is tested on each of its reviews up to the date the product ends. A coupon review on that date pays with the call or the
// maturity payment; the ones before pay on their own. A non-contingent coupon reads no level, so its reviews are not among reviewDates:
// each pays.
//
// A downside barrier observed daily is read at maturity only, so a call pays the same whether or not it was reached. The review levels are
// closes in the period it is observed over, so the lowest close is no higher than any of them, those after a call included: a scenario
// describes the whole term. When none is stated it is the lowest level the scenario states (docs/daily-observation.md).
//
// A product with no underlier states no level: `reviewLevels` is empty, and `levels` holds only what its coupon reads.
//
// A floating coupon's rate on each review comes from its reference rate. `referenceRates` are the reference rates a year for each coupon
// review before the last, in order, and `levels.lastReferenceRate` the last one's, as the review levels and the final level are. The
// scenario gives every review's rate, but only those up to the date the product ends are read: a rate after a call changes nothing.
//
// A range accrual coupon pays each review in proportion to the share of its period's days in range: `choices.accrualShares` for the
// reviews before the last and `levels.lastAccrualShare` for the last, read in the same way as the reference rates.
export function redemptionOutcome(note: Product, reviewLevels: number[], levels: DeterminedLevels | NoLevels, choices: ScenarioChoices = {}): RedemptionOutcome {
  const { issuerCallsOnReview, holderPut: putChoice, referenceRates, accrualShares } = choices
  const errors = validateProduct(note)
  if (errors.length) throw new Error(errors.join(' '))
  if (note.underlier === undefined) refuseLevels(levels)
  const reviews = callReviewCount(note)!
  const dates = reviewDates(note)
  const before = Math.max(dates.length - 1, 0)
  const autocall = autocallOf(note.redemption)
  const issuerCall = issuerCallOf(note.redemption)
  const holderPut = holderPutOf(note.redemption)
  if (reviewLevels.length !== before) {
    if (!dates.length) throw new Error(issuerCall !== undefined ? 'An issuer call with no coupon reads no review levels.' : holderPut !== undefined ? 'A holder put with no autocall or contingent coupon reads no review levels: the put date’s level is stated with the put.' : 'A product with no autocall or coupon has no reviews before the last.')
    throw new Error(`Expected a level for each of ${before} reviews before the last.`)
  }
  if (reviewLevels.some((level) => !Number.isFinite(level) || level < 0)) throw new Error('Review levels must be zero or greater.')
  if (issuerCallsOnReview !== undefined && issuerCall === undefined) throw new Error('Only an issuer call is called by the issuer.')
  if (putChoice !== undefined && holderPut === undefined) throw new Error('Only a holder put is put by the holder.')
  const allRates = referenceRatesOf(note, referenceRates, levels.lastReferenceRate)
  const allShares = accrualSharesOf(note, accrualShares, levels.lastAccrualShare)
  // An amortizing product reads no level, so the payoff's levels are not checked, and is not called: it pays its instalments to the end of the term.
  const instalments = amortizationSchedule(note)
  if (instalments.length) {
    const rate = couponRateOn(note.coupon!.rate)
    const coupons = instalments.map(({ review, month, coupon }): CouponTest => ({ review, month, level: undefined, barrierLevel: undefined, met: true, coupons: 1, rate, paid: coupon, remembered: 0 }))
    const payments = instalments.map(({ month, coupon, principal, amount }): Payment => ({ month, coupon, redemption: principal, amount }))
    return { reviews, tests: [], months: note.term.months, payment: payments.at(-1)!.amount, coupons, totalPaid: payments.reduce((sum, { amount }) => sum + amount, 0), payments, instalments }
  }
  const maturity = note.underlier === undefined ? undefined : paymentBreakdown(note, withLowestReview(note, reviewLevels, levels as DeterminedLevels))
  // Only a call, a put or a coupon that reads the underlier uses these, so with none they are undefined and unread.
  const { initial, final } = levels as DeterminedLevels
  const levelOn = (index: number) => (index < before ? reviewLevels[index] : final)

  const tests: ReviewTest[] = []
  let called: { review: number; month: number; callAmount: number } | undefined
  if (issuerCall !== undefined && issuerCallsOnReview !== undefined) {
    const last = lastCallReview(issuerCall, mechanismReviewCount(note.term, issuerCall)!)
    if (!Number.isInteger(issuerCallsOnReview) || issuerCallsOnReview < 1 || issuerCallsOnReview > last) throw new Error(`The issuer can call on reviews 1 to ${last}.`)
    const month = callReviewMonth(issuerCall, issuerCallsOnReview)
    called = { review: issuerCallsOnReview, month, callAmount: callAmountAtReview(issuerCall, month) }
  }
  const issuerChoice = called
  let holderChoice: { review: number; month: number; callAmount: number; level: number; breakdown: PaymentBreakdown } | undefined
  if (holderPut !== undefined && putChoice !== undefined) {
    const last = lastCallReview(holderPut, mechanismReviewCount(note.term, holderPut)!)
    const { review } = putChoice
    if (!Number.isInteger(review) || review < 1 || review > last) throw new Error(`The holder can put on reviews 1 to ${last}.`)
    const month = callReviewMonth(holderPut, review)
    const read = dates.findIndex((date) => date.month === month)
    if (read !== -1 && putChoice.level !== undefined) throw new Error('A put review that is also an autocall or coupon review reads that review’s level.')
    const level = read === -1 ? putChoice.level : reviewLevels[read]
    if (level === undefined || !Number.isFinite(level) || level < 0) throw new Error('The level on the put review must be zero or greater.')
    holderChoice = { review, month, callAmount: 0, level, breakdown: paymentBreakdown(note, { initial, final: level }) }
  }
  // The issuer's call comes before the holder's put on the same month.
  const chosen = holderChoice !== undefined && (issuerChoice === undefined || holderChoice.month < issuerChoice.month) ? holderChoice : issuerChoice
  called = chosen
  if (autocall !== undefined) {
    for (const [index, { call: review, month }] of dates.entries()) {
      if (chosen !== undefined && month >= chosen.month) break
      // The last review is the end of the term and is not tested, unless the final review is a call too.
      if (review === undefined || (review === reviews && !autocall.callOnFinalReview)) continue
      const level = levelOn(index)
      const triggerLevel = barrierLevelAt(triggerAtReview(autocall, review), initial)
      const test = { review, month, level, triggerLevel, called: level >= triggerLevel, callAmount: callAmountAtReview(autocall, month) }
      tests.push(test)
      if (test.called) {
        called = test
        break
      }
    }
  }

  const months = called?.month ?? note.term.months
  const couponReviews = note.coupon?.barrier === undefined
    ? (note.coupon === undefined ? [] : scheduleReviews(note.term, note.coupon.schedule) ?? []).filter(({ month }) => month <= months)
    : dates.flatMap((date, index) => (date.coupon !== undefined && date.month <= months ? [{ review: date.coupon, month: date.month, level: levelOn(index) }] : []))
  const coupons = couponTests(note, couponReviews, initial, allRates, allShares)
  const ending = coupons.find((test) => test.month === months)?.paid ?? 0
  const earlier = coupons.filter((test) => test.month < months && test.paid > 0).map(({ month, paid }): Payment => ({ month, coupon: paid, redemption: 0, amount: paid }))
  const endedBy = called === undefined ? undefined : called === issuerChoice ? 'issuer-call' as const : called === holderChoice ? 'holder-put' as const : 'autocall' as const
  const paidAtEnd = holderChoice !== undefined && endedBy === 'holder-put' ? holderChoice.breakdown.payment : called ? note.principalAmount * (1 + called.callAmount) : maturity?.payment ?? repaymentOf(note)
  const payment = paidAtEnd + ending
  const payments = [...earlier, { month: months, coupon: ending, redemption: paidAtEnd, amount: payment }]
  return {
    calledAtReview: called?.review,
    endedBy,
    issuerCallNotReached: issuerChoice !== undefined && endedBy !== 'issuer-call' ? issuerChoice.review : undefined,
    holderPutNotReached: holderChoice !== undefined && endedBy !== 'holder-put' ? holderChoice.review : undefined,
    ...(holderChoice !== undefined && endedBy === 'holder-put' ? { put: { level: holderChoice.level, breakdown: holderChoice.breakdown } } : {}),
    reviews,
    tests,
    months,
    payment,
    maturity,
    coupons,
    totalPaid: payments.reduce((sum, { amount }) => sum + amount, 0),
    payments,
  }
}

// The levels at the end of the term, with the lowest close no higher than any review level, for a downside barrier observed daily.
function withLowestReview(note: Product, reviewLevels: number[], levels: DeterminedLevels): DeterminedLevels {
  if (downsideOf(note)?.barrier?.observation !== 'daily-close' || !reviewLevels.length) return levels
  const lowestReview = Math.min(...reviewLevels)
  if (levels.lowestClose !== undefined && levels.lowestClose > lowestReview) throw new Error('Lowest close must be no higher than any review level.')
  return { ...levels, lowestClose: levels.lowestClose ?? Math.min(levels.initial, levels.final, lowestReview) }
}

// Every coupon review's reference rate, in order, for a floating coupon: those before the last and the last. A review in an initial fixed
// period has none, so its place is undefined. Undefined for a fixed rate, which takes none. Each is checked against this reference's limits.
function referenceRatesOf(note: Product, before: number[] | undefined, last: number | undefined): Array<number | undefined> | undefined {
  const floating = note.coupon === undefined ? undefined : floatingRateOf(note.coupon)
  if (floating === undefined) {
    if (before !== undefined || last !== undefined) throw new Error('Only a floating coupon reads reference rates.')
    return undefined
  }
  const reviews = scheduleReviews(note.term, note.coupon!.schedule)!
  const fixed = reviews.filter(({ month }) => inInitialFixedPeriod(note.coupon!, month))
  const count = reviews.length - fixed.length
  if (before === undefined || before.length !== count - 1 || last === undefined) throw new Error(`Expected a reference rate for each of the ${count} ${fixed.length ? 'floating ' : ''}coupon reviews.`)
  const rates = [...before, last]
  const { min, max } = referenceRateLimits
  if (rates.some((rate) => !Number.isFinite(rate) || rate < min || rate > max)) throw new Error('Each reference rate must be between −5% and 20% a year.')
  return [...fixed.map(() => undefined), ...rates]
}

// Every coupon review's share of days in range, in order, for a range accrual: those before the last and the last. Undefined for any other
// coupon, which takes none. Each is from 0 to 1.
function accrualSharesOf(note: Product, before: number[] | undefined, last: number | undefined): number[] | undefined {
  if (note.coupon?.accrual === undefined) {
    if (before !== undefined || last !== undefined) throw new Error('Only a range accrual coupon reads shares of days in range.')
    return undefined
  }
  const count = scheduleReviews(note.term, note.coupon.schedule)!.length
  if (before === undefined || before.length !== count - 1 || last === undefined) throw new Error(`Expected a share of days in range for each of the ${count} coupon reviews.`)
  const shares = [...before, last]
  if (shares.some((share) => !Number.isFinite(share) || share < 0 || share > 1)) throw new Error('Each share of days in range must be between 0% and 100%.')
  return shares
}

// The coupon on each of its reviews, in order, from its level. A review at or above the barrier pays its coupon and, with memory, every
// coupon missed before it; a review below it pays nothing, and with memory its coupon is remembered. Every review of a non-contingent
// coupon pays: a floating one at its own review's rate, from `referenceRates`, numbered as the coupon's reviews, or at the stated rate in
// an initial fixed period, and a range accrual in proportion to its review's share of days in range, from `accrualShares`.
function couponTests(note: Product, reviews: Array<{ review: number; month: number; level?: number }>, initialLevel: number, referenceRates?: Array<number | undefined>, accrualShares?: number[]): CouponTest[] {
  const { coupon } = note
  if (coupon === undefined) return []
  const barrierLevel = coupon.barrier === undefined ? undefined : barrierLevelAt(coupon.barrier, initialLevel)
  let remembered = 0
  return reviews.map(({ review, month, level }): CouponTest => {
    // A contingent coupon's reviews are the dates it reads a level on, so each has one.
    const read = barrierLevel === undefined || level === undefined ? { level: undefined, barrierLevel: undefined } : { level, barrierLevel }
    const met = read.barrierLevel === undefined || read.level >= read.barrierLevel
    const coupons = met ? 1 + remembered : 0
    remembered = met ? 0 : coupon.memory ? remembered + 1 : 0
    const referenceRate = referenceRates?.[review - 1]
    const accrualShare = accrualShares?.[review - 1]
    const rate = inInitialFixedPeriod(coupon, month) ? coupon.initialFixedPeriod!.rate : couponRateOn(coupon.rate, referenceRate)
    return { review, month, ...read, met, coupons, rate, ...(referenceRate === undefined ? {} : { referenceRate }), ...(accrualShare === undefined ? {} : { accrualShare }), paid: coupons * couponAtRate(note, rate, accrualShare), remembered }
  })
}

// The rate a year at which the payments, each discounted from its month, add up to the principal paid at the start: the same
// calculation as a bond's yield, compounded once a year. For one payment it equals annualisedReturn. No amount is below zero, so the
// cash changes sign once and one rate above −100% solves it, which bisection finds. Nothing paid at all is −100%. The result is rounded
// so that payments adding up to principal read exactly 0, not a tiny negative.
export function annualisedReturnOfPayments(payments: Payment[], principalAmount: number): number {
  if (payments.every(({ amount }) => amount === 0)) return -1
  const valueAt = (rate: number) => payments.reduce((sum, { month, amount }) => sum + amount / (1 + rate) ** (month / 12), 0)
  let low = -1
  let high = 1
  while (valueAt(high) > principalAmount) high *= 2
  for (let i = 0; i < 200; i++) {
    const middle = (low + high) / 2
    if (valueAt(middle) > principalAmount) low = middle
    else high = middle
  }
  return Math.round(((low + high) / 2) * 1e12) / 1e12 + 0
}
