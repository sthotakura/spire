// Chart geometry and drag math, kept apart from Vue so it can be tested on its own.
// The horizontal axis is the underlier's change, from −100% to +100% of the level the return is measured from, so the
// initial level sits at the centre. The vertical axis starts at zero and is fitted to the payoff. The page holds it still while the reader drags, so the line
// does not move under the pointer, and refits it when the drag ends.

import { couponBarrierLevel, finalCallLevel, paymentAtEnd } from '../domain/autocall'
import { barrierLevelAt, downsideOf, upsideOf, type DeterminedLevels, type PaymentBreakdown, type Product } from '../domain/note'

export interface Plot {
  left: number
  right: number
  top: number
  bottom: number
}

export const levelAxisFactor = 2 // horizontal axis spans 0 to this many times the initial level: −100% to +100%
export const slopeLevelFactor = 1.5 // the slope handle sits at this many times the initial level

export const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

export const levelToX = (level: number, initialLevel: number, plot: Plot) => plot.left + level / (initialLevel * levelAxisFactor) * (plot.right - plot.left)
export const xToLevel = (x: number, initialLevel: number, plot: Plot) => (x - plot.left) / (plot.right - plot.left) * initialLevel * levelAxisFactor
export const amountToY = (amount: number, top: number, plot: Plot) => plot.bottom - amount / top * (plot.bottom - plot.top)
export const yToAmount = (y: number, top: number, plot: Plot) => (plot.bottom - y) / (plot.bottom - plot.top) * top

// The vertical axis runs from zero to `top`, with a tick every `step`.
export interface AmountAxis {
  top: number
  step: number
}

// Fits the axis to the highest amount the chart shows, with a little headroom, in round steps of principal and at most
// seven of them. Zero stays at the bottom, so the chart never exaggerates a gain or a loss.
export function fitAmountAxis(highest: number, principal: number): AmountAxis {
  const target = Math.max(highest, principal) * 1.05
  for (let scale = 1; ; scale *= 10) {
    for (const multiple of [0.1, 0.2, 0.25, 0.5]) {
      const step = principal * multiple * scale
      const steps = Math.ceil(target / step)
      if (steps <= 7) return { top: steps * step, step }
    }
  }
}

// A drag cannot go past the edges of the plot, so it sets only amounts the frozen axis can show.
const dragAmount = (y: number, top: number, plot: Plot) => yToAmount(clamp(y, plot.top, plot.bottom), top, plot)

// Values a handle can take. Typing in a field is not limited by these; only dragging and the arrow keys are.
export const protectionRange = { min: 0, max: 100 }
export const upsideRateRange = { min: 5, max: 200 }
export const capRange = { min: 1, max: 100 }
export const bufferRange = { min: 1, max: 100 }
export const barrierRange = { min: 1, max: 99 }
// An upside barrier is above the initial level, up to the edge of the axis (a rise of 100%).
export const upsideBarrierRange = { min: 101, max: 200 }
export const minimumReturnRange = { min: 1, max: 100 }
// A digital return is a return on principal, and its barrier can be as high as the initial level.
export const digitalRange = { min: 1, max: 100 }
export const digitalBarrierRange = { min: 1, max: 100 }

export const clampProtection = (percent: number) => clamp(Math.round(percent), protectionRange.min, protectionRange.max)
export const clampUpsideRate = (percent: number) => clamp(Math.round(percent), upsideRateRange.min, upsideRateRange.max)
export const clampCap = (percent: number) => clamp(Math.round(percent), capRange.min, capRange.max)
export const clampBuffer = (percent: number) => clamp(Math.round(percent), bufferRange.min, bufferRange.max)
export const clampBarrier = (percent: number) => clamp(Math.round(percent), barrierRange.min, barrierRange.max)
export const clampUpsideBarrier = (percent: number) => clamp(Math.round(percent), upsideBarrierRange.min, upsideBarrierRange.max)
export const clampMinimumReturn = (percent: number) => clamp(Math.round(percent), minimumReturnRange.min, minimumReturnRange.max)
export const clampDigital = (percent: number) => clamp(Math.round(percent), digitalRange.min, digitalRange.max)
export const clampDigitalBarrier = (percent: number) => clamp(Math.round(percent), digitalBarrierRange.min, digitalBarrierRange.max)
export const clampFinalLevel = (level: number, initialLevel: number) => clamp(Math.round(level), 0, Math.floor(initialLevel * levelAxisFactor))

// Dragging the floor handle to a height sets protection, snapped to 1%.
export const protectionFromY = (y: number, principal: number, top: number, plot: Plot) => clampProtection(dragAmount(y, top, plot) / principal * 100)

