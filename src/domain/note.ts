// See docs/underlier-model.md.
/**
 * The kind of asset tracked: a single equity, an equity index, a strategy index, or an exchange-traded fund. A strategy index follows
 * published rules to hold and rebalance exposure to other instruments, such as futures, and can aim at a target volatility or deduct
 * a fixed percentage of its level a year. An exchange-traded fund is a security that holds other assets, often to follow an index,
 * and trades on an exchange; its level is its closing price, which can differ from the value of what it holds. The payoff reads each
 * level as it reads any other.
 */
export type AssetKind = 'equity' | 'equity-index' | 'strategy-index' | 'fund'

/** Whether shares of the asset can be delivered: a stock's or a fund's can, an index's cannot. */
export const deliverable = (kind: AssetKind): boolean => kind === 'equity' || kind === 'fund'
export type ParticipationDirection = 'downside' | 'upside'

/**
 * Participation in a fall of the underlier. Each direction carries the features that only make sense with it: a buffer changes the
 * fall downside participation applies to, a barrier decides whether it applies at all, and absolute return pays as a gain a fall it
 * does not reach. Their keys are listed in the order the payment applies them.
 */
export interface DownsideParticipation {
  direction: 'downside'
  /**
   * The fall the holder does not bear, as a fraction of the initial level. Downside participation applies only to the fall beyond it.
   * @exclusiveMinimum 0
   * @maximum 1
   */
  buffer?: number
  /** Downside participation applies, to the whole fall, only once this barrier is reached. */
  barrier?: Barrier
  /** Pays a fall that downside participation does not reach as a gain. Needs a buffer or a barrier. */
  absoluteReturn?: AbsoluteReturn
  /**
   * The share of the fall, beyond any buffer, that the holder bears: 1 is 100%.
   * @exclusiveMinimum 0
   */
  rate: number
}

// See docs/absolute-return.md.
/**
 * A fall that downside participation does not reach pays its size, times the rate, as a gain: a fall within the buffer, or one that
 * ends at or above the barrier. Past it the gain is gone and the holder bears the fall as the buffer or barrier sets out, so the
 * payment drops there.
 */
export interface AbsoluteReturn {
  /**
   * The share of the fall paid as a gain: 1 is 100%.
   * @exclusiveMinimum 0
   */
  rate: number
}

// See docs/daily-observation.md.
/**
 * When a barrier is observed. Final reads the final level the determination produces. Daily close reads every closing level from
 * pricing to the final observation date, through the lowest or highest of them.
 */
export type BarrierObservation = 'final' | 'daily-close'

/**
 * A level below the initial level, as a fraction of it, reached strictly below that level. Observed on the final date it reads the
 * final level; observed daily, the lowest close from pricing to the final date. It is the downside barrier, which switches downside
 * participation on, and the lower barrier of barrier absolute return.
 */
export interface Barrier {
  /**
   * The level as a fraction of the initial level.
   * @exclusiveMinimum 0
   * @exclusiveMaximum 1
   */
  level: number
  observation: BarrierObservation
}

/**
 * A level above the initial level, as a fraction of it, reached strictly above that level. Observed on the final date it reads the
 * final level; observed daily, the highest close from pricing to the final date. It is the upper barrier of barrier absolute return.
 */
export interface UpperBarrier {
  /**
   * The level as a fraction of the initial level. This reference accepts up to 2, a rise of 100%; that is a limit of this reference,
   * not of the product type.
   * @exclusiveMinimum 1
   * @maximum 2
   */
  level: number
  observation: BarrierObservation
}

// See docs/upside-barrier.md.
/**
 * A level above the initial level, as a fraction of it. Upside participation applies while the observed level is at or below it.
 * Above it, participation is cancelled (a knock-out) and the optional rebate is paid instead: a return on principal.
 * Observed on the final date it reads the final level; observed daily, the highest close.
 */
export interface UpsideBarrier {
  /**
   * The level as a fraction of the initial level. This reference accepts up to 2, a rise of 100%; that is a limit of this reference,
   * not of the product type.
   * @exclusiveMinimum 1
   * @maximum 2
   */
  level: number
  observation: BarrierObservation
  /**
   * A return on principal paid in place of upside participation once the barrier is reached. Absent means nothing is paid.
   * @exclusiveMinimum 0
   */
  rebate?: number
}

/**
 * What a rise is measured from. The initial level shares the whole rise. The digital return shares only the rise beyond 100% plus the
 * digital return, the level at which the rise equals the digital return, and adds that share to the digital return.
 */
export type UpsideMeasure = 'initial-level' | 'digital-return'

/** Participation in a rise of the underlier. Its barrier and cap are features that only make sense with it. */
export interface UpsideParticipation {
  direction: 'upside'
  /**
   * What the rise is measured from. Absent means the initial level. The digital return needs a digital return on the payoff.
   * @default "initial-level"
   */
  measuredFrom?: UpsideMeasure
  /** Upside participation applies while the observed level is at or below this barrier, and ends above it. */
  barrier?: UpsideBarrier
  /**
   * The share of the rise that is added to principal: 1 is 100%.
   * @exclusiveMinimum 0
   */
  rate: number
  /**
   * The most the note can pay above principal, as a fraction of principal. Absent means the payment has no ceiling.
   * @exclusiveMinimum 0
   */
  cap?: number
}

/** A participation, in a fall or in a rise. A product has each direction at most once. */
export type Participation = DownsideParticipation | UpsideParticipation

// See docs/barrier-absolute-return.md.
/**
 * Barrier absolute return: the payment is principal plus a share of the absolute value of the underlier's return, a rise or a fall
 * alike, for as long as neither barrier has been reached. Once either has, the absolute return ends on both sides and the note
 * pays the conditional return instead, whatever the final level. Each barrier has its own level and observation. The conditional
 * return is a return on principal; absent means principal only.
 */
export interface BarrierAbsoluteReturn {
  /**
   * The share of the absolute return paid: 1 is 100%.
   * @exclusiveMinimum 0
   */
  rate: number
  lowerBarrier: Barrier
  upperBarrier: UpperBarrier
  /**
   * The return on principal paid once either barrier is reached, in place of the absolute return.
   * @minimum 0
   */
  conditionalReturn?: number
}

// See docs/digital-return.md.
/**
 * A level as a fraction of the initial level, met at or above it. Observed on the final date it reads the final level the
 * determination produces; observed daily, the lowest close from pricing to the final date, so one close below it loses the digital return.
 */
export interface DigitalBarrier {
  /**
   * The level as a fraction of the initial level. A level of 1 is the initial level itself.
   * @exclusiveMinimum 0
   * @maximum 1
   */
  level: number
  observation: BarrierObservation
}

/**
 * A fixed return on principal, paid only while the final level is at or above the digital barrier. It acts as a floor: the payment
 * is at least principal plus this return while the barrier is met, and whatever the rest of the payoff pays if that is more. Below
 * the barrier it pays nothing and the rest of the payoff applies as if it were absent.
 */
export interface DigitalReturn {
  /**
   * The return on principal paid: 0.26 is 26%.
   * @exclusiveMinimum 0
   */
  amount: number
  barrier: DigitalBarrier
}

// See docs/wedding-cake.md.
/**
 * One range of a tiered range return and the fixed return it pays. A level on either bound is inside the range. On a single underlier or
 * a basket the bounds are fractions of the initial level.
 */
export interface RangeTier {
  /**
   * The lowest level inside the range, below the upper bound. On a single underlier or a basket, a fraction of the initial level, above
   * 0 and at most 2; on a rate, a rate a year from −0.05 to 0.2. These are limits of this reference, not of the product type.
   * @minimum -0.05
   * @maximum 2
   */
  lowerBound: number
  /**
   * The highest level inside the range, above the lower bound, with the same unit and limits.
   * @minimum -0.05
   * @maximum 2
   */
  upperBound: number
  /**
   * The return on principal paid when this is the narrowest range the final level is in: 0.15 is 15%.
   * @exclusiveMinimum 0
   */
  amount: number
}

/**
 * Tiered range return, which issuers have sold as a wedding cake: a fixed return on principal that depends on which of several nested
 * ranges the final level is in. The narrowest range that contains the final level pays its amount, and outside every range nothing is
 * added. Principal is repaid in full in every case. It reads the final level the determination produces. A note called early pays its
 * call amount instead, and its ranges are not read.
 */
export interface TieredRange {
  /**
   * The ranges, narrowest first. Each is inside the next and pays less than it: a lower bound at or below the one before, an upper bound
   * at or above it, and not the same range.
   * @minItems 1
   */
  tiers: RangeTier[]
}

/** What is tracked. Its identity only: where its change is measured from belongs to the determination. */
export interface Asset {
  kind: AssetKind
  /**
   * The asset's name, which must not be blank.
   * @pattern \S
   */
  name: string
}

/** One asset a single underlier tracks. */
export interface UnderlierComponent {
  asset: Asset
}

/**
 * How the initial level is measured. Given states the level as a term of the note. Lookback states only how many dates
 * after pricing are observed: the level on the pricing date is observed like the others, and the lowest of them is the
 * initial level, so a fall soon after pricing lowers the starting point.
 */
export type InitialDetermination =
  | {
      kind: 'given'
      /**
       * The initial level.
       * @exclusiveMinimum 0
       */
      level: number
    }
  | {
      kind: 'lookback'
      /**
       * The number of dates after pricing whose levels are observed. This reference accepts 2 to 12, so each level can be set by hand;
       * real notes can observe many more.
       * @asType integer
       * @minimum 2
       * @maximum 12
       */
      observationCount: number
    }

/**
 * A final level read from observed levels. Final-date takes the level on the one final date. Averaging takes the arithmetic
 * average of the levels on several dates before maturity (averaging out).
 */
export type LevelDetermination =
  | { kind: 'final-date' }
  | {
      kind: 'averaging'
      /**
       * The number of dates whose levels are averaged. This reference accepts 2 to 12, so each level can be set by hand; real notes can
       * average over many more.
       * @asType integer
       * @minimum 2
       * @maximum 12
       */
      observationCount: number
    }

// See docs/cliquet.md.
/**
 * A sum of capped periodic returns. The term is divided into periods, and each period's return is measured from the level at the end of
 * the period before, the first from the initial level. Each return counts up to the periodic cap, and a fall counts in full. The payoff
 * reads their sum, which does not compound, in place of the underlier's return over the term.
 */
export interface Cliquet {
  kind: 'cliquet'
  /**
   * The dates on which the starting level resets, each the end of one period and the start of the next. This reference accepts 2 to 24
   * periods, so each level can be set by hand; that is a limit of this reference, not of the product type.
   */
  resets: Schedule
  /**
   * The most one period's return can count for: 0.0425 is 4.25%.
   * @exclusiveMinimum 0
   */
  periodicCap: number
}

/** How the final end of a single underlier is measured: as a level it reached, or by a cliquet, as a sum of capped periodic returns. */
export type FinalDetermination = LevelDetermination | Cliquet

/** How the underlier's change is measured, one end at a time. Given at the start and final-date at the end is point-to-point. */
export interface Determination {
  initial: InitialDetermination
  final: FinalDetermination
}

// The two levels the return is measured between, each as its end of the determination produces it.
export interface DeterminedLevels {
  initial: number
  final: number
  // The lowest and highest closing level from pricing to the final observation date, which a barrier observed daily reads.
  // Absent means no close went beyond the levels the scenario states: the initial and final levels, and in redemptionOutcome, for the
  // lowest close, the levels on the reviews before the last.
  lowestClose?: number
  highestClose?: number
  // For a floating coupon, the reference rate for the last coupon review, at the end of the term, as a rate a year. The rates for the
  // reviews before it are given to redemptionOutcome, as the levels of the reviews before the last are.
  lastReferenceRate?: number
  // For a range accrual coupon, the share of the last coupon period's days on which the reference was in range, from 0 to 1. The shares
  // for the reviews before it are given to redemptionOutcome, as the levels of the reviews before the last are.
  lastAccrualShare?: number
  // For a rate underlier, the rate on the final date, as a rate a year. The payoff reads it as a level, so the initial and final levels
  // are not read.
  finalRate?: number
}

// What a scenario states at the end of the term for a product with no underlier: what its coupon reads, and no level (docs/no-underlier.md).
export interface NoLevels extends Pick<DeterminedLevels, 'lastReferenceRate' | 'lastAccrualShare'> {
  initial?: undefined
  final?: undefined
  lowestClose?: undefined
  highestClose?: undefined
  finalRate?: undefined
}

/**
 * The underlier produces the one return the payoff reads: which assets, where each starts, and how its change is measured.
 * A single underlier has exactly one component.
 */
export interface SingleUnderlier {
  kind: 'single'
  components: [UnderlierComponent]
  determination: Determination
}

/**
 * An asset in a basket. In a weighted basket it has a weight, which is part of what the basket holds. Weights are fixed on
 * the pricing date and add up to 100%. In a worst-of or best-of basket nothing is weighted, and in a rank-weighted basket the
 * weights belong to ranks, so a component has none.
 */
export interface BasketComponent {
  asset: Asset
  /**
   * The asset's share of the basket: 1 is 100%. The weights of a weighted basket add up to 1. Present for a weighted basket
   * only: a worst-of or best-of basket reads one asset's return, so a weight would have no effect, and a rank-weighted basket
   * states a weight for each rank instead.
   * @exclusiveMinimum 0
   */
  weight?: number
}

/**
 * An initial level of one component of a basket. It refers to the component by asset name, not by position, so removing
 * a component cannot move a level onto another asset.
 */
export interface ComponentLevel {
  /** The name of the asset in the basket. */
  asset: string
  /**
   * The initial level of that asset.
   * @exclusiveMinimum 0
   */
  level: number
}

/**
 * The weight of one rank in a rank-weighted basket: 1 is 100%. It can be zero, so that the asset with that rank has no effect.
 * @minimum 0
 * @maximum 1
 */
export type RankWeight = number

/**
 * How a basket's component returns make its return. Weighted adds up each component's return times its weight. Worst-of
 * takes the lowest component return, and best-of the highest. Rank-weighted ranks the component returns on the final date, from
 * highest to lowest, and adds up each return times the weight of its rank.
 */
export type BasketReturn =
  | { kind: 'weighted' }
  | { kind: 'worst-of' }
  | { kind: 'best-of' }
  | {
    kind: 'rank-weighted'
    /**
     * The weight of each rank, the best performing asset's first. There is one for each asset, and they add up to 1. They are fixed
     * on the pricing date; which asset has which rank is known only on the final date.
     * @minItems 2
     */
    weights: RankWeight[]
  }

// See docs/basket.md.
/**
 * Each component of a basket is measured from its own fixed initial level, and every component's final level is measured
 * the same way. The basket return then combines the component returns, so it needs both ends of every component and
 * comes after them. This reference does not model lookback on a basket: the lowest basket level and each component's lowest
 * level differ, and which of them applies is left open.
 */
export interface BasketDetermination {
  initial: { kind: 'given'; levels: ComponentLevel[] }
  final: LevelDetermination
  basketReturn: BasketReturn
}

/**
 * A basket tracks several assets and turns their changes into one return: a weighted average of them, with a weight for each asset
 * or for each rank, or the return of the worst or the best performing asset.
 */
export interface BasketUnderlier {
  kind: 'basket'
  /**
   * The assets, each with its weight in a weighted basket.
   * @minItems 2
   */
  components: BasketComponent[]
  determination: BasketDetermination
}

// See docs/wedding-cake.md.
/**
 * An interest rate, read as an absolute level, a rate a year, on the final date. It has no initial level: a rate can be zero or
 * negative, so its change as a percentage means nothing, and the payoff reads the rate itself. Only a tiered range return reads one.
 */
export interface RateUnderlier {
  kind: 'rate'
  /**
   * The name of the rate, which must not be blank, such as a six-month rate. It is a label: a scenario states the rate on the final date.
   * @pattern \S
   */
  name: string
  /** The final date only: the payoff reads the rate on the final observation date. */
  final: { kind: 'final-date' }
}

/** What the payoff reads: one asset, a basket of several, or an interest rate read as a level. */
export type Underlier = SingleUnderlier | BasketUnderlier | RateUnderlier

