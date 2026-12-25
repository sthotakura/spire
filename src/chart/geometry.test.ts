import { describe, expect, it } from 'vitest'
import { amountToY, barrierFromX, clampBarrier, fitAmountAxis, splitAtJumps, bufferFromX, bufferLevel, capBindLevel, capFromY, clampBuffer, clampCap, clampFinalLevel, clampMinimumReturn, minimumReturnFromY, clampProtection, clampUpsideBarrier, clampUpsideRate, differingRuns, finalLevelFromX, jumpLevelsOf, jumpsOf, keyDelta, leaderStart, levelToX, placeLabels, regimeRuns, returnTicks, wrapWords, protectionFromY, reachedPayment, regimeOf, slopeLevel, splitByRegime, type Plot, upsideBarrierFromX, upsideRateFromY, xToLevel, yToAmount } from './geometry'
import { paymentAtEnd } from '../domain/autocall'
import { maturityPayment, paymentBreakdown, withSubFeatures, type Product } from '../domain/note'
import { startingProduct } from '../domain/starting-note'

const plot: Plot = { left: 50, right: 590, top: 35, bottom: 230 }

describe('chart geometry', () => {
  it('maps the axes to the plot edges', () => {
    expect(levelToX(0, 100, plot)).toBe(50)
    expect(levelToX(200, 100, plot)).toBe(590)
    expect(levelToX(100, 100, plot)).toBe(320) // the initial level, 0%, is at the centre
    expect(amountToY(0, 2000, plot)).toBe(230)
    expect(amountToY(2000, 2000, plot)).toBe(35)
    expect(amountToY(1000, 2000, plot)).toBeCloseTo(132.5, 8)
  })

  it('converts back and forth without loss', () => {
    for (const level of [0, 37, 100, 160, 200]) expect(xToLevel(levelToX(level, 100, plot), 100, plot)).toBeCloseTo(level, 8)
    for (const amount of [0, 250, 1000, 1999]) expect(yToAmount(amountToY(amount, 2000, plot), 2000, plot)).toBeCloseTo(amount, 8)
  })
})

describe('fitted amount axis', () => {
  it.each([
    [1000, 1200, 200], // principal only
    [1200, 1400, 200], // a 20% cap: the floor-to-cap band is no longer squeezed by a fixed 2 × principal top
    [1900, 2000, 500], // 150% upside participation at 1.6 × the initial level
    [2200, 2500, 500], // 200% upside participation, the most a drag can set
    [7000, 8000, 2000], // a large typed rate still gets round steps
  ])('fits a highest amount of %d to a top of %d in steps of %d', (highest, top, step) => {
    expect(fitAmountAxis(highest, 1000)).toEqual({ top, step })
  })

  it('always shows principal, and leaves headroom above the highest amount', () => {
    expect(fitAmountAxis(400, 1000).top).toBe(1200)
    expect(fitAmountAxis(2000, 1000).top).toBeGreaterThan(2000)
  })

  it('scales with principal', () => {
    expect(fitAmountAxis(600, 500)).toEqual({ top: 700, step: 100 })
  })
})

