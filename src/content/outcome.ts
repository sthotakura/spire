import { inReturnWords } from './cliquet'
import { cliquetOf, downsideOf, repaymentOf, upsideOf, type PaymentBreakdown, type Product } from '../domain/note'

// Percentages are stated to at most two decimal places, such as 8.08%, as in the calculation. The sentences say rise or fall, so most drop the sign.
const twoDecimalPercent = (fraction: number) => `${(fraction * 100).toLocaleString('en-US', { maximumFractionDigits: 2 })}%`
const percent = (fraction: number) => twoDecimalPercent(Math.abs(fraction))
const units = (value: number) => Math.abs(value).toLocaleString('en-US', { maximumFractionDigits: 2 })

// Barrier absolute return: which barrier was reached, by which level, and what that does; or that none was and the absolute return pays.
function barrierAbsoluteSentence(note: Product, breakdown: PaymentBreakdown): string {
  const bothWays = note.payoff.barrierAbsoluteReturn!
  const ba = breakdown.barrierAbsolute!
  if (!ba.reached) {
    if (breakdown.underlierReturn === 0) return 'No barrier was reached and the return is flat, so absolute return adds nothing to principal.'
    return `No barrier was reached, so absolute return of ${percent(bothWays.rate)} of the ${percent(breakdown.underlierReturn)} ${breakdown.underlierReturn > 0 ? 'rise' : 'fall'} adds ${percent(breakdown.participatedReturn)} to principal.`
  }
  const reasons: string[] = []
  if (ba.lowerReached) reasons.push(bothWays.lowerBarrier.observation === 'daily-close' ? `the lowest close, ${units(breakdown.lowestClose ?? 0)}, was below the ${units(ba.lowerLevel)} lower barrier` : `it ended below the ${units(ba.lowerLevel)} lower barrier`)
  if (ba.upperReached) reasons.push(bothWays.upperBarrier.observation === 'daily-close' ? `the highest close, ${units(breakdown.highestClose ?? 0)}, was above the ${units(ba.upperLevel)} upper barrier` : `it ended above the ${units(ba.upperLevel)} upper barrier`)
  const joined = reasons.join(' and ')
  const paid = ba.conditionalReturn > 0 ? `a fixed ${percent(ba.conditionalReturn)} is added to principal` : 'principal is unchanged'
  return `${joined[0].toUpperCase()}${joined.slice(1)}, so the absolute return ends and ${paid}, whatever the final level.`
}

// A rate read on the final date, by a tiered range return: the rate, the range it is in or that it is outside them all, and the payment.
function rateSentence(note: Product, breakdown: PaymentBreakdown): string {
  const tiered = breakdown.tieredRange!
  const tiers = note.payoff.tieredRange!.tiers
  const name = note.underlier?.kind === 'rate' ? note.underlier.name.trim() || 'the rate' : 'the rate'
  const rate = (fraction: number) => `${(fraction * 100).toLocaleString('en-US', { maximumFractionDigits: 3 })}%`
  const where = tiered.tier === undefined ? 'outside every range, so nothing is added to principal'
    : `inside range ${tiered.tier + 1}, from ${rate(tiers[tiered.tier].lowerBound)} to ${rate(tiers[tiered.tier].upperBound)}${tiered.tier < tiers.length - 1 ? ', the narrowest range that holds it' : ''}, so a fixed ${twoDecimalPercent(tiered.amount)} is added to principal`
  const difference = Math.round((breakdown.payment - note.principalAmount) * 100) / 100
  const comparison = difference > 0 ? `${units(difference)} more than principal` : 'the same as principal'
  return `${name[0].toUpperCase()}${name.slice(1)} was ${rate(tiered.level)} on the final date, ${where}. The contractual payment is ${units(breakdown.payment)}, ${comparison}.`
}

// What a product with no underlier pays at maturity, which nothing changes: principal, and on a deposit any minimum return.
export function explainRepayment(note: Product): string {
  const { minimumReturn } = note.payoff
  const principal = `principal of ${units(note.principalAmount)}`
  return minimumReturn === undefined ? `It repays its ${principal} at maturity.`
    : `It repays its ${principal} at maturity with the minimum return of ${twoDecimalPercent(minimumReturn)}, ${units(repaymentOf(note))} in all.`
}