/** The product's length, as a duration. It is part of the structure; the dates that put it on a calendar belong to issuance. */
export interface Term {
  /**
   * The length in whole months. This reference accepts 1 to 120; it is a limit of this reference, not of the product type.
   * @asType integer
   * @minimum 1
   * @maximum 120
   */
  months: number
}

// See docs/observation-dates.md.
/** How often the product is reviewed: the number of months between one review and the next. */
export type ReviewFrequency = 'monthly' | 'quarterly' | 'semi-annual' | 'annual'

/**
 * Dates spaced evenly through the term and numbered from 1, the last at the end of the term, which must hold a whole number of periods.
 * They are the reviews on which a call or a coupon is tested, or the dates on which a cliquet resets, and each has its own. The first
 * is one period in, unless a call states a later first review month.
 */
export interface Schedule {
  frequency: ReviewFrequency
}

// See docs/autocall-observation-schedule.md and docs/issuer-call-stated-months.md.
/**
 * Reviews on stated months, for a call whose dates a recurring frequency cannot give, such as a single call a year into a three-year
 * term. The listed months are the call's reviews, numbered from 1 in order, and the months before the first are a non-call period. The
 * end of the term is always the final review after them, so it is not listed.
 */
export interface ExplicitSchedule {
  /**
   * The months of the call's reviews, counted from the start of the term: whole months, rising, each at most once, and before the end
   * of the term.
   * @minItems 1
   */
  months: ReviewMonth[]
}

/**
 * A month counted from the start of the term.
 * @asType integer
 * @minimum 1
 */
export type ReviewMonth = number

/** The reviews of an autocall or an issuer call: evenly spaced at a frequency, or on stated months. */
export type CallSchedule = Schedule | ExplicitSchedule

export const isExplicitSchedule = (schedule: CallSchedule): schedule is ExplicitSchedule => 'months' in schedule

// See docs/adjustment-factor.md.
/** Terms every redemption has, whichever way the product ends. */
export interface RedemptionTerms {
  /**
   * A number the final level is multiplied by before the maturity payment reads it, so the payment is measured from final level × factor.
   * Below 1 the underlier must rise for the return to reach zero; above 1 the return reaches zero after a fall. Absent means 1, which changes
   * nothing. It does not change a call amount, a coupon, or a level read on a review, none of which read the maturity payment's return.
   * @exclusiveMinimum 0
   * @default 1
   */
  adjustmentFactor?: number
}

/** Bullet redemption: one payment at the end of the term, with no early call. */
export interface Bullet extends RedemptionTerms {
  kind: 'bullet'
}

/**
 * Automatic early redemption. On each review before the last, if the underlier's level is at or above the trigger, the product ends
 * and repays principal plus the call amount. The last review is the end of the term and pays the maturity payoff as a bullet product does,
 * unless the final review is also a call.
 */
export interface Autocall {
  kind: 'autocall'
  /**
   * When the call is tested: at a frequency from its first review, in which case the term must hold at least two periods, or on
   * stated months, after which the final review is the end of the term.
   */
  schedule: CallSchedule
  /**
   * The level at or above which the product is called on the first review, as a fraction of the initial level. This reference
   * accepts up to 2, a rise of 100%; that is a limit of this reference, not of the product type.
   * @exclusiveMinimum 0
   * @maximum 2
   */
  trigger: number
  /**
   * The month of the first review, counted from the start of the term. Later reviews follow it at the schedule's frequency to the end
   * of the term, so the months before it are a non-call period with no review in it. Absent, the first review is one period in. It
   * must be a whole number of periods, and leave a review that can call: the last but one, or the last when the final review is a call
   * too. A schedule of stated months has none: its first listed month is the first review.
   * @asType integer
   * @minimum 1
   */
  firstReviewMonth?: number
  /**
   * How much the trigger changes on each review after the first, as a fraction of the initial level, added once per review whatever
   * the months between them. A negative step lowers the trigger by that many percentage points: a trigger of 1 with a step of -0.05 is
   * 100% on the first review, 95% on the second, 90% on the third, not 5% less than the review before. A final review that is a call
   * is the last review in the sequence. A positive step raises it. Absent or zero keeps the trigger the same on every review. The
   * trigger must stay above zero, and at most 2, on every review that is tested.
   * @default 0
   */
  triggerStep?: number
  /**
   * What a call pays above principal, as a fraction of principal. Zero repays principal only. With the basis 'flat' it is the same
   * amount whenever the product is called; with 'per-year' it is the amount for each year the product has lasted, so a call after six
   * months pays half of it.
   * @minimum 0
   */
  callAmount: number
  /**
   * Whether the call amount is the same on every review ('flat', when absent) or accrues for each year elapsed ('per-year').
   * @default "flat"
   */
  callAmountBasis?: 'flat' | 'per-year'
  /**
   * Whether the last review is also tested for a call. When true, a level at or above the trigger on the last review pays principal
   * plus the call amount, in place of the maturity payoff; below it, the maturity payoff is paid. Absent or false pays it on the last review
   * whatever the level.
   * @default false
   */
  callOnFinalReview?: boolean
}

/**
 * An early redemption at the issuer's option. On a review that can call, the issuer may redeem the product in whole, which then ends
 * and repays principal plus the call amount. Nothing tests the underlier: whether the issuer calls is the issuer's choice, which a
 * scenario states. The last review is the end of the term and is not a call.
 */
export interface IssuerCall {
  kind: 'issuer-call'
  /**
   * When the issuer may call: at a frequency from its first review, in which case the term must hold at least two periods, or on
   * stated months only. The end of the term follows them and is not a call.
   */
  schedule: CallSchedule
  /**
   * The month of the first review on which the issuer may call, counted from the start of the term. Later reviews follow it at the
   * schedule's frequency to the end of the term, so the months before it are a non-call period. Absent, the first review is one
   * period in. It must be a whole number of periods, and leave a review before the last. A schedule of stated months has none: its
   * first listed month is the first review.
   * @asType integer
   * @minimum 1
   */
  firstReviewMonth?: number
  /**
   * What a call pays above principal, as a fraction of principal. Zero repays principal only. With the basis 'flat' it is the same
   * amount whenever the issuer calls; with 'per-year' it is the amount for each year the product has lasted.
   * @minimum 0
   */
  callAmount: number
  /**
   * Whether the call amount is the same on every review ('flat', when absent) or accrues for each year elapsed ('per-year').
   * @default "flat"
   */
  callAmountBasis?: 'flat' | 'per-year'
}

// See docs/holder-put.md.
/**
 * An early redemption at the holder's option. On a review before the last, the holder may require the issuer to redeem the product,
 * which then ends and pays what its own maturity formula gives at the level on that review: its current value under its terms. The
 * level is read only to work out that payment: the holder may put on any review, whatever the underlier does. Whether and when the
 * holder puts is the holder's choice, which a scenario states with the level on that review. The last review is the end of the term
 * and is not a put. This reference allows it on a tracker only, a payoff that moves one for one with the underlier both ways, where
 * the formula read early is what the product is worth under its terms.
 */
export interface HolderPut {
  kind: 'holder-put'
  /** How often the holder may put, from its first review. The term must hold at least two periods. */
  schedule: Schedule
  /**
   * The month of the first review on which the holder may put, counted from the start of the term. Later reviews follow it at the
   * schedule's frequency to the end of the term. Absent, the first review is one period in. It must be a whole number of periods, and
   * leave a review before the last.
   * @asType integer
   * @minimum 1
   */
  firstReviewMonth?: number
}

// See docs/amortization.md.
/**
 * Principal repaid in instalments on the reviews of its schedule, so that each coupon is interest on the principal still outstanding.
 * With a level payment every review pays the same amount: the coupon on the outstanding principal, and the rest as a repayment of
 * principal, so that the outstanding principal reaches zero on the last review, at the end of the term. It needs a fixed coupon on
 * the same schedule and a payoff with no features, since nothing is outstanding at maturity for a payoff to apply to. In this
 * reference it is the only mechanism of its redemption: it is not combined with an autocall or an issuer call.
 */
export interface Amortization {
  kind: 'amortization'
  /** The reviews on which an instalment is paid, which must be the coupon's. The term must hold at least two periods. */
  schedule: Schedule
  /**
   * How the instalments are set. A level payment, the only method in this reference, is principal × i ÷ (1 − (1 + i)^−n), where i is
   * the coupon rate × the months between reviews ÷ 12 and n is the number of reviews.
   */
  method: 'level-payment'
}

/** One way principal can be repaid before the end of the term: in whole by a call or a holder's put, or in part by amortization. */
export type EarlyMechanism = Autocall | IssuerCall | HolderPut | Amortization

// A call: a mechanism that ends the product early, in whole, paying principal plus a call amount.
export type CallMechanism = Autocall | IssuerCall

// A mechanism with reviews that a level, a party's choice or both can end the product on.
export type ReviewedMechanism = Autocall | IssuerCall | HolderPut

/**
 * Redemption that can come before the end of the term, by the mechanisms listed: in whole when a call ends the product, or in part by
 * amortization. A product that no call ends runs to maturity.
 */
export interface EarlyRedemption extends RedemptionTerms {
  kind: 'early-redemption'
  /**
   * The ways the product can end early, in any order: the order has no meaning.
   * @minItems 1
   */
  mechanisms: EarlyMechanism[]
}

/** How the product ends: at maturity, or possibly earlier. */
export type Redemption = Bullet | EarlyRedemption

// See docs/floating-coupon.md.
/**
 * A coupon rate reset for each coupon review from a reference rate: the reference rate for the period plus the spread, at least the
 * floor and, with a cap, at most the cap. The level of the reference rate for each review is part of a scenario, as a rate a year: how
 * it is compounded and observed over the period, or whether it is fixed at the start of the period, is a calculation convention the
 * scenario has already applied. On a coupon with a barrier the underlier decides whether a review pays and the rate how much; this
 * reference does not combine a floating rate with memory.
 */
export interface FloatingRate {
  /**
   * The name of the reference rate, such as an overnight rate, which must not be blank. It is a label: its level on each review is
   * given by a scenario, not read from market data.
   * @pattern \S
   */
  reference: string
  /**
   * A rate a year added to the reference rate, as a fraction; a negative spread is subtracted. This reference accepts −10% to 10%;
   * that is a limit of this reference, not of the product type.
   * @minimum -0.1
   * @maximum 0.1
   */
  spread: number
  /**
   * The minimum coupon rate a year, as a fraction, which bounds the reference rate plus the spread from below, so the coupon is never
   * negative. This reference accepts 0% to 20%; that is a limit of this reference, not of the product type.
   * @minimum 0
   * @maximum 0.2
   */
  floor: number
  /**
   * The maximum coupon rate a year, as a fraction, at or above the floor. Absent means the coupon rate has no maximum. This reference
   * accepts 0% to 20%; that is a limit of this reference, not of the product type.
   * @minimum 0
   * @maximum 0.2
   */
  cap?: number
}

/**
 * A coupon rate a year that stays the same on every review it applies to, as a fraction of principal.
 * @exclusiveMinimum 0
 */
export type FixedRate = number

/**
 * The coupon's rate a year: fixed, the same on every review, or floating, reset on each review from a reference rate. After an initial
 * fixed period it applies to the later reviews only.
 */
export type CouponRate = FixedRate | FloatingRate

// See docs/floating-coupon.md, A fixed rate for an initial period.
/**
 * A first part of the term in which a coupon that floats later pays a stated rate, as on a fixed to floating rate note. The change is
 * by date, set when the product is issued. The floating rate's floor and cap do not apply in it, and it reads no reference rate.
 */
export interface InitialFixedPeriod {
  /**
   * The coupon rate a year in the period, as a fraction of principal.
   * @exclusiveMinimum 0
   */
  rate: number
  /**
   * The length of the period in months, from the start of the term. A coupon is paid at the end of its period, so a review in or before
   * this month pays the fixed rate and every later review floats. It is a whole number of coupon periods and shorter than the term.
   * @minimum 1
   * @asType integer
   */
  months: number
}

// See docs/range-accrual.md.
/**
 * The condition of a range accrual coupon: a day of a coupon period is in range when the reference is at or below the upper bound and,
 * with a lower bound, at or above that too, and the period pays its coupon in proportion to the share of its days in range. The share for each coupon review is part of a scenario:
 * which days count, and the level the reference takes on days it is not published, are day counting, which belongs to issuing the note,
 * not to the product. This reference allows a range accrual only on a coupon at a fixed rate, with no barrier.
 */
export interface RangeAccrual {
  /**
   * The name of the reference whose level decides which days are in range, such as a Treasury rate, which must not be blank. It is a
   * label: the share of days in range is given by a scenario, not read from market data.
   * @pattern \S
   */
  reference: string
  /**
   * The level, as a rate a year and a fraction, at or below which a day is in range. This reference accepts −5% to 20%; that is a limit
   * of this reference, not of the product type.
   * @minimum -0.05
   * @maximum 0.2
   */
  upperBound: number
  /**
   * The level, as a rate a year and a fraction, at or above which a day is in range, below the upper bound. Absent, a day is in range
   * however low the reference is. This reference accepts −5% to 20%; that is a limit of this reference, not of the product type.
   * @minimum -0.05
   * @maximum 0.2
   */
  lowerBound?: number
}

// See docs/contingent-coupon.md and docs/coupon.md.
/**
 * Interest paid on each review of the coupon's own schedule, including those before a call's first review and the last, until the
 * product ends. With a barrier the coupon is contingent: a review pays only when the underlier's level is at or above it. With an
 * accrual it is a range accrual: a review pays in proportion to the days of its period that a reference was in range. With neither the
 * coupon is non-contingent: every review pays, whatever the underlier does, and no level is read for it. A product called on a date that
 * is also a coupon review pays that review's coupon with the call, if the review pays one.
 */
export interface Coupon {
  /**
   * The reviews on which the coupon is paid, or for a contingent coupon tested. They need not be the call's: a coupon can be reviewed
   * monthly and a call quarterly.
   */
  schedule: Schedule
  /**
   * A fixed rate for the first part of the term, before the floating rate starts. It needs a floating rate, and this reference allows it
   * only on a coupon with no barrier. Absent, the coupon's rate applies from the first review.
   */
  initialFixedPeriod?: InitialFixedPeriod
  /**
   * The coupon as a rate a year, as a fraction of principal: fixed, or floating from a reference rate, and after any initial fixed
   * period. Each review that pays a coupon
   * pays principal × that review's rate × the months between reviews ÷ 12: 12% a year on monthly reviews is 1% of principal a review.
   * With amortization the principal is what is outstanding before the review, so the coupon falls as principal is repaid.
   */
  rate: CouponRate
  /**
   * The level at or above which a review pays its coupon, as a fraction of the initial level, for a contingent coupon. Absent for a
   * fixed coupon, which every review pays. This reference accepts up to 2, a rise of 100%; that is a limit of this reference, not of
   * the product type.
   * @exclusiveMinimum 0
   * @maximum 2
   */
  barrier?: number
  /**
   * Whether a coupon missed on a review below the barrier is paid later, with the coupon of the next review that meets it. Without
   * memory a missed coupon is never paid. Remembered coupons that no later review pays are never paid either. Only a coupon with a
   * barrier can miss, so memory needs one. This reference allows memory only at a fixed rate: what a missed floating coupon pays later
   * is not defined.
   * @default false
   */
  memory?: boolean
  /**
   * The range of a range accrual coupon: each review pays principal × rate × the share of its period's days in range × the months
   * between reviews ÷ 12. Absent for a coupon that pays in full, on every review or on those that meet its barrier.
   */
  accrual?: RangeAccrual
}

// See docs/certificate.md.
/**
 * The legal form. A note is a debt security of its issuer. A certificate is also a debt security of its issuer, the instrument form
 * common in European markets, and here has a denomination: the principal amount. Its terms pay exactly as a note's would, so the two
 * differ in form, not in what they pay. A deposit is held by a bank and repaid in full at the end of its term, so it cannot pay less
 * than principal: it has no downside participation and no principal protection term.
 */
export type Wrapper = 'note' | 'certificate' | 'deposit'

