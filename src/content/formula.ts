import { cliquetOf, downsideOf, repaymentOf, upsideOf, type BarrierAbsoluteReturn, type BasketReturn, type Product, type TieredRange } from '../domain/note'
import { inReturnWords } from './cliquet'
import type { ConceptId } from './concepts'

export interface FormulaSegment {
  text: string
  concept?: ConceptId
}

// A line with a lead ("Return", "Payment") defines it. A line without one limits the payment defined above it.
export interface FormulaLine {
  lead?: string
  segments: FormulaSegment[]
}

// How a basket's asset returns make its return, by each rule.
const basketReturnRules: Record<BasketReturn['kind'], string> = {
  weighted: 'Sum of Weight × Asset return',
  'worst-of': 'Lowest Asset return',
  'best-of': 'Highest Asset return',
  'rank-weighted': 'Sum of Rank weight × Ranked asset return',
}

// The payment rule in words and symbols, built only from the features the note has. It reads in the order of the worked
// calculation: the return, the participated payment, then the cap, then the floor.
// Barrier absolute return reads each barrier on its own observation: the lowest close or the highest close, or the final level.
function barrierAbsoluteFormula(note: Product, bothWays: BarrierAbsoluteReturn): FormulaLine[] {
  const { principalProtection } = note.payoff
  const lowerSeen = bothWays.lowerBarrier.observation === 'daily-close' ? 'Lowest close' : 'Final level'
  const upperSeen = bothWays.upperBarrier.observation === 'daily-close' ? 'Highest close' : 'Final level'
  const lines: FormulaLine[] = [
    { lead: 'Return', segments: [{ text: 'Final level ÷ Initial level − 1', concept: 'determination' }] },
    { lead: 'Payment', segments: [{ text: 'Principal × (1 + ' }, { text: 'Absolute × |Return|', concept: 'absolute-return' }, { text: ')' }] },
    {
      segments: [
        { text: 'unless ' }, { text: `${lowerSeen} < Lower barrier × Initial level`, concept: 'barrier' }, { text: ' or ' }, { text: `${upperSeen} > Upper barrier × Initial level`, concept: 'barrier' },
        ...(bothWays.conditionalReturn === undefined ? [{ text: ', then ' }, { text: 'Principal', concept: 'barrier' as const }] : [{ text: ', then ' }, { text: 'Principal × (1 + Conditional return)', concept: 'barrier' as const }]),
      ],
    },
  ]
  if (principalProtection !== undefined) lines.push({ segments: [{ text: 'floored at ' }, { text: 'Principal × Protection', concept: 'protection' }] })
  return lines
}

// What the words call the underlier: the basket, the asset or the rate by name.
const underlierName = (note: Product) => note.underlier === undefined ? 'the underlier'
  : note.underlier.kind === 'basket' ? 'the basket'
  : note.underlier.kind === 'rate' ? note.underlier.name.trim() || 'the rate'
    : note.underlier.components[0].asset.name.trim() || 'the underlier'

