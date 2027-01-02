import { amortizationOf, autocallOf, cliquetOf, downsideOf, fixedRateOf, holderPutOf, issuerCallOf, upsideOf, type Product } from '../domain/note'
import type { ConceptId } from './concepts'
import { firstMonthsPhrase, rangePhrase } from './summary'

export interface MarketingName {
  name: string
  // Where the label comes from: plain-language regulator wording, the Swiss Structured Products Association's product types, or the title on one issuer's filings.
  vocabulary: 'US descriptive' | 'SSPA' | 'Market usage' | 'Issuer title'
  reason: string
  // The parts of the note that make the name fit.
  concepts: ConceptId[]
}

const isRate = (rate: number | undefined): rate is number => rate !== undefined && Number.isFinite(rate) && rate > 0
const percentText = (fraction: number) => `${(fraction * 100).toFixed(1).replace(/\.0$/, '')}%`

export type ProductCategory = 'Capital Protection' | 'Yield Enhancement' | 'Participation'

// "at least 90% of the nominal amount": SSPA Swiss Derivative Map 2026, Definitions. Not a limit on the term itself.
const sspaMinimumProtection = 0.9

// The Swiss taxonomy's broad category for the note, or none when the model's terms do not place it. One category at most.
// Protection decides first, so a buffer or a cap does not change it: from 90% the note is Capital Protection, and a lower floor is not placed.
// A deposit repays principal in full, which is what places it there. The rules are recorded in docs/marketing-names.md.
export function productCategory(note: Product): ProductCategory | undefined {
  // Every category describes how a payment follows an underlier, so a product with none has no category (docs/no-underlier.md).
  if (note.underlier === undefined) return undefined
  const protection = note.payoff.principalProtection
  const upside = upsideOf(note)?.rate
  const downside = downsideOf(note)?.rate

  // No SSPA definition read says where a floor below the minimum belongs, so it gets no category rather than the one its other terms suggest.
  if (protection !== undefined && Number.isFinite(protection) && protection > 0) return protection >= sspaMinimumProtection ? 'Capital Protection' : undefined
  // An amortizing note reads no underlier: it is fixed-rate debt, which the Swiss taxonomy does not place (docs/amortization.md).
  if (amortizationOf(note.redemption) !== undefined) return undefined
  // A range accrual reads a reference, not the underlier, so with a payoff that only repays principal nothing reads the underlier: it is
  // rate-linked debt, which the Swiss taxonomy does not place either (docs/range-accrual.md).
  const { payoff } = note
  if (note.coupon?.accrual !== undefined && !payoff.participations.length && payoff.principalProtection === undefined && payoff.digitalReturn === undefined && payoff.barrierAbsoluteReturn === undefined && payoff.minimumReturn === undefined) return undefined
  if (note.wrapper === 'deposit' && isRate(upside)) return 'Capital Protection'
  // A coupon in place of upside, fixed or contingent, as in the Swiss Express and reverse convertible types, with or without a call.
  if (note.wrapper !== 'deposit' && note.coupon !== undefined && upside === undefined) return 'Yield Enhancement'
  // A fixed payment in place of upside is taken the same way: a fixed amount for bearing the fall (docs/fixed-payment.md).
  if (payoff.fixedPayment !== undefined && upside === undefined && isRate(downside)) return 'Yield Enhancement'
  // A call without a coupon, or a coupon beside upside participation, is not placed, so it gets no category.
  if (note.wrapper !== 'deposit' && maturityOrPut(note) && note.coupon === undefined && (isRate(upside) || isRate(downside))) return 'Participation'
  return undefined
}

// Whether the product pays only its payoff: at maturity, or earlier when the holder puts, which pays the same formula at the put review's
// level (docs/holder-put.md). A put is allowed on a tracker only, so a name that rests on following the underlier still describes it.
const maturityOrPut = (note: Product) => note.redemption.kind === 'bullet' || note.redemption.mechanisms.every(({ kind }) => kind === 'holder-put')

// The names below describe the payment at maturity. A call or a coupon changes what the product pays, so the reason says so.
function maturityOnlyNote(note: Product, name: string): string {
  const parts: string[] = []
  if (note.redemption.kind !== 'bullet' && maturityOrPut(note)) parts.push('A holder put can end the product earlier, paying the same formula at the level on the put review.')
  else if (note.redemption.kind !== 'bullet') {
    const early = [autocallOf(note.redemption) ? 'an autocall' : '', issuerCallOf(note.redemption) ? 'an issuer call' : '', holderPutOf(note.redemption) ? 'a holder put' : ''].filter(Boolean)
    const listed = early.length > 2 ? `${early.slice(0, -1).join(', ')} or ${early.at(-1)}` : early.join(' or ')
    parts.push(`The name describes the payment at maturity; ${listed} can end the product earlier.`)
  }
  if (note.coupon !== undefined) {
    parts.push(note.coupon.accrual !== undefined ? 'The name does not cover the range accrual coupon, paid on every coupon review in proportion to the days in range.'
      : note.coupon.barrier === undefined ? `The name does not cover the ${note.coupon.initialFixedPeriod !== undefined ? `coupon, paid on every coupon review at a fixed rate for the first ${firstMonthsPhrase(note.coupon.initialFixedPeriod.months)} and at its reference rate after that` : fixedRateOf(note.coupon) === undefined ? 'floating coupon, paid on every coupon review at its reference rate' : 'fixed coupon, paid on every coupon review'}.` : 'The name does not cover the contingent coupon, paid on the reviews that meet its barrier.')
  }
  if (note.payoff.fixedPayment !== undefined) parts.push('The name does not cover the fixed payment, added at maturity whatever the underlier does.')
  if (note.payoff.digitalReturn !== undefined && name !== 'Digital return note') parts.push('The name does not cover the digital return, a fixed return paid as a minimum at or above its barrier.')
  return parts.join(' ')
}