// See docs/settlement.md.
/**
 * How the product pays where the holder bears a fall. Cash pays the amount. Delivery hands over shares of the underlier, worth that
 * amount on the final date, and any cash the amount needs beside them. A coupon, a call and a payment of principal or more stay in cash.
 */
export type Settlement = 'cash' | 'delivery'

/** A structured product, composed of a wrapper, a term, an underlier and a payoff. */
export interface Product {
  wrapper: Wrapper
  /**
   * The amount the payment is a multiple of.
   * @exclusiveMinimum 0
   */
  principalAmount: number
  term: Term
  /**
   * Bullet redemption repays principal once, at maturity. An autocall or an issuer call can end the product earlier, on a review, and
   * amortization repays principal in instalments through the term.
   */
  redemption: Redemption
  /**
   * A coupon on each review of its own schedule, with any redemption: non-contingent, paid on every review; contingent, paid on a review
   * that meets its barrier; or a range accrual, paid in proportion to the days of each period in range.
   */
  coupon?: Coupon
  /**
   * How the product pays where the holder bears a fall: in cash, or by delivering shares of the underlier. Absent means cash. The share
   * count follows from the principal, the downside rate and the initial level, so it is not a term.
   * @default "cash"
   */
  settlement?: Settlement
  /**
   * What the payoff, an autocall or a contingent coupon reads. It is required when a term of the product reads it, and can be left out when
   * none does: the product then repays principal, and any coupon is paid at a stated rate or from its own reference rate. A coupon's
   * reference rate is not an underlier.
   */
  underlier?: Underlier
  /** The rules that turn the underlier's change into the maturity payment. With no features the product repays principal. */
  payoff: {
    /** Features are listed in the order the payment applies them: participation with its buffer and cap, then the floor. */
    participations: Participation[]
    /** A payoff of its own: it cannot be combined with participations, which this note's two barriers replace. */
    barrierAbsoluteReturn?: BarrierAbsoluteReturn
    /**
     * The least the note pays at maturity, as a fraction of principal. Absent means a holder can lose the whole principal.
     * @minimum 0
     * @maximum 1
     */
    principalProtection?: number
    /** A fixed return on principal, paid as a floor while the final level is at or above its barrier. Not available on a deposit. */
    digitalReturn?: DigitalReturn
    /**
     * A payoff of its own: a fixed return that depends on which of several nested ranges the final level is in. It cannot be combined
     * with another payoff feature, and principal is repaid in full. A coupon, an autocall or an issuer call can
     * sit beside it; on a rate underlier, an autocall and a contingent coupon cannot. Not available on a deposit.
     */
    tieredRange?: TieredRange
    /**
     * The lowest return the product pays on principal, whatever the underlier does: a floor of principal × (1 + minimum return),
     * not an addition to the participated return. This reference allows it on deposits only.
     * @exclusiveMinimum 0
     */
    minimumReturn?: number
    /**
     * An amount paid once, at maturity, as a fraction of principal, whatever the underlier does: 0.05 pays 5% of principal. It is added to
     * what the rest of the payoff pays, after the floor of zero, so it is paid even when everything else is lost. It is not a floor and not
     * a coupon. It needs a participation.
     * @exclusiveMinimum 0
     */
    fixedPayment?: number
  }
}

// The terms of a product that read its underlier, in the words a message or an unavailable option uses. Empty when nothing reads one, so
// the product can have none. A term added to Product that reads the underlier belongs here and in the schema's condition
// (scripts/product-schema.ts). A holder put is here because it pays the maturity formula at a level (docs/no-underlier.md).
export function underlierReaders(note: Omit<Product, 'underlier'>): string[] {
  const { payoff, redemption } = note
  const directions = payoff.participations.map(({ direction }) => direction)
  const terms: Array<[boolean, string]> = [
    [directions.includes('upside'), 'upside participation'],
    [directions.includes('downside'), 'downside participation'],
    [payoff.barrierAbsoluteReturn !== undefined, 'absolute return in both directions'],
    [payoff.digitalReturn !== undefined, 'the digital return'],
    [payoff.tieredRange !== undefined, 'the tiered range return'],
    [autocallOf(redemption) !== undefined, 'the autocall'],
    [holderPutOf(redemption) !== undefined, 'the holder put'],
    [note.coupon?.barrier !== undefined, 'the contingent coupon'],
    [note.settlement === 'delivery', 'delivery'],
    [(redemption.adjustmentFactor ?? 1) !== 1, 'the adjustment factor'],
  ]
  return terms.flatMap(([present, name]) => (present ? [name] : []))
}

function missingUnderlierIssues(note: Product): ProductIssue[] {
  const readers = underlierReaders(note)
  if (!readers.length) return []
  const list = readers.length === 1 ? readers[0] : `${readers.slice(0, -1).join(', ')} and ${readers.at(-1)}`
  return [{ field: 'underlier', message: `${list[0].toUpperCase()}${list.slice(1)} ${readers.length === 1 ? 'reads' : 'read'} an underlier, so the product needs one.` }]
}

// A product on a single asset.
export type SingleProduct = Product & { underlier: SingleUnderlier }

export const downsideOf = (note: Product) => note.payoff.participations.find((participation): participation is DownsideParticipation => participation.direction === 'downside')
export const upsideOf = (note: Product) => note.payoff.participations.find((participation): participation is UpsideParticipation => participation.direction === 'upside')

// Puts a buffer, barrier or absolute return on downside participation and a barrier or cap on upside participation. Each is dropped when its direction is absent.
export const withSubFeatures = (participations: Participation[], { buffer, barrier, absoluteReturn, upsideBarrier, cap, measuredFrom }: { measuredFrom?: UpsideMeasure; buffer?: number; barrier?: Barrier; absoluteReturn?: AbsoluteReturn; upsideBarrier?: UpsideBarrier; cap?: number }): Participation[] =>
  participations.map((participation) => participation.direction === 'downside'
    ? { direction: 'downside', buffer, barrier, absoluteReturn, rate: participation.rate }
    : { direction: 'upside', ...(measuredFrom === undefined ? {} : { measuredFrom }), barrier: upsideBarrier, rate: participation.rate, cap })

export type ProductIssueField = 'underlier' | 'mechanisms' | 'adjustmentFactor' | 'principalAmount' | 'term' | 'underlierName' | 'basketComponents' | 'basketReturn' | 'initialLevel' | 'weights' | 'lookbackObservationCount' | 'observationCount' | 'cliquet' | 'resets' | 'periodicCap' | 'buffer' | 'barrier' | 'upsideBarrier' | 'absoluteReturn' | 'participations' | 'principalProtection' | 'cap' | 'digitalReturn' | 'minimumReturn' | 'fixedPayment' | 'barrierAbsoluteReturn' | 'lowerBarrier' | 'upperBarrier' | 'conditionalReturn' | 'schedule' | 'trigger' | 'firstReviewMonth' | 'triggerStep' | 'callAmount' | 'coupon' | 'couponSchedule' | 'settlement' | 'tieredRange'

// A barrier as an underlier level: its fraction of the level the return is measured from. Rounded to nine decimals, because
// 1.1 × 100 is 110.00000000000001 in floating point, which would put a final level of 110 on the wrong side of a barrier at 110%.
export const barrierLevelAt = (fraction: number, initialLevel: number) => Math.round(fraction * initialLevel * 1e9) / 1e9

// Real notes can average over many more dates, such as monthly over several years, and a lookback period often observes
// every trading day for weeks. This reference keeps the count small enough for each observed level to be set by hand.
export const observationCountRange = { min: 2, max: 12 }
export const isObservationCount = (count: number) => Number.isInteger(count) && count >= observationCountRange.min && count <= observationCountRange.max

// Terms in days need a day-count convention, so the term is whole months. The upper limit keeps a monthly coupon schedule
// short enough to read; real terms can be longer.
export const termRange = { min: 1, max: 120 }

export interface ProductIssue {
  field: ProductIssueField
  message: string
  // The early redemption mechanism the issue is about, which tells apart the same term of two mechanisms.
  mechanism?: EarlyMechanism['kind']
}

// Equal weights for a number of components, which a basket returns to when a component is added or removed. Term sheets
// state weights to two decimal places of a percent, so three assets get 33.34%, 33.33% and 33.33%: the first takes the remainder.
export function equalWeights(count: number): number[] {
  const share = Math.floor(10000 / count) / 10000
  const first = Math.round((1 - share * (count - 1)) * 10000) / 10000
  return Array.from({ length: count }, (_, index) => index === 0 ? first : share)
}

// Whether the levels refer to the components one to one: one level per asset, and none for an asset not in the basket.
const matchesComponents = (components: BasketComponent[], levels: ComponentLevel[]) =>
  levels.length === components.length && components.every(({ asset }) => levels.filter((level) => level.asset === asset.name).length === 1)

// Weights such as three equal thirds do not add up to exactly 1 in floating point.
const weightTolerance = 1e-9
const addUpToOne = (weights: number[]) => Math.abs(weights.reduce((sum, weight) => sum + weight, 0) - 1) <= weightTolerance

function basketIssues(underlier: BasketUnderlier): ProductIssue[] {
  const issues: ProductIssue[] = []
  const names = underlier.components.map(({ asset }) => asset.name)
  if (names.length < 2) issues.push({ field: 'basketComponents', message: 'A basket needs at least two assets.' })
  if (names.some((name) => !name.trim())) issues.push({ field: 'underlierName', message: 'Enter a name for each asset.' })
  // Initial levels refer to their component by name, so two assets with one name would share them.
  else if (new Set(names).size !== names.length) issues.push({ field: 'underlierName', message: 'Each asset in a basket needs its own name.' })
  const { levels } = underlier.determination.initial
  if (!matchesComponents(underlier.components, levels)) issues.push({ field: 'initialLevel', message: 'Each asset needs one initial level.' })
  for (const { asset, level } of levels) {
    if (!Number.isFinite(level) || level <= 0) issues.push({ field: 'initialLevel', message: `Initial level of ${asset} must be greater than zero.` })
  }
  const { basketReturn } = underlier.determination
  if (basketReturn.kind === 'rank-weighted') {
    const { weights } = basketReturn
    if (underlier.components.some(({ weight }) => weight !== undefined)) issues.push({ field: 'weights', message: 'A rank-weighted basket has a weight for each rank, not for each asset.' })
    if (weights.length !== names.length) issues.push({ field: 'weights', message: 'A rank-weighted basket needs one weight for each asset.' })
    if (!weights.every((weight) => weight >= 0 && weight <= 1)) issues.push({ field: 'weights', message: 'Each rank weight must be from 0% to 100%.' })
    if (!addUpToOne(weights)) issues.push({ field: 'weights', message: 'Rank weights must add up to 100%.' })
    // Ranking the averages is not the average of a ranking on each date, and no public note read settles which (docs/rank-weighted.md).
    if (underlier.determination.final.kind === 'averaging') issues.push({ field: 'basketReturn', message: 'A rank-weighted basket is read on the final date only: it cannot be combined with an averaged final level.' })
    return issues
  }
  if (basketReturn.kind !== 'weighted') {
    // The rule reads one asset's return, so a weight would look like a term that matters and have no effect.
    if (underlier.components.some(({ weight }) => weight !== undefined)) issues.push({ field: 'weights', message: 'A worst-of or best-of basket has no weights.' })
    return issues
  }
  for (const { asset, weight } of underlier.components) {
    if (weight === undefined || !Number.isFinite(weight) || weight <= 0) issues.push({ field: 'weights', message: `Weight of ${asset.name} must be greater than zero.` })
  }
  if (!addUpToOne(underlier.components.map(({ weight }) => weight ?? 0))) issues.push({ field: 'weights', message: 'Weights must add up to 100%.' })
  return issues
}

export function underlierIssues(underlier: Underlier): ProductIssue[] {
  if (underlier.kind === 'basket') return [...basketIssues(underlier), ...finalIssues(underlier.determination.final)]
  if (underlier.kind === 'rate') {
    const issues: ProductIssue[] = []
    if (typeof underlier.name !== 'string' || !underlier.name.trim()) issues.push({ field: 'underlierName', message: 'Enter a name for the rate.' })
    if (underlier.final?.kind !== 'final-date') issues.push({ field: 'observationCount', message: 'A rate is read on the final date only.' })
    return issues
  }
  const issues: ProductIssue[] = []
  const [component] = underlier.components
  if (!component.asset.name.trim()) issues.push({ field: 'underlierName', message: 'Enter an underlier name.' })
  const { initial } = underlier.determination
  if (initial.kind === 'given' && (!Number.isFinite(initial.level) || initial.level <= 0)) issues.push({ field: 'initialLevel', message: 'Initial level must be greater than zero.' })
  if (initial.kind === 'lookback' && !isObservationCount(initial.observationCount)) {
    issues.push({ field: 'lookbackObservationCount', message: `Lookback observations must be a whole number from ${observationCountRange.min} to ${observationCountRange.max}.` })
  }
  return [...issues, ...finalIssues(underlier.determination.final)]
}

function finalIssues(final: FinalDetermination): ProductIssue[] {
  if (final.kind === 'averaging' && !isObservationCount(final.observationCount)) {
    return [{ field: 'observationCount', message: `Observations must be a whole number from ${observationCountRange.min} to ${observationCountRange.max}.` }]
  }
  return []
}

// The cliquet a product's final level is measured by, if it is.
export function cliquetOf({ underlier }: Pick<Product, 'underlier'>): Cliquet | undefined {
  return underlier?.kind === 'single' && underlier.determination.final.kind === 'cliquet' ? underlier.determination.final : undefined
}

// Each period's starting level is one the reader sets by hand, so the count is kept small. Real notes can have more.
export const cliquetPeriodRange = { min: 2, max: 24 }

// The number of periods, or undefined when the term does not hold a whole number of them.
export const cliquetPeriodsOf = (term: Term, cliquet: Cliquet): number | undefined => reviewCount({ term, schedule: cliquet.resets })

// A cliquet's own terms, and the features no public note read shows beside one (docs/cliquet.md). A basket and a rate cannot hold one.
function cliquetIssues(note: Product): ProductIssue[] {
  const cliquet = cliquetOf(note)
  if (cliquet === undefined) {
    const { underlier } = note
    // The type does not allow it, but a saved product may state it, and it would be read as an average.
    return underlier?.kind === 'basket' && (underlier.determination.final as FinalDetermination).kind === 'cliquet' ? [{ field: 'cliquet', message: 'A cliquet needs a single underlier.' }] : []
  }
  const issues: ProductIssue[] = []
  if (!Number.isFinite(cliquet.periodicCap) || cliquet.periodicCap <= 0) issues.push({ field: 'periodicCap', message: 'Periodic cap must be greater than zero.' })
  const periods = cliquetPeriodsOf(note.term, cliquet)
  if (periods === undefined) issues.push({ field: 'resets', message: 'The term must be a whole number of cliquet periods.' })
  else if (periods < cliquetPeriodRange.min || periods > cliquetPeriodRange.max) issues.push({ field: 'resets', message: `A cliquet must have from ${cliquetPeriodRange.min} to ${cliquetPeriodRange.max} periods; this term has ${periods}.` })
  const { payoff, coupon, redemption } = note
  const [downside, upside] = [downsideOf(note), upsideOf(note)]
  const beside: Array<[boolean, string]> = [
    [note.wrapper === 'deposit', 'a deposit'],
    [note.underlier?.kind === 'single' && note.underlier.determination.initial.kind === 'lookback', 'a lookback initial level'],
    [redemption.kind !== 'bullet', 'early redemption'],
    [(redemption.adjustmentFactor ?? 1) !== 1, 'an adjustment factor other than 100%'],
    [note.settlement === 'delivery', 'delivery'],
    [coupon !== undefined && (coupon.barrier !== undefined || coupon.accrual !== undefined || typeof coupon.rate !== 'number'), 'a contingent, floating or range accrual coupon'],
    [downside?.barrier !== undefined || upside?.barrier !== undefined, 'a barrier'],
    [upside?.cap !== undefined, 'a cap on the whole return'],
    [downside?.absoluteReturn !== undefined || payoff.barrierAbsoluteReturn !== undefined, 'absolute return'],
    [payoff.digitalReturn !== undefined || upside?.measuredFrom === 'digital-return', 'a digital return'],
    [payoff.tieredRange !== undefined, 'a tiered range return'],
    [payoff.minimumReturn !== undefined, 'a minimum return'],
  ]
  for (const [present, name] of beside) if (present) issues.push({ field: 'cliquet', message: `A cliquet cannot be combined with ${name}.` })
  return issues
}