describe('drag conversions', () => {
  it('sets protection from the height, snapped to 1% and limited to 0% to 100%', () => {
    expect(protectionFromY(amountToY(900, 2000, plot), 1000, 2000, plot)).toBe(90)
    expect(protectionFromY(amountToY(904.4, 2000, plot), 1000, 2000, plot)).toBe(90)
    expect(protectionFromY(amountToY(1500, 2000, plot), 1000, 2000, plot)).toBe(100)
    expect(protectionFromY(plot.bottom + 40, 1000, 2000, plot)).toBe(0)
  })

  it('stops a drag at the top of the axis in view', () => {
    // With the axis frozen at 1,400, dragging far above the plot sets the rate that reaches 1,400 at 1.5 × the initial level.
    expect(upsideRateFromY(plot.top - 200, 1000, 1400, plot)).toBe(80)
    expect(capFromY(plot.top - 200, 1000, 1400, plot)).toBe(40)
  })

  it('sets the upside rate from the height at 1.5 × the initial level, snapped to 5%', () => {
    expect(upsideRateFromY(amountToY(1750, 2000, plot), 1000, 2000, plot)).toBe(150)
    expect(upsideRateFromY(amountToY(1100, 2000, plot), 1000, 2000, plot)).toBe(20)
    expect(upsideRateFromY(amountToY(1052, 2000, plot), 1000, 2000, plot)).toBe(10)
    expect(upsideRateFromY(amountToY(1026, 2000, plot), 1000, 2000, plot)).toBe(5)
    expect(upsideRateFromY(plot.top - 60, 1000, 2000, plot)).toBe(200)
    expect(upsideRateFromY(plot.bottom, 1000, 2000, plot)).toBe(5)
  })

  // With a 9% fixed payment on a cliquet whose highest return is 40.95%, the handle sits at 1,294.75 for a 100% rate.
  it('reads the same rate back from the slope handle when a fixed payment lifts the line', () => {
    for (const rate of [50, 100, 150]) {
      const height = 1000 * (1 + slopeLevel(100, 0.4095) / 100 * rate / 100 - rate / 100 + 0.09)
      expect(upsideRateFromY(amountToY(height, 2000, plot), 1000, 2000, plot, 0.4095, undefined, 0.09)).toBe(rate)
    }
  })

  it('sets the cap from the height as a return on principal, snapped to 1% and limited to 1% to 100%', () => {
    expect(capFromY(amountToY(1200, 2000, plot), 1000, 2000, plot)).toBe(20)
    expect(capFromY(amountToY(1204.4, 2000, plot), 1000, 2000, plot)).toBe(20)
    expect(capFromY(plot.top - 40, 1000, 2000, plot)).toBe(100)
    expect(capFromY(plot.bottom, 1000, 2000, plot)).toBe(1)
  })

  it('keeps the slope handle below half the cap, so a cap does not pin it', () => {
    expect(slopeLevel(100)).toBe(150)
    expect(slopeLevel(100, 2)).toBe(150)
    expect(slopeLevel(100, 0.2)).toBeCloseTo(110, 8)
    // At a 10% return, a 200% rate reaches 1,200, which is still within a 20% cap.
    expect(upsideRateFromY(amountToY(1100, 2000, plot), 1000, 2000, plot, 0.2)).toBe(100)
    expect(upsideRateFromY(amountToY(1200, 2000, plot), 1000, 2000, plot, 0.2)).toBe(200)
  })

  it('finds the level where the cap starts to bind, so the cap handle can sit on the actual bend', () => {
    expect(capBindLevel(100, 0.2, 1)).toBeCloseTo(120, 8) // full participation reaches a 20% cap at a 20% return
    expect(capBindLevel(100, 0.2, 0.5)).toBeCloseTo(140, 8) // half participation needs twice the return
    expect(capBindLevel(100, 0.2, undefined)).toBeUndefined() // no upside participation, so the cap can never bind
  })

  it('sets the buffer from the position as the fall from the initial level, snapped to 1% and limited to 1% to 100%', () => {
    expect(bufferLevel(100, 0.1)).toBeCloseTo(90, 8)
    expect(bufferFromX(levelToX(90, 100, plot), 100, plot, 100)).toBe(10)
    expect(bufferFromX(levelToX(90.3, 100, plot), 100, plot, 100)).toBe(10)
    expect(bufferFromX(plot.left - 30, 100, plot, 100)).toBe(100)
    expect(bufferFromX(levelToX(120, 100, plot), 100, plot, 100)).toBe(1)
    // With a lookback level of 80 on an axis scaled to 100, a handle at 72 is a 10% fall from 80.
    expect(bufferFromX(levelToX(72, 100, plot), 100, plot, 80)).toBe(10)
    expect(clampBuffer(0)).toBe(1)
    expect(clampBuffer(140)).toBe(100)
  })

  it('sets the final level from the position, snapped to 1 unit and limited to the axis', () => {
    expect(finalLevelFromX(levelToX(110, 100, plot), 100, plot)).toBe(110)
    expect(finalLevelFromX(levelToX(110.4, 100, plot), 100, plot)).toBe(110)
    expect(finalLevelFromX(plot.left - 30, 100, plot)).toBe(0)
    expect(finalLevelFromX(plot.right + 30, 100, plot)).toBe(200)
    expect(finalLevelFromX(plot.right + 30, 100.5, plot)).toBe(201)
  })

  it('limits handle values without limiting what can be typed', () => {
    expect(clampProtection(101)).toBe(100)
    expect(clampProtection(-3)).toBe(0)
    expect(clampCap(150)).toBe(100)
    expect(clampCap(0)).toBe(1)
    expect(clampUpsideRate(250)).toBe(200)
    expect(clampUpsideRate(1)).toBe(5)
    expect(clampFinalLevel(500, 100)).toBe(200)
    expect(clampFinalLevel(-4, 100)).toBe(0)
  })
})