// A tiered range return reads the final level as a fraction of the level the return is measured from, against its ranges. A rate is read
// as it is, on the final date.
function tieredRangeFormula(note: Product): FormulaLine[] {
  const lines: FormulaLine[] = []
  const { underlier } = note
  if (underlier?.kind === 'rate') lines.push({ lead: 'Level', segments: [{ text: 'Rate on the final date', concept: 'final-level' }] })
  else if (underlier?.kind === 'basket') {
    const rule = underlier.determination.basketReturn.kind
    if (underlier.determination.final.kind === 'averaging') lines.push({ lead: 'Final level', segments: [{ text: 'Average of each asset’s observed levels', concept: 'final-level' }] })
    lines.push(
      { lead: 'Asset return', segments: [{ text: 'Final level ÷ Initial level − 1', concept: 'determination' }, { text: ', for each asset' }] },
      { lead: 'Return', segments: [{ text: basketReturnRules[rule], concept: 'basket-return' }] },
      { lead: 'Level', segments: [{ text: '1 + Return', concept: 'basket-return' }] },
    )
  } else if (underlier !== undefined) {
    const { initial, final } = underlier.determination
    if (initial.kind === 'lookback') lines.push({ lead: 'Lookback level', segments: [{ text: 'Lowest of the levels on the pricing date and the dates after it', concept: 'initial-level' }] })
    if (final.kind === 'averaging') lines.push({ lead: 'Final level', segments: [{ text: 'Average of the observed levels', concept: 'final-level' }] })
    lines.push({ lead: 'Level', segments: [{ text: `Final level ÷ ${initial.kind === 'lookback' ? 'Lookback' : 'Initial'} level`, concept: 'determination' }] })
  }
  lines.push(
    { lead: 'Payment', segments: [{ text: 'Principal × (1 + ' }, { text: 'Return of the narrowest range with Lower ≤ Level ≤ Upper', concept: 'tiered-range' }, { text: ')' }] },
    { segments: [{ text: 'or ' }, { text: 'Principal', concept: 'tiered-range' }, { text: ' outside every range' }] },
  )
  return lines
}
// With no underlier there is no return to define: the product repays principal, and on a deposit any minimum return.
function repaymentFormula(note: Product): FormulaLine[] {
  const { principalProtection, minimumReturn } = note.payoff
  return [
    { lead: 'Payment', segments: minimumReturn === undefined ? [{ text: 'Principal' }] : [{ text: 'Principal × (1 + Minimum)', concept: 'minimum-return' }] },
    ...(principalProtection === undefined ? [] : [{ segments: [{ text: 'floored at ' }, { text: 'Principal × Protection', concept: 'protection' as const }] }]),
  ]
}