// A fixed payment is combined only with the parts the public notes that have one use (docs/fixed-payment.md).
function fixedPaymentIssues(note: Product): ProductIssue[] {
  const { payoff, redemption } = note
  if (payoff.fixedPayment === undefined) return []
  const issue = (message: string): ProductIssue => ({ field: 'fixedPayment', message })
  const issues: ProductIssue[] = []
  if (!Number.isFinite(payoff.fixedPayment) || payoff.fixedPayment <= 0) issues.push(issue('Fixed payment must be greater than zero.'))
  if (!payoff.participations.length) issues.push(issue('A fixed payment needs upside or downside participation: without one the note pays the same amount whatever the underlier does.'))
  const [downside, upside] = [downsideOf(note), upsideOf(note)]
  const beside: Array<[boolean, string]> = [
    [note.wrapper === 'deposit', 'a deposit'],
    [note.underlier?.kind === 'rate', 'a rate underlier'],
    [redemption.kind !== 'bullet', 'early redemption'],
    [(redemption.adjustmentFactor ?? 1) !== 1, 'an adjustment factor other than 100%'],
    [note.settlement === 'delivery', 'delivery'],
    [note.coupon !== undefined, 'a coupon'],
    [payoff.principalProtection !== undefined, 'principal protection'],
    [downside?.barrier !== undefined || upside?.barrier !== undefined, 'a barrier'],
    [upside?.cap !== undefined, 'a cap'],
    [downside?.absoluteReturn !== undefined || payoff.barrierAbsoluteReturn !== undefined, 'absolute return'],
    [payoff.digitalReturn !== undefined || upside?.measuredFrom === 'digital-return', 'a digital return'],
    [payoff.tieredRange !== undefined, 'a tiered range return'],
    [payoff.minimumReturn !== undefined, 'a minimum return'],
  ]
  for (const [present, name] of beside) if (present) issues.push(issue(`A fixed payment cannot be combined with ${name}.`))
  return issues
}

// Daily observation reads closes of the underlier from pricing. Lookback and a basket have no verified public note that settles how.
const dailyCloseAllowedOn = (underlier: Underlier) => underlier.kind === 'single' && underlier.determination.initial.kind === 'given'

// A barrier read on the lowest close may also be observed daily on a worst-of or a weighted basket, whose lowest close is the basket's own
// lowest level: for worst-of the lowest of each asset's lowest close, for weighted the lowest weighted closing level. Best-of has no
// verified note, and its lowest level is not the lowest of any one asset's closes (docs/digital-return.md, rule 2). A rank-weighted
// basket is read on the final date only, since its ranking could change on every close (docs/rank-weighted.md).
const lowestCloseAllowedOn = (underlier: Underlier) => dailyCloseAllowedOn(underlier)
  || (underlier.kind === 'basket' && ['worst-of', 'weighted'].includes(underlier.determination.basketReturn.kind))

// The trigger on one review, as a fraction of the initial level: it moves by the step on each review after the first.
export const triggerAtReview = (redemption: Autocall, review: number): number => redemption.trigger + (redemption.triggerStep ?? 0) * (review - 1)

const triggerAllowed = (trigger: number) => Number.isFinite(trigger) && trigger > 0 && trigger <= 2

// The mechanisms a redemption can end early by: none for a bullet.
export const mechanismsOf = (redemption: Redemption): EarlyMechanism[] => (redemption.kind === 'bullet' ? [] : redemption.mechanisms)
export const autocallOf = (redemption: Redemption): Autocall | undefined => mechanismsOf(redemption).find((mechanism): mechanism is Autocall => mechanism.kind === 'autocall')
export const issuerCallOf = (redemption: Redemption): IssuerCall | undefined => mechanismsOf(redemption).find((mechanism): mechanism is IssuerCall => mechanism.kind === 'issuer-call')
export const holderPutOf = (redemption: Redemption): HolderPut | undefined => mechanismsOf(redemption).find((mechanism): mechanism is HolderPut => mechanism.kind === 'holder-put')
export const amortizationOf = (redemption: Redemption): Amortization | undefined => mechanismsOf(redemption).find((mechanism): mechanism is Amortization => mechanism.kind === 'amortization')
// The calls, which pay principal plus a call amount: the autocall and the issuer call.
export const callsOf = (redemption: Redemption): CallMechanism[] => mechanismsOf(redemption).filter((mechanism): mechanism is CallMechanism => mechanism.kind === 'autocall' || mechanism.kind === 'issuer-call')

// The last review that can call: the last but one, or the last when the final review is a call too.
export const lastCallReview = (redemption: ReviewedMechanism, reviews: number): number => (redemption.kind === 'autocall' && redemption.callOnFinalReview ? reviews : reviews - 1)

// Whether the trigger stays within what this reference accepts on every review that can call, from the first to the last that can.
// The trigger moves in a straight line, so those two reviews are the extremes.
const triggersAllowed = (redemption: Autocall, reviews: number): boolean =>
  triggerAllowed(redemption.trigger) && triggerAllowed(triggerAtReview(redemption, lastCallReview(redemption, reviews)))

// What a call on a review pays above principal, as a fraction of principal.
export const callAmountAtReview = (redemption: Autocall | IssuerCall, monthsElapsed: number): number =>
  redemption.callAmountBasis === 'per-year' ? (redemption.callAmount * monthsElapsed) / 12 : redemption.callAmount

// The months between reviews, as each frequency names them.
export const monthsPerReview: Record<ReviewFrequency, number> = { monthly: 1, quarterly: 3, 'semi-annual': 6, annual: 12 }

// Whether stated months are whole, rising, each once, and before the end of the term.
const explicitMonthsFit = (term: Term, months: number[]): boolean =>
  months.length > 0 && months.every((month, index) => Number.isInteger(month) && month >= 1 && month < term.months && (index === 0 || month > months[index - 1]))

// The number of reviews of a schedule over a term, from its first review, the last of which is the end of the term. The first review is
// one period in unless a first month is given. Undefined when the schedule does not divide the term into whole periods, or the first
// month is not a whole number of periods within the term. With no schedule there is one review: the final date. Stated months are
// the reviews before the end of the term, so there is one more review than months; undefined when the months do not fit the term.
export function reviewCount({ term, schedule, firstMonth }: { term: Term; schedule: CallSchedule | undefined; firstMonth?: number }): number | undefined {
  if (schedule === undefined) return 1
  if (isExplicitSchedule(schedule)) return Array.isArray(schedule.months) && explicitMonthsFit(term, schedule.months) ? schedule.months.length + 1 : undefined
  const months = monthsPerReview[schedule.frequency]
  if (months === undefined || !Number.isInteger(term.months) || term.months % months !== 0) return undefined
  const first = firstMonth ?? months
  if (!Number.isInteger(first) || first < months || first > term.months || first % months !== 0) return undefined
  return (term.months - first) / months + 1
}

// The reviews of a schedule over a term, numbered from 1 at the first review, with their months; the last is the end of the term.
// Undefined when reviewCount is.
export function scheduleReviews(term: Term, schedule: CallSchedule, firstMonth?: number): Array<{ review: number; month: number }> | undefined {
  const count = reviewCount({ term, schedule, firstMonth })
  if (count === undefined) return undefined
  if (isExplicitSchedule(schedule)) return [...schedule.months, term.months].map((month, index) => ({ review: index + 1, month }))
  const months = monthsPerReview[schedule.frequency]
  const first = firstMonth ?? months
  return Array.from({ length: count }, (_, index) => ({ review: index + 1, month: first + index * months }))
}

// The month of a call's first review: as stated, or one period in.
export const firstReviewMonthOf = (redemption: ReviewedMechanism): number =>
  isExplicitSchedule(redemption.schedule) ? redemption.schedule.months[0] : redemption.firstReviewMonth ?? monthsPerReview[redemption.schedule.frequency]

// Whether a call's first review comes later than one period in, so that the months before it are a non-call period: always for stated
// months, whose first review is the first listed month.
export const hasNonCallPeriod = (redemption: ReviewedMechanism): boolean =>
  isExplicitSchedule(redemption.schedule) ? redemption.schedule.months[0] > 1 : firstReviewMonthOf(redemption) > monthsPerReview[redemption.schedule.frequency]

// The number of the call's reviews, from its first: one, the final date, for a bullet product. With no call, the holder put's.
export const callReviewCount = (note: Product): number | undefined => {
  const mechanism = autocallOf(note.redemption) ?? issuerCallOf(note.redemption) ?? holderPutOf(note.redemption)
  return mechanism === undefined || mechanism.schedule === undefined ? 1 : reviewCount({ term: note.term, schedule: mechanism.schedule, firstMonth: firstReviewMonthOf(mechanism) })
}

// The number of reviews of one mechanism, from its first.
export const mechanismReviewCount = (term: Term, mechanism: EarlyMechanism): number | undefined =>
  reviewCount({ term, schedule: mechanism.schedule, firstMonth: mechanism.kind === 'amortization' ? undefined : firstReviewMonthOf(mechanism) })

// The month of a call's review, numbered from 1 at its first review.
export const callReviewMonth = (redemption: IssuerCall | HolderPut, review: number): number =>
  isExplicitSchedule(redemption.schedule) ? redemption.schedule.months[review - 1] : firstReviewMonthOf(redemption) + (review - 1) * monthsPerReview[redemption.schedule.frequency]

// One date on which a level of the underlier is read, by its month from the start of the term, and the number of the call review and
// the coupon review that fall on it. A date can be on both schedules.
export interface ReviewDate {
  month: number
  call?: number
  coupon?: number
}

// The dates on which a level is read, in order: the reviews of an autocall and those of a contingent coupon, a date on both once. An
// issuer call and a fixed coupon read no level, so their reviews are not among them. The last is the end of the term, which reads the final level. Empty when nothing
// reads a level, or when a schedule does not divide the term.
export function reviewDates(note: Product): ReviewDate[] {
  const dates = new Map<number, ReviewDate>()
  const add = (schedule: CallSchedule, key: 'call' | 'coupon', firstMonth?: number): boolean => {
    const reviews = scheduleReviews(note.term, schedule, firstMonth)
    if (reviews === undefined) return false
    for (const { review, month } of reviews) dates.set(month, { ...(dates.get(month) ?? { month }), [key]: review })
    return true
  }
  const { redemption, coupon } = note
  const autocall = autocallOf(redemption)
  if (autocall !== undefined && autocall.schedule !== undefined && !add(autocall.schedule, 'call', firstReviewMonthOf(autocall))) return []
  if (coupon?.schedule !== undefined && coupon.barrier !== undefined && !add(coupon.schedule, 'coupon')) return []
  return [...dates.values()].sort((a, b) => a.month - b.month)
}

// The frequency a term starts with: semi-annual above a year, quarterly from six months to a year, and monthly below six months. A
// frequency that does not divide the term into at least two whole periods is passed over for the next finer one, so a term that allows
// reviews at all starts valid.
export function suggestedFrequency(months: number): ReviewFrequency {
  const finer: ReviewFrequency[] = ['semi-annual', 'quarterly', 'monthly']
  const fits = (frequency: ReviewFrequency) => (reviewCount({ term: { months }, schedule: { frequency } }) ?? 0) >= 2
  return finer.slice(months > 12 ? 0 : months >= 6 ? 1 : 2).find(fits) ?? 'monthly'
}

// An autocall reads the underlier on the review dates, so it needs a schedule that divides the term, and the observations that are
// not tied to those dates are left out. A downside barrier observed daily can be beside an autocall: it is read at maturity only, so a call
// does not depend on it (docs/daily-observation.md). No public note read has another daily barrier beside a call, or any beside an issuer's.
function redemptionIssues(note: Product): ProductIssue[] {
  const { redemption } = note
  if (redemption.kind === 'bullet') return []
  if (!redemption.mechanisms.length) return [{ field: 'mechanisms', message: 'Early redemption needs at least one mechanism: choose bullet redemption for none.' }]
  const kinds = redemption.mechanisms.map(({ kind }) => kind)
  if (new Set(kinds).size !== kinds.length) return [{ field: 'mechanisms', message: 'Each early redemption mechanism can appear only once.' }]
  return redemption.mechanisms.flatMap((mechanism) => mechanismIssues(note, mechanism).map((issue) => ({ ...issue, mechanism: mechanism.kind })))
}

function mechanismIssues(note: Product, redemption: EarlyMechanism): ProductIssue[] {
  if (redemption.kind === 'amortization') return amortizationIssues(note, redemption)
  const issues: ProductIssue[] = redemption.kind === 'holder-put' ? holderPutIssues(note) : []
  const { schedule } = redemption
  const named = redemption.kind === 'autocall' ? 'An autocall' : redemption.kind === 'issuer-call' ? 'An issuer call' : 'A holder put'
  const periods = schedule === undefined ? undefined : reviewCount({ term: note.term, schedule })
  if (schedule === undefined) issues.push({ field: 'schedule', message: `${named} needs a review schedule.` })
  else if (isExplicitSchedule(schedule)) issues.push(...explicitScheduleIssues(note.term, redemption))
  else if (periods === undefined) issues.push({ field: 'schedule', message: 'The term must hold a whole number of review periods.' })
  else if (periods < 2) issues.push({ field: 'schedule', message: `${named} needs at least two reviews, so the product can ${redemption.kind === 'holder-put' ? 'be put' : 'be called'} before the last.` })
  if (redemption.kind === 'autocall') {
    if (!Number.isFinite(redemption.trigger) || redemption.trigger <= 0 || redemption.trigger > 2) issues.push({ field: 'trigger', message: 'Call trigger must be greater than 0% and at most 200% of the initial level.' })
  }
  // The first review is a whole number of periods in, and leaves a review that can call: the last but one, or the last when the final
  // review is a call too. It is checked once the schedule fits the term.
  const { firstReviewMonth } = redemption
  if (firstReviewMonth !== undefined && schedule !== undefined && !isExplicitSchedule(schedule) && periods !== undefined && periods >= 2) {
    const period = monthsPerReview[schedule.frequency]
    const latest = redemption.kind === 'autocall' && redemption.callOnFinalReview ? note.term.months : note.term.months - period
    const months = (n: number) => `${n} ${n === 1 ? 'month' : 'months'}`
    if (!Number.isInteger(firstReviewMonth) || firstReviewMonth < period || firstReviewMonth % period !== 0) issues.push({ field: 'firstReviewMonth', message: `The first review must be a whole number of review periods in: a multiple of ${months(period)}.` })
    else if (firstReviewMonth > latest) issues.push({ field: 'firstReviewMonth', message: `The first review must leave a review that can ${redemption.kind === 'holder-put' ? 'put' : 'call'}: from month ${period} to month ${latest}.` })
  }
  const count = callReviewCount(note)
  if (redemption.kind === 'autocall') {
    if (redemption.triggerStep !== undefined && !Number.isFinite(redemption.triggerStep)) issues.push({ field: 'triggerStep', message: 'Trigger step must be a number.' })
    else if (triggerAllowed(redemption.trigger) && count !== undefined && !triggersAllowed(redemption, count)) issues.push({ field: 'triggerStep', message: 'The trigger must stay above 0% and at most 200% of the initial level on every review that can call, after its step.' })
  }
  if (redemption.kind !== 'holder-put' && (!Number.isFinite(redemption.callAmount) || redemption.callAmount < 0)) issues.push({ field: 'callAmount', message: 'Call amount must be zero or greater.' })
  const { payoff } = note
  // Lookback is allowed with an autocall on the assumption that the lookback period ends before the first review, so the trigger is a
  // share of a level already known when it is first tested. Lookback dates are counted, not dated, so this is not checked.
  if (redemption.kind === 'autocall') {
    if (otherDailyBarrier(note)) issues.push({ field: 'schedule', message: 'An autocall can be combined with a downside barrier observed on every close, but not with another barrier observed that way: no public note was found with one.' })
  } else if (otherDailyBarrier(note) || downsideOf(note)?.barrier?.observation === 'daily-close') {
    issues.push({ field: 'schedule', message: redemption.kind === 'issuer-call' ? 'An issuer call cannot be combined with a barrier observed on every close: no public note was found with both.' : 'A holder put cannot be combined with a barrier observed on every close: it needs a plain tracker.' })
  }
  return issues
}