describe('barrier handle', () => {
  it('sets the barrier from the position as a percentage of the level the return is measured from, limited to 1% to 99%', () => {
    expect(barrierFromX(levelToX(70, 100, plot), 100, plot, 100)).toBe(70)
    expect(barrierFromX(levelToX(56, 100, plot), 100, plot, 80)).toBe(70) // a lookback level of 80
    expect(barrierFromX(plot.left - 30, 100, plot, 100)).toBe(1)
    expect(barrierFromX(levelToX(130, 100, plot), 100, plot, 100)).toBe(99)
    expect(clampBarrier(0)).toBe(1)
    expect(clampBarrier(100)).toBe(99)
  })
})

describe('line breaks at a jump', () => {
  const samples = [
    { point: '0,9', regime: 'downside' as const }, { point: '1,8', regime: 'downside' as const },
    { point: '2,5', regime: 'barrier' as const, jump: true }, { point: '3,5', regime: 'barrier' as const }, { point: '4,4', regime: 'upside' as const },
  ]

  it('does not join the regimes on either side of a jump', () => {
    expect(splitByRegime(samples)).toEqual([{ regime: 'downside', points: '0,9 1,8' }, { regime: 'barrier', points: '2,5 3,5 4,4' }, { regime: 'upside', points: '4,4' }])
  })

  it('splits the whole line into pieces only at jumps', () => {
    expect(splitAtJumps(samples)).toEqual(['0,9 1,8', '2,5 3,5 4,4'])
    expect(splitAtJumps(samples.map(({ point }) => ({ point })))).toEqual(['0,9 1,8 2,5 3,5 4,4'])
  })
})

describe('arrow keys', () => {
  it('step by the handle step, and by 5 times as much with Shift', () => {
    expect(keyDelta('ArrowUp', false, 1)).toBe(1)
    expect(keyDelta('ArrowRight', false, 5)).toBe(5)
    expect(keyDelta('ArrowDown', false, 1)).toBe(-1)
    expect(keyDelta('ArrowLeft', true, 1)).toBe(-5)
    expect(keyDelta('ArrowUp', true, 5)).toBe(25)
  })

  it('ignore every other key', () => {
    for (const key of ['Enter', 'Tab', 'a', ' ', 'Home']) expect(keyDelta(key, false, 1)).toBeNull()
  })
})