// A name's rates read the return the adjustment factor produces, so a factor other than 100% scales the move they describe.
// The name stays, as the public notes titled Delta One state a factor (docs/adjustment-factor.md), and the reason says what it does.
// A reason a factor can reach states the rate and not the resulting move, so this sentence does not contradict it.
function adjustmentFactorNote(note: Product): string {
  const factor = note.redemption.adjustmentFactor
  if (!isRate(factor) || factor === 1) return ''
  const percent = (factor * 100).toLocaleString('en-US', { maximumFractionDigits: 2 })
  return `The adjustment factor of ${percent}% multiplies the final level first, so each rate applies to ${percent}% of the underlier’s move: where a 100% rate sets the payment, a move of 1% of the initial level changes it by ${factor.toLocaleString('en-US', { maximumFractionDigits: 4 })}% of principal.`
}

// Names a structure like this one is commonly sold under. They are hints, not definitions, and several can apply at once.
// A certificate's terms pay as a note's do, so it is named and placed as a note is; only a deposit is set apart.
// The rules are recorded in docs/marketing-names.md. A note that fits none returns an empty list.
export function marketingNames(note: Product): MarketingName[] {
  const protection = note.payoff.principalProtection
  const upside = upsideOf(note)?.rate
  const downside = downsideOf(note)?.rate
  const cap = upsideOf(note)?.cap
  const buffer = downsideOf(note)?.buffer
  const barrier = downsideOf(note)?.barrier
  const upsideBarrier = upsideOf(note)?.barrier
  const hasProtection = protection !== undefined && Number.isFinite(protection) && protection > 0
  const hasCap = cap !== undefined && Number.isFinite(cap) && cap > 0
  const names: MarketingName[] = []

  if (hasProtection && protection === 1) {
    names.push({
      name: 'Principal-protected note',
      vocabulary: 'US descriptive',
      reason: `The payment at maturity is at least the full principal, subject to the issuer's ability to pay.${upside ? ' In the Swiss taxonomy this is a Capital Protection Note with Participation.' : note.coupon?.barrier !== undefined ? ' In the Swiss taxonomy this is a Capital Protection Certificate with Coupon.' : ''}`,
      concepts: ['protection'],
    })
  } else if (hasProtection && protection < 1) {
    names.push({
      name: 'Partially principal-protected note',
      vocabulary: 'US descriptive',
      reason: `Only part of the principal is protected. ${protection >= sspaMinimumProtection
        ? 'The Swiss taxonomy uses "partial capital protection" for 90% to 100% of principal; US investor material uses it for any level below 100%.'
        : 'US investor material uses the name for any level below 100%. The Swiss taxonomy counts a product as capital protected only from 90% of principal, so it does not count this one.'}`,
      concepts: ['protection'],
    })
  }

  // Every name below describes a payment that reads the underlier's return over the term, which a cliquet's sum of periodic returns is not.
  if (cliquetOf(note) !== undefined) return names

  // Losses start only past the buffer, at the downside participation rate.
  if (buffer !== undefined && Number.isFinite(buffer) && buffer > 0 && buffer <= 1 && isRate(downside)) {
    names.push({
      name: 'Buffered note',
      vocabulary: 'US descriptive',
      reason: `The first ${percentText(buffer)} of a fall is absorbed. A larger fall reduces principal by the amount it goes past the buffer, at the downside participation rate.`,
      concepts: ['buffer', 'downside'],
    })
  }

  // A deposit repays principal in full, and its return depends on the underlier.
  if (note.wrapper === 'deposit' && isRate(upside)) {
    names.push({
      name: 'Market-linked deposit',
      vocabulary: 'US descriptive',
      reason: 'Principal is repaid in full at the end of the term, and the return depends on the underlier. In the US it is sold as a market-linked CD; EU and UK rules call it a structured deposit.',
      concepts: ['wrapper', 'upside'],
    })
  }

  // Without protection, a buffer or a barrier (on either direction), and without a cap except for Outperformance. A value that is present
  // but invalid is not absent, so a draft with one gets no name here. These names describe notes, so a deposit gets none of them. They
  // describe a note that only follows the underlier, to maturity or to a holder's put, so a call or a coupon rules them out. Outperformance allows a cap
  // because the SSPA map's glossary lists capped participation as an additional feature that can be added to a product type, not a type of its own.
  const unprotected = protection === undefined || protection === 0
  if (note.wrapper !== 'deposit' && maturityOrPut(note) && note.coupon === undefined && note.payoff.digitalReturn === undefined && note.payoff.fixedPayment === undefined && unprotected && buffer === undefined && barrier === undefined && upsideBarrier === undefined && (cap === undefined || hasCap) && isRate(upside) && (downside === undefined || isRate(downside))) {
    if (downside === 1 && upside === 1 && cap === undefined) {
      names.push({ name: 'Tracker', vocabulary: 'SSPA', reason: 'Participation is one for one, up and down: a rate of 100% in each direction.', concepts: ['upside', 'downside'] })
      // The same payoff under the name in the titles of public notes. Seller usage, and the filings read do not define it, so the reason gives the general meaning of delta.
      names.push({ name: 'Delta One', vocabulary: 'Market usage', reason: 'Participation is one for one, up and down: a rate of 100% in each direction. The name refers to delta, the change in an instrument’s value for each unit change in its underlier, and a delta of one means one for one. The name is in the titles of public notes, not a regulator’s or the Swiss taxonomy’s, and those notes often state an adjustment factor as well, which scales the payment’s move without changing the title.', concepts: ['upside', 'downside'] })
    } else if (downside === 1 && upside > 1) {
      names.push({
        name: 'Outperformance',
        vocabulary: 'SSPA',
        reason: cap === undefined
          ? 'Participation is more than one for one on a rise and one for one on a fall.'
          : `Participation is more than one for one on a rise, up to the ${percentText(cap)} cap, and one for one on a fall. The Swiss taxonomy describes the Outperformance Certificate without a cap, and lists a cap as an additional feature that can be added to a product type.`,
        concepts: cap === undefined ? ['upside', 'downside'] : ['upside', 'cap', 'downside'],
      })
    } else if (cap === undefined) {
      names.push({
        name: 'Participation note',
        vocabulary: 'SSPA',
        reason: downside === undefined
          ? 'The payment shares in a rise of the underlier at the upside participation rate. A fall does not reduce principal.'
          : 'The payment follows the underlier up and down, at a participation rate for each direction.',
        concepts: downside === undefined ? ['upside'] : ['upside', 'downside'],
      })
    }
  }

  // Upside participation up to an upside barrier, and a rebate or nothing from it on. Seller usage, not a regulator's or the
  // SSPA's. The name follows the shape of the payoff chart, so it fits either observation; sellers observe the barrier on every
  // close, so the reason says how a barrier read on the final date differs. With full protection it is a "Shark fin PP";
  // otherwise a fall must leave principal unchanged, so there is no downside participation.
  const sharkFinShape = note.wrapper !== 'deposit' && isRate(upside) && upsideBarrier !== undefined && Number.isFinite(upsideBarrier.level) && upsideBarrier.level > 1
  const sharkFinCaveat = upsideBarrier?.observation === 'daily-close'
    ? 'The name comes from the shape of the payoff chart. The barrier is observed on every close, so a rebate is paid if the underlier ever closed above it, even if it later fell back.'
    : 'The name comes from the shape of the payoff chart. Sellers usually observe the barrier on every trading day, so a rebate is paid if the underlier ever closed above it; this barrier is observed only on the final date, so the contract differs.'
  if (sharkFinShape && protection === 1) {
    names.push({
      name: 'Shark fin PP',
      vocabulary: 'Market usage',
      reason: `Principal is protected and the payment follows a rise up to the upside barrier. Above it, participation ends and a fixed rebate, if there is one, is paid. PP stands for principal protected. ${sharkFinCaveat}`,
      concepts: ['protection', 'upside', 'barrier'],
    })
  } else if (sharkFinShape && downside === undefined) {
    names.push({
      name: 'Shark fin note',
      vocabulary: 'Market usage',
      reason: `The payment follows a rise up to the upside barrier. Above it, participation ends and a fixed rebate, if there is one, is paid. A fall leaves principal unchanged, since there is no downside participation. ${sharkFinCaveat}`,
      concepts: ['upside', 'barrier'],
    })
  }

  // Principal plus the absolute value of the return until a barrier on either side is reached. The name is the product title in
  // public pricing supplements; it is seller usage, not a regulator's or the SSPA's name.
  if (note.wrapper !== 'deposit' && note.payoff.barrierAbsoluteReturn !== undefined) {
    names.push({
      name: 'Barrier absolute return note',
      vocabulary: 'Market usage',
      reason: 'The payment is principal plus the absolute value of the underlier’s return, a rise or a fall alike, until it goes beyond a barrier on either side. Then it is a fixed return. The name is the product title in public pricing supplements, not a regulator’s or the Swiss taxonomy’s.',
      concepts: ['absolute-return', 'barrier'],
    })
  }

  // Lehman's title for fixed returns in nested ranges, which the market also uses (docs/wedding-cake.md). A tiered range return is a
  // payoff of its own on a note, so nothing else needs checking.
  if (note.payoff.tieredRange !== undefined) {
    names.push({
      name: 'Wedding cake note',
      vocabulary: 'Issuer title',
      reason: 'A tiered range return: a fixed return that is highest when the final level is in the narrowest range and lower in each wider one, with principal alone outside them all. Plotted against the final level, the payment steps up towards the middle and down again, like the tiers of a cake seen from the side. "Wedding cake" is Lehman Brothers’ title on such notes, and the market also uses the name.',
      concepts: ['tiered-range'],
    })
  }

  // The Swiss Bonus, Bonus Outperformance and Twin Win types: a barrier below the initial level that, until it is reached, leaves at least principal,
  // and once reached makes the note follow the underlier one for one. They describe a note that only follows the underlier to maturity.
  const absoluteReturn = downsideOf(note)?.absoluteReturn
  const initialLookback = note.underlier !== undefined && note.underlier.kind !== 'rate' && note.underlier.determination.initial.kind === 'lookback'
  if (note.wrapper !== 'deposit' && note.redemption.kind === 'bullet' && note.coupon === undefined && note.payoff.digitalReturn === undefined && note.payoff.fixedPayment === undefined && unprotected && buffer === undefined && barrier !== undefined && cap === undefined && upsideBarrier === undefined && downside === 1 && isRate(upside)) {
    const observed = barrier.observation === 'daily-close'
      ? 'The Swiss barrier is observed during the product’s life, as this one is, on every close.'
      : 'The Swiss barrier is observed during the product’s life; this one is read on the final date only, so the contract differs.'
    const lookback = initialLookback ? ' The initial level here is a lookback level, which the Swiss type does not have.' : ''
    const below = `Below the barrier level, ${percentText(barrier.level)} of the initial level, the whole fall counts one for one, as in a tracker.`
    if (absoluteReturn !== undefined) {
      names.push({
        name: 'Twin-win certificate',
        vocabulary: 'SSPA',
        reason: `A fall that ends at or above the barrier is paid as a gain, ${percentText(absoluteReturn.rate)} of its size, so the holder can gain whether the underlier rises or falls. ${below} The Swiss taxonomy calls this a Twin Win Certificate (1340); it does not state the rates, which here are ${percentText(upside)} of a rise and ${percentText(absoluteReturn.rate)} of a fall. ${observed}${lookback}`,
        concepts: ['upside', 'downside', 'barrier', 'absolute-return'],
      })
    } else if (upside === 1) {
      names.push({
        name: 'Bonus certificate',
        vocabulary: 'SSPA',
        reason: `The payment is at least principal while the downside barrier is not reached, and a rise is shared one for one. ${below} The Swiss taxonomy calls this a Bonus Certificate (1320), and notes that a worst-of basket allows a higher bonus level or a lower barrier. ${observed}${lookback}`,
        concepts: ['upside', 'downside', 'barrier'],
      })
    } else if (upside > 1) {
      names.push({
        name: 'Bonus outperformance certificate',
        vocabulary: 'SSPA',
        reason: `The payment is at least principal while the downside barrier is not reached, and a rise is shared more than one for one, at ${percentText(upside)}. ${below} The Swiss taxonomy calls this a Bonus Outperformance Certificate (1330), and notes that a worst-of basket allows a higher bonus level or a lower barrier. ${observed}${lookback}`,
        concepts: ['upside', 'downside', 'barrier'],
      })
    }
  }

  // A fixed return on principal paid as a floor while the final level is at or above its barrier. Issuers put "digital" in the titles of
  // public pricing supplements for this payoff; it is seller usage, not a regulator's or the SSPA's name.
  if (note.wrapper !== 'deposit' && note.payoff.digitalReturn !== undefined) {
    const { amount, barrier: digitalBarrier } = note.payoff.digitalReturn
    names.push({
      name: 'Digital return note',
      vocabulary: 'Market usage',
      reason: `A fixed return of ${(amount * 100).toLocaleString('en-US', { maximumFractionDigits: 2 })}% on principal is paid as a minimum while the final level is at or above ${percentText(digitalBarrier.level)} of the initial level. Below that level the digital return pays nothing. The name is the word issuers use in the titles of public pricing supplements for this payoff, not a regulator’s or the Swiss taxonomy’s.`,
      concepts: ['digital-return'],
    })
  }

  if (hasCap && upside !== undefined) {
    names.push({ name: 'Capped participation', vocabulary: 'US descriptive', reason: 'Upside participation stops at a maximum return, so the payment cannot rise past the cap.', concepts: ['upside', 'cap'] })
  }

  // A rise shared at more than 100%, whatever else the note does. The name describes the upside only. A value that is present but invalid
  // is not absent, so a draft with one gets no name here.
  if (note.wrapper !== 'deposit' && isRate(upside) && upside > 1 && (cap === undefined || hasCap) && (downside === undefined || isRate(downside))) {
    const rise = `${upsideOf(note)?.measuredFrom === 'digital-return' ? `Beyond the digital return, a rise pays ${percentText(upside)} of what lies beyond it` : `A rise is shared at a rate of ${percentText(upside)}`}, more than one for one.`
    names.push({
      name: 'Leveraged participation note',
      vocabulary: 'US descriptive',
      reason: `${rise} US investor material calls this a leveraged or enhanced participation rate. The name describes the upside and says nothing about a fall.`,
      concepts: ['upside'],
    }, {
      name: 'Accelerated note',
      vocabulary: 'Market usage',
      reason: `${rise} Issuers such as JPMorgan and BofA put “accelerated” in the titles of notes with such a rise. The word describes the upside, not an earlier payment, and says nothing about a fall.`,
      concepts: ['upside'],
    })
  }

  const maturityNames = names.map((name) => {
    const caveat = maturityOnlyNote(note, name.name)
    return caveat ? { ...name, reason: `${name.reason} ${caveat}` } : name
  })
  const factorNote = adjustmentFactorNote(note)
  const rateNames = [...maturityNames, ...leveragedUpsideNames(note), ...jumpNames(note)].map((name) =>
    factorNote && (name.concepts.includes('upside') || name.concepts.includes('downside')) ? { ...name, reason: `${name.reason} ${factorNote}` } : name)
  return [...rateNames, ...callAndCouponNames(note)]
}