// Stated months are the call's reviews before the final review, so they are whole months from 1, rising, each once, and before the end
// of the term, which is the final review whether or not it is a call. An autocall takes them (docs/autocall-observation-schedule.md), and
// an issuer call, whose final review is never a call (docs/issuer-call-stated-months.md). A holder put does not.
function explicitScheduleIssues(term: Term, redemption: ReviewedMechanism): ProductIssue[] {
  const schedule = redemption.schedule as ExplicitSchedule & { frequency?: unknown }
  const issue = (message: string): ProductIssue[] => [{ field: 'schedule', message }]
  if (redemption.kind === 'holder-put') return issue('Only an autocall or an issuer call can be reviewed on stated months.')
  if ('frequency' in schedule) return issue('A schedule has a frequency or stated months, not both.')
  if (redemption.firstReviewMonth !== undefined) return [{ field: 'firstReviewMonth', message: 'A schedule of stated months has no first review month: its first month is the first review.' }]
  const { months } = schedule
  if (!Array.isArray(months) || !months.length) return issue('Stated months need at least one month that can call: choose bullet redemption for none.')
  if (months.some((month) => !Number.isInteger(month) || month < 1)) return issue('Each stated month must be a whole number from 1.')
  if (months.some((month, index) => index > 0 && month === months[index - 1])) return issue('Each stated month can appear only once.')
  if (months.some((month, index) => index > 0 && month < months[index - 1])) return issue('Stated months must rise.')
  if (months.at(-1)! >= term.months) return issue(`Stated months come before the end of the term, from month 1 to month ${term.months - 1}. Month ${term.months} is ${redemption.kind === 'autocall' ? 'the final review: make it a call with the final review' : 'the end of the term, which is not a call'}.`)
  return []
}

// A holder put pays the maturity formula read at the level on the put date. That is the product's current value under its terms only
// for a tracker, whose formula is a straight line in the underlier one for one both ways; a formula that bends, at a barrier, a buffer,
// a cap or a floor, read early is not what the product is worth on that date (docs/holder-put.md). The same reasoning rules out a
// worst-of, best-of or rank-weighted basket, whose return bends, an averaged final level, which reads dates after the put, and delivery, which is
// defined at the final date. A weighted basket's level is a straight line in its assets, so it is allowed.
function holderPutIssues(note: Product): ProductIssue[] {
  const issues: ProductIssue[] = []
  const { payoff, underlier } = note
  const downside = downsideOf(note)
  const upside = upsideOf(note)
  const tracker = downside !== undefined && upside !== undefined && downside.rate === 1 && upside.rate === 1
    && downside.buffer === undefined && downside.barrier === undefined && downside.absoluteReturn === undefined
    && upside.barrier === undefined && upside.cap === undefined && (upside.measuredFrom ?? 'initial-level') === 'initial-level'
    && payoff.principalProtection === undefined && payoff.digitalReturn === undefined && payoff.barrierAbsoluteReturn === undefined && payoff.minimumReturn === undefined
  if (!tracker) issues.push({ field: 'mechanisms', message: 'A holder put needs a tracker: upside and downside participation at 100% each and no other payoff feature, so that its payment, the maturity formula read early, is what the product is worth under its terms.' })
  if (underlier?.kind === 'basket' && underlier.determination.basketReturn.kind !== 'weighted') issues.push({ field: 'mechanisms', message: 'A holder put cannot be combined with a worst-of, best-of or rank-weighted basket, whose return bends.' })
  if (underlier !== undefined && underlier.kind !== 'rate' && underlier.determination.final.kind === 'averaging') issues.push({ field: 'mechanisms', message: 'A holder put cannot be combined with an averaged final level, which reads dates after the put.' })
  if (note.settlement === 'delivery') issues.push({ field: 'mechanisms', message: 'A holder put pays in cash: delivery is defined at the final date.' })
  return issues
}

// Amortization repays the whole principal through the term, with the fixed coupon as the interest on what is outstanding. The rules
// are in docs/amortization.md: no source read combines it with a call, a contingent coupon or a payoff at maturity.
function amortizationIssues(note: Product, amortization: Amortization): ProductIssue[] {
  const issues: ProductIssue[] = []
  const { schedule } = amortization
  const periods = schedule === undefined ? undefined : reviewCount({ term: note.term, schedule })
  if (schedule === undefined) issues.push({ field: 'schedule', message: 'Amortization needs a review schedule.' })
  else if (periods === undefined) issues.push({ field: 'schedule', message: 'The term must hold a whole number of review periods.' })
  else if (periods < 2) issues.push({ field: 'schedule', message: 'Amortization needs at least two reviews, so that principal is repaid in more than one instalment.' })
  if (amortization.method !== 'level-payment') issues.push({ field: 'mechanisms', message: 'Amortization is by level payment.' })
  if (mechanismsOf(note.redemption).length > 1) issues.push({ field: 'mechanisms', message: 'Amortization cannot be combined with an autocall, an issuer call or a holder put in this reference.' })
  const { coupon } = note
  if (coupon === undefined || coupon.barrier !== undefined || coupon.accrual !== undefined || fixedRateOf(coupon) === undefined) issues.push({ field: 'coupon', message: 'Amortization needs a non-contingent coupon at a fixed rate: each instalment pays the coupon on the outstanding principal and repays principal with the rest, as one level amount.' })
  else if (schedule !== undefined && coupon.schedule?.frequency !== schedule.frequency) issues.push({ field: 'couponSchedule', message: 'Amortization pays its instalments on the coupon reviews, so the coupon needs the same schedule.' })
  const { payoff } = note
  if (payoff.participations.length || payoff.principalProtection !== undefined || payoff.digitalReturn !== undefined || payoff.barrierAbsoluteReturn !== undefined || payoff.minimumReturn !== undefined || payoff.tieredRange !== undefined) {
    issues.push({ field: 'mechanisms', message: 'Amortization repays the whole principal by the end of the term, so it cannot be combined with a payoff feature: nothing is left at maturity for one to apply to.' })
  }
  if (note.wrapper === 'deposit') issues.push({ field: 'mechanisms', message: 'Amortization is available on notes only: a deposit is repaid in full at the end of its term.' })
  const factor = note.redemption.adjustmentFactor
  if (factor !== undefined && factor !== 1) issues.push({ field: 'adjustmentFactor', message: 'An adjustment factor other than 100% cannot be combined with amortization: no payment reads the final level.' })
  return issues
}

// Whether a barrier other than the downside one is observed daily: an upside or digital barrier, or one of barrier absolute return.
const otherDailyBarrier = (note: Product): boolean =>
  [upsideOf(note)?.barrier, note.payoff.barrierAbsoluteReturn?.lowerBarrier, note.payoff.barrierAbsoluteReturn?.upperBarrier, note.payoff.digitalReturn?.barrier]
    .some((barrier) => barrier?.observation === 'daily-close')

// A coupon is paid on the reviews of its own schedule, with any redemption. A contingent coupon reads the underlier on them. Those levels
// are closes, so beside a downside barrier observed daily the lowest close is held within them (redemptionOutcome). No public note read
// has a contingent coupon beside another daily barrier. A fixed coupon reads no level, so it is combined with any.
function couponIssues(note: Product): ProductIssue[] {
  const { coupon } = note
  if (coupon === undefined) return []
  const issues: ProductIssue[] = []
  if (coupon.schedule === undefined) issues.push({ field: 'couponSchedule', message: 'A coupon needs a review schedule.' })
  else if (reviewCount({ term: note.term, schedule: coupon.schedule }) === undefined) issues.push({ field: 'couponSchedule', message: 'The term must hold a whole number of coupon periods.' })
  const floating = floatingRateOf(coupon)
  if (floating === undefined) {
    if (typeof coupon.rate !== 'number' || !Number.isFinite(coupon.rate) || coupon.rate <= 0) issues.push({ field: 'coupon', message: 'Coupon rate must be greater than zero.' })
  } else {
    issues.push(...floatingRateIssues(floating))
    // Memory pays a missed coupon with a later one, and no source says at which period's rate a missed floating coupon is paid
    // (docs/floating-coupon.md).
    if (coupon.memory) issues.push({ field: 'coupon', message: 'Memory is available only at a fixed rate in this reference: what a missed floating coupon pays later is not defined.' })
  }
  if (coupon.initialFixedPeriod !== undefined) issues.push(...initialFixedPeriodIssues(note, coupon, coupon.initialFixedPeriod))
  if (coupon.accrual !== undefined) issues.push(...rangeAccrualIssues(coupon, coupon.accrual))
  if (coupon.barrier === undefined) {
    // A fixed coupon is paid on every review, so none is missed and there is nothing to remember.
    if (coupon.memory) issues.push({ field: 'coupon', message: 'Memory needs a coupon barrier: a fixed coupon is paid on every review, so none is missed.' })
    return issues
  }
  if (!Number.isFinite(coupon.barrier) || coupon.barrier <= 0 || coupon.barrier > 2) issues.push({ field: 'coupon', message: 'Coupon barrier must be greater than 0% and at most 200% of the initial level.' })
  const { payoff } = note
  // Lookback is allowed on the assumption that the lookback period ends before the first coupon review, as for an autocall.
  if (otherDailyBarrier(note)) issues.push({ field: 'couponSchedule', message: 'A contingent coupon can be combined with a downside barrier observed on every close, but not with another barrier observed that way: no public note was found with one.' })
  return issues
}

// The terms of an initial fixed period. It ends before the last review, so the last coupon always floats, which every reader of the
// payment at the end of the term relies on. No note read has one on a contingent coupon (docs/floating-coupon.md).
function initialFixedPeriodIssues(note: Product, coupon: Coupon, { rate, months }: InitialFixedPeriod): ProductIssue[] {
  const issues: ProductIssue[] = []
  const issue = (message: string) => issues.push({ field: 'coupon', message })
  if (!Number.isFinite(rate) || rate <= 0) issue('The rate of an initial fixed period must be greater than zero.')
  if (!Number.isInteger(months) || months < 1) issue('An initial fixed period must be a whole number of months, at least one.')
  // Checked only against a valid schedule, so that a term that does not hold whole coupon periods is reported once.
  else if (coupon.schedule !== undefined && reviewCount({ term: note.term, schedule: coupon.schedule }) !== undefined) {
    if (months % monthsPerReview[coupon.schedule.frequency] !== 0) issue('An initial fixed period must be a whole number of coupon periods.')
    else if (months >= note.term.months) issue('An initial fixed period must be shorter than the term, so that the coupon floats after it.')
  }
  if (floatingRateOf(coupon) === undefined) issue('An initial fixed period needs a floating rate after it.')
  if (coupon.barrier !== undefined) issue('An initial fixed period is available only on a non-contingent coupon in this reference.')
  return issues
}

// The terms of a range accrual. It is the third way a coupon is paid, so it takes no barrier; and like a floating rate it could combine
// with one, but no note read has a floating range accrual (docs/range-accrual.md).
function rangeAccrualIssues(coupon: Coupon, accrual: RangeAccrual): ProductIssue[] {
  const issues: ProductIssue[] = []
  if (typeof accrual.reference !== 'string' || !accrual.reference.trim()) issues.push({ field: 'coupon', message: 'A range accrual needs the name of its reference.' })
  if (!Number.isFinite(accrual.upperBound) || accrual.upperBound < referenceRateLimits.min || accrual.upperBound > referenceRateLimits.max) issues.push({ field: 'coupon', message: 'The upper bound of a range accrual must be between −5% and 20% a year.' })
  if (accrual.lowerBound !== undefined) {
    if (!Number.isFinite(accrual.lowerBound) || accrual.lowerBound < referenceRateLimits.min || accrual.lowerBound > referenceRateLimits.max) issues.push({ field: 'coupon', message: 'The lower bound of a range accrual must be between −5% and 20% a year.' })
    // A range of one level is coherent but no note read has one; equal bounds are most likely a slip.
    else if (Number.isFinite(accrual.upperBound) && accrual.lowerBound >= accrual.upperBound) issues.push({ field: 'coupon', message: 'The lower bound of a range accrual must be below its upper bound.' })
  }
  if (coupon.barrier !== undefined) issues.push({ field: 'coupon', message: 'A range accrual coupon has no barrier: it is paid in proportion to the days in range, not on a review that meets a level.' })
  if (floatingRateOf(coupon) !== undefined) issues.push({ field: 'coupon', message: 'A range accrual is available only at a fixed rate in this reference.' })
  return issues
}

// Limits of this reference on a tier's bounds, as fractions of the initial level: above 0 and at most 2, as on a barrier's level.
export const tierBoundLimits = { min: 0, max: 2 }

// The terms of a tiered range return, which is a payoff of its own. Its nesting and order are rules of the product, as all three
// sources show them; the rest follows from principal being repaid in full at maturity (docs/wedding-cake.md).
function tieredRangeIssues(note: Product, tiered: TieredRange): ProductIssue[] {
  const issues: ProductIssue[] = []
  const issue = (message: string) => issues.push({ field: 'tieredRange', message })
  const { tiers } = tiered
  if (!Array.isArray(tiers) || !tiers.length) issue('A tiered range return needs at least one range.')
  else {
    // On a rate the bounds are rates a year, with the limits this reference sets on a reference rate; otherwise fractions of the initial level.
    const rate = note.underlier?.kind === 'rate'
    const inLimits = (bound: number) => Number.isFinite(bound) && (rate ? bound >= referenceRateLimits.min && bound <= referenceRateLimits.max : bound > tierBoundLimits.min && bound <= tierBoundLimits.max)
    const limits = rate ? 'between −5% and 20% a year' : 'greater than 0% and at most 200% of the initial level'
    tiers.forEach(({ lowerBound, upperBound, amount }, index) => {
      const n = index + 1
      if (!inLimits(lowerBound) || !inLimits(upperBound)) issue(`Range ${n}: each bound must be ${limits}.`)
      else if (lowerBound >= upperBound) issue(`Range ${n}: the lower bound must be below the upper bound.`)
      if (!Number.isFinite(amount) || amount <= 0) issue(`Range ${n}: the return must be greater than zero.`)
    })
    // Checked once each range is valid, so a slip in one range is reported once.
    if (!issues.length) {
      tiers.slice(1).forEach((tier, index) => {
        const inner = tiers[index]
        const n = index + 2
        if (tier.lowerBound > inner.lowerBound || tier.upperBound < inner.upperBound || (tier.lowerBound === inner.lowerBound && tier.upperBound === inner.upperBound)) issue(`Range ${n} must contain range ${n - 1} and be wider: each range is inside the next.`)
        else if (tier.amount >= inner.amount) issue(`Range ${n} must pay less than range ${n - 1}: the narrower range pays more.`)
      })
    }
  }
  const { payoff } = note
  if (payoff.participations.length || payoff.digitalReturn !== undefined || payoff.barrierAbsoluteReturn !== undefined || payoff.minimumReturn !== undefined || payoff.principalProtection !== undefined) {
    issue('A tiered range return is a payoff of its own: it cannot be combined with participation, principal protection, a digital return, absolute return in both directions or a minimum return.')
  }
  if (note.wrapper === 'deposit') issue('A tiered range return is available on notes only.')
  // A coupon and a call are allowed beside it: issuer programmes pair a wedding cake redemption with any coupon and early redemption
  // terms, and a called note pays its call amount and never reaches the ranges. On a rate, an autocall's trigger and a coupon's barrier
  // would be shares of an initial level the rate does not have (docs/wedding-cake.md).
  if (note.underlier?.kind === 'rate') {
    if (autocallOf(note.redemption) !== undefined) issue('An autocall cannot be combined with a rate underlier: its trigger is a share of an initial level, and a rate has none.')
    if (note.coupon?.barrier !== undefined) issue('A contingent coupon cannot be combined with a rate underlier: its barrier is a share of an initial level, and a rate has none.')
  }
  if (note.settlement === 'delivery') issue('A tiered range return pays in cash: principal is repaid in full.')
  return issues
}