describe('payoff regimes', () => {
  const note = ({ buffer, cap, ...payoff }: Partial<Product['payoff']> & { buffer?: number; cap?: number }): Product => {
    const merged = { ...startingProduct.payoff, ...payoff }
    return { ...startingProduct, payoff: { ...merged, participations: withSubFeatures(merged.participations, { buffer, cap }) } }
  }
  const regimeAt = (n: Product, level: number) => regimeOf(paymentBreakdown(n, { initial: 100, final: level }))

  it('only repays principal when no participation applies', () => {
    expect(regimeAt(note({}), 60)).toBe('principal')
    expect(regimeAt(note({}), 140)).toBe('principal')
  })

  it('names the participation direction, counting a flat return as upside', () => {
    const both = note({ participations: [{ direction: 'downside', rate: 1 }, { direction: 'upside', rate: 1 }] })
    expect(regimeAt(both, 80)).toBe('downside')
    expect(regimeAt(both, 100)).toBe('upside')
    expect(regimeAt(both, 130)).toBe('upside')
  })

  it('names the floor and the cap when they set the payment', () => {
    const bounded = note({ participations: [{ direction: 'downside', rate: 1 }, { direction: 'upside', rate: 1 }], principalProtection: 0.9, cap: 0.2 })
    expect(regimeAt(bounded, 95)).toBe('downside')
    expect(regimeAt(bounded, 50)).toBe('floor')
    expect(regimeAt(bounded, 110)).toBe('upside')
    expect(regimeAt(bounded, 150)).toBe('cap')
  })

  it('names the barrier where it holds the payment at principal, and downside participation below it', () => {
    const barriered: Product = { ...startingProduct, payoff: { participations: [{ direction: 'downside', barrier: { level: 0.7, observation: 'final' }, rate: 1 }, { direction: 'upside', rate: 1 }] } }
    expect(regimeAt(barriered, 80)).toBe('barrier')
    expect(regimeAt(barriered, 70)).toBe('barrier')
    expect(regimeAt(barriered, 69)).toBe('downside')
    expect(regimeAt(barriered, 110)).toBe('upside')
  })

  it('names the buffer where it absorbs the whole fall, and downside participation past it', () => {
    const buffered = note({ participations: [{ direction: 'downside', rate: 1 }, { direction: 'upside', rate: 1 }], buffer: 0.1, principalProtection: 0.8 })
    expect(regimeAt(buffered, 95)).toBe('buffer')
    expect(regimeAt(buffered, 85)).toBe('downside')
    expect(regimeAt(buffered, 50)).toBe('floor')
    expect(regimeAt(buffered, 110)).toBe('upside')
  })

  it('names absolute return where it pays a fall as a gain, and downside participation past the buffer', () => {
    const dualDirectional: Product = { ...startingProduct, payoff: { participations: [{ direction: 'downside', buffer: 0.15, absoluteReturn: { rate: 1 }, rate: 1 }, { direction: 'upside', rate: 1, cap: 0.1 }] } }
    expect(regimeAt(dualDirectional, 95)).toBe('absolute')
    expect(regimeAt(dualDirectional, 85)).toBe('absolute')
    expect(regimeAt(dualDirectional, 84.99)).toBe('downside')
    // The cap limits a rise only, so a fall paid above it is still absolute return's.
    expect(regimeAt(dualDirectional, 86)).toBe('absolute')
    expect(regimeAt(dualDirectional, 100)).toBe('upside')
  })

  it('finds the level where the payment jumps: at a barrier, or where absolute return stops', () => {
    const barriered: Product = { ...startingProduct, payoff: { participations: [{ direction: 'downside', barrier: { level: 0.7, observation: 'final' }, rate: 1 }] } }
    const dualDirectional: Product = { ...startingProduct, payoff: { participations: [{ direction: 'downside', buffer: 0.15, absoluteReturn: { rate: 1 }, rate: 1 }] } }
    const buffered: Product = { ...startingProduct, payoff: { participations: [{ direction: 'downside', buffer: 0.15, rate: 1 }] } }
    expect(jumpLevelsOf(barriered, 100)).toEqual([70])
    expect(jumpLevelsOf(dualDirectional, 80)).toEqual([68])
    expect(jumpLevelsOf(buffered, 100)).toEqual([])
    expect(jumpLevelsOf(startingProduct, 100)).toEqual([])
    const callable: Product = { ...startingProduct, term: { months: 12 }, redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'monthly' }, trigger: 1.2, callAmount: 0.1, callOnFinalReview: true }] }, payoff: { participations: [{ direction: 'upside', rate: 1 }] } }
    // A final review that calls pays the call at and above its trigger: a jump, and the trigger level pays the call.
    expect(jumpsOf(callable, 100)).toEqual([{ level: 120, paysAbove: true }])
    expect(jumpsOf({ ...callable, redemption: { kind: 'early-redemption', mechanisms: [{ kind: 'autocall', schedule: { frequency: 'monthly' }, trigger: 1.2, callAmount: 0.1 }] } }, 100)).toEqual([])
    // The level is where the payment computes the edge, so it pays the gain and the level just below does not.
    const [edge] = jumpLevelsOf(dualDirectional, 100)
    expect(paymentBreakdown(dualDirectional, { initial: 100, final: edge }).absoluteReturnApplies).toBe(true)
    expect(paymentBreakdown(dualDirectional, { initial: 100, final: edge * (1 - 1e-9) }).absoluteReturnApplies).toBe(false)
  })

  describe('with an upside barrier', () => {
    const finned: Product = { ...startingProduct, payoff: { participations: [{ direction: 'upside', barrier: { level: 1.3, observation: 'final', rebate: 0.02 }, rate: 0.8 }], principalProtection: 1 } }

    it('names the upside barrier where it sets the rebate, and upside participation up to and at it', () => {
      expect(regimeAt(finned, 140)).toBe('upside-barrier')
      expect(regimeAt(finned, 130.01)).toBe('upside-barrier')
      expect(regimeAt(finned, 130)).toBe('upside')
      expect(regimeAt(finned, 129)).toBe('upside')
      expect(regimeAt(finned, 100)).toBe('upside')
    })

    it('leaves a fall to the floor or to principal', () => {
      expect(regimeAt(finned, 80)).toBe('principal')
    })

    it('names the floor when a deposit’s minimum return sets the payment above the rebate', () => {
      const deposit: Product = { ...finned, wrapper: 'deposit', payoff: { ...finned.payoff, principalProtection: undefined, minimumReturn: 0.05 } }
      expect(regimeAt(deposit, 140)).toBe('floor')
    })

    it('finds the upside barrier as a jump level, along with a barrier on downside participation', () => {
      expect(jumpLevelsOf(finned, 100)).toEqual([130])
      expect(jumpLevelsOf(finned, 80)).toEqual([104])
      const both: Product = { ...finned, payoff: { participations: [{ direction: 'downside', barrier: { level: 0.7, observation: 'final' }, rate: 1 }, ...finned.payoff.participations] } }
      expect(jumpLevelsOf(both, 100)).toEqual([70, 130])
      // A downside barrier is reached only below its level, so its level pays like the samples above it. An upside barrier is
      // reached only above its level, so its level pays like the samples below it.
      expect(jumpsOf(both, 100)).toEqual([{ level: 70, paysAbove: true }, { level: 130, paysAbove: false }])
      // The level is where the payment computes it, so a downside barrier at 110% is reached at 110 and not just below it.
      const [edge] = jumpLevelsOf({ ...finned, payoff: { participations: [{ direction: 'upside', barrier: { level: 1.1, observation: 'final' }, rate: 1 }] } }, 100)
      expect(edge).toBe(110)
      // The level pays the participation, and a level just above it pays the rebate.
      expect(regimeAt(finned, 130 * (1 + 1e-9))).toBe('upside-barrier')
      expect(maturityPayment(finned, { initial: 100, final: 130 })).toBeCloseTo(1240, 8)
      expect(maturityPayment(finned, { initial: 100, final: 130 * (1 + 1e-9) })).toBe(1020)
    })

    it('sets the barrier from the position as a percentage of the level the return is measured from, limited to 101% to 200%', () => {
      expect(upsideBarrierFromX(levelToX(130, 100, plot), 100, plot, 100)).toBe(130)
      expect(upsideBarrierFromX(levelToX(104, 100, plot), 100, plot, 80)).toBe(130) // a lookback level of 80
      expect(upsideBarrierFromX(plot.left - 30, 100, plot, 100)).toBe(101)
      expect(upsideBarrierFromX(plot.right + 30, 100, plot, 100)).toBe(200)
      expect(clampUpsideBarrier(100)).toBe(101)
      expect(clampUpsideBarrier(250)).toBe(200)
    })

    it('keeps the slope handle below half the rise to the barrier, so the barrier does not pin it', () => {
      expect(slopeLevel(100, undefined, 1.3)).toBeCloseTo(115, 8)
      expect(slopeLevel(100, undefined, 2)).toBe(150)
      expect(slopeLevel(100, 0.1, 1.3)).toBeCloseTo(105, 8)
      // At a 15% return, a 200% rate reaches 1,300, which is the 130% barrier's payment.
      expect(upsideRateFromY(amountToY(1150, 2000, plot), 1000, 2000, plot, undefined, 1.3)).toBe(100)
    })
  })

  it('splits points into runs that share their joins', () => {
    const runs = splitByRegime([
      { point: '0,0', regime: 'floor' }, { point: '1,0', regime: 'floor' }, { point: '2,1', regime: 'upside' }, { point: '3,2', regime: 'upside' }, { point: '4,2', regime: 'cap' },
    ])
    expect(runs).toEqual([{ regime: 'floor', points: '0,0 1,0 2,1' }, { regime: 'upside', points: '2,1 3,2 4,2' }, { regime: 'cap', points: '4,2' }])
  })
})