export function paymentFormula(note: Product): FormulaLine[] {
  if (note.underlier === undefined) return repaymentFormula(note)
  if (note.payoff.tieredRange !== undefined) return tieredRangeFormula(note)
  // Validation allows a rate only with a tiered range return.
  if (note.underlier.kind === 'rate') return []
  const barrierAbsoluteReturn = note.payoff.barrierAbsoluteReturn
  if (barrierAbsoluteReturn !== undefined) return barrierAbsoluteFormula(note, barrierAbsoluteReturn)
  const { principalProtection } = note.payoff
  const upside = upsideOf(note) !== undefined
  const downside = downsideOf(note) !== undefined
  const cap = upsideOf(note)?.cap
  const buffer = downsideOf(note)?.buffer
  const barrier = downsideOf(note)?.barrier
  const upsideBarrier = upsideOf(note)?.barrier
  const absoluteReturn = downsideOf(note)?.absoluteReturn

  const terms: FormulaSegment[] = []
  // Measured from the digital return, the rate reads only the rise beyond it, and is added to the digital return.
  if (upside && upsideOf(note)?.measuredFrom === 'digital-return') terms.push({ text: '(Digital + Upside × (Return − Digital)', concept: 'upside' }, { text: ', when Return > Digital', concept: 'measured-from' }, { text: ')', concept: 'upside' })
  else if (upside) terms.push({ text: 'Upside × max(Return, 0)', concept: 'upside' })
  if (upside && downside) terms.push({ text: ' + ' })
  // The buffer shifts where downside participation starts, so it sits inside the downside term.
  if (buffer !== undefined) terms.push({ text: 'Downside × min(Return + ', concept: 'downside' }, { text: 'Buffer', concept: 'buffer' }, { text: ', 0)', concept: 'downside' })
  else if (downside) terms.push({ text: 'Downside × min(Return, 0)', concept: 'downside' })
  // With an adjustment factor the payment reads the adjusted return, which its own line defines below.
  const adjusted = (note.redemption.adjustmentFactor ?? 1) !== 1
  const named = adjusted ? terms.map((term) => ({ ...term, text: term.text.replace('Return', 'Adjusted return') })) : terms
  const payment: FormulaSegment[] = named.length ? [{ text: 'Principal × (1 + ' }, ...named, { text: ')' }] : [{ text: 'Principal' }]

  const lines: FormulaLine[] = []
  const { initial, final } = note.underlier.determination
  const basket = note.underlier.kind === 'basket'
  const basketRule = note.underlier.kind === 'basket' ? note.underlier.determination.basketReturn.kind : undefined
  // Lookback and averaging define their levels before the return reads them. Point-to-point needs no line: each level is one observed level.
  if (initial.kind === 'lookback') lines.push({ lead: 'Lookback level', segments: [{ text: 'Lowest of the levels on the pricing date and the dates after it', concept: 'initial-level' }] })
  if (final.kind === 'averaging') lines.push({ lead: 'Final level', segments: [{ text: basket ? 'Average of each asset’s observed levels' : 'Average of the observed levels', concept: 'final-level' }] })
  // A basket measures each asset on its own, then makes one return from the asset returns by its rule, which moves the basket level.
  if (basket) {
    lines.push(
      { lead: 'Asset return', segments: [{ text: 'Final level ÷ Initial level − 1', concept: 'determination' }, { text: ', for each asset' }] },
      { lead: 'Return', segments: [{ text: basketReturnRules[basketRule!], concept: 'basket-return' }] },
      { lead: 'Basket level', segments: [{ text: '100 × (1 + Return)', concept: 'basket-return' }] },
    )
  } else if (final.kind === 'cliquet') {
    lines.push(
      { lead: 'Periodic return', segments: [{ text: 'Level at the end of the period ÷ Level at its start − 1', concept: 'final-level' }] },
      { lead: 'Return', segments: [{ text: 'Sum of min(Periodic return, Periodic cap)', concept: 'final-level' }] },
    )
  } else lines.push({ lead: 'Return', segments: [{ text: `Final level ÷ ${initial.kind === 'lookback' ? 'Lookback' : 'Initial'} level − 1`, concept: 'determination' }] })
  if (adjusted) lines.push({ lead: 'Adjusted return', segments: [{ text: '(1 + Return) × Adjustment factor − 1', concept: 'adjustment-factor' }] })
  lines.push({ lead: 'Payment', segments: payment })
  // The barrier decides whether the downside term counts at all, so it qualifies the payment rather than changing the term.
  // A barrier observed on every close reads the lowest close (downside) or the highest (upside) instead of the final level.
  const barrierTestFor = (name: string, observed = 'Final level', operator = '<') => basket ? `${observed === 'Final level' ? 'Basket level' : 'Lowest basket close'} ${operator} ${name} × 100` : `${observed} ${operator} ${name} × ${initial.kind === 'lookback' ? 'Lookback' : 'Initial'} level`
  const barrierTest = barrierTestFor('Downside barrier', barrier?.observation === 'daily-close' ? 'Lowest close' : 'Final level')
  // The same test on upside participation, with the level at the barrier counted as not reaching it, switches it off above the upside barrier, where the rebate, if there is one, is paid.
  if (upsideBarrier !== undefined) {
    lines.push({ segments: [{ text: 'upside only when ' }, { text: barrierTestFor('Upside barrier', upsideBarrier.observation === 'daily-close' ? 'Highest close' : 'Final level', '≤'), concept: 'barrier' }, ...(upsideBarrier.rebate !== undefined ? [{ text: ', otherwise ' }, { text: 'Rebate', concept: 'barrier' as const }, { text: ' in its place' }] : [])] })
  }
  if (barrier !== undefined) lines.push({ segments: [{ text: 'downside only when ' }, { text: barrierTest, concept: 'barrier' }] })
  // Absolute return replaces the payment for a fall downside participation does not reach, so it qualifies the payment as the
  // barrier does: a fall within the buffer, or one that ends at or above the barrier.
  if (absoluteReturn !== undefined) {
    const reach: FormulaSegment[] = barrier !== undefined
      ? [{ text: barrierTest.replace(' < ', ' ≥ '), concept: 'barrier' }, { text: ' and Return < 0' }]
      : [{ text: '−Buffer ≤ Return < 0', concept: 'buffer' }]
    lines.push({ segments: [{ text: 'but ' }, { text: 'Principal × (1 + Absolute × |Return|)', concept: 'absolute-return' }, { text: ' when ' }, ...reach] })
  }
  // The cap limits upside participation only, which matters once a fall can pay a gain.
  if (cap !== undefined) lines.push({ segments: [{ text: absoluteReturn !== undefined ? 'a rise capped at ' : 'capped at ' }, { text: 'Principal × (1 + Cap)', concept: 'cap' }] })
  // The digital return is a floor that holds only while its barrier is met, at or above its level.
  const digital = note.payoff.digitalReturn
  if (digital !== undefined) lines.push({ segments: [{ text: 'floored at ' }, { text: 'Principal × (1 + Digital)', concept: 'digital-return' }, { text: ' when ' }, { text: barrierTestFor('Digital barrier', digital.barrier.observation === 'daily-close' ? 'Lowest close' : 'Final level', '≥'), concept: 'digital-barrier' }] })
  // Without protection the payment still cannot fall below zero. That only matters when a fall reduces principal, which a
  // deposit never allows, so a deposit has a floor line only for its minimum return.
  if (note.payoff.minimumReturn !== undefined) lines.push({ segments: [{ text: 'floored at ' }, { text: 'Principal × (1 + Minimum)', concept: 'minimum-return' }] })
  else if (principalProtection !== undefined) lines.push({ segments: [{ text: 'floored at ' }, { text: 'Principal × Protection', concept: 'protection' }] })
  else if (downside) lines.push({ segments: [{ text: 'floored at 0' }] })
  // Added after the floor, so it is paid even when everything else is lost.
  if (note.payoff.fixedPayment !== undefined) lines.push({ segments: [{ text: '+ ' }, { text: 'Principal × Fixed payment', concept: 'fixed-payment' }] })
  return lines
}