// Explains a contractual maturity payment in words, from the note and its payment breakdown.
export function explainOutcome(note: Product, breakdown: PaymentBreakdown): string {
  if (note.underlier === undefined) return explainRepayment(note)
  if (note.underlier.kind === 'rate') return rateSentence(note, breakdown)
  const { initialLevel, underlierReturn, direction, bufferAbsorbs, barrierLevel, barrierReached, upsideBarrierLevel, upsideBarrierReached, absoluteReturnApplies, participationRate, upsideTerm, downsideTerm, capAmount, capApplies, unflooredPayment, floor, floorApplies, payment } = breakdown
  const hasProtection = note.payoff.principalProtection !== undefined
  const hasMinimum = note.payoff.minimumReturn !== undefined
  // A deposit's floor is its minimum return; a note's is its protection.
  const floorName = hasMinimum ? 'minimum' : 'floor'
  const hasCap = capAmount !== undefined
  const principal = note.principalAmount

  const { initial, final } = note.underlier.determination
  const how = [
    final.kind === 'averaging' ? `averaged over ${final.observationCount} observations` : '',
    initial.kind === 'lookback' ? `measured from its lookback level of ${units(initialLevel)}` : '',
  ].filter(Boolean).join(' and ')
  const subject = note.underlier.kind === 'basket' ? 'the basket' : 'the underlier'
  const measured = how ? `${how[0].toUpperCase()}${how.slice(1)}, ${subject}` : `${subject[0].toUpperCase()}${subject.slice(1)}`
  const { unadjustedReturn } = breakdown
  const factor = note.redemption.adjustmentFactor ?? 1
  const adjusted = factor === 1 ? '' : ` The adjustment factor of ${twoDecimalPercent(factor)} makes that a return of ${underlierReturn < 0 ? '−' : underlierReturn > 0 ? '+' : ''}${twoDecimalPercent(Math.abs(underlierReturn))}.`
  const cliquet = cliquetOf(note)
  const movement = cliquet !== undefined ? `The ${cliquet.resets.frequency} returns, each counted up to ${twoDecimalPercent(cliquet.periodicCap)}, add up to ${unadjustedReturn < 0 ? '−' : unadjustedReturn > 0 ? '+' : ''}${twoDecimalPercent(Math.abs(unadjustedReturn))}.` : (unadjustedReturn > 0 ? `${measured} rose ${percent(unadjustedReturn)}.`
    : unadjustedReturn < 0 ? `${measured} fell ${percent(unadjustedReturn)}.`
      : `${measured} ended unchanged.`) + adjusted

  const { lowestClose, highestClose } = breakdown
  const upsideRebate = upsideOf(note)?.barrier?.rebate

  let participation: string
  // A tiered range return names the range the final level is in, or says it is outside them all.
  const tiered = breakdown.tieredRange
  if (tiered !== undefined) {
    const tiers = note.payoff.tieredRange!.tiers
    const where = `${(tiered.level * 100).toLocaleString('en-US', { maximumFractionDigits: 2 })}% of its ${initial.kind === 'lookback' ? 'lookback' : note.underlier.kind === 'basket' ? 'starting' : 'initial'} level`
    participation = tiered.tier === undefined
      ? `It ended at ${where}, outside every range, so nothing is added to principal.`
      : `It ended at ${where}, inside range ${tiered.tier + 1}, from ${twoDecimalPercent(tiers[tiered.tier].lowerBound)} to ${twoDecimalPercent(tiers[tiered.tier].upperBound)}${tiered.tier < tiers.length - 1 ? ', the narrowest range that holds it' : ''}, so a fixed ${twoDecimalPercent(tiered.amount)} is added to principal.`
  }
  // Barrier absolute return reads two barriers and says which was reached, so it comes first.
  else if (breakdown.barrierAbsolute !== undefined) participation = barrierAbsoluteSentence(note, breakdown)
  else if (underlierReturn === 0) participation = 'A flat return leaves principal unchanged.'
  else if (participationRate === undefined && direction === 'downside' && note.wrapper === 'deposit') participation = 'A deposit repays principal in full, so a fall does not reduce it.'
  else if (participationRate === undefined) participation = `No ${direction} participation is selected, so principal is unchanged.`
  else if (absoluteReturnApplies) {
    const within = barrierLevel !== undefined ? `It ended at or above the ${units(barrierLevel)} downside barrier` : `The fall is within the ${percent(downsideOf(note)?.buffer ?? 0)} buffer`
    participation = `${within}, so absolute return of ${percent(downsideOf(note)?.absoluteReturn?.rate ?? 0)} adds ${percent(downsideTerm)} to principal.`
  }
  else if (direction === 'downside' && lowestClose !== undefined && downsideOf(note)?.barrier?.observation === 'daily-close') {
    participation = barrierReached
      ? `The lowest close, ${units(lowestClose)}, was below the ${units(barrierLevel ?? 0)} downside barrier, so downside participation of ${percent(participationRate)} deducts the whole ${percent(downsideTerm)} from principal.`
      : `No close was below the ${units(barrierLevel ?? 0)} downside barrier (the lowest was ${units(lowestClose)}), so downside participation does not apply and principal is unchanged.`
  }
  else if (direction === 'downside' && barrierReached === false) participation = `It ended at or above the ${units(barrierLevel ?? 0)} downside barrier, so downside participation does not apply and principal is unchanged.`
  else if (direction === 'downside' && barrierReached) participation = `It ended below the ${units(barrierLevel ?? 0)} downside barrier, so ${absoluteReturnApplies === false ? 'it pays no absolute return, and ' : ''}downside participation of ${percent(participationRate)} deducts the whole ${percent(downsideTerm)} from principal.`
  else if (direction === 'upside' && upsideBarrierReached) {
    const rebate = upsideOf(note)?.barrier?.rebate
    participation = `It ended above the ${units(upsideBarrierLevel ?? 0)} upside barrier, so upside participation ends and ${rebate === undefined ? 'principal is unchanged' : `a rebate of ${percent(rebate)} is added to principal`}.`
  }
  else if (direction === 'upside' && upsideBarrierReached === false && highestClose !== undefined) participation = `No close was above the ${units(upsideBarrierLevel ?? 0)} upside barrier (the highest was ${units(highestClose)}), so upside participation of ${percent(participationRate)} adds ${percent(upsideTerm)} to principal.`
  else if (direction === 'upside' && upsideBarrierReached === false) participation = `It ended at or below the ${units(upsideBarrierLevel ?? 0)} upside barrier, so upside participation of ${percent(participationRate)} adds ${percent(upsideTerm)} to principal.`
  else if (direction === 'upside' && breakdown.upsideThresholdLevel !== undefined) {
    const amount = twoDecimalPercent(note.payoff.digitalReturn!.amount)
    participation = upsideTerm === 0
      ? `It ended at or below ${units(breakdown.upsideThresholdLevel)}, 100% plus the ${amount} digital return, so upside participation of ${percent(participationRate)} adds nothing.`
      : `It ended above ${units(breakdown.upsideThresholdLevel)}, 100% plus the ${amount} digital return, so it pays that digital return and ${percent(participationRate)} of the rise beyond it, ${percent(upsideTerm)} in all.`
  }
  else if (bufferAbsorbs && downsideTerm === 0) participation = `The ${percent(downsideOf(note)?.buffer ?? 0)} buffer absorbs the whole fall, so principal is unchanged.`
  else if (bufferAbsorbs) participation = `${absoluteReturnApplies === false ? 'The fall is beyond the buffer, so it pays no absolute return. ' : ''}The buffer absorbs the first ${percent(bufferAbsorbs)} of the fall, and downside participation of ${percent(participationRate)} deducts ${percent(downsideTerm)} from principal.`
  else {
    const label = direction === 'upside' ? 'Upside' : 'Downside'
    const change = direction === 'upside' ? `adds ${percent(upsideTerm)} to` : `deducts ${percent(downsideTerm)} from`
    participation = `${label} participation of ${percent(participationRate)} ${change} principal.`
  }

  // Reached on an earlier close, the upside barrier ends upside participation and pays the rebate, if any, whatever the final level.
  // The downside side is unaffected, so with downside participation a fall still gets its own sentence after it.
  if (breakdown.barrierAbsolute === undefined && highestClose !== undefined && upsideBarrierReached) {
    const downsideApplies = direction === 'downside' && participationRate !== undefined && underlierReturn !== 0
    const ended = `The highest close, ${units(highestClose)}, was above the ${units(upsideBarrierLevel ?? 0)} upside barrier, so upside participation ends and ${upsideRebate === undefined ? 'principal is unchanged' : `a rebate of ${percent(upsideRebate)} is added to principal`}`
    participation = downsideApplies ? `${ended}. ${participation}` : `${ended}, whatever the final level.`
  }

  // The digital return is its own sentence, because a floor that holds only at or above its barrier needs the level said.
  const digital = breakdown.digitalReturn
  const digitalAmount = note.payoff.digitalReturn && twoDecimalPercent(note.payoff.digitalReturn.amount)
  const digitalSentence = digital === undefined ? ''
    : note.payoff.digitalReturn!.barrier.observation === 'daily-close' ? (digital.reached
      ? `No close was below the ${units(digital.barrierLevel)} digital barrier (the lowest was ${units(breakdown.lowestClose ?? 0)}), so the payment is at least ${units(digital.floor)}, principal plus the ${digitalAmount} digital return.`
      : `The lowest close, ${units(breakdown.lowestClose ?? 0)}, was below the ${units(digital.barrierLevel)} digital barrier, so the ${digitalAmount} digital return is not paid, whatever the final level.`)
    : digital.reached ? `It ended at or above the ${units(digital.barrierLevel)} digital barrier, so the payment is at least ${units(digital.floor)}, principal plus the ${twoDecimalPercent(note.payoff.digitalReturn!.amount)} digital return.`
      : `It ended below the ${units(digital.barrierLevel)} digital barrier, so the ${twoDecimalPercent(note.payoff.digitalReturn!.amount)} digital return is not paid.`

  const reasons: string[] = []
  const hasFloor = hasProtection || hasMinimum || digital?.reached === true
  if (hasCap && hasFloor && !capApplies && !floorApplies) reasons.push(`neither the ${units(capAmount)} cap nor the ${units(floor)} ${floorName} applies`)
  else {
    if (hasCap) reasons.push(`the ${units(capAmount)} cap ${capApplies ? 'applies' : 'does not apply'}`)
    if (hasFloor) reasons.push(`the ${units(floor)} ${floorName} ${floorApplies ? 'applies' : 'does not apply'}`)
    else if (unflooredPayment < 0) reasons.push('the payment cannot fall below zero')
    else if (downsideTerm < 0) reasons.push('there is no principal protection')
  }
  const reason = reasons.join(' and ')

  const difference = Math.round((payment - principal) * 100) / 100
  const comparison = difference > 0 ? `${units(difference)} more than principal`
    : difference < 0 ? `${units(difference)} less than principal`
      : 'the same as principal'
  const { fixedPayment } = breakdown
  if (fixedPayment !== undefined) {
    // A fixed payment is combined with no cap or protection, so the only floor is zero.
    const rest = units(Math.max(breakdown.floor, unflooredPayment))
    const before = unflooredPayment < 0 ? `The rest of the payoff cannot fall below zero, so it pays ${rest}.`
      : `${downsideTerm < 0 ? 'There is no principal protection, so the' : 'The'} rest of the payoff pays ${rest}.`
    const result = `${before} The fixed payment adds ${units(fixedPayment)}, so the contractual payment is ${units(payment)}, ${comparison}.`
    return inReturnWords(note, [movement, participation, result].join(' '))
  }
  const result = `${reason ? `${reason[0].toUpperCase()}${reason.slice(1)}, so the` : 'The'} contractual payment is ${units(payment)}, ${comparison}.`

  return inReturnWords(note, [movement, participation, digitalSentence, result].filter(Boolean).join(' '))
}