// The narrowest range that contains a level, as its index among the tiers, or −1 when no range does. The tiers are narrowest first, so it
// is the first that contains it, a bound included. The level is rounded to nine decimals, as barrierLevelAt is, so that 122.4 ÷ 102,
// 1.2000000000000002 in floating point, is on a bound of 120%. It reads a level and the tiers only, whatever the underlier.
export function tierAt(tiers: RangeTier[], level: number): number {
  const rounded = Math.round(level * 1e9) / 1e9
  return tiers.findIndex(({ lowerBound, upperBound }) => rounded >= lowerBound && rounded <= upperBound)
}

// The terms of a floating rate. The limits are this reference's; a floor of zero or above keeps every coupon at zero or more.
function floatingRateIssues(rate: FloatingRate): ProductIssue[] {
  const issues: ProductIssue[] = []
  if (typeof rate.reference !== 'string' || !rate.reference.trim()) issues.push({ field: 'coupon', message: 'A floating rate needs the name of its reference rate.' })
  if (!Number.isFinite(rate.spread) || rate.spread < -0.1 || rate.spread > 0.1) issues.push({ field: 'coupon', message: 'Spread must be between −10% and 10% a year.' })
  if (!Number.isFinite(rate.floor) || rate.floor < 0 || rate.floor > 0.2) issues.push({ field: 'coupon', message: 'Floor must be between 0% and 20% a year.' })
  if (rate.cap !== undefined) {
    if (!Number.isFinite(rate.cap) || rate.cap < 0 || rate.cap > 0.2) issues.push({ field: 'coupon', message: 'Cap must be between 0% and 20% a year.' })
    else if (Number.isFinite(rate.floor) && rate.cap < rate.floor) issues.push({ field: 'coupon', message: 'Cap must be at or above the floor.' })
  }
  return issues
}

// Rate × (1 − buffer) does not always reach exactly 1 in floating point: 1 ÷ 0.9 × 0.9 is one such case.
const deliveryTolerance = 1e-9

// A delivery is shares at the final level plus fixed cash, so it needs one asset to deliver, whose close is what the payment reads. The
// full reasons are in docs/settlement.md.
function settlementIssues(note: Product): ProductIssue[] {
  if (note.settlement !== 'delivery') return []
  const issues: ProductIssue[] = []
  const downside = downsideOf(note)
  if (downside === undefined) issues.push({ field: 'settlement', message: 'Delivery needs downside participation: without it no fall is borne, so nothing would be delivered.' })
  // Any asset of a worst-of basket can end up the worst, so each must be deliverable.
  const { underlier } = note
  if (underlier !== undefined && (underlier.kind === 'rate' || underlier.components.some(({ asset }) => !deliverable(asset.kind)))) issues.push({ field: 'settlement', message: 'Delivery needs stocks or fund shares: an index cannot be delivered.' })
  if (underlier?.kind === 'basket' && underlier.determination.basketReturn.kind !== 'worst-of') issues.push({ field: 'settlement', message: 'Delivery needs one stock or a worst-of basket, so that one asset is delivered.' })
  if (underlier !== undefined && underlier.kind !== 'rate' && underlier.determination.final.kind === 'averaging') issues.push({ field: 'settlement', message: 'Delivery cannot read an averaged final level: shares are worth their close, not an average.' })
  // A floor is not a share count and fixed cash, and no public note read has both.
  if ((note.payoff.principalProtection ?? 0) > 0) issues.push({ field: 'settlement', message: 'Delivery cannot be combined with principal protection.' })
  if (downside !== undefined && downside.rate * (1 - (downside.buffer ?? 0)) > 1 + deliveryTolerance) issues.push({ field: 'settlement', message: 'Delivery needs downside rate × (1 − buffer) to be at most 100%: above it the holder would owe the issuer cash.' })
  return issues
}

// The factor reads through the return only. A feature that tests the final level against a level of its own would need the factor to apply
// to that test or not, which no note read settles, and shares are worth their close, so delivery would need a share count the factor scales.
function adjustmentFactorIssues(note: Product): ProductIssue[] {
  const factor = note.redemption.adjustmentFactor
  if (factor === undefined) return []
  if (!Number.isFinite(factor) || factor <= 0) return [{ field: 'adjustmentFactor', message: 'Adjustment factor must be greater than zero.' }]
  if (factor === 1) return []
  const issues: ProductIssue[] = []
  const downside = downsideOf(note)
  const { digitalReturn, barrierAbsoluteReturn, tieredRange } = note.payoff
  if (downside?.buffer !== undefined || downside?.barrier !== undefined || upsideOf(note)?.barrier !== undefined || digitalReturn !== undefined || barrierAbsoluteReturn !== undefined) {
    issues.push({ field: 'adjustmentFactor', message: 'An adjustment factor other than 100% cannot be combined with a buffer, a barrier or a digital return: each tests the final level, and whether it reads the level before or after the factor is not settled.' })
  }
  if (tieredRange !== undefined) issues.push({ field: 'adjustmentFactor', message: 'An adjustment factor other than 100% cannot be combined with a tiered range return: its ranges test the final level, and whether they read it before or after the factor is not settled.' })
  if (note.settlement === 'delivery') issues.push({ field: 'adjustmentFactor', message: 'An adjustment factor other than 100% cannot be combined with delivery.' })
  return issues
}

// The coupon's rate when it is fixed, or its floating rate's terms when it floats. Undefined for the other kind.
export const fixedRateOf = (coupon: Coupon): number | undefined => (typeof coupon.rate === 'number' ? coupon.rate : undefined)
export const floatingRateOf = (coupon: Coupon): FloatingRate | undefined => (typeof coupon.rate === 'number' ? undefined : coupon.rate)

// The coupon rate a year on a review. A fixed rate is the same on every review. A floating rate is the review's reference rate plus the
// spread, at least the floor and, with a cap, at most the cap; it needs that reference rate.
export function couponRateOn(rate: CouponRate, referenceRate?: number): number {
  if (typeof rate === 'number') return rate
  if (referenceRate === undefined || !Number.isFinite(referenceRate)) throw new Error('A floating rate needs the reference rate for the review.')
  const floored = Math.max(rate.floor, referenceRate + rate.spread)
  return rate.cap === undefined ? floored : Math.min(rate.cap, floored)
}

// The share of a period's days that a range accrual pays for: the scenario's share for a range accrual, which it needs, from 0 to 1, and
// 1 for any other coupon, which pays in full. A share outside 0 to 1 is not a share of days, so it is refused here, where every payment
// reads it, as well as by redemptionOutcome.
export function accrualShareOn(coupon: Coupon, accrualShare?: number): number {
  if (coupon.accrual === undefined) return 1
  if (accrualShare === undefined || !Number.isFinite(accrualShare)) throw new Error('A range accrual needs the share of days in range for the review.')
  if (accrualShare < 0 || accrualShare > 1) throw new Error('Each share of days in range must be between 0% and 100%.')
  return accrualShare
}

// Whether a review of the coupon, by its month, is in the initial fixed period: in or before its last month.
export const inInitialFixedPeriod = (coupon: Coupon, month: number): boolean =>
  coupon.initialFixedPeriod !== undefined && month <= coupon.initialFixedPeriod.months

// The coupon a review pays at a rate a year, when it meets the barrier or for a non-contingent coupon always, as an amount: principal ×
// the rate × the months between coupon reviews ÷ 12, and for a range accrual × the share of the period's days in range.
export const couponAtRate = (note: Product, rate: number, accrualShare?: number): number =>
  note.coupon?.schedule === undefined ? 0 : (note.principalAmount * rate * accrualShareOn(note.coupon, accrualShare) * monthsPerReview[note.coupon.schedule.frequency]) / 12

// The coupon of a review after any initial fixed period, such as the last. A floating rate needs the review's reference rate, and a
// range accrual the review's share.
export const couponPerReview = (note: Product, referenceRate?: number, accrualShare?: number): number =>
  note.coupon === undefined ? 0 : couponAtRate(note, couponRateOn(note.coupon.rate, referenceRate), accrualShare)

// Scenario limits of this reference on a reference rate: −5% to 20% a year.
export const referenceRateLimits = { min: -0.05, max: 0.2 }

// A rank-weighted basket is read once, on the final date, as every public note read does. An autocall or a contingent coupon would rank
// the assets again on each review (docs/rank-weighted.md).
function rankWeightedIssues(note: Product): ProductIssue[] {
  if (note.underlier?.kind !== 'basket' || note.underlier.determination.basketReturn.kind !== 'rank-weighted') return []
  const issues: ProductIssue[] = []
  if (autocallOf(note.redemption) !== undefined) issues.push({ field: 'basketReturn', message: 'A rank-weighted basket is read on the final date only: it cannot be combined with an autocall.' })
  if (note.coupon?.barrier !== undefined) issues.push({ field: 'coupon', message: 'A rank-weighted basket is read on the final date only: it cannot be combined with a contingent coupon.' })
  return issues
}

export function productIssues(note: Product): ProductIssue[] {
  // Without an underlier, that it is missing is one issue: the rules below about its kind say nothing.
  const issues: ProductIssue[] = note.underlier === undefined ? missingUnderlierIssues(note) : underlierIssues(note.underlier)
  if (!Number.isFinite(note.principalAmount) || note.principalAmount <= 0) issues.push({ field: 'principalAmount', message: 'Principal must be greater than zero.' })
  const { months } = note.term
  if (!Number.isInteger(months) || months < termRange.min || months > termRange.max) issues.push({ field: 'term', message: `Term must be a whole number of months from ${termRange.min} to ${termRange.max}.` })
  const buffer = downsideOf(note)?.buffer
  if (buffer !== undefined && (!Number.isFinite(buffer) || buffer <= 0 || buffer > 1)) issues.push({ field: 'buffer', message: 'Buffer must be greater than 0% and at most 100%.' })
  const barrier = downsideOf(note)?.barrier
  // A barrier at 100% would switch downside participation on for any fall, which is downside participation without one.
  if (barrier !== undefined && (!Number.isFinite(barrier.level) || barrier.level <= 0 || barrier.level >= 1)) issues.push({ field: 'barrier', message: 'Downside barrier must be greater than 0% and less than 100% of the initial level.' })
  // No public note combining the two was verified, so they are not combined.
  if (barrier !== undefined && buffer !== undefined) issues.push({ field: 'barrier', message: 'A downside barrier and a buffer cannot both apply to downside participation.' })
  if (barrier?.observation === 'daily-close') {
    if (note.underlier !== undefined && !lowestCloseAllowedOn(note.underlier)) issues.push({ field: 'barrier', message: 'A downside barrier cannot be observed daily with lookback, or with a best-of or rank-weighted basket.' })
    if (downsideOf(note)?.absoluteReturn !== undefined) issues.push({ field: 'barrier', message: 'Absolute return reads a downside barrier on the final date only.' })
  }
  const absoluteReturn = downsideOf(note)?.absoluteReturn
  if (absoluteReturn !== undefined) {
    if (!Number.isFinite(absoluteReturn.rate) || absoluteReturn.rate <= 0) issues.push({ field: 'absoluteReturn', message: 'Absolute return must be greater than zero.' })
    // Without a buffer or a barrier, downside participation reaches every fall, so no fall is left to pay as a gain.
    if (buffer === undefined && barrier === undefined) issues.push({ field: 'absoluteReturn', message: 'Absolute return needs a buffer or a downside barrier.' })
  }
  for (const participation of note.payoff.participations) {
    if (!Number.isFinite(participation.rate) || participation.rate <= 0) issues.push({ field: 'participations', message: `${participation.direction === 'upside' ? 'Upside' : 'Downside'} participation must be greater than zero.` })
  }
  if (new Set(note.payoff.participations.map(({ direction }) => direction)).size !== note.payoff.participations.length) issues.push({ field: 'participations', message: 'Each participation direction can be selected only once.' })
  const protection = note.payoff.principalProtection
  if (protection !== undefined && (!Number.isFinite(protection) || protection < 0 || protection > 1)) issues.push({ field: 'principalProtection', message: 'Principal protection must be between 0% and 100%.' })
  const cap = upsideOf(note)?.cap
  if (cap !== undefined && (!Number.isFinite(cap) || cap <= 0)) issues.push({ field: 'cap', message: 'Cap must be greater than zero.' })
  const upsideBarrier = upsideOf(note)?.barrier
  if (upsideBarrier !== undefined) {
    // 200% is the edge of the chart's horizontal axis, a rise of 100%.
    if (!Number.isFinite(upsideBarrier.level) || upsideBarrier.level <= 1 || upsideBarrier.level > 2) issues.push({ field: 'upsideBarrier', message: 'Upside barrier must be greater than 100% and at most 200% of the initial level.' })
    if (upsideBarrier.rebate !== undefined && (!Number.isFinite(upsideBarrier.rebate) || upsideBarrier.rebate <= 0)) issues.push({ field: 'upsideBarrier', message: 'Rebate must be greater than zero.' })
    // No public note combining the two was verified, so they are not combined.
    if (cap !== undefined) issues.push({ field: 'upsideBarrier', message: 'An upside barrier and a cap cannot both apply to upside participation.' })
    if (upsideBarrier.observation === 'daily-close') {
      if (note.underlier !== undefined && !dailyCloseAllowedOn(note.underlier)) issues.push({ field: 'upsideBarrier', message: 'An upside barrier cannot be observed daily with lookback or a basket.' })
      // With downside participation too, an early breach ends only the upside term; the downside term still reads the final return.
      // No public note was found with this combination. It is allowed as a combination of parts that are each defined (docs/daily-observation.md).
    }
  }
  const bothWays = note.payoff.barrierAbsoluteReturn
  if (bothWays !== undefined) {
    if (!Number.isFinite(bothWays.rate) || bothWays.rate <= 0) issues.push({ field: 'barrierAbsoluteReturn', message: 'Absolute return must be greater than zero.' })
    const { lowerBarrier, upperBarrier, conditionalReturn } = bothWays
    if (!Number.isFinite(lowerBarrier.level) || lowerBarrier.level <= 0 || lowerBarrier.level >= 1) issues.push({ field: 'lowerBarrier', message: 'Lower barrier must be greater than 0% and less than 100% of the initial level.' })
    // 200% is the edge of the chart's horizontal axis, a rise of 100%.
    if (!Number.isFinite(upperBarrier.level) || upperBarrier.level <= 1 || upperBarrier.level > 2) issues.push({ field: 'upperBarrier', message: 'Upper barrier must be greater than 100% and at most 200% of the initial level.' })
    if (conditionalReturn !== undefined && (!Number.isFinite(conditionalReturn) || conditionalReturn < 0)) issues.push({ field: 'conditionalReturn', message: 'Conditional return must be zero or greater.' })
    // The two barriers replace the participations, and the buffer, cap and absolute return on a fall belong to them.
    if (note.payoff.participations.length > 0) issues.push({ field: 'barrierAbsoluteReturn', message: 'Absolute return in both directions cannot be combined with participation, a buffer, a cap or an absolute return on a fall.' })
    if (note.payoff.minimumReturn !== undefined) issues.push({ field: 'barrierAbsoluteReturn', message: 'Absolute return in both directions cannot be combined with a minimum return.' })
    // No public note was verified with lookback, a basket or averaging, and the average of several levels is not a close.
    const { underlier } = note
    if (underlier !== undefined && (underlier.kind !== 'single' || underlier.determination.initial.kind === 'lookback' || underlier.determination.final.kind === 'averaging')) {
      issues.push({ field: 'barrierAbsoluteReturn', message: 'Absolute return in both directions needs a single underlier with a fixed initial level and a final level on the final date.' })
    }
  }
  const digital = note.payoff.digitalReturn
  if (upsideOf(note)?.measuredFrom === 'digital-return' && digital === undefined) issues.push({ field: 'participations', message: 'Upside participation measured from the digital return needs a digital return.' })
  if (digital !== undefined) {
    const { amount, barrier: digitalBarrier } = digital
    if (!Number.isFinite(amount) || amount <= 0) issues.push({ field: 'digitalReturn', message: 'Digital return must be greater than zero.' })
    // A digital return at or above the cap would fix the payment whatever the underlier does, so upside participation could never pay more.
    else if (cap !== undefined && Number.isFinite(cap) && amount >= cap) issues.push({ field: 'digitalReturn', message: 'Digital return must be less than the cap.' })
    // A barrier at 100% is at the initial level, where public jump notes put theirs. Above it no public note was verified.
    if (!Number.isFinite(digitalBarrier.level) || digitalBarrier.level <= 0 || digitalBarrier.level > 1) issues.push({ field: 'digitalReturn', message: 'Digital barrier must be greater than 0% and at most 100% of the initial level.' })
    // No public note was verified with a digital return on a deposit, beside an upside barrier, or beside the two barriers of barrier absolute return.
    if (note.wrapper === 'deposit') issues.push({ field: 'digitalReturn', message: 'A digital return is available on notes only.' })
    if (upsideBarrier !== undefined) issues.push({ field: 'digitalReturn', message: 'A digital return cannot be combined with an upside barrier.' })
    if (bothWays !== undefined) issues.push({ field: 'digitalReturn', message: 'A digital return cannot be combined with absolute return in both directions.' })
    if (note.payoff.minimumReturn !== undefined) issues.push({ field: 'digitalReturn', message: 'A digital return cannot be combined with a minimum return.' })
    if (digitalBarrier.observation === 'daily-close') {
      if (note.underlier !== undefined && !lowestCloseAllowedOn(note.underlier)) issues.push({ field: 'digitalReturn', message: 'A digital barrier cannot be observed daily with lookback, or with a best-of or rank-weighted basket.' })
      // Measured from the digital return, a rise past 100% plus it pays the digital return without testing the barrier, which a final-date
      // barrier at most 100% always meets there. A daily barrier can be breached before such a rise, and no source says what is paid then.
      if (upsideOf(note)?.measuredFrom === 'digital-return') issues.push({ field: 'participations', message: 'Upside participation measured from the digital return needs a digital barrier observed on the final date.' })
    }
  }
  if (note.payoff.tieredRange !== undefined) issues.push(...tieredRangeIssues(note, note.payoff.tieredRange))
  // A rate is read as a level, not as a return from an initial level, and only a tiered range return reads a level (docs/wedding-cake.md).
  else if (note.underlier?.kind === 'rate') issues.push({ field: 'tieredRange', message: 'A rate underlier needs a tiered range return: the rate is read as a level, and every other payoff feature reads a return from an initial level.' })
  issues.push(...redemptionIssues(note), ...couponIssues(note), ...settlementIssues(note), ...adjustmentFactorIssues(note), ...cliquetIssues(note), ...fixedPaymentIssues(note), ...rankWeightedIssues(note))
  // A deposit is repaid in full, so nothing may take the payment below principal, and principal needs no protection term.
  if (note.wrapper === 'deposit' && downsideOf(note)) issues.push({ field: 'participations', message: 'A deposit repays principal in full, so it cannot have downside participation.' })
  if (note.wrapper === 'deposit' && protection !== undefined) issues.push({ field: 'principalProtection', message: 'A deposit repays principal in full, so it has no principal protection term.' })
  const minimum = note.payoff.minimumReturn
  if (minimum !== undefined) {
    if (!Number.isFinite(minimum) || minimum <= 0) issues.push({ field: 'minimumReturn', message: 'Minimum return must be greater than zero.' })
    // A minimum at or above the cap would fix the payment whatever the underlier does.
    else if (cap !== undefined && Number.isFinite(cap) && minimum >= cap) issues.push({ field: 'minimumReturn', message: 'Minimum return must be less than the cap.' })
    if (note.wrapper !== 'deposit') issues.push({ field: 'minimumReturn', message: 'A minimum return is available on deposits only.' })
  }
  return issues
}