const amount = (value: number) => Number.isFinite(value) ? value.toLocaleString('en-US', { maximumFractionDigits: 2 }) : '—'
// A rate applied to a 1% move, so 150% participation reads as 1.5%.
const perPoint = (rate: number) => Number.isFinite(rate) ? `${rate.toLocaleString('en-US', { maximumFractionDigits: 4 })}%` : '—'
const percent = (fraction: number) => Number.isFinite(fraction) ? `${(fraction * 100).toLocaleString('en-US', { maximumFractionDigits: 2 })}%` : '—'

// The same rule in words, with the note's own terms filled in: how a move in the underlier changes the payment, then the
// limits on it. It says nothing about a particular final level; the worked calculation does that.
// The same rule in words: the absolute return in both directions, then what reaching either barrier does.
function barrierAbsoluteInWords(note: Product, bothWays: BarrierAbsoluteReturn): string {
  const name = underlierName(note)
  const { lowerBarrier, upperBarrier, conditionalReturn } = bothWays
  const lower = `${lowerBarrier.observation === 'daily-close' ? 'closes' : 'ends'} below ${percent(lowerBarrier.level)} of its initial level`
  const upper = `${upperBarrier.observation === 'daily-close' ? 'closes' : 'ends'} above ${percent(upperBarrier.level)} of its initial level`
  const days = lowerBarrier.observation === 'daily-close' && upperBarrier.observation === 'daily-close' ? ' on any day' : ''
  // When both are observed on every close the two conditions share the words "closes" and "on any day".
  const either = days ? `closes below ${percent(lowerBarrier.level)} or above ${percent(upperBarrier.level)} of its initial level on any day` : `${lower} or ${upper}`
  const instead = conditionalReturn !== undefined && conditionalReturn > 0 ? `principal plus a fixed ${percent(conditionalReturn)}` : 'principal only'
  return `Each 1% move in ${name}, up or down, adds ${perPoint(bothWays.rate)} of principal. If ${name} ${either}, the payment is instead ${instead}, whatever the final level. The payment never goes below principal, ${amount(note.principalAmount)}.`
}

// The same rule in words: each range and what it pays, narrowest first, then principal outside them.
function tieredRangeInWords(note: Product, tiered: TieredRange): string {
  const name = underlierName(note)
  const from = note.underlier?.kind === 'single' && note.underlier.determination.initial.kind === 'lookback' ? 'lookback' : note.underlier?.kind === 'basket' ? 'starting' : 'initial'
  const principal = note.principalAmount
  const [first, ...wider] = tiered.tiers
  const pays = (paid: number) => `${amount(principal * (1 + paid))}, principal plus a fixed ${percent(paid)}`
  // A rate is a level itself, read on the final date; another underlier's level is a share of the level its return is measured from.
  const bound = (fraction: number) => `${(fraction * 100).toLocaleString('en-US', { maximumFractionDigits: 3 })}%`
  const where = note.underlier?.kind === 'rate' ? `is from ${bound(first.lowerBound)} to ${bound(first.upperBound)} on the final date` : `ends from ${bound(first.lowerBound)} to ${bound(first.upperBound)} of its ${from} level`
  const firstSentence = `If ${name} ${where}, both included, the payment is ${pays(first.amount)}.`
  const widerSentences = wider.map(({ lowerBound, upperBound, amount: paid }) => ` Otherwise, from ${bound(lowerBound)} to ${bound(upperBound)}, it is ${pays(paid)}.`).join('')
  return `${firstSentence}${widerSentences} Outside ${wider.length ? 'every range' : 'that range'} it is principal, ${amount(principal)}, so the payment never goes below principal.`
}