// Morgan Stanley's Jump title, for a fixed return paid at or above the initial level as the least a rise pays, with the rise shared one for
// one. The one filing read, Dual Directional Buffered Jump Securities No. 19,075, also pays a fall within a buffer as a gain and loses one
// for one past it, so only that whole shape is named; the filing calls the fixed return an "upside payment". See docs/marketing-names.md.
function jumpNames(note: Product): MarketingName[] {
  const { payoff } = note
  const digital = payoff.digitalReturn
  const upside = upsideOf(note)
  const downside = downsideOf(note)
  if (note.wrapper === 'deposit' || note.redemption.kind !== 'bullet' || note.coupon !== undefined || note.settlement === 'delivery') return []
  if (digital === undefined || digital.barrier.level !== 1 || digital.barrier.observation !== 'final' || !(Number.isFinite(digital.amount) && digital.amount > 0)) return []
  if (payoff.minimumReturn !== undefined || payoff.barrierAbsoluteReturn !== undefined || (payoff.principalProtection !== undefined && payoff.principalProtection !== 0)) return []
  if (upside === undefined || upside.rate !== 1 || upside.cap !== undefined || upside.barrier !== undefined || upside.measuredFrom === 'digital-return') return []
  if (downside === undefined || downside.rate !== 1 || downside.barrier !== undefined || downside.absoluteReturn === undefined || !isRate(downside.absoluteReturn.rate)) return []
  const { buffer } = downside
  if (buffer === undefined || !Number.isFinite(buffer) || buffer <= 0 || buffer >= 1) return []
  const amount = (digital.amount * 100).toLocaleString('en-US', { maximumFractionDigits: 2 })
  return [{
    name: 'Dual directional buffered Jump securities',
    vocabulary: 'Issuer title',
    reason: `At or above the initial level the payment is principal plus the greater of the rise, one for one, and a fixed return of ${amount}%. A fall within the ${percentText(buffer)} buffer is paid as a gain, ${percentText(downside.absoluteReturn.rate)} of its size, and a larger one costs principal one for one past the buffer. Morgan Stanley uses the title, and calls the fixed return an upside payment.`,
    concepts: ['digital-return', 'upside', 'buffer', 'absolute-return'],
  }]
}