// The slope handle sits at this underlier return. A cap would pin it to the cap line, so it stays below half the cap, which
// keeps it on the sloped part of the line for any rate up to the top of the range. An upside barrier ends the slope in the
// same way, so the handle also stays below half the rise to the barrier (the barrier as a fraction of the initial level).
export const slopeReturn = (cap?: number, upsideBarrier?: number) =>
  Math.min(slopeLevelFactor - 1, cap === undefined ? Infinity : cap / 2, upsideBarrier === undefined ? Infinity : (upsideBarrier - 1) / 2)
export const slopeLevel = (initialLevel: number, cap?: number, upsideBarrier?: number) => initialLevel * (1 + slopeReturn(cap, upsideBarrier))

// The level at which the payment first reaches the cap, given the upside participation rate. Undefined when there is
// no upside participation, since the payment can then never reach a cap.
export const capBindLevel = (initialLevel: number, cap: number, upsideRate?: number) => (upsideRate ? initialLevel * (1 + cap / upsideRate) : undefined)

// Measured from the digital return the sloped part starts at 100% plus the digital return, so the slope handle sits this far beyond it:
// halfway to the end of the axis, or to half the cap's reach, which keeps it on the slope as above. Zero when the slope starts past the axis.
export const slopeGapAboveDigital = (digital: number, cap?: number) => Math.max(0, Math.min((levelAxisFactor - 1 - digital) / 2, cap === undefined ? Infinity : (cap - digital) / 2))
// Dragging that handle sets the rate on the rise beyond the digital return.
export const upsideRateAboveDigitalFromY = (y: number, principal: number, top: number, plot: Plot, digital: number, gap: number) =>
  clampUpsideRate(Math.round((dragAmount(y, top, plot) / principal - 1 - digital) / gap * 100 / 5) * 5)

// Dragging the slope handle sets the upside rate, snapped to 5%.
// A fixed payment lifts the line by its share of principal, which is no part of the rate.
export const upsideRateFromY = (y: number, principal: number, top: number, plot: Plot, cap?: number, upsideBarrier?: number, fixedPayment = 0) => {
  const rate = (dragAmount(y, top, plot) / principal - 1 - fixedPayment) / slopeReturn(cap, upsideBarrier) * 100
  return clampUpsideRate(Math.round(rate / 5) * 5)
}

// Dragging the cap handle to a height sets the cap as a return on principal, snapped to 1%.
export const capFromY = (y: number, principal: number, top: number, plot: Plot) => clampCap((dragAmount(y, top, plot) / principal - 1) * 100)

// Dragging the minimum-return handle to a height sets the minimum as a return on principal, snapped to 1%.
export const minimumReturnFromY = (y: number, principal: number, top: number, plot: Plot) => clampMinimumReturn((dragAmount(y, top, plot) / principal - 1) * 100)

// Dragging the digital return handle to a height sets the digital return on principal, snapped to 1%.
export const digitalFromY = (y: number, principal: number, top: number, plot: Plot) => clampDigital((dragAmount(y, top, plot) / principal - 1) * 100)

// The buffer handle sits where losses start: the level the underlier can fall to before principal is reduced.
export const bufferLevel = (initialLevel: number, buffer: number) => initialLevel * (1 - buffer)

// Dragging the buffer handle sideways sets the buffer as the fall from the level the return is measured from, snapped to 1%.
export const bufferFromX = (x: number, initialLevel: number, plot: Plot, measuredFrom: number) => clampBuffer((1 - xToLevel(x, initialLevel, plot) / measuredFrom) * 100)

// Dragging the barrier handle sideways sets the barrier as a percentage of the level the return is measured from, snapped to 1%.
export const barrierFromX = (x: number, initialLevel: number, plot: Plot, measuredFrom: number) => clampBarrier(xToLevel(x, initialLevel, plot) / measuredFrom * 100)

// Dragging the digital barrier handle sideways sets it as a percentage of the level the return is measured from, snapped to 1%.
export const digitalBarrierFromX = (x: number, initialLevel: number, plot: Plot, measuredFrom: number) => clampDigitalBarrier(xToLevel(x, initialLevel, plot) / measuredFrom * 100)

// Dragging the upside barrier handle sideways sets it as a percentage of the level the return is measured from, snapped to 1%.
export const upsideBarrierFromX = (x: number, initialLevel: number, plot: Plot, measuredFrom: number) => clampUpsideBarrier(xToLevel(x, initialLevel, plot) / measuredFrom * 100)