export function validateProduct(note: Product): string[] {
  return productIssues(note).map(({ message }) => message)
}

// The number of observed levels the final end of the determination reads.
export const observationCountOf = (determination: LevelDetermination) => determination.kind === 'averaging' ? determination.observationCount : 1

// The number of observed levels the initial end of the determination reads: none when the level is given, and with
// lookback the level on the pricing date and one on each date after it.
export const initialObservationCountOf = (determination: InitialDetermination) => determination.kind === 'lookback' ? determination.observationCount + 1 : 0

// The initial level the payoff reads, from the levels observed from pricing, in date order, the pricing date first.
// Given reads the stated level. Lookback reads the lowest observed level, so it is never above the pricing-date level.
export function initialLevelFrom(determination: InitialDetermination, observedLevels: number[]): number {
  const count = initialObservationCountOf(determination)
  if (observedLevels.length !== count) throw new Error(`Expected ${count} observed levels for the initial level.`)
  // The return is measured from this level, so a level of zero would leave it undefined.
  if (observedLevels.some((level) => !Number.isFinite(level) || level <= 0)) throw new Error('Observed levels for the initial level must be greater than zero.')
  return determination.kind === 'given' ? determination.level : Math.min(...observedLevels)
}

// The final level the payoff reads, from the levels observed on the determination dates, in date order.
// Final-date reads the one level; averaging reads the arithmetic average of all of them.
export function finalLevelFrom(determination: LevelDetermination, observedLevels: number[]): number {
  if (observedLevels.length !== observationCountOf(determination)) throw new Error(`Expected ${observationCountOf(determination)} observed levels.`)
  if (observedLevels.some((level) => !Number.isFinite(level) || level < 0)) throw new Error('Observed levels must be zero or greater.')
  return observedLevels.reduce((sum, level) => sum + level, 0) / observedLevels.length
}

export interface CliquetPeriod {
  // The level the period's return is measured from, and the level at its end.
  start: number
  end: number
  periodReturn: number
  // The return after the periodic cap, which is what the sum counts.
  countedReturn: number
}

export interface CliquetBreakdown {
  periods: CliquetPeriod[]
  // The sum of the counted returns. It can be below −100%, since each period's fall counts in full.
  cliquetReturn: number
  // The initial level, and the level the payoff reads as final: initial × (1 + cliquet return). No date has that level, and it is
  // negative for a sum below −100%. It is not floored here: the payment is, after the buffer and participation.
  levels: DeterminedLevels
}

// Measures a cliquet from the level at the end of each period, in date order. The next period's return divides by a level, so only the
// last can be zero.
export function cliquetBreakdown(note: Product, observedLevels: number[]): CliquetBreakdown {
  const cliquet = cliquetOf(note)
  if (cliquet === undefined || note.underlier?.kind !== 'single') throw new Error('The product has no cliquet.')
  const periodCount = cliquetPeriodsOf(note.term, cliquet)
  if (observedLevels.length !== periodCount) throw new Error(`Expected ${periodCount} observed levels, one for each period.`)
  if (observedLevels.some((level, index) => !Number.isFinite(level) || level < 0 || (level === 0 && index < observedLevels.length - 1))) throw new Error('Each observed level must be greater than zero, except the last, which can be zero.')
  const initial = initialLevelFrom(note.underlier.determination.initial, [])
  const periods = observedLevels.map((end, index): CliquetPeriod => {
    const start = index === 0 ? initial : observedLevels[index - 1]
    const periodReturn = end / start - 1
    return { start, end, periodReturn, countedReturn: Math.min(periodReturn, cliquet.periodicCap) }
  })
  const cliquetReturn = periods.reduce((sum, { countedReturn }) => sum + countedReturn, 0)
  return { periods, cliquetReturn, levels: { initial, final: Math.round(initial * (1 + cliquetReturn) * 1e9) / 1e9 } }
}

// The final level the payoff reads on a single underlier: a cliquet's, or the one its observed levels give.
export function singleFinalLevel(note: SingleProduct, observedLevels: number[]): number {
  const { final } = note.underlier.determination
  return final.kind === 'cliquet' ? cliquetBreakdown(note, observedLevels).levels.final : finalLevelFrom(final, observedLevels)
}

// The most a cliquet can return: every period at its cap.
export const highestCliquetReturn = (note: Product): number | undefined => {
  const cliquet = cliquetOf(note)
  const periods = cliquet && cliquetPeriodsOf(note.term, cliquet)
  return cliquet === undefined || periods === undefined ? undefined : periods * cliquet.periodicCap
}

// A basket's level starts here, as public notes state it, so the payoff reads a basket as it reads a single asset's levels.
export const basketStartingLevel = 100

// A basket's level from its return. Rounded to nine decimals as barrierLevelAt is, because 100 × (1 + (8 ÷ 100 − 1)) is
// 7.9999999999999964 in floating point, which would put an asset that ended exactly on a barrier at 8% below it.
const basketLevelAt = (basketReturn: number) => Math.round(basketStartingLevel * (1 + basketReturn) * 1e9) / 1e9

export interface ComponentPerformance {
  asset: string
  // Undefined unless the basket is weighted.
  weight?: number
  initialLevel: number
  // The levels the final end of the determination read, in date order, and the final level it produced from them: the
  // level on the final date, or the average.
  observedLevels: number[]
  finalLevel: number
  componentReturn: number
}

export interface BasketBreakdown {
  // The rule that made the basket return from the component returns.
  rule: BasketReturn['kind']
  components: ComponentPerformance[]
  // The weight of each rank, best first. Undefined unless the basket is rank-weighted.
  rankWeights?: number[]
  // The weighted sum of the component returns, by asset or by rank, or the lowest or highest of them for worst-of or best-of.
  basketReturn: number
  // The basket's starting level and its final level, 100 × (1 + basket return), which the payoff reads.
  levels: DeterminedLevels
}

// Component returns from highest to lowest, as a rank-weighted basket reads them. Tied returns are equal, so their order changes nothing.
export const rankedReturns = (components: ComponentPerformance[]): number[] => components.map(({ componentReturn }) => componentReturn).sort((a, b) => b - a)

// The basket return from the component returns, by the basket's rule. Weighted adds up each return times its weight, and rank-weighted
// each ranked return times the weight of its rank; worst-of and best-of take the lowest and the highest, so two assets with the same
// return give the same basket return. Weights can add up to slightly more than 1 within the tolerance, so a weighted sum stops at a
// total loss: otherwise a basket whose every asset ends at zero would have a level below zero.
function basketReturnFrom(rule: BasketReturn, components: ComponentPerformance[]): number {
  const returns = components.map(({ componentReturn }) => componentReturn)
  if (rule.kind === 'worst-of') return Math.min(...returns)
  if (rule.kind === 'best-of') return Math.max(...returns)
  const sum = rule.kind === 'rank-weighted'
    ? rankedReturns(components).reduce((total, componentReturn, rank) => total + rule.weights[rank] * componentReturn, 0)
    : components.reduce((total, { weight, componentReturn }) => total + weight! * componentReturn, 0)
  return Math.max(-1, sum)
}

// Measures each component from its own initial level to its final level, then makes the basket return by the basket's rule.
// Observed levels are listed per component, in the order of the components, each in date order. Averaging each component and
// then weighting gives the same final level as averaging the basket level on each date, because the basket level is a weighted
// sum. Worst-of and best-of are not sums, so averaging each component first is the order this reference states.
export function basketBreakdown(underlier: BasketUnderlier, observedLevels: number[][]): BasketBreakdown {
  const errors = underlierIssues(underlier)
  if (errors.length) throw new Error(errors.map(({ message }) => message).join(' '))
  if (observedLevels.length !== underlier.components.length) throw new Error(`Expected observed levels for ${underlier.components.length} assets.`)
  const { initial, final, basketReturn: rule } = underlier.determination
  const components = underlier.components.map(({ asset, weight }, index): ComponentPerformance => {
    const initialLevel = initial.levels.find((term) => term.asset === asset.name)!.level
    const finalLevel = finalLevelFrom(final, observedLevels[index])
    return { asset: asset.name, weight, initialLevel, observedLevels: observedLevels[index], finalLevel, componentReturn: finalLevel / initialLevel - 1 }
  })
  const basketReturn = basketReturnFrom(rule, components)
  return { rule: rule.kind, components, ...(rule.kind === 'rank-weighted' && { rankWeights: rule.weights }), basketReturn, levels: { initial: basketStartingLevel, final: basketLevelAt(basketReturn) } }
}

// The basket's level on one date, from the level of each asset on it, in the order of the components. The same rule as
// basketBreakdown, so a level read on a review and the final level are comparable.
export function basketLevelFrom(underlier: BasketUnderlier, levels: number[]): number {
  const errors = underlierIssues(underlier)
  if (errors.length) throw new Error(errors.map(({ message }) => message).join(' '))
  if (levels.length !== underlier.components.length) throw new Error(`Expected a level for each of ${underlier.components.length} assets.`)
  if (levels.some((level) => !Number.isFinite(level) || level < 0)) throw new Error('Levels must be zero or greater.')
  const { initial, basketReturn: rule } = underlier.determination
  const components = underlier.components.map(({ asset, weight }, index): ComponentPerformance => {
    const initialLevel = initial.levels.find((term) => term.asset === asset.name)!.level
    return { asset: asset.name, weight, initialLevel, observedLevels: [levels[index]], finalLevel: levels[index], componentReturn: levels[index] / initialLevel - 1 }
  })
  return basketLevelAt(basketReturnFrom(rule, components))
}

// How the two barriers of barrier absolute return stand: each as an underlier level and whether it is reached, and whether either is,
// which replaces the absolute return with the conditional return.
export interface BarrierAbsoluteBreakdown {
  lowerLevel: number
  upperLevel: number
  lowerReached: boolean
  upperReached: boolean
  reached: boolean
  // The return on principal paid once a barrier is reached: zero when the note states none.
  conditionalReturn: number
}

// How a tiered range return stands: the level its ranges read, the narrowest range that contains it, by its index among the tiers, and the
// return that range pays. Outside every range there is no tier and the return is zero.
export interface TieredRangeBreakdown {
  // The level the ranges read: the final level as a fraction of the initial level, or for a rate underlier the rate on the final date.
  level: number
  tier?: number
  amount: number
}

// How the digital return stands: its barrier as an underlier level, whether the final level is at or above it, and the least the
// note then pays, principal × (1 + amount). The floor is stated whether or not the barrier is met; it applies only while it is.
export interface DigitalReturnBreakdown {
  barrierLevel: number
  reached: boolean
  floor: number
}

export interface PaymentBreakdown {
  // The level the return is measured from, as the initial end of the determination produced it.
  initialLevel: number
  // The return the payoff reads: final level × adjustment factor ÷ initial level − 1.
  underlierReturn: number
  // The underlier's own return, before the adjustment factor. It equals underlierReturn at a factor of 1.
  unadjustedReturn: number
  // The direction the return falls in. A flat return counts as upside.
  direction: ParticipationDirection
  // Undefined when the note has no buffer. Otherwise the part of a fall the buffer absorbs, as a positive fraction: zero on a rise.
  bufferAbsorbs?: number
  // Undefined when the note has no barrier. Otherwise the barrier as an underlier level, and whether it is reached: the final
  // level below it, or for a barrier observed daily the lowest close below it.
  barrierLevel?: number
  barrierReached?: boolean
  // Undefined when upside participation has no barrier. Otherwise that barrier as an underlier level, and whether the final
  // level (or for a barrier observed daily, the highest close) is above it, which cancels upside participation and pays the
  // rebate, if there is one. A level exactly at the barrier does not reach it, as for the downside barrier.
  upsideBarrierLevel?: number
  upsideBarrierReached?: boolean
  // The closes a barrier observed daily reads. Undefined unless the barrier of that direction is observed daily.
  lowestClose?: number
  highestClose?: number
  // Undefined unless the payoff is barrier absolute return.
  barrierAbsolute?: BarrierAbsoluteBreakdown
  // Undefined when the note has no digital return.
  digitalReturn?: DigitalReturnBreakdown
  // Undefined unless the payoff is a tiered range return.
  tieredRange?: TieredRangeBreakdown
  // The level beyond which upside participation measured from the digital return applies. Undefined when it is measured from the initial level.
  upsideThresholdLevel?: number
  // Undefined when the note has no absolute return. Otherwise whether the fall is paid as a gain: within the buffer, or ending
  // at or above the barrier.
  absoluteReturnApplies?: boolean
  // Undefined when that direction has no participation, so principal is unchanged.
  participationRate?: number
  participatedReturn: number
  // The two sides of the participated return, which add up to it. The upside term is the participated rise, or the rebate once the
  // upside barrier is reached; the downside term is the fall's gain or loss. Either can be non-zero beside the other when an upside
  // barrier observed daily was reached before a fall, so each is stated on its own.
  upsideTerm: number
  downsideTerm: number
  // Principal plus the participated return, before any cap or floor.
  uncappedPayment: number
  // Undefined when the note has no cap. Otherwise principal plus the maximum return. It limits upside participation only.
  capAmount?: number
  capApplies: boolean
  // The payment after the cap and before the floor.
  unflooredPayment: number
  // The lowest payment. On a note it is principal × protection, or zero without protection: a holder cannot lose more than
  // the principal amount. On a deposit it is principal, or principal × (1 + minimum return) with a minimum return. While a
  // digital return's barrier is met, the floor is at least its floor.
  floor: number
  floorApplies: boolean
  // The amount of a fixed payment, absent when the note has none. It is added after the floor, so only the payment includes it.
  fixedPayment?: number
  payment: number
}