// Issuer titles for a rise shared at more than 100%. The plain titles describe the upside, so they apply whatever the fall does, and a note
// that differs from the filings says so. A title that names a downside shape, such as Buffered PLUS, needs that shape and principal at risk.
// The filings pay only at maturity, in cash, so a call, a coupon or delivery rules them all out. The rules and sources are in docs/marketing-names.md.
function leveragedUpsideNames(note: Product): MarketingName[] {
  const { payoff } = note
  const upside = upsideOf(note)
  const downside = downsideOf(note)
  const protection = payoff.principalProtection
  const cap = upside?.cap
  if (note.wrapper === 'deposit' || note.redemption.kind !== 'bullet' || note.coupon !== undefined || note.settlement === 'delivery') return []
  // None of the filings read has a fixed payment.
  if (payoff.minimumReturn !== undefined || payoff.barrierAbsoluteReturn !== undefined || payoff.fixedPayment !== undefined) return []
  if (protection !== undefined && !(Number.isFinite(protection) && protection >= 0 && protection <= 1)) return []
  if (upside === undefined || !isRate(upside.rate) || upside.rate <= 1 || upside.barrier !== undefined) return []
  if (downside !== undefined && !isRate(downside.rate)) return []
  if (cap !== undefined && !(Number.isFinite(cap) && cap > 0)) return []

  const hasCap = cap !== undefined
  const rise = `A rise is shared at a rate of ${percentText(upside.rate)}${hasCap ? `, up to the ${percentText(cap)} cap` : ''}.`
  // A title is capped on every filing read, on none, or on some (left undefined). A note that differs says so, as the shark fin reason does for its barrier.
  const titled = (name: string, terms: string, source: string, concepts: ConceptId[], capInSources?: boolean): MarketingName => {
    const differs = capInSources === undefined || capInSources === hasCap ? '' : capInSources ? ' The filings read have a maximum return and this note has none, so the contract differs.' : ' The filings read have no maximum return and this note has a cap, so the contract differs.'
    return { name, vocabulary: 'Issuer title', reason: `${rise} ${terms} ${source}${differs}`, concepts }
  }
  const digital = payoff.digitalReturn
  const plusSource = 'Morgan Stanley uses the title; PLUS stands for Performance Leveraged Upside Securities, its service mark.'

  if (digital === undefined && downside?.buffer === undefined && downside?.barrier === undefined && downside?.absoluteReturn === undefined) {
    const isProtected = protection !== undefined && protection > 0
    const fall = downside?.rate === 1 && !isProtected
      ? 'A fall costs principal at a rate of 100%, one for one.'
      : `${downside === undefined && !isProtected ? 'A fall leaves principal unchanged here.' : 'A fall does not cost principal one for one here.'} The name describes the upside; the filings read lose principal one for one on a fall, so the contract differs.`
    return [
      titled('PLUS', fall, plusSource, ['upside'], true),
      titled('Accelerated return note', fall, 'BofA uses the title; Accelerated Return Notes and ARNs are its registered service marks.', ['upside'], true),
      titled('Return enhanced note', fall, 'JPMorgan uses the title.', ['upside'], true),
    ]
  }
  // The other titles name a downside shape, so they need that shape and principal at risk.
  if (downside === undefined || (protection !== undefined && protection !== 0)) return []
  const { rate, buffer, barrier, absoluteReturn } = downside
  const oneForOne = rate === 1

  if (digital !== undefined) {
    // The fixed return is a floor, so at or above a 100% barrier the note pays the greater of it and the leveraged rise. Measured from the
    // digital return the leverage reads only what lies beyond it, which is not the payoff the title describes.
    if (upside.measuredFrom === 'digital-return' || !oneForOne || hasCap || buffer !== undefined || barrier !== undefined || absoluteReturn !== undefined || digital.barrier.level !== 1 || digital.barrier.observation !== 'final') return []
    return [titled('Leveraged market-linked step up note', `At or above the initial level the payment is the greater of that and a fixed return of ${percentText(digital.amount)}. Below it a fall costs one for one.`, 'Barclays uses the title, where the step-up is a fixed return paid at maturity.', ['upside', 'digital-return'])]
  }

  if (buffer !== undefined) {
    if (!Number.isFinite(buffer) || buffer <= 0 || buffer >= 1) return []
    const absorbed = `The first ${percentText(buffer)} of a fall is absorbed.`
    if (absoluteReturn !== undefined) {
      if (!oneForOne) return []
      return [titled('Dual directional buffered PLUS', `${absorbed} A fall within the buffer is paid as a gain, and a larger one costs principal one for one past the buffer.`, plusSource, ['upside', 'buffer', 'absolute-return'])]
    }
    if (oneForOne) return [titled('Buffered PLUS', `${absorbed} A larger fall costs principal one for one past the buffer.`, plusSource, ['upside', 'buffer'], true)]
    // JPMorgan's downside rate restores the whole fall once past the buffer. The tolerance matches a filing's printed 1.1765 for a 15% buffer.
    if (Math.abs(rate * (1 - buffer) - 1) < 1e-4) return [titled('Buffered return enhanced note', `${absorbed} Past the buffer the rate of ${percentText(rate)} wins back what it absorbed, so a total loss is possible.`, 'JPMorgan uses the title, with or without a maximum return.', ['upside', 'buffer'])]
    return []
  }

  if (barrier !== undefined) {
    if (!oneForOne || barrier.observation !== 'final') return []
    if (absoluteReturn !== undefined) {
      return [titled('Dual directional trigger PLUS', `A fall that ends at or above ${percentText(barrier.level)} of the initial level is paid as a gain, ${percentText(absoluteReturn.rate)} of its size, and below that the whole fall counts one for one.`, `${plusSource} The trigger is this barrier.`, ['upside', 'barrier', 'absolute-return'])]
    }
    const held = `Principal is repaid while the final level is at or above ${percentText(barrier.level)} of the initial level, and below that the whole fall counts one for one.`
    return [
      titled('Trigger PLUS', held, `${plusSource} The trigger is this barrier.`, ['upside', 'barrier']),
      titled('Accelerated barrier note', held, 'JPMorgan uses the title.', ['upside', 'barrier'], false),
      titled('Enhanced return note', held, 'BofA uses the title, where the barrier is called a threshold value, on the least performing of several underliers.', ['upside', 'barrier'], false),
    ]
  }

  return []
}