// Dragging the final-level handle sets the level, snapped to 1 unit.
export const finalLevelFromX = (x: number, initialLevel: number, plot: Plot) => clampFinalLevel(xToLevel(x, initialLevel, plot), initialLevel)

// Arrow keys change a handle by its step; Shift multiplies the step by 5. Returns null for any other key.
export const keyDelta = (key: string, shift: boolean, step: number): number | null => {
  const direction = key === 'ArrowUp' || key === 'ArrowRight' ? 1 : key === 'ArrowDown' || key === 'ArrowLeft' ? -1 : 0
  return direction === 0 ? null : direction * step * (shift ? 5 : 1)
}

// The rule that sets the payment at a final level. The line is drawn in one colour per rule, so the reader can see which one binds where.
// The digital return is the rule where its floor sets the payment, as the protection floor is where that does.
// Barrier absolute return adds two: the fixed return paid when the final level is itself below the lower barrier, and above the upper one.
export type Regime = 'call' | 'tier' | 'principal' | 'buffer' | 'barrier' | 'upside-barrier' | 'absolute' | 'downside' | 'upside' | 'floor' | 'digital' | 'cap' | 'event-below' | 'event-above'

// A fall the buffer absorbs in full leaves principal unchanged, but it is the buffer, not the absence of participation, that holds the payment there.
// A fall that ends at or above a barrier is held at principal by the barrier in the same way. A fall within the buffer that
// absolute return pays as a gain is absolute return's. A rise that reaches an upside barrier is paid the rebate, or principal,
// by that barrier, which is the same concept as the barrier on downside participation but a different piece of the line.
// A tiered range return's piece in a range is the tier's; outside every range it repays principal.
export const regimeOf = (b: PaymentBreakdown): Regime => b.tieredRange ? (b.tieredRange.tier === undefined ? 'principal' : 'tier') : b.barrierAbsolute ? (b.barrierAbsolute.reached ? (b.barrierAbsolute.lowerReached ? 'event-below' : 'event-above') : 'absolute') : b.floorApplies ? (b.digitalReturn?.reached && b.floor === b.digitalReturn.floor ? 'digital' : 'floor') : b.capApplies ? 'cap' : b.absoluteReturnApplies ? 'absolute' : b.participationRate === undefined ? 'principal'
  : b.direction === 'downside' && b.barrierReached === false ? 'barrier'
    : b.direction === 'upside' && b.upsideBarrierReached ? 'upside-barrier'
      : b.direction === 'downside' && b.bufferAbsorbs && b.participatedReturn === 0 ? 'buffer' : b.direction

// A final level where the payment jumps, and which side of it the level itself pays like. A downside barrier is reached only
// below its level, and the buffer level is the last level that pays a gain, so those levels pay like the samples above them.
// An upside barrier is reached only above its level, so its level pays like the samples below it.
export interface Jump {
  level: number
  paysAbove: boolean
}

// The final levels where the payment jumps, lowest first: at a barrier, at the buffer level when absolute return stops
// paying there, and at an upside barrier. Each is computed as the payment computes it, so the samples either side of it fall on the right sides.
export const jumpsOf = (product: Product, initialLevel: number): Jump[] => {
  const downside = downsideOf(product)
  const jumps: Jump[] = []
  if (downside?.barrier !== undefined) jumps.push({ level: downside.barrier.level * initialLevel, paysAbove: true })
  else if (downside?.absoluteReturn !== undefined && downside.buffer !== undefined) jumps.push({ level: bufferLevel(initialLevel, downside.buffer), paysAbove: true })
  const upsideBarrier = upsideOf(product)?.barrier
  if (upsideBarrier !== undefined) jumps.push({ level: barrierLevelAt(upsideBarrier.level, initialLevel), paysAbove: false })
  // Barrier absolute return jumps at each barrier: the lower barrier is reached only below its level, so its level pays the absolute
  // return like the samples above it, and the upper barrier is reached only above its level, so its level pays like those below it.
  const bothWays = product.payoff.barrierAbsoluteReturn
  if (bothWays !== undefined) {
    jumps.push({ level: barrierLevelAt(bothWays.lowerBarrier.level, initialLevel), paysAbove: true }, { level: barrierLevelAt(bothWays.upperBarrier.level, initialLevel), paysAbove: false })
  }
  // A tiered range return jumps at each bound. A bound is inside its range, so a lower bound pays like the samples above it and an upper
  // bound like those below it.
  const tiered = product.payoff.tieredRange
  if (tiered !== undefined) {
    for (const { lowerBound, upperBound } of tiered.tiers) jumps.push({ level: barrierLevelAt(lowerBound, initialLevel), paysAbove: true }, { level: barrierLevelAt(upperBound, initialLevel), paysAbove: false })
  }
  // A digital return is earned at and above its barrier, so its level pays like the samples above it.
  const digital = product.payoff.digitalReturn
  if (digital !== undefined) jumps.push({ level: barrierLevelAt(digital.barrier.level, initialLevel), paysAbove: true })
  // A final review that is also a call pays the call at and above its trigger, so the payment jumps there and its level pays the call.
  const finalCall = finalCallLevel(product, initialLevel)
  if (finalCall !== undefined) jumps.push({ level: finalCall, paysAbove: true })
  // A coupon adds the last review's coupon at and above its barrier, so the payment at the end of the term jumps there too.
  const couponBarrier = couponBarrierLevel(product, initialLevel)
  if (couponBarrier !== undefined) jumps.push({ level: couponBarrier, paysAbove: true })
  return jumps
}