// The levels are the ones the determination produces (see initialLevelFrom and finalLevelFrom), so the payoff does not
// depend on how they were measured.
export function paymentBreakdown(note: Product, levels: DeterminedLevels): PaymentBreakdown {
  const errors = validateProduct(note)
  if (errors.length) throw new Error(errors.join(' '))
  if (note.underlier === undefined) throw new Error('A product with no underlier reads no level, so it has no payoff to break down.')
  if (note.underlier.kind === 'rate') return ratePaymentBreakdown(note, levels)
  if (!Number.isFinite(levels.initial) || levels.initial <= 0) throw new Error('Initial level must be greater than zero.')
  // A cliquet's sum can be below −100%, so its final level can be below zero. It has no closes: nothing beside it reads one.
  const cliquet = cliquetOf(note) !== undefined
  if (!Number.isFinite(levels.final) || (levels.final < 0 && !cliquet)) throw new Error('Final level must be zero or greater.')

  // The initial level is the closing level on the pricing date, so no close in the period is below the lowest of it and the
  // final level, or above the highest.
  const lowestClose = levels.lowestClose ?? Math.min(levels.initial, levels.final)
  const highestClose = levels.highestClose ?? Math.max(levels.initial, levels.final)
  if (!Number.isFinite(lowestClose) || (lowestClose < 0 && !cliquet) || lowestClose > Math.min(levels.initial, levels.final)) throw new Error('Lowest close must be zero or greater and no higher than the initial and final levels.')
  if (!Number.isFinite(highestClose) || highestClose < Math.max(levels.initial, levels.final)) throw new Error('Highest close must be no lower than the initial and final levels.')

  const unadjustedReturn = levels.final / levels.initial - 1
  const underlierReturn = levels.final * (note.redemption.adjustmentFactor ?? 1) / levels.initial - 1
  const direction: ParticipationDirection = underlierReturn < 0 ? 'downside' : 'upside'
  const participationRate = note.payoff.participations.find((candidate) => candidate.direction === direction)?.rate
  const buffer = downsideOf(note)?.buffer
  const bufferAbsorbs = buffer === undefined ? undefined : Math.min(buffer, Math.max(0, -underlierReturn))
  const barrier = downsideOf(note)?.barrier
  const barrierLevel = barrier === undefined ? undefined : barrierLevelAt(barrier.level, levels.initial)
  const barrierReached = barrierLevel === undefined ? undefined : (barrier!.observation === 'daily-close' ? lowestClose : levels.final) < barrierLevel
  // At or above the barrier, downside participation does not apply, so a fall leaves principal unchanged.
  const barrierHolds = direction === 'downside' && barrierReached === false
  // A fall downside participation does not reach is paid as a gain: one the buffer absorbs whole, or one that ends at or above
  // the barrier. Public notes compare the final level with the buffer level, and a final level at it is within the buffer.
  // Comparing levels also keeps 85 ÷ 100 − 1 from falling just outside a 15% buffer, and the buffer level is rounded as a barrier
  // level is, since 100 × (1 − 41%) works out a hair above 59.
  const absoluteReturn = downsideOf(note)?.absoluteReturn
  const absoluteReturnApplies = absoluteReturn === undefined ? undefined
    : direction === 'downside' && (buffer !== undefined ? levels.final >= barrierLevelAt(1 - buffer, levels.initial) : barrierReached === false)
  // Observed on the final date, reaching the upside barrier means a rise, so the downside features above cannot also apply.
  // Observed daily it can be reached before a fall, so the two sides each keep their own term: see upsideTerm and downsideTerm below.
  const upsideBarrier = upsideOf(note)?.barrier
  const upsideBarrierLevel = upsideBarrier === undefined ? undefined : barrierLevelAt(upsideBarrier.level, levels.initial)
  const upsideBarrierReached = upsideBarrierLevel === undefined ? undefined : (upsideBarrier!.observation === 'daily-close' ? highestClose : levels.final) > upsideBarrierLevel
  // Barrier absolute return: each barrier reads its own observed level, strictly beyond its level, and either one ends the absolute return.
  const bothWays = note.payoff.barrierAbsoluteReturn
  let barrierAbsolute: BarrierAbsoluteBreakdown | undefined
  if (bothWays !== undefined) {
    const lowerLevel = barrierLevelAt(bothWays.lowerBarrier.level, levels.initial)
    const upperLevel = barrierLevelAt(bothWays.upperBarrier.level, levels.initial)
    const lowerReached = (bothWays.lowerBarrier.observation === 'daily-close' ? lowestClose : levels.final) < lowerLevel
    const upperReached = (bothWays.upperBarrier.observation === 'daily-close' ? highestClose : levels.final) > upperLevel
    barrierAbsolute = { lowerLevel, upperLevel, lowerReached, upperReached, reached: lowerReached || upperReached, conditionalReturn: bothWays.conditionalReturn ?? 0 }
  }
  // The upside term is the rebate, or nothing, once the upside barrier is reached, and the participated rise otherwise. The downside
  // term is the fall's gain, nothing when the downside barrier holds, or the participated fall. Each side keeps its own rule, so an
  // upside barrier observed daily and reached early ends the upside whatever the final level, and a fall still gets its downside term.
  // Measured from the digital return, a rise pays nothing of its own until it passes the digital return. Beyond that level it pays the
  // digital return and the rate on the rest, so the line leaves the digital floor at that level without a jump.
  const digitalMeasure = upsideOf(note)?.measuredFrom === 'digital-return' ? note.payoff.digitalReturn?.amount : undefined
  const upsideThresholdLevel = digitalMeasure === undefined ? undefined : barrierLevelAt(1 + digitalMeasure, levels.initial)
  const upsideTerm = upsideBarrierReached ? upsideBarrier!.rebate ?? 0
    : direction !== 'upside' ? 0
      : digitalMeasure !== undefined ? (levels.final > upsideThresholdLevel! ? digitalMeasure + (participationRate ?? 0) * (underlierReturn - digitalMeasure) : 0)
        : (participationRate ?? 0) * (underlierReturn + (bufferAbsorbs ?? 0))
  const downsideTerm = direction !== 'downside' ? 0 : absoluteReturnApplies ? absoluteReturn!.rate * -underlierReturn : barrierHolds ? 0 : (participationRate ?? 0) * (underlierReturn + (bufferAbsorbs ?? 0))
  // A tiered range return reads the final level against its ranges, with no participation beside it.
  const tiered = note.payoff.tieredRange
  let tieredRange: TieredRangeBreakdown | undefined
  if (tiered !== undefined) {
    const level = levels.final / levels.initial
    const tier = tierAt(tiered.tiers, level)
    tieredRange = tier < 0 ? { level, amount: 0 } : { level, tier, amount: tiered.tiers[tier].amount }
  }
  const participatedReturn = barrierAbsolute !== undefined ? (barrierAbsolute.reached ? barrierAbsolute.conditionalReturn : bothWays!.rate * Math.abs(underlierReturn))
    : tieredRange !== undefined ? tieredRange.amount
    : upsideTerm + downsideTerm
  const uncappedPayment = note.principalAmount * (1 + participatedReturn)
  // The cap limits upside participation only, so a fall paid as a gain is not capped. A cap is above any floor: protection
  // cannot exceed principal, and a minimum return must be below the cap. The order of the two cannot change the result.
  const cap = upsideOf(note)?.cap
  const capAmount = cap === undefined ? undefined : note.principalAmount * (1 + cap)
  const capApplies = capAmount !== undefined && direction === 'upside' && uncappedPayment > capAmount
  const unflooredPayment = capApplies ? capAmount : uncappedPayment
  const { minimumReturn, principalProtection } = note.payoff
  // The digital barrier reads the final level, or observed daily the lowest close, at or above its level, the edge the downside barrier
  // is not reached at.
  const digital = note.payoff.digitalReturn
  let digitalReturn: DigitalReturnBreakdown | undefined
  if (digital !== undefined) {
    const digitalBarrierLevel = barrierLevelAt(digital.barrier.level, levels.initial)
    const digitalSeen = digital.barrier.observation === 'daily-close' ? lowestClose : levels.final
    digitalReturn = { barrierLevel: digitalBarrierLevel, reached: digitalSeen >= digitalBarrierLevel, floor: note.principalAmount * (1 + digital.amount) }
  }
  const protectionFloor = note.principalAmount * (minimumReturn !== undefined ? 1 + minimumReturn : note.wrapper === 'deposit' ? 1 : principalProtection ?? 0)
  const floor = digitalReturn?.reached ? Math.max(protectionFloor, digitalReturn.floor) : protectionFloor
  const fixedPayment = note.payoff.fixedPayment === undefined ? undefined : note.principalAmount * note.payoff.fixedPayment
  return {
    initialLevel: levels.initial,
    underlierReturn,
    unadjustedReturn,
    direction,
    bufferAbsorbs,
    barrierLevel,
    barrierReached,
    upsideBarrierLevel,
    upsideBarrierReached,
    upsideThresholdLevel,
    lowestClose: barrier?.observation === 'daily-close' || bothWays?.lowerBarrier.observation === 'daily-close' || digital?.barrier.observation === 'daily-close' ? lowestClose : undefined,
    highestClose: upsideBarrier?.observation === 'daily-close' || bothWays?.upperBarrier.observation === 'daily-close' ? highestClose : undefined,
    barrierAbsolute,
    digitalReturn,
    tieredRange,
    absoluteReturnApplies,
    participationRate,
    participatedReturn,
    upsideTerm,
    downsideTerm,
    uncappedPayment,
    capAmount,
    capApplies,
    unflooredPayment,
    floor,
    floorApplies: floor > unflooredPayment,
    fixedPayment,
    payment: Math.max(floor, unflooredPayment) + (fixedPayment ?? 0),
  }
}

// A rate underlier is read as a level by a tiered range return, the only payoff validation allows with it. Nothing is measured from an
// initial level, so the levels and returns of the breakdown are not numbers, and the tiered range states what was paid.
function ratePaymentBreakdown(note: Product, levels: DeterminedLevels): PaymentBreakdown {
  const rate = levels.finalRate
  if (rate === undefined || !Number.isFinite(rate) || rate < referenceRateLimits.min || rate > referenceRateLimits.max) throw new Error('The rate on the final date must be between −5% and 20% a year.')
  const tiers = note.payoff.tieredRange!.tiers
  const tier = tierAt(tiers, rate)
  const tieredRange: TieredRangeBreakdown = tier < 0 ? { level: rate, amount: 0 } : { level: rate, tier, amount: tiers[tier].amount }
  const payment = note.principalAmount * (1 + tieredRange.amount)
  return {
    initialLevel: Number.NaN,
    underlierReturn: Number.NaN,
    unadjustedReturn: Number.NaN,
    direction: 'upside',
    tieredRange,
    participatedReturn: tieredRange.amount,
    upsideTerm: 0,
    downsideTerm: 0,
    uncappedPayment: payment,
    capApplies: false,
    unflooredPayment: payment,
    floor: 0,
    floorApplies: false,
    payment,
  }
}

// What a delivery hands over: shares of one asset, and any cash beside them. Shares × the asset's final level + cash is the payment.
export interface Delivery {
  asset: string
  shares: number
  cash: number
  // The asset's own initial level, which the count divides by, and the level it ended on, which the shares are worth.
  initialLevel: number
  finalLevel: number
}

// What the holder receives in shares, or undefined when the payment is in cash. It reads the breakdown and changes nothing in it: the
// payment is the same however it is settled. Downside participation has to set the payment, so a fall within a buffer, one that ends at
// or above a barrier, one paid as a gain, and one a digital return's floor covers all pay in cash. A basket's asset comes from its
// breakdown. The product must also have ended at the end of the term, which a caller with a call knows.
//
// shares = principal × rate ÷ initial level, and cash = principal × (1 − rate × (1 − buffer)), which rearranges the payment
// principal × (1 − rate × (fall − buffer)) into an amount that moves with the final level and one that does not. See docs/settlement.md.
export function deliveryFrom(note: Product, breakdown: PaymentBreakdown, finalLevel: number, basket?: BasketBreakdown): Delivery | undefined {
  const downside = downsideOf(note)
  if (note.settlement !== 'delivery' || downside === undefined || note.underlier === undefined || note.underlier.kind === 'rate') return undefined
  const buffer = downside.buffer ?? 0
  // Comparing levels keeps 85 ÷ 100 − 1 from falling just outside a 15% buffer, as the absolute return does.
  const beyondBuffer = finalLevel < barrierLevelAt(1 - buffer, breakdown.initialLevel)
  if (!beyondBuffer || breakdown.barrierReached === false || breakdown.absoluteReturnApplies || breakdown.floorApplies) return undefined
  const worst = basket?.components.reduce((lowest, component) => (component.componentReturn < lowest.componentReturn ? component : lowest))
  const initialLevel = worst?.initialLevel ?? breakdown.initialLevel
  const beside = 1 - downside.rate * (1 - buffer)
  return {
    asset: worst?.asset ?? note.underlier.components[0].asset.name,
    shares: (note.principalAmount * downside.rate) / initialLevel,
    // An upside barrier observed daily can pay its rebate beside a fall, and it is cash.
    cash: note.principalAmount * ((Math.abs(beside) <= deliveryTolerance ? 0 : beside) + breakdown.upsideTerm),
    initialLevel,
    finalLevel: worst?.finalLevel ?? finalLevel,
  }
}

// What a product with no underlier repays at the end of its term: principal, and on a deposit any minimum return on it.
export const repaymentOf = (note: Product): number => note.principalAmount * (1 + (note.payoff.minimumReturn ?? 0))

// A product with no underlier has no level to state, so one is refused, as a fixed coupon refuses a reference rate.
export function refuseLevels({ initial, final, lowestClose, highestClose, finalRate }: DeterminedLevels | NoLevels): void {
  if ([initial, final, lowestClose, highestClose, finalRate].some((level) => level !== undefined)) throw new Error('A product with no underlier reads no level.')
}

export function maturityPayment(note: Product, levels: DeterminedLevels | NoLevels): number {
  if (note.underlier !== undefined) return paymentBreakdown(note, levels as DeterminedLevels).payment
  const errors = validateProduct(note)
  if (errors.length) throw new Error(errors.join(' '))
  refuseLevels(levels)
  return repaymentOf(note)
}

// The return over the whole term as a return a year, compounded once a year: (payment ÷ principal)^(12 ÷ term months) − 1.
// Issuers state it beside market-linked deposit payments as an annual yield; it is derived from the term, not a term itself.
export function annualisedReturn(payment: number, principalAmount: number, termMonths: number): number {
  return (payment / principalAmount) ** (12 / termMonths) - 1
}