describe('minimum return handle', () => {
  it('sets the minimum as a return on principal, snapped to 1% and kept in range', () => {
    expect(minimumReturnFromY(amountToY(1050, 2000, plot), 1000, 2000, plot)).toBe(5)
    expect(minimumReturnFromY(amountToY(1052.4, 2000, plot), 1000, 2000, plot)).toBe(5)
    expect(minimumReturnFromY(plot.bottom, 1000, 2000, plot)).toBe(1)
    expect(minimumReturnFromY(plot.top - 40, 1000, 2000, plot)).toBe(100)
    expect(clampMinimumReturn(0)).toBe(1)
    expect(clampMinimumReturn(5.4)).toBe(5)
  })
})

describe('payoff chart labels', () => {
  it('marks the axis every 20% from −100% to +100%', () => {
    expect(returnTicks).toEqual([-1, -0.8, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8, 1])
  })

  it('splits sampled points into stretches set by one rule, and starts a new one at a jump', () => {
    expect(regimeRuns(['downside', 'downside', 'absolute', 'absolute', 'upside'], [false, false, true, false, false])).toEqual([
      { regime: 'downside', start: 0, end: 1 }, { regime: 'absolute', start: 2, end: 3 }, { regime: 'upside', start: 4, end: 4 },
    ])
    expect(regimeRuns(['downside', 'downside', 'downside'], [false, true, false])).toEqual([{ regime: 'downside', start: 0, end: 0 }, { regime: 'downside', start: 1, end: 2 }])
  })

  it('wraps a label at spaces', () => {
    expect(wrapWords('A fall of up to 15% is paid as a gain', 20)).toEqual(['A fall of up to 15%', 'is paid as a gain'])
    expect(wrapWords('Capped at 1,500', 20)).toEqual(['Capped at 1,500'])
  })

  const label = (id: string, x: number, y: number, ...more: Array<{ x: number; y: number }>) => ({ id, anchors: [{ x, y }, ...more], width: 100, height: 20 })

  it('places a label above and to the right of its anchor when there is room', () => {
    const [placed] = placeLabels([label('cap', 200, 150)], [], plot)
    expect(placed).toMatchObject({ id: 'cap', x: 210, y: 108 })
    expect(leaderStart(placed)).toEqual({ x: 210, y: 128 })
  })

  it('moves a label to another slot to stay inside the plot and clear of obstacles', () => {
    // Too near the right edge for the right-hand slots, so it goes above and to the left.
    expect(placeLabels([label('cap', 560, 150)], [], plot)[0]).toMatchObject({ x: 450, y: 108 })
    // An obstacle over the slot above and to the right.
    expect(placeLabels([label('cap', 200, 150)], [{ x: 200, y: 100, width: 120, height: 30 }], plot)[0]).toMatchObject({ x: 90, y: 108 })
  })

  it('keeps a label off a line given as points, and centres it when the sides are taken', () => {
    // A line across the slots above the anchor sends the label below it.
    const line = Array.from({ length: 60 }, (_, i) => ({ x: 100 + i * 4, y: 120, width: 0, height: 0 }))
    expect(placeLabels([label('cap', 200, 150)], line, plot)[0]).toMatchObject({ x: 210, y: 172 })
    // In a plot too narrow for either side, it takes the centred slot above.
    expect(placeLabels([label('cap', 65, 50)], [], { left: 0, right: 130, top: 0, bottom: 90 })[0]).toMatchObject({ x: 15, y: 8 })
  })

  it('tries the next anchor when no slot around the first is free', () => {
    const crowded = { left: 0, right: 130, top: 0, bottom: 90 }
    const [first, second] = placeLabels([label('first', 10, 45), label('second', 10, 45, { x: 120, y: 45 })], [], crowded)
    expect(first).toMatchObject({ id: 'first' })
    expect(second).toMatchObject({ id: 'second', x: 20, y: 67 })
    // An obstacle over every slot around the first anchor sends the label to its second.
    const [moved] = placeLabels([label('cap', 10, 45, { x: 250, y: 45 })], [{ x: 0, y: 0, width: 100, height: 90 }], { left: 0, right: 300, top: 0, bottom: 90 })
    expect(moved).toMatchObject({ x: 140, y: 3, anchor: { x: 250, y: 45 } })
  })

  it('places labels in priority order and drops one with no free slot', () => {
    const crowded = { left: 0, right: 130, top: 0, bottom: 90 }
    const placed = placeLabels([label('first', 10, 45), label('second', 10, 45)], [], crowded)
    expect(placed.map(({ id }) => id)).toEqual(['first', 'second'])
    const full = placeLabels([label('first', 10, 45), label('second', 10, 45), label('third', 10, 45)], [], crowded)
    expect(full.map(({ id }) => id)).toEqual(['first', 'second'])
  })
})