export function paymentInWords(note: Product): string {
  if (note.underlier === undefined) {
    const { minimumReturn } = note.payoff
    return `The payment at maturity is always principal${minimumReturn === undefined ? '' : ' plus the minimum return'}, ${amount(repaymentOf(note))}.`
  }
  const tieredRange = note.payoff.tieredRange
  if (tieredRange !== undefined) return tieredRangeInWords(note, tieredRange)
  if (note.underlier.kind === 'rate') return ''
  const barrierAbsoluteReturn = note.payoff.barrierAbsoluteReturn
  if (barrierAbsoluteReturn !== undefined) return barrierAbsoluteInWords(note, barrierAbsoluteReturn)
  const { principalProtection } = note.payoff
  const principal = note.principalAmount
  const cliquet = cliquetOf(note)
  const name = cliquet !== undefined && note.payoff.participations.length ? 'the cliquet return' : underlierName(note)
  const upside = upsideOf(note)
  const downside = downsideOf(note)
  const cap = upside?.cap
  const buffer = downside?.buffer
  const barrier = downside?.barrier
  const upsideBarrier = upside?.barrier
  const absoluteReturn = downside?.absoluteReturn
  const from = note.underlier.determination.initial.kind === 'lookback' ? 'lookback' : 'initial'

  const minimum = note.payoff.minimumReturn
  // The digital return is a floor that holds at or above its barrier, which the final level reaches at the level itself.
  const digital = note.payoff.digitalReturn
  const digitalLevel = digital && `${percent(digital.barrier.level)} of its ${from} level`
  const digitalDaily = digital?.barrier.observation === 'daily-close'
  const digitalPays = digital && `at least ${amount(principal * (1 + digital.amount))}, principal plus a fixed ${percent(digital.amount)}`
  if (!upside && !downside) {
    if (digital) return digitalDaily ? `The payment is principal, ${amount(principal)}, unless ${name} never closes below ${digitalLevel}, when it is ${digitalPays}.` : `The payment is principal, ${amount(principal)}, unless ${name} ends at or above ${digitalLevel}, when it is ${digitalPays}.`
    return minimum === undefined
      ? `The payment is always principal, ${amount(principal)}, whatever ${name} does.`
      : `The payment is always principal plus the minimum return, ${amount(principal * (1 + minimum))}, whatever ${name} does.`
  }

  const riseOnlyBelow = upsideBarrier === undefined ? ''
    : upsideBarrier.observation === 'daily-close' ? `, but only if ${name} never closes above ${percent(upsideBarrier.level)} of its ${from} level`
    : `, but only if ${name} ends at or below ${percent(upsideBarrier.level)} of its ${from} level`
  const measuredFromDigital = upside?.measuredFrom === 'digital-return' && digital !== undefined
  const rise = upside && (measuredFromDigital
    ? `each 1% rise in ${name} beyond ${percent(1 + digital.amount)} of its ${from} level adds ${perPoint(upside.rate)} of principal to the digital return`
    : `each 1% rise in ${name} adds ${perPoint(upside.rate)} of principal${riseOnlyBelow}`)
  const beyond = buffer === undefined ? '' : ` beyond the first ${percent(buffer)}`
  const fall = downside && (upside ? `each 1% fall${beyond} takes ${perPoint(downside.rate)} away` : `each 1% fall in ${name}${beyond} takes ${perPoint(downside.rate)} of principal away`)
  const onlyBelow = barrier === undefined ? ''
    : barrier.observation === 'daily-close' ? `, but only if ${name} closes below ${percent(barrier.level)} of its ${from} level on some day`
    : `, but only if ${name} ends below ${percent(barrier.level)} of its ${from} level`
  // With absolute return a fall downside participation does not reach adds to principal, and a larger fall loses that gain:
  // past a buffer only the fall beyond it counts, and past a barrier the whole fall does.
  const reach = buffer ?? (barrier !== undefined ? 1 - barrier.level : undefined)
  const gain = absoluteReturn && reach !== undefined && downside
    && `each 1% fall${upside ? '' : ` in ${name}`}, up to ${percent(reach)}, adds ${perPoint(absoluteReturn.rate)}${upside ? '' : ' of principal'}`
  const moves = [rise, gain || (fall && `${fall}${onlyBelow}`)].filter(Boolean).join(', and ')
  const larger = !gain ? '' : buffer !== undefined
    ? ` A larger fall pays no gain, and each 1% beyond the first ${percent(buffer)} takes ${perPoint(downside!.rate)} of principal away.`
    : ` A larger fall pays no gain, and each 1% of the whole fall takes ${perPoint(downside!.rate)} of principal away.`
  // Above the upside barrier a rise adds the rebate in place of the participation.
  const rebateInWords = (rebate: number | undefined) => rebate === undefined ? 'nothing' : `only a fixed ${percent(rebate)} of principal`
  const atUpsideBarrier = upsideBarrier === undefined ? ''
    : upsideBarrier.observation === 'daily-close' ? ` If ${name} closes above ${percent(upsideBarrier.level)} of its ${from} level on any day, upside participation ends and the payment adds ${rebateInWords(upsideBarrier.rebate)}, whatever the final level.`
    : ` Above ${percent(upsideBarrier.level)} of its ${from} level, a rise adds ${upsideBarrier.rebate === undefined ? 'nothing' : `only a fixed ${percent(upsideBarrier.rebate)} of principal`}.`
  // With a minimum return a fall pays the minimum, which the limits below state.
  const digitalSentence = !digital ? '' : digitalDaily ? ` If ${name} never closes below ${digitalLevel}, the payment is ${digitalPays}, whatever the final level.` : ` If ${name} ends at or above ${digitalLevel}, the payment is ${digitalPays}.`
  // With a fixed payment the rest of the payoff is one part of what the note pays, so its limits are said to be that part's.
  const { fixedPayment } = note.payoff
  const unchanged = fixedPayment !== undefined ? (!upside ? ' A rise adds nothing.' : !downside ? ' A fall takes nothing away.' : '') : !upside ? ' A rise leaves principal unchanged.' : !downside && minimum === undefined ? ' A fall leaves principal unchanged.' : ''

  const floor = minimum !== undefined ? amount(principal * (1 + minimum)) : principalProtection !== undefined ? amount(principal * principalProtection) : downside ? 'zero' : undefined
  // The cap limits a rise only, so with absolute return the highest payment is the larger of the cap and the most a fall can pay.
  const highest = cap === undefined ? undefined : Math.max(1 + cap, absoluteReturn && reach !== undefined ? 1 + absoluteReturn.rate * reach : 0)
  const ceiling = highest !== undefined ? amount(principal * highest) : undefined
  const limits = ceiling && floor ? ` The payment never goes above ${ceiling} or below ${floor}.`
    : ceiling ? ` The payment never goes above ${ceiling}.`
      : floor ? ` ${fixedPayment === undefined ? 'The payment' : 'This part of the payment'} never goes below ${floor}.` : ''
  const fixed = fixedPayment === undefined ? '' : ` The ${note.wrapper} also pays a fixed ${amount(principal * fixedPayment)} at maturity, whatever the underlier does.`

  const factor = note.redemption.adjustmentFactor ?? 1
  const adjustment = factor === 1 ? '' : ` The final level is first multiplied by ${percent(factor)}, so the return is zero when ${name} ends at about ${percent(1 / factor)} of its ${from} level.`
  const measured = cliquet === undefined ? '' : `The cliquet return adds up the ${cliquet.resets.frequency} returns of ${underlierName(note)}, each measured from the level at the start of its period and counted up to ${percent(cliquet.periodicCap)}. `
  return inReturnWords(note, `${measured}${moves[0].toUpperCase()}${moves.slice(1)}.${adjustment}${larger}${atUpsideBarrier}${unchanged}${digitalSentence}${limits}${fixed}`)
}