// Names for how the product ends and what it pays while it lasts. Each is its own chip, beside the names for the maturity payment.
// The rules are recorded in docs/call-and-coupon-names.md.
function callAndCouponNames(note: Product): MarketingName[] {
  if (note.wrapper === 'deposit') return []
  const { redemption, coupon } = note
  const autocall = autocallOf(redemption)
  const names: MarketingName[] = []

  if (autocall !== undefined) {
    names.push({
      name: 'Autocallable note',
      vocabulary: 'US descriptive',
      reason: 'The product ends early on the first review that can call where the underlier is at or above the call trigger, and repays principal plus the call amount. Otherwise it runs to maturity.',
      concepts: ['redemption'],
    })
  }
  // A call amount for each year elapsed grows the longer the product goes uncalled, which sellers call a snowball. Market usage only,
  // and some sellers' snowballs add a barrier observed every day, so the reason says this one's fall is as its payoff states.
  if (autocall !== undefined && autocall.callAmountBasis === 'per-year' && isRate(autocall.callAmount)) {
    names.push({
      name: 'Snowball autocall',
      vocabulary: 'Market usage',
      reason: `A call pays ${percentText(autocall.callAmount)} for each year elapsed, so every review the product is not called adds to what the next call pays, and the payment snowballs. Sellers use the name; ${downsideOf(note)?.barrier?.observation === 'daily-close' ? 'some of their snowballs have a barrier observed on every close, as this one does.' : 'some of their snowballs also have a barrier observed on every close, while what this one pays below the trigger at maturity is as its payoff states.'}`,
      concepts: ['redemption', 'call-amount'],
    })
    // The same call payment under an issuer's title. "Step up" in other titles is a fixed return at maturity, so the reason says which.
    names.push({
      name: 'Autocallable note with step-up premium',
      vocabulary: 'Market usage',
      reason: `The call premium steps up by ${percentText(autocall.callAmount)} for each year elapsed, so it rises on every review the product is not called. Some issuers put this in the title. It is not a step-up note, whose step-up is a fixed return paid at maturity.`,
      concepts: ['redemption', 'call-amount'],
    })
  }
  if (issuerCallOf(redemption) !== undefined) {
    names.push({
      name: 'Callable note',
      vocabulary: 'US descriptive',
      reason: `The issuer may end the product early on a review that can call, and need not. Whether it does is the issuer’s choice, not a test of ${note.underlier === undefined ? 'a level' : 'the underlier'}, so the scenario chooses the review.`,
      concepts: ['redemption'],
    })
  }
  if (coupon?.barrier !== undefined) {
    names.push({
      name: 'Contingent coupon note',
      vocabulary: 'US descriptive',
      reason: `A coupon is paid on each coupon review where the underlier is at or above the coupon barrier, and missed below it.${coupon.memory ? ' With memory, a missed coupon is paid later, with the next coupon that meets the barrier.' : ''} US offering documents call it contingent interest, contingent income or a contingent coupon; the Swiss taxonomy calls it a conditional coupon.`,
      concepts: ['coupon'],
    })
    // The same coupon under the part of an issuer's title that names it: RBC's Auto-Callable Contingent Coupon Barrier Notes, where
    // "Barrier" is always the coupon's and the level on principal is the Trigger Level. No combined name, so only that part is shown.
    names.push({
      name: 'Coupon barrier note',
      vocabulary: 'Issuer title',
      reason: `A coupon is paid only on a coupon review where the underlier is at or above the coupon barrier, ${percentText(coupon.barrier)} of the initial level. Some issuers put the coupon barrier in the title, beside the call and the contingent coupon.`,
      concepts: ['coupon'],
    })
  }

  // A range accrual coupon, in the titles of three public notes: JPMorgan's Callable Range Accrual Notes, BofA's 10-Year CMT Rate-Linked
  // Range Accrual Notes and Scotiabank's Range Accrual Deposit Notes (docs/range-accrual.md).
  if (coupon?.accrual !== undefined) {
    names.push({
      name: 'Range accrual note',
      vocabulary: 'Issuer title',
      reason: `The coupon accrues only for the days of each period that ${coupon.accrual.reference.trim() || 'the reference'} is in range, ${rangePhrase(coupon.accrual, percentText)}: a period entirely in range pays the full coupon, and one entirely out of range pays nothing. Issuers put the name in the title of such notes.`,
      concepts: ['coupon'],
    })
  }

  // The Swiss Express-Barrier-Certificate: coupons in place of upside, an autocall, and a barrier below which the holder bears the fall.
  // Without a barrier the Swiss type's maturity payment is unverified, so a buffer or no downside feature gets no Express name. Its
  // coupon "depends on conditions", so a fixed coupon gets none either.
  const protection = note.payoff.principalProtection
  const unprotected = protection === undefined || protection === 0
  const downside = downsideOf(note)
  if (autocall !== undefined && coupon?.barrier !== undefined && unprotected && upsideOf(note) === undefined && note.payoff.barrierAbsoluteReturn === undefined && downside?.barrier !== undefined && downside.buffer === undefined) {
    names.push({
      name: 'Express certificate',
      vocabulary: 'SSPA',
      reason: `The return is the coupons, with no share in a rise. The product is called early when the underlier is at or above the trigger on a review, and ${downside.barrier.observation === 'daily-close' ? 'if it is not called and any close was below the downside barrier, the holder bears a fall at maturity' : 'below the downside barrier at maturity the holder bears the fall'}. The Swiss taxonomy calls this an Express-Barrier-Certificate.`,
      // The autocall is what makes it an Express certificate, so the chip highlights the redemption, not the whole payoff.
      concepts: ['redemption'],
    })
  }

  // The words for a fixed coupon in the titles of autocallable notes and certificates, as Contingent coupon note is for a contingent one.
  // The titles are of notes that put principal at risk with no share in a rise, so only those get it: any note with interest would otherwise.
  if (coupon !== undefined && coupon.barrier === undefined && coupon.accrual === undefined && fixedRateOf(coupon) !== undefined && unprotected && upsideOf(note) === undefined && note.payoff.barrierAbsoluteReturn === undefined && downside !== undefined) {
    names.push({
      name: 'Fixed coupon note',
      vocabulary: 'Market usage',
      reason: 'A fixed coupon is paid on every coupon review until the product ends, whatever the underlier does, with no share in a rise. It is not an ordinary bond: a fall in the underlier can cost principal at maturity. Issuers put the words in the titles of such notes, often beside the call.',
      concepts: ['coupon'],
    })
  }

  // The Swiss Reverse Convertible (1220) and Barrier Reverse Convertible (1230): a fixed coupon in place of upside, and shares or their
  // value below a strike. A floating or range accrual coupon is not the fixed coupon both describe, so it gets neither. Both need delivery: the sources also allow cash, but a name for converting into shares would mislead on a product
  // this reference states as paying cash. The rules and sources are in docs/call-and-coupon-names.md.
  if (note.settlement === 'delivery' && coupon !== undefined && coupon.barrier === undefined && coupon.accrual === undefined && fixedRateOf(coupon) !== undefined && unprotected && upsideOf(note) === undefined && note.payoff.barrierAbsoluteReturn === undefined && note.payoff.digitalReturn === undefined && downside !== undefined && downside.absoluteReturn === undefined) {
    const settled = 'Otherwise it delivers shares of the underlier, worth the payment shown on the final date.'
    const strike = 1 - (downside.buffer ?? 0)
    // A strike below the initial level pays principal × final ÷ strike, which is a buffer at a rate of 1 ÷ strike. The tolerance lets a rate
    // typed to two decimal places of a percentage, such as 111.11%, state a strike of 90%.
    if (downside.barrier === undefined && Math.abs(downside.rate * strike - 1) < 1e-4) {
      names.push({
        name: 'Reverse convertible',
        vocabulary: 'SSPA',
        reason: `A fixed coupon is paid whatever the underlier does, with no share in a rise. Principal is repaid at or above ${strike === 1 ? 'a strike at the initial level' : `a strike of ${percentText(strike)} of the initial level`}, with no barrier to reach first. ${settled} The Swiss taxonomy calls this a Reverse Convertible (1220); US documents also say reverse exchangeable.`,
        concepts: ['coupon', 'downside'],
      })
    } else if (downside.barrier !== undefined && downside.buffer === undefined && downside.rate === 1) {
      names.push({
        name: 'Barrier reverse convertible',
        vocabulary: 'SSPA',
        reason: `A fixed coupon is paid whatever the underlier does, with no share in a rise. Principal is repaid unless the underlier has reached the ${percentText(downside.barrier.level)} barrier and ends below its initial level. ${settled} The Swiss taxonomy calls this a Barrier Reverse Convertible (1230); US documents call the barrier a knock-in.`,
        concepts: ['coupon', 'barrier'],
      })
    }
  }

  // Amortization: the word in the titles of two public notes, a pricing supplement and a pricing term sheet. No regulator or SSPA name.
  if (amortizationOf(note.redemption) !== undefined) {
    names.push({
      name: 'Amortizing note',
      vocabulary: 'Market usage',
      reason: `Principal is repaid in instalments through the term, not at maturity, and each coupon is interest on the principal still outstanding. Here every instalment is the same amount, which issuers call level-pay. The name is in the titles of public notes, such as level-pay amortizing notes and senior amortizing notes, not a regulator’s or the Swiss taxonomy’s. ${note.underlier === undefined ? 'Its payments follow a fixed schedule' : 'No payment reads the underlier'}, so the note is fixed-rate debt and has no Swiss category.`,
      concepts: ['amortization'],
    })
  }

  return names
}