describe('barrier observed on every close', () => {
  // The worked examples in docs/daily-observation.md.
  const downsideNote = (observation: 'final' | 'daily-close'): Product => ({ ...startingProduct, payoff: { participations: withSubFeatures([{ direction: 'downside', rate: 1 }], { barrier: { level: 0.7, observation } }) } })
  const finned = (observation: 'final' | 'daily-close'): Product => ({ ...startingProduct, payoff: { participations: withSubFeatures([{ direction: 'upside', rate: 0.8 }], { upsideBarrier: { level: 1.3, observation, rebate: 0.02 } }), principalProtection: 1 } })

  describe('the payment had the barrier been reached', () => {
    it('counts the whole fall for a downside barrier, whatever the final level', () => {
      expect(reachedPayment(downsideNote('daily-close'), { initial: 100, final: 80 })).toBeCloseTo(800, 8)
      expect(reachedPayment(downsideNote('daily-close'), { initial: 100, final: 100 })).toBe(1000)
      expect(reachedPayment(downsideNote('daily-close'), { initial: 100, final: 50 })).toBeCloseTo(500, 8)
    })

    it('pays the rebate for an upside barrier, below the barrier too', () => {
      expect(reachedPayment(finned('daily-close'), { initial: 100, final: 120 })).toBeCloseTo(1020, 8)
      expect(reachedPayment(finned('daily-close'), { initial: 100, final: 90 })).toBeCloseTo(1020, 8)
      expect(reachedPayment(finned('daily-close'), { initial: 100, final: 150 })).toBeCloseTo(1020, 8)
      expect(reachedPayment(finned('daily-close'), { initial: 100, final: 130 })).toBeCloseTo(1020, 8)
    })

    it('includes a fixed coupon, as the main line does, so the two differ only where reaching the barrier changes the payment', () => {
      // A bullet note with a fixed coupon of 8% a year paid quarterly: 20 a review, the last at the end of the term.
      const couponed: Product = { ...downsideNote('daily-close'), coupon: { schedule: { frequency: 'quarterly' }, rate: 0.08 } }
      const levels = [50, 69, 70, 80, 100, 120, 150]
      const main = levels.map((final) => paymentAtEnd(couponed, { initial: 100, final }))
      const reached = levels.map((final) => reachedPayment(couponed, { initial: 100, final })!)
      expect(reached).toEqual([520, 710, 720, 820, 1020, 1020, 1020].map((amount) => expect.closeTo(amount, 8)))
      // Below 70% both paths count the whole fall; at the initial level and above, reaching the barrier changes nothing.
      expect(differingRuns(main, reached, 1e-6)).toEqual([{ start: 1, end: 4 }])
    })

    it('is undefined without a barrier observed daily', () => {
      expect(reachedPayment(downsideNote('final'), { initial: 100, final: 80 })).toBeUndefined()
      expect(reachedPayment(finned('final'), { initial: 100, final: 120 })).toBeUndefined()
      expect(reachedPayment(startingProduct, { initial: 100, final: 80 })).toBeUndefined()
    })
  })

  describe('where the two paths differ', () => {
    it('finds the stretches, with the sample either side where the lines meet', () => {
      expect(differingRuns([1, 1, 2, 2, 1, 1, 3, 1], [1, 1, 1, 1, 1, 1, 1, 1], 0)).toEqual([{ start: 1, end: 4 }, { start: 5, end: 7 }])
    })

    it('stays inside the samples', () => {
      expect(differingRuns([2, 2, 1], [1, 1, 1], 0)).toEqual([{ start: 0, end: 2 }])
      expect(differingRuns([1, 1, 1], [1, 1, 1], 0)).toEqual([])
    })

    it('ignores differences within the tolerance', () => {
      expect(differingRuns([1, 1.0000001, 1], [1, 1, 1], 1e-6)).toEqual([])
    })

    it('finds a downside barrier differing between the barrier and the initial level only', () => {
      const note = downsideNote('daily-close')
      const levels = [0, 50, 69.99, 70, 85, 100, 120]
      const main = levels.map((final) => maturityPayment(note, { initial: 100, final }))
      const reached = levels.map((final) => reachedPayment(note, { initial: 100, final })!)
      expect(differingRuns(main, reached, 1e-6)).toEqual([{ start: 2, end: 5 }])
    })

    it('finds an upside barrier differing below the barrier', () => {
      const note = finned('daily-close')
      const levels = [0, 50, 100, 120, 129.99, 130, 150]
      const main = levels.map((final) => maturityPayment(note, { initial: 100, final }))
      const reached = levels.map((final) => reachedPayment(note, { initial: 100, final })!)
      // The paths differ up to the barrier level, where the line pays the participation, and meet just above it.
      expect(differingRuns(main, reached, 1e-6)).toEqual([{ start: 0, end: 6 }])
    })
  })
})