export const jumpLevelsOf = (product: Product, initialLevel: number): number[] => jumpsOf(product, initialLevel).map(({ level }) => level)

// The payment at a final level had a barrier observed on every close been reached on an earlier close. The chart draws the line
// for a barrier that was not reached, and this is the other path. Undefined when no barrier is observed daily. For a downside
// barrier it is the lowest close at zero, and for an upside barrier the highest close just above the barrier level, or above the
// initial and final levels if they are higher. It is the payment at the end of the term, as the main line is, so a fixed coupon is in
// both and only the barrier separates them.
export function reachedPayment(product: Product, levels: DeterminedLevels): number | undefined {
  // Barrier absolute return: a barrier observed daily is taken as reached, so the other path is the fixed return at every final level.
  const bothWays = product.payoff.barrierAbsoluteReturn
  if (bothWays !== undefined) {
    const lowerDaily = bothWays.lowerBarrier.observation === 'daily-close'
    const upperDaily = bothWays.upperBarrier.observation === 'daily-close'
    if (!lowerDaily && !upperDaily) return undefined
    return paymentAtEnd(product, {
      ...levels,
      lowestClose: lowerDaily ? 0 : undefined,
      highestClose: upperDaily ? Math.max(levels.initial, levels.final, barrierLevelAt(bothWays.upperBarrier.level, levels.initial) * (1 + 1e-9)) : undefined,
    })
  }
  // Each barrier observed daily is taken as reached. With one on each side the two sides differ from the line over different final
  // levels, below the initial level and above it, so one dashed line shows both.
  // A digital barrier observed daily reads the lowest close too, so the dashed path loses the digital return as well.
  const downsideDaily = downsideOf(product)?.barrier?.observation === 'daily-close' || product.payoff.digitalReturn?.barrier.observation === 'daily-close'
  const upsideBarrier = upsideOf(product)?.barrier
  const upsideDaily = upsideBarrier?.observation === 'daily-close'
  if (!downsideDaily && !upsideDaily) return undefined
  return paymentAtEnd(product, {
    ...levels,
    lowestClose: downsideDaily ? 0 : undefined,
    highestClose: upsideDaily ? Math.max(levels.initial, levels.final, barrierLevelAt(upsideBarrier!.level, levels.initial) * (1 + 1e-9)) : undefined,
  })
}

// The stretches of sampled points where two lines differ by more than the tolerance, by index. Each stretch also includes the
// sample either side of it, where the lines meet, so a line drawn over it joins the other.
export function differingRuns(main: ReadonlyArray<number>, other: ReadonlyArray<number>, tolerance: number): { start: number; end: number }[] {
  const runs: { start: number; end: number }[] = []
  main.forEach((value, i) => {
    if (Math.abs(value - other[i]) <= tolerance) return
    const last = runs[runs.length - 1]
    if (last && last.end === i - 1) last.end = i
    else runs.push({ start: i, end: i })
  })
  return runs.map(({ start, end }) => ({ start: Math.max(0, start - 1), end: Math.min(main.length - 1, end + 1) }))
}

// A sampled point on the payoff line. A jump marks where the payment changes at once, such as at a barrier: the line breaks
// there instead of joining the two sides, since a joining segment would show payments the note never makes.
export interface Sample {
  point: string
  regime: Regime
  jump?: boolean
}