describe('barrier absolute return on the chart', () => {
  // The worked example in docs/barrier-absolute-return.md: a lower barrier at 80% and an upper barrier at 125%, a 2% conditional return.
  const bothWays = (lower: 'final' | 'daily-close' = 'daily-close', upper: 'final' | 'daily-close' = 'daily-close'): Product => ({
    ...startingProduct,
    payoff: { participations: [], barrierAbsoluteReturn: { rate: 1, lowerBarrier: { level: 0.8, observation: lower }, upperBarrier: { level: 1.25, observation: upper }, conditionalReturn: 0.02 } },
  })
  const regimeAt = (n: Product, level: number) => regimeOf(paymentBreakdown(n, { initial: 100, final: level }))

  it('names the absolute return between the barriers, and the fixed return beyond each', () => {
    expect([60, 79.99].map((level) => regimeAt(bothWays(), level))).toEqual(['event-below', 'event-below'])
    expect([80, 100, 125].map((level) => regimeAt(bothWays(), level))).toEqual(['absolute', 'absolute', 'absolute'])
    expect([125.01, 150].map((level) => regimeAt(bothWays(), level))).toEqual(['event-above', 'event-above'])
  })

  it('names the regime from the barrier reached, whichever way each is observed', () => {
    expect(regimeAt(bothWays('final', 'final'), 70)).toBe('event-below')
    expect(regimeAt(bothWays('final', 'daily-close'), 130)).toBe('event-above')
  })

  it('finds a jump at each barrier, with the lower level paying like the samples above it and the upper like those below it', () => {
    expect(jumpsOf(bothWays(), 100)).toEqual([{ level: 80, paysAbove: true }, { level: 125, paysAbove: false }])
    expect(jumpsOf(bothWays(), 80)).toEqual([{ level: 64, paysAbove: true }, { level: 100, paysAbove: false }])
    // The level pays the absolute return, and a level just beyond it pays the fixed return.
    expect(maturityPayment(bothWays(), { initial: 100, final: 80 })).toBeCloseTo(1200, 8)
    expect(maturityPayment(bothWays(), { initial: 100, final: 80 * (1 - 1e-9) })).toBeCloseTo(1020, 8)
    expect(maturityPayment(bothWays(), { initial: 100, final: 125 })).toBeCloseTo(1250, 8)
    expect(maturityPayment(bothWays(), { initial: 100, final: 125 * (1 + 1e-9) })).toBeCloseTo(1020, 8)
  })

  it('draws the other path as the fixed return at every final level, when a barrier is observed on every close', () => {
    for (const final of [0, 50, 90, 100, 110, 126, 200]) expect(reachedPayment(bothWays(), { initial: 100, final })).toBeCloseTo(1020, 8)
    expect(reachedPayment(bothWays('daily-close', 'final'), { initial: 100, final: 110 })).toBeCloseTo(1020, 8)
    expect(reachedPayment(bothWays('final', 'daily-close'), { initial: 100, final: 110 })).toBeCloseTo(1020, 8)
  })

  it('has no other path when both barriers are read on the final date', () => {
    expect(reachedPayment(bothWays('final', 'final'), { initial: 100, final: 110 })).toBeUndefined()
  })

  it('finds where the two paths differ: between the barriers, and not beyond them', () => {
    const note = bothWays()
    const levels = [0, 50, 79.99, 80, 100, 125, 125.01, 150]
    const main = levels.map((final) => maturityPayment(note, { initial: 100, final }))
    const reached = levels.map((final) => reachedPayment(note, { initial: 100, final })!)
    expect(differingRuns(main, reached, 1e-6)).toEqual([{ start: 2, end: 6 }])
  })
})

describe('barriers observed on every close on both sides', () => {
  // A daily barrier on each side: 70% below, 130% above, no rebate. Each side differs from the line over its own final levels.
  const bothSides = (rebate?: number): Product => ({
    ...startingProduct,
    payoff: {
      participations: withSubFeatures([{ direction: 'downside', rate: 1 }, { direction: 'upside', rate: 0.8 }], {
        barrier: { level: 0.7, observation: 'daily-close' },
        upsideBarrier: { level: 1.3, observation: 'daily-close', rebate },
      }),
    },
  })

  it('draws one other path with each barrier taken as reached', () => {
    // Below the initial level the fall counts whole, above it the upside has ended. A rise is paid principal, a fall its loss.
    expect(reachedPayment(bothSides(), { initial: 100, final: 85 })).toBeCloseTo(850, 8)
    expect(reachedPayment(bothSides(), { initial: 100, final: 120 })).toBeCloseTo(1000, 8)
    expect(reachedPayment(bothSides(), { initial: 100, final: 50 })).toBeCloseTo(500, 8)
  })

  it('finds the two sides differ over different final levels, and not between', () => {
    const note = bothSides()
    const levels = [0, 50, 69.99, 70, 85, 100, 110, 130, 130.01, 150]
    const main = levels.map((final) => maturityPayment(note, { initial: 100, final }))
    const reached = levels.map((final) => reachedPayment(note, { initial: 100, final })!)
    // Below 70 the line already counts the fall. The paths differ from 70 to 100 for the downside and from 100 to 130 for the upside,
    // and meet at the initial level, where a flat return pays principal on both, so there are two stretches that touch there.
    expect(differingRuns(main, reached, 1e-6)).toEqual([{ start: 2, end: 5 }, { start: 5, end: 8 }])
  })

  it('keeps the other path of a single daily barrier as it was', () => {
    const downsideOnly: Product = { ...startingProduct, payoff: { participations: withSubFeatures([{ direction: 'downside', rate: 1 }], { barrier: { level: 0.7, observation: 'daily-close' } }) } }
    expect(reachedPayment(downsideOnly, { initial: 100, final: 85 })).toBeCloseTo(850, 8)
    const upsideOnly: Product = { ...startingProduct, payoff: { participations: withSubFeatures([{ direction: 'upside', rate: 0.8 }], { upsideBarrier: { level: 1.3, observation: 'daily-close', rebate: 0.02 } }), principalProtection: 1 } }
    expect(reachedPayment(upsideOnly, { initial: 100, final: 110 })).toBeCloseTo(1020, 8)
  })
})