// Splits sampled points into runs of one regime. Each run also ends on the first point of the next, so the coloured pieces
// join without gaps, except across a jump.
export const splitByRegime = (samples: ReadonlyArray<Sample>): { regime: Regime; points: string }[] => {
  const runs: { regime: Regime; points: string[] }[] = []
  for (const { point, regime, jump } of samples) {
    const last = runs[runs.length - 1]
    if (last?.regime === regime && !jump) last.points.push(point)
    else {
      if (!jump) last?.points.push(point)
      runs.push({ regime, points: [point] })
    }
  }
  return runs.map((run) => ({ regime: run.regime, points: run.points.join(' ') }))
}

// Splits sampled points into pieces of the line, breaking only at jumps.
export const splitAtJumps = (samples: ReadonlyArray<Pick<Sample, 'point' | 'jump'>>): string[] => {
  const pieces: string[][] = []
  for (const { point, jump } of samples) {
    if (jump || !pieces.length) pieces.push([point])
    else pieces[pieces.length - 1].push(point)
  }
  return pieces.map((piece) => piece.join(' '))
}

// The underlier's changes the horizontal axis marks, every 20% from −100% to +100%.
export const returnTicks = Array.from({ length: 11 }, (_, i) => Math.round((i / 5 - 1) * 10) / 10)

// A stretch of sampled points set by one rule, by index, start and end included. A jump starts a new stretch.
export interface RegimeRun {
  regime: Regime
  start: number
  end: number
}

export function regimeRuns(regimes: ReadonlyArray<Regime>, jumps: ReadonlyArray<boolean | undefined>): RegimeRun[] {
  const runs: RegimeRun[] = []
  regimes.forEach((regime, i) => {
    const last = runs[runs.length - 1]
    if (last?.regime === regime && !jumps[i]) last.end = i
    else runs.push({ regime, start: i, end: i })
  })
  return runs
}

// Breaks a label into lines of at most `maxChars` characters, at spaces. A word longer than that gets a line of its own.
export function wrapWords(text: string, maxChars: number): string[] {
  const lines: string[] = []
  for (const word of text.split(' ')) {
    const last = lines[lines.length - 1]
    if (last !== undefined && `${last} ${word}`.length <= maxChars) lines[lines.length - 1] = `${last} ${word}`
    else lines.push(word)
  }
  return lines
}

export interface Box {
  x: number
  y: number
  width: number
  height: number
}

export interface LabelRequest {
  id: string
  // Points on the line the label can describe, the preferred one first.
  anchors: ReadonlyArray<{ x: number; y: number }>
  width: number
  height: number
}

export interface PlacedLabel extends Box {
  id: string
  anchor: { x: number; y: number }
}

const overlaps = (a: Box, b: Box) => a.x <= b.x + b.width && b.x <= a.x + a.width && a.y <= b.y + b.height && b.y <= a.y + a.height
const inside = (box: Box, plot: Plot) => box.x >= plot.left + 2 && box.x + box.width <= plot.right - 2 && box.y >= plot.top && box.y + box.height <= plot.bottom - 2

// Places labels in the order given, which is their priority. Each label tries its anchors in turn and fixed slots around each,
// above before below, right before left before centred, near before far, and takes the first that stays inside the plot and
// clear of the obstacles and of the labels already placed. A label with no free slot is dropped, so the chart never shows two labels on
// top of each other. Obstacles can be points, such as samples of a line, given as boxes with no size.
export function placeLabels(requests: ReadonlyArray<LabelRequest>, obstacles: ReadonlyArray<Box>, plot: Plot, gap = { x: 10, y: 22 }): PlacedLabel[] {
  const placed: PlacedLabel[] = []
  for (const request of requests) {
    search: for (const anchor of request.anchors) {
      for (const reach of [1, 2, 3]) {
        const slot = [[1, -1], [-1, -1], [0, -1], [1, 1], [-1, 1], [0, 1]].map(([sx, sy]): Box => ({
          x: sx > 0 ? anchor.x + gap.x * reach : sx < 0 ? anchor.x - gap.x * reach - request.width : anchor.x - request.width / 2,
          y: sy < 0 ? anchor.y - gap.y * reach - request.height : anchor.y + gap.y * reach,
          width: request.width,
          height: request.height,
        })).find((box) => inside(box, plot) && !obstacles.some((obstacle) => overlaps(box, obstacle)) && !placed.some((other) => overlaps(box, other)))
        if (slot) {
          placed.push({ ...slot, id: request.id, anchor })
          break search
        }
      }
    }
  }
  return placed
}

// Where a leader from a label to its anchor leaves the label: the point of the label's box nearest the anchor.
export const leaderStart = (label: PlacedLabel) => ({
  x: clamp(label.anchor.x, label.x, label.x + label.width),
  y: clamp(label.anchor.y, label.y, label.y + label.height),
})
