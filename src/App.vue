<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { couponRateDescription, couponRateLine, ratePercentText, rateTicks } from './chart/coupon-rate'
import { tieredRateDescription, tieredRateSteps, tieredRateTicks, tierRateText } from './chart/tiered-rate'
import { amountToY, barrierFromX, bufferFromX, digitalBarrierFromX, digitalFromY, slopeGapAboveDigital, upsideRateAboveDigitalFromY, fitAmountAxis, bufferLevel, capBindLevel, capFromY, clamp, clampBarrier, clampBuffer, clampCap, clampDigital, clampDigitalBarrier, clampFinalLevel, clampMinimumReturn, clampProtection, clampUpsideBarrier, clampUpsideRate, differingRuns, finalLevelFromX, jumpsOf, keyDelta, leaderStart, levelAxisFactor, levelToX, minimumReturnFromY, placeLabels, protectionFromY, reachedPayment, regimeOf, regimeRuns, returnTicks, slopeLevel, splitAtJumps, splitByRegime, upsideBarrierFromX, upsideRateFromY, wrapWords, type Box, type Jump, type RegimeRun, type Sample, type AmountAxis, type Plot, type Regime } from './chart/geometry'
import { payoffLabels, type PayoffLabelKey } from './content/chart-labels'
import HintToggle from './components/HintToggle.vue'
import NumberInput from './components/NumberInput.vue'
import { couponCell, couponClosingSteps, reviewTableRows, couponFormula, explainCoupons, explainRedemption, pathScenarios, redemptionFormula, redemptionSteps } from './content/autocall'
import { amortizationFormula, amortizationInWords, amortizationSteps, explainAmortization } from './content/amortization'
import { calculationSteps, repaymentSteps } from './content/calculation'
import { lineStages, scenarioAside } from './content/path'
import type { ConceptId } from './content/concepts'
import { marketingNames, productCategory, type MarketingName } from './content/names'
import { paymentFormula, paymentInWords } from './content/formula'
import { explainOutcome, explainRepayment } from './content/outcome'
import { explainDelivery, settlementFormula } from './content/settlement'
import { sameProduct, sampleBySlug, sampleGroups } from './content/examples'
import { isHighlighted } from './content/selection'
import { structureLines } from './content/structure-json'
import { firstMonthsPhrase, rankNames, summarize } from './content/summary'
import { finalCallLevel, paymentAtEnd, redemptionOutcome } from './domain/autocall'
import { type Settlement, type CouponRate, couponRateOn, couponPerReview, floatingRateOf, inInitialFixedPeriod, referenceRateLimits, amortizationOf, deliverable, autocallOf, issuerCallOf, holderPutOf, isExplicitSchedule, barrierLevelAt, basketBreakdown, deliveryFrom, basketLevelFrom, monthsPerReview, suggestedFrequency, triggerAtReview, reviewCount, reviewDates, scheduleReviews, type ReviewedMechanism, type ReviewDate, type ReviewFrequency, basketStartingLevel, equalWeights, cliquetOf, cliquetBreakdown, cliquetPeriodsOf, highestCliquetReturn, singleFinalLevel, initialLevelFrom, initialObservationCountOf, isObservationCount, productIssues, underlierReaders, observationCountOf, paymentBreakdown, upsideOf, withSubFeatures, type BarrierObservation, type BasketReturn, type CallSchedule, type Determination, type DownsideParticipation, type FinalDetermination, type LevelDetermination, type InitialDetermination, type NoLevels, type ProductIssueField, type ParticipationDirection, type Product, type Underlier, type AssetKind, type Wrapper } from './domain/note'
import { inReturnWords } from './content/cliquet'
import { fitLookbackObservations, fitObservations, shiftReturns, shiftToAverage } from './domain/observations'
import { firstFeatureValues, firstLookbackMoves, firstObservationCount, startingFinalLevel, startingInitialLevel, startingProduct } from './domain/starting-note'
import { startOver } from './start-over'

const baseUrl = import.meta.env.BASE_URL

const activeHint = ref<string | null>(null)
const toggleHint = (hint: string) => { activeHint.value = activeHint.value === hint ? null : hint }
const hints = {
  wrapper: 'The legal form sets what the holder owns and who owes the payments. A note is a debt of its issuer, so every payment depends on the issuer’s ability to pay. A certificate is the same kind of debt, stated per denomination: the same terms pay the same amounts. A deposit is held by a bank and repaid in full at the end of its term. It is usually insured up to a limit; any payment above the limit depends on the bank’s ability to pay.',
  settlement: 'How the product pays where the holder bears a fall. Cash pays the amount. Delivery hands over shares of the underlier, a count fixed when the product is priced: principal × downside rate ÷ initial level, of the worst asset in a worst-of. They are worth the payment on the final date, with any cash the terms add, and the holder then bears their price. A fraction of a share is paid in cash, and an issuer may keep the right to pay cash instead. A coupon, a call and a payment of principal or more are always in cash.',
  redemption: 'Sets when the product ends and principal is paid back: at scheduled maturity, earlier if its terms allow a call or a put, or in instalments through the term. Bullet redemption pays once, at maturity.',
  term: 'The length of the product, stated as a duration such as 3 years. Principal is repaid at the end of the term. The issue and maturity dates that put the term on a calendar are set when the product is issued.',
  underlier: 'What the payoff reads: the asset it tracks and how its change is measured, from where it starts. A single underlier tracks one asset. A basket tracks several and combines their changes into one return. A rate is read as a level itself, not as a change. A product whose terms read none of these, such as a floating rate note, has none: a coupon’s reference rate is a term of the coupon, not an underlier.',
  'rate-underlier': 'An interest rate, read as a rate a year on the final observation date. It has no initial level: a rate can be zero or negative, so the payoff reads the rate itself, and only a tiered range return reads one. Moves before the final date do not count.',
  schedule: 'How often the product is reviewed through its term. Reviews are evenly spaced and numbered from 1, and the last is the end of the term. The term must hold a whole number of periods. It starts at semi-annual for a term over a year, quarterly from six months to a year, and monthly below that, and follows the term until you choose one. Notes can be reviewed more often, even weekly or daily; this reference offers monthly to annual. Public notes call these dates observation dates or review dates; here they are reviews, to keep them apart from the observations that set the initial and final levels. An autocall or an issuer call can instead be reviewed on stated months, for a note whose call dates are listed one by one.',
  'stated-months': 'The months of the call reviews, counted from the start of the term, separated by commas: 12 for a single call a year in. They are whole months, rising, and before the end of the term, which is always the final review after them. The months before the first are a non-call period. A trigger that steps moves once per review, however many months lie between them.',
  'issuer-stated-months': 'The months of the call reviews, counted from the start of the term, separated by commas: 12 for a single call a year in. They are whole months, rising, and before the end of the term, which is always the final review after them. The months before the first are a non-call period.',
  trigger: 'The level, as a share of the initial level, at or above which the product is called on the first review. A later review has the same trigger unless it steps down.',
  'mechanism-autocall': 'The product is called early when the underlier is at or above a trigger on a review.',
  'mechanism-issuer-call': 'The issuer may redeem the product early, on a review it chooses. With an autocall too, whichever comes first ends the product, and on a date that is on both schedules the issuer’s call comes first.',
  'mechanism-puttable': 'The holder may require the issuer to redeem the product early, on a review the holder chooses, whatever the underlier does. The put pays the payment at maturity worked out at the level on that review: what the product is worth under its own terms. That holds only for a tracker, which moves one for one with the underlier both ways, so here a put needs one. Real puts also set a minimum amount, whether part of a holding can be put, and a notice period, which are not modelled. With a call too, on a date that is on both schedules the issuer’s call comes first, then the holder’s put, then the autocall.',
  'mechanism-amortizing': 'Principal is repaid in instalments during the term, so each coupon is interest on the principal still outstanding. With a level payment, every instalment of interest and principal is the same amount, and the principal reaches zero at the end of the term.',
  'first-review': 'The month of the first review on which the product can be called. Later reviews follow it at the review frequency to the end of the term, so the months before it are a non-call period, with no review in it. It starts one period in and follows the frequency until you choose a month. A trigger that steps moves from the first review.',
  'issuer-choice': 'Whether and when the issuer calls is its own choice, so a scenario states it. The issuer can call on any of its call reviews. The end of the term is not one. A call ends the product and pays principal plus the call amount.',
  'holder-choice': 'Whether and when the holder puts is the holder’s own choice, so a scenario states it. The holder can put on any of its put reviews, whatever the underlier does. The end of the term is not one. A put ends the product and pays the payment at maturity at the level on that review.',
  'put-level': 'A hypothetical level of the underlier on the review the holder puts on. It is read only to work out what the put pays, not to decide whether the holder may put. On a review that is also an autocall or coupon review, the review table’s level is used.',
  'trigger-step': 'How much the trigger changes on each review after the first, as a share of the initial level. −5% on a trigger of 100% steps it down to 95% on review 2, 90% on review 3, and so on. A positive value steps it up. Zero keeps one trigger for every review.',
  'adjustment-factor': 'A number the final level is multiplied by before the maturity payment is worked out. Below 100% the return the payoff reads is lower than the underlier’s own; above 100% it is higher. At 99%, a final level of 110 counts as 108.9. At 100% it changes nothing.',
  'call-amount': 'What a call pays above principal, as a share of principal. It is paid in full whenever the product is called, or for each year the product has lasted, as the choice below says.',
  'call-basis': 'Flat pays the call amount whenever the product is called. Per year treats it as a rate for each year the product has lasted, as a term sheet states “10% per annum”: a call after six months pays half of it, and a call after three years pays three times it.',
  'final-call': 'The last review is the end of the term. It pays the maturity payoff, or it is a call too: a level at or above the trigger on that review pays principal plus the call amount in place of the maturity payoff. With an upside participation, a trigger above the initial level draws the payoff as a shark fin: it climbs, then drops to the call amount.',
  coupon: 'Interest paid on the coupon’s own reviews. Two terms describe it: when it is paid, on every review or only on those that meet a condition, and its rate. It is paid or tested on each of its own reviews, including those in a call’s non-call period and the last, until the product ends. A call on a date that is also a coupon review pays principal plus that review’s coupon.',
  'coupon-schedule': 'How often the coupon is paid, or for a contingent coupon tested. The coupon has its own reviews, apart from the call’s: they can be the same, or the coupon can be reviewed more often, such as monthly beside a quarterly call. Same as the calls copies the call’s frequency once; changing either later does not change the other.',
  'coupon-condition': 'How much each review pays, apart from the rate. Non-contingent: the coupon is paid on every review, whatever the underlier does. It is also called unconditional; with a fixed rate, notes call it a fixed coupon. Contingent: the coupon is paid only on a review where the underlier is at or above the coupon barrier, and missed below it. Range accrual: the coupon accrues for each day of the period that a reference, such as a Treasury rate, is in range, and a review pays the full coupon times the share of the period’s days in range.',
  'accrual-reference': 'The reference a range accrual reads on every day of a coupon period, such as a 10-year Treasury rate. It is a name here: the share of each period’s days in range is part of the scenario, set in the review table, not market data.',
  'accrual-range': 'At or below a level: a day is in range when the reference is at or below the upper bound, however low it is. Between two levels: it must also be at or above the lower bound, so a fall can stop the coupon accruing as surely as a rise. Both bounds count the level itself as in range.',
  'accrual-lower': 'A day is in range only when the reference is at or above this level, as well as at or below the upper bound. It must be below the upper bound.',
  'accrual-bound': 'A day is in range when the reference is at or below this level, and at or above any lower bound. A period entirely in range pays the full coupon, and one entirely out of range pays nothing. Days the reference is not published usually take the level of the business day before, and some notes freeze it for a few days before each payment; the share in the scenario is after those rules.',
  'coupon-rate': 'The coupon as a rate a year, a share of principal. Each review pays its share: 12% a year on monthly reviews is 1% of principal a review. A fixed rate is set in the terms. A floating rate is reset each period from a reference rate, such as SOFR, plus or minus a spread, sometimes with a floor or a cap; older notes used LIBOR, which has been discontinued. A coupon can also pay a fixed rate for an initial period and float after it.',
  'initial-fixed-period': 'A first part of the term in which the coupon pays a stated rate, before it starts to float: a fixed to floating rate. The change is by date, set when the product is issued. A coupon review in or before its last month pays the fixed rate; the floor and the cap apply only after it.',
  'reference-rate': 'The rate a floating coupon is reset from on each review, such as SOFR, an overnight rate compounded over each period, or a 10-year swap rate fixed at the start of each period. It is a name here: its level on each review is part of the scenario, set in the review table, not market data.',
  'coupon-spread': 'A rate a year added to the reference rate on every review to give the coupon rate. A negative spread is subtracted.',
  'coupon-floor': 'The lowest the coupon rate can be on a review: below it, the reference rate plus the spread is raised to the floor. A floor of 0% means the coupon is never negative, and can be zero.',
  'coupon-cap': 'The highest the coupon rate can be on a review: above it, the reference rate plus the spread is lowered to the cap. Many floating coupons have none.',
  'coupon-barrier': 'The level, as a share of the initial level, at or above which a review pays its coupon. It is its own level, apart from the call trigger and the downside barrier, though a note may set two of them equal.',
  memory: 'With memory, a coupon missed on a review below the barrier is remembered, and paid with the coupon of the next review at or above it. Without memory a missed coupon is never paid. Remembered coupons that no later review pays are never paid either.',
  asset: 'The equity, equity index, strategy index or exchange-traded fund the product tracks. A strategy index follows published rules, such as holding futures, aiming at a target volatility or deducting a fixed percentage a year, so it can move differently from the market it is built on. An exchange-traded fund holds other assets, often to follow an index, and trades on an exchange: its level is its closing price, and its shares can be delivered as a stock’s can. Holding the product does not mean owning the asset.',
  determination: 'Sets which observed levels measure the underlier’s change: final ÷ initial − 1. The initial and final levels are each set on their own. Point-to-point uses the fixed initial level and the level on the final date; moves in between do not count. Lookback starts from the lowest of the levels on the pricing date and on several dates after it, so a fall soon after pricing lowers the starting point. Averaging takes the final level as the average of the levels observed on several dates before maturity, so a sharp move on the last date counts for less.',
  'lookback-observations': 'The number of dates after pricing whose levels can lower the starting point. The lowest of their levels and the level on the pricing date is the lookback level. With an autocall or a coupon, the lookback period is taken to end before the first review, so every review is measured from the lookback level.',
  resets: 'How often the starting level resets. The term is divided into periods of this length, and each period’s return is measured from the level at the end of the period before, the first from the initial level. This reference accepts 2 to 24 periods.',
  'periodic-cap': 'The most one period’s return can count for. A larger rise counts as the cap, and a fall counts in full, so a level that swings and ends where it began can still give a negative sum.',
  observations: 'The number of dates whose levels are averaged into the final level. Each observed level counts equally.',
  payoff: 'The rules that turn the underlier’s change into the maturity payment. With no features the product repays principal. Each feature adds a rule, such as a share of the gain or a minimum payment.',
  principal: 'The amount used as the base for the maturity payment.',
  'initial-level': 'The level the underlier’s return is measured from. Fixed states it as a term of this product: two products on the same asset can start from different levels. Lookback takes the lowest level observed on the pricing date and several dates after it. When a note’s strike is set at 100% of it, it is often called the strike level.',
  'final-level': 'The level the underlier’s return is measured to. Final date uses the level on the one final observation date; moves before it do not count. Averaging takes the average of the levels observed on several dates before maturity, so a sharp move on the last date counts for less. A cliquet reads no single final level: it adds up the returns of equal periods, each counted up to a cap, and the payoff reads the sum.',
  downside: 'The share of a negative underlier return, beyond any buffer, deducted from principal before the protection floor applies.',
  buffer: 'The fall the holder does not bear, as a percentage of the initial level. A fall within it leaves principal unchanged, unless absolute return pays it as a gain. A larger fall reduces principal by the amount beyond it, at the downside participation rate.',
  barrier: 'A level of the underlier below the initial level, as a percentage of it. A knock-in barrier: once the level is below it, downside participation switches on and applies to the whole fall; otherwise a fall leaves principal unchanged, unless absolute return pays it as a gain. Observed on the final date, it reads the final level. Observed daily, it reads every closing level from pricing to the final date, so one close below it is enough, even if the underlier later recovers.',
  'upside-barrier': 'A level of the underlier above the initial level, as a percentage of it. A knock-out barrier: while the level stays at or below it, upside participation applies as usual; once it goes above it, upside participation ends and the rebate, if there is one, is paid instead. Observed on the final date, it reads the final level. Observed daily, it reads every closing level from pricing to the final date, so one close above it is enough, even if the underlier later falls back.',
  'lowest-close': 'A hypothetical lowest closing level of the underlier from pricing to the final date, for this scenario. A daily downside barrier is reached if it is below the barrier, and a daily digital barrier is met while it is at or above the barrier. On a basket it is a basket level: on a worst-of basket the worst asset’s lowest close, on a weighted basket the lowest weighted close. It cannot be above the initial level or any level observed on the final date, the averaging dates or the reviews. Changing it does not change the product’s terms.',
  'highest-close': 'A hypothetical highest closing level of the underlier from pricing to the final date, for this scenario. A daily upside barrier is reached if it is above the barrier. It cannot be below the initial level or any level observed on the final date or the averaging dates. Changing it does not change the product’s terms.',
  'tiered-range': 'Pays a fixed return on principal that depends on which of several nested ranges the final level is in. The narrowest range that holds the final level pays its return, and outside every range the payment is principal. Each range is listed narrowest first, as a percentage of the initial level, and a level on either bound is inside it. Each range must contain the one before it and pay less. Principal is repaid in full in every case.',
  'absolute-both': 'Pays a share of the absolute value of the underlier’s return, a rise or a fall alike, so a 10% fall pays like a 10% rise, until either barrier is reached. Once one is, the absolute return ends on both sides and the conditional return, if there is one, is paid instead, whatever the final level. The payment never falls below principal.',
  'lower-barrier': 'A level of the underlier below the initial level, as a percentage of it. It is reached strictly below its level, so a level exactly at it does not reach it. Observed on the final date it reads the final level. Observed daily it reads every closing level from pricing to the final date, so one close below it is enough, even if the underlier later recovers.',
  'upper-barrier': 'A level of the underlier above the initial level, as a percentage of it. It is reached strictly above its level, so a level exactly at it does not reach it. Observed on the final date it reads the final level. Observed daily it reads every closing level from pricing to the final date, so one close above it is enough, even if the underlier later falls back.',
  conditional: 'A fixed return on principal, paid in place of the absolute return once either barrier is reached. It does not depend on the final level, so it can pay more than a note that ends flat inside the barriers. Without it, reaching a barrier leaves only principal.',
  rebate: 'A fixed return on principal, paid in place of upside participation once the upside barrier is reached. It does not depend on how far the underlier rose.',
  'absolute-return': 'Pays as a gain a fall that downside participation does not reach, within the buffer or ending at or above the downside barrier: each 1% fall adds the absolute return rate, as a percentage of principal. A larger fall pays no gain and reduces principal as the buffer or barrier sets out, so the payment drops there.',
  upside: 'The share of a positive underlier return added to principal.',
  cap: 'The most upside participation can add to principal, as a percentage of principal, however far the underlier rises.',
  protection: 'The minimum contractual maturity payment as a percentage of principal. Protection applies at maturity and depends on the issuer’s ability to pay.',
  digital: 'A fixed return on principal, paid as a minimum while the underlier ends at or above the digital barrier. The payment is the greater of this and whatever the rest of the payoff pays, so it is a floor that holds only at or above the barrier. Below it, the digital return pays nothing and the rest of the payoff applies as if it were absent.',
  'measured-from': 'What a rise is measured from. From the initial level, the rate applies to the whole rise, and the digital return is a minimum beneath it. From the digital return level, the payment stays at the digital return until the underlier has risen by that much, and the rate applies only to the rise beyond that level, added to the digital return. That level is 100% plus the digital return. Issuers call it the upside leverage threshold or the upside threshold value.',
  'digital-barrier': 'A level of the underlier, as a percentage of the initial level, at most 100%. It is reached at or above its level, so a level exactly at it earns the digital return, and one just below it does not. It reads the final level only; a worst-of basket reaches it when every asset is at or above its level.',
  'minimum-return': 'The lowest return the deposit pays on principal, whatever the underlier does. The payment is the greater of the participated payment and principal plus this return, so it is a floor, not an addition.',
  'fixed-payment': 'An amount paid once, at maturity, whatever the underlier does. It is added to what the rest of the payoff pays, after that is floored at zero, so it is not a floor, and it is not a coupon: nothing is paid before maturity.',
  'basket-return': 'How a basket’s asset returns make its one return. Weighted adds up each asset’s return times its weight. Worst of uses the return of the asset that performs worst, so a fall in any one asset counts in full. Best of uses the return of the asset that performs best. Rank-weighted ranks the returns on the final date, from best to worst, and adds up each one times the weight of its rank. The basket level starts at 100 and moves by that return, and the payoff reads it as it reads a single asset’s level.',
  'rank-weight': 'The weight of each rank, fixed on the pricing date. A weight belongs to a rank, not to an asset: which asset performs best, and so gets the first weight, is known only on the final date. A weight can be 0%, and then the asset with that rank has no effect. The weights add up to 100%.',
  weight: 'The asset’s share of the basket, fixed on the pricing date. The weights add up to 100%: the total beside Add asset shows how much is left to allocate, or how much is over.',
}
const wrapperOptions = [
  { id: 'note', label: 'Note', description: 'A debt security with payments defined by its terms and subject to the issuer’s ability to pay.', available: true },
  { id: 'deposit', label: 'Deposit', description: 'Money held by a bank and repaid in full at the end of the term.', available: true },
  { id: 'certificate', label: 'Certificate', description: 'A debt security of its issuer, stated per denomination, the form European markets commonly give to structured products.', available: true },
  { id: 'warrant', label: 'Warrant', description: 'A security that pays the underlier’s move beyond a strike at expiry, as a call or a put, and can expire worthless.', available: false },
  { id: 'etf', label: 'ETF', description: 'A fund whose shares trade on an exchange and represent an interest in a portfolio.', available: false },
] as const
const redemptionOptions = [
  { id: 'bullet', label: 'Bullet', description: 'One payment at scheduled maturity; no early call.', available: true },
  { id: 'early-redemption', label: 'Early redemption', description: 'The product can end before scheduled maturity, in one or more stated ways.', available: true },
] as const
const reviewFrequencyOptions: ReadonlyArray<{ id: ReviewFrequency; label: string }> = [
  { id: 'monthly', label: 'Monthly' },
  { id: 'quarterly', label: 'Quarterly' },
  { id: 'semi-annual', label: 'Semi-annual' },
  { id: 'annual', label: 'Annual' },
]
// Each level of the determination is chosen on its own. A fixed initial level and a final level on the final date is point-to-point.
const initialDeterminationOptions: ReadonlyArray<{ id: InitialDetermination['kind']; label: string; description: string }> = [
  { id: 'given', label: 'Fixed', description: 'Uses the initial level set in the terms.' },
  { id: 'lookback', label: 'Lookback', description: 'Uses the lowest of the levels on the pricing date and on several stated dates after it.' },
]
const finalDeterminationOptions: ReadonlyArray<{ id: FinalDetermination['kind']; label: string; description: string }> = [
  { id: 'averaging', label: 'Averaging', description: 'Uses the average of levels observed on several stated dates.' },
  { id: 'cliquet', label: 'Cliquet', description: 'Adds up the returns of equal periods, each measured from the level at its start and counted up to a cap.' },
  { id: 'final-date', label: 'Final date', description: 'Uses the level on the one final date.' },
]
const underlierOptions = [
  { id: 'basket', label: 'Basket', description: 'Several assets whose changes are combined into one return.', available: true },
  { id: 'none', label: 'None', description: 'No term reads one: the product repays principal, with any coupon that does not test a level.', available: true },
  { id: 'rate', label: 'Rate', description: 'An interest rate, read as a level on the final date.', available: true },
  { id: 'single', label: 'Single', description: 'One asset.', available: true },
] as const
const basketReturnOptions = [
  { id: 'weighted', label: 'Weighted', description: 'Adds up each asset’s return times its weight.', available: true },
  { id: 'rank-weighted', label: 'Rank-weighted', description: 'Adds up the assets’ returns, ranked from best to worst, each times the weight of its rank.', available: true },
  { id: 'worst-of', label: 'Worst of', description: 'Uses the return of the asset that performs worst.', available: true },
  { id: 'best-of', label: 'Best of', description: 'Uses the return of the asset that performs best.', available: true },
] as const
const assetOptions: ReadonlyArray<{ id: AssetKind; label: string }> = [
  { id: 'equity-index', label: 'Equity index' },
  { id: 'equity', label: 'Equity' },
  { id: 'strategy-index', label: 'Strategy index' },
  { id: 'fund', label: 'Exchange-traded fund' },
]
const [startingComponent] = startingProduct.underlier.components
const assetKind = ref<AssetKind>(startingComponent.asset.kind)
const assetName = ref(startingComponent.asset.name)
const principal = ref(startingProduct.principalAmount)
const wrapper = ref<Wrapper>(startingProduct.wrapper)
const termMonths = ref(startingProduct.term.months)
// An autocall tests the underlier on the reviews of a schedule. The level on each review before the last is a scenario input.
const redemptionKind = ref<'bullet' | 'early-redemption'>('bullet')
// The mechanisms of an early redemption. At least one is always ticked, so the list is never empty.
const autocallTicked = ref(true)
const issuerTicked = ref(false)
// Amortization is the only mechanism of its redemption in this reference, so ticking it unticks the calls, and ticking a call unticks it.
const amortizeTicked = ref(false)
// A holder put has its own reviews, which start at a frequency that suits the term, as a call's do.
const putTicked = ref(false)
const chosenPutFrequency = ref<ReviewFrequency | null>(null)
const putFrequency = computed<ReviewFrequency>({
  get: () => chosenPutFrequency.value ?? suggestedFrequency(termMonths.value),
  set: (frequency) => { chosenPutFrequency.value = frequency },
})
const chosenPutFirstReviewMonth = ref<number | null>(null)
const putFirstReviewMonth = computed<number>({
  get: () => chosenPutFirstReviewMonth.value ?? monthsPerReview[putFrequency.value],
  set: (month) => { chosenPutFirstReviewMonth.value = month },
})
// The reviews start at a frequency that suits the term, and follow it as the term changes until the reader chooses one.
const chosenFrequency = ref<ReviewFrequency | null>(null)
const reviewFrequency = computed<ReviewFrequency>({
  get: () => chosenFrequency.value ?? suggestedFrequency(termMonths.value),
  set: (frequency) => { chosenFrequency.value = frequency },
})
// An autocall's reviews are at a frequency, or on months the reader lists (docs/autocall-observation-schedule.md). The listed months are
// kept as typed, so a half-written list stays in the field; each entry that is not a number reaches validation as one that is not whole.
const statedSchedule = ref(false)
const statedMonthsText = ref('12')
const statedMonths = computed(() => monthsFrom(statedMonthsText.value))
const reviewChoice = computed<ReviewFrequency | 'stated'>({
  get: () => (statedSchedule.value ? 'stated' : reviewFrequency.value),
  set: (choice) => {
    statedSchedule.value = choice === 'stated'
    if (choice !== 'stated') reviewFrequency.value = choice
  },
})
const triggerPercent = ref(100)
const callAmountPercent = ref(8)
// An issuer call has its own terms. Its call amount starts at zero: the two public notes read pay no premium on a call, and an
// autocall's starting amount is a teaching choice that should not carry over to it.
const issuerAmountPercent = ref(0)
const issuerAmountBasis = ref<'flat' | 'per-year'>('flat')
const chosenIssuerFrequency = ref<ReviewFrequency | null>(null)
const issuerFrequency = computed<ReviewFrequency>({
  get: () => chosenIssuerFrequency.value ?? suggestedFrequency(termMonths.value),
  set: (frequency) => { chosenIssuerFrequency.value = frequency },
})
const chosenIssuerFirstReviewMonth = ref<number | null>(null)
const issuerFirstReviewMonth = computed<number>({
  get: () => chosenIssuerFirstReviewMonth.value ?? monthsPerReview[issuerFrequency.value],
  set: (month) => { chosenIssuerFirstReviewMonth.value = month },
})
// The issuer call's reviews can be on listed months too, kept apart from the autocall's (docs/issuer-call-stated-months.md).
const issuerStatedSchedule = ref(false)
const issuerStatedMonthsText = ref('12')
const monthsFrom = (text: string) => text.split(/[\s,]+/).filter(Boolean).map(Number)
const issuerReviewChoice = computed<ReviewFrequency | 'stated'>({
  get: () => (issuerStatedSchedule.value ? 'stated' : issuerFrequency.value),
  set: (choice) => {
    issuerStatedSchedule.value = choice === 'stated'
    if (choice !== 'stated') issuerFrequency.value = choice
  },
})
const issuerSchedule = computed<CallSchedule>(() => (issuerStatedSchedule.value ? { months: monthsFrom(issuerStatedMonthsText.value) } : { frequency: issuerFrequency.value }))
// The first call review starts one period in and follows the frequency until the reader chooses a month.
const chosenFirstReviewMonth = ref<number | null>(null)
const firstReviewMonth = computed<number>({
  get: () => chosenFirstReviewMonth.value ?? monthsPerReview[reviewFrequency.value],
  set: (month) => { chosenFirstReviewMonth.value = month },
})
const triggerStepPercent = ref(0)
const adjustmentFactorPercent = ref(100)
const callAmountBasis = ref<'flat' | 'per-year'>('flat')
const callOnFinal = ref(false)
// A coupon on its own reviews, and when it is paid: non-contingent, on every review, or contingent, on a review at or above its
// barrier. Its terms keep their last values while it is off, and the barrier and memory theirs while it is non-contingent.
const couponSelected = ref(false)
const couponCondition = ref<'non-contingent' | 'contingent' | 'range-accrual'>('non-contingent')
const contingentCoupon = computed(() => couponSelected.value && couponCondition.value === 'contingent')
// A range accrual pays each review in proportion to the days its reference was in range. Its terms keep their values while it is off.
const rangeAccrualCoupon = computed(() => couponSelected.value && couponCondition.value === 'range-accrual')
const accrualReference = ref('Synthetic 10-year rate')
const accrualBoundPercent = ref(5)
const accrualLowerWanted = ref(false)
const accrualLowerPercent = ref(0)
const settlementKind = ref<Settlement>('cash')
const couponRatePercent = ref(firstFeatureValues.coupon)
const couponBarrierPercent = ref(firstFeatureValues.couponBarrier)
const couponMemory = ref(false)
// How the coupon's rate is set: fixed, or floating from a reference rate. The floating terms keep their values while the rate is fixed.
const couponRateKind = ref<'fixed' | 'floating'>('fixed')
const floatingCoupon = computed(() => couponSelected.value && couponRateKind.value === 'floating')
const referenceName = ref('Synthetic overnight rate')
const spreadPercent = ref(2.75)
const floorPercent = ref(0)
const capWanted = ref(false)
const capRatePercent = ref(7)
// A fixed rate for an initial period, before the floating rate. It is in effect only on a floating, non-contingent coupon; its values are
// kept while it is not, and the structure then leaves it out.
const initialFixedWanted = ref(false)
const initialFixedPercent = ref(5)
const initialFixedMonths = ref(12)
const initialFixed = computed(() => initialFixedWanted.value && floatingCoupon.value && couponCondition.value === 'non-contingent')
// The coupon's reviews start at a frequency that suits the term, as the call's do, and follow it until the reader chooses one.
const chosenCouponFrequency = ref<ReviewFrequency | null>(null)
const couponFrequency = computed<ReviewFrequency>({
  get: () => chosenCouponFrequency.value ?? suggestedFrequency(termMonths.value),
  set: (frequency) => { chosenCouponFrequency.value = frequency },
})
// Copies the call's frequency to the coupon once. The two stay separate terms, so changing one later leaves the other.
const copyCallReviews = () => {
  if (callFrequency.value === undefined) return
  beginGesture()
  couponFrequency.value = callFrequency.value
}
const amortized = computed(() => redemptionKind.value === 'early-redemption' && amortizeTicked.value)
const autocalled = computed(() => redemptionKind.value === 'early-redemption' && autocallTicked.value && !amortizeTicked.value)
const issuerCalled = computed(() => redemptionKind.value === 'early-redemption' && issuerTicked.value && !amortizeTicked.value)
const puttable = computed(() => redemptionKind.value === 'early-redemption' && putTicked.value && !amortizeTicked.value)
// Whether a mechanism is the only one ticked, which cannot be unticked: Bullet is the choice for no early redemption.
const onlyMechanism = (kind: 'autocall' | 'issuer' | 'put') => [autocalled.value, issuerCalled.value, puttable.value].filter(Boolean).length === 1 && (kind === 'autocall' ? autocalled.value : kind === 'issuer' ? issuerCalled.value : puttable.value)
// Ticking amortization unticks the calls and, when the product has no coupon, adds a fixed one, whose interest each instalment pays.
// Unticking it leaves the autocall ticked, or the issuer call on a rank-weighted basket, so an early redemption always has a mechanism.
const setAmortizing = (ticked: boolean) => {
  amortizeTicked.value = ticked
  if (ticked) {
    autocallTicked.value = false
    issuerTicked.value = false
    putTicked.value = false
    if (!couponSelected.value) {
      couponSelected.value = true
      couponCondition.value = 'non-contingent'
      couponRateKind.value = 'fixed'
    }
  } else if (!issuerTicked.value && !putTicked.value) (noUnderlier.value || rankWeighted.value ? issuerTicked : autocallTicked).value = true
}
const setCall = (call: 'autocall' | 'issuer' | 'put', ticked: boolean) => {
  if (call === 'autocall') autocallTicked.value = ticked
  else if (call === 'issuer') issuerTicked.value = ticked
  else putTicked.value = ticked
  if (ticked) amortizeTicked.value = false
}
// Both read the reviews of a schedule: an autocall tests a level on each, and an issuer call is the issuer's choice of one.
const scheduled = computed(() => autocalled.value || issuerCalled.value)
// Any mechanism that can end the product before maturity in whole: a call, or the holder's put.
const endsEarly = computed(() => scheduled.value || puttable.value)
// The calls the coupon can copy its reviews from: the autocall's when there is one.
// Stated months are not a frequency, so a call on them is passed over, and with no other call there is nothing to copy.
const callFrequency = computed<ReviewFrequency | undefined>(() => (autocalled.value && !statedSchedule.value ? reviewFrequency.value : issuerCalled.value && !issuerStatedSchedule.value ? issuerFrequency.value : undefined))
// The issuer's choice in a scenario: the number of the review it calls on, or null when it does not call.
const issuerCallsOn = ref<number | null>(null)
// The holder's choice in a scenario: the number of the put review it puts on, or null when it does not put, and the level on that review,
// as last edited. Until the reader sets one, the level is 110% of the initial level, as the starting final level is.
const holderPutsOn = ref<number | null>(null)
const putLevelInput = ref<number>()
const reviewLevelInputs = ref<Record<number, number>>({})
// The reference rate a year, in percent, for each review of a floating coupon, by month. A review not set by hand takes the starting rate.
const referenceRateInputs = ref<Record<number, number>>({})
const startingReferenceRatePercent = 4
// The share of days in range, in percent, for each review of a range accrual, by month. A review not set by hand is entirely in range.
const accrualShareInputs = ref<Record<number, number>>({})
const startingAccrualSharePercent = 100
// A schedule with many reviews is allowed, but each review is a level to set, so the reader is told what a coarser one would give.
const reviewNudge = computed(() => {
  const count = autocalled.value && !statedSchedule.value ? reviewCount({ term: { months: termMonths.value }, schedule: { frequency: reviewFrequency.value }, firstMonth: firstReviewMonth.value }) : undefined
  if (count === undefined || count <= 24) return ''
  const suggested = suggestedFrequency(termMonths.value)
  // Counted from the chosen first review; when that month does not fit the coarser frequency, from its own first review, which the nudge names.
  const fromChosen = reviewCount({ term: { months: termMonths.value }, schedule: { frequency: suggested }, firstMonth: chosenFirstReviewMonth.value ?? undefined })
  const suggestedCount = fromChosen ?? reviewCount({ term: { months: termMonths.value }, schedule: { frequency: suggested } })
  if (suggestedCount === undefined || suggestedCount >= count) return ''
  const label = reviewFrequencyOptions.find(({ id }) => id === suggested)!.label.toLowerCase()
  const from = fromChosen === undefined ? ` from month ${monthsPerReview[suggested]}` : ''
  return `${count} reviews is a lot to set by hand. ${label[0].toUpperCase()}${label.slice(1)} reviews${from} would give ${suggestedCount}.`
})
// For a basket the level of each asset on each review, review by review, in the order of the assets.
const reviewAssetInputs = ref<Record<number, number[]>>({})
// A term of whole years is also shown in years, as term sheets often state it.
const termYears = computed(() => Number.isInteger(termMonths.value) && termMonths.value > 0 && termMonths.value % 12 === 0 ? `${termMonths.value / 12} year${termMonths.value === 12 ? '' : 's'}` : null)
// The level on the pricing date. With a fixed initial level it is the stated term; with lookback it is the first observed
// level, a scenario input. Keeping one value means switching between the two keeps the reader's number.
const initialLevel = ref(startingInitialLevel)
const initialKind = ref<InitialDetermination['kind']>(startingProduct.underlier.determination.initial.kind)
const lookbackCount = ref(firstLookbackMoves.length)
const finalKind = ref<FinalDetermination['kind']>(startingProduct.underlier.determination.final.kind)
const observationCount = ref(firstObservationCount)
// A cliquet's terms, kept while another final determination is chosen.
const startingResets: ReviewFrequency = 'quarterly'
const startingPeriodicCapPercent = 5
const resetFrequency = ref<ReviewFrequency>(startingResets)
const periodicCapPercent = ref(startingPeriodicCapPercent)
// A product none of whose terms reads an underlier can have none. The single asset's terms are kept while it has none.
type UnderlierChoice = Underlier['kind'] | 'none'
const underlierKind = ref<UnderlierChoice>(startingProduct.underlier.kind)
const noUnderlier = computed(() => underlierKind.value === 'none')
const isBasket = computed(() => underlierKind.value === 'basket')
// A rate is read as a level on the final date, by a tiered range return only. Its name and the rate on the final date are kept while
// another underlier is chosen; the rate is a scenario input, not a term.
const isRate = computed(() => underlierKind.value === 'rate')
const startingRateName = 'Synthetic 6-month rate'
const rateName = ref(startingRateName)
const startingFinalRatePercent = 5.375
const finalRatePercent = ref(startingFinalRatePercent)
// How a basket's asset returns make its return. Weights are kept while another rule is chosen, and are not part of the note then.
const basketReturnKind = ref<BasketReturn['kind']>('weighted')
const weighted = computed(() => basketReturnKind.value === 'weighted')
const rankWeighted = computed(() => isBasket.value && basketReturnKind.value === 'rank-weighted')
// The weight of each rank, best first, one for each asset. They are kept while another rule is chosen, as the assets' weights are.
const startingRankWeightPercents = (count: number) => [70, 30, ...Array.from({ length: count - 2 }, () => 0)]
const rankWeightPercents = ref(startingRankWeightPercents(2))
const rankWeightLabels = computed(() => rankNames(rankWeightPercents.value.length).map((name) => name[0].toUpperCase() + name.slice(1)))
// The terms of each asset in a basket, in order. While the note tracks a basket, the single asset's terms above are not read.
interface BasketAsset { kind: AssetKind; name: string; initialLevel: number; weightPercent: number }
const basketAssets = ref<BasketAsset[]>([])
// Hypothetical observed levels of each asset in a basket, in date order, as last edited. They are scenario inputs, not note terms.
const basketLevels = ref<number[][]>([])
// The asset a basket adds the first time one is built, beside the single asset: a synthetic equity on its own scale.
const secondAsset = { kind: 'equity' as const, name: 'Synthetic Co', initialLevel: 40 }
const withEqualWeights = (assets: BasketAsset[]) => {
  const weights = equalWeights(assets.length)
  return assets.map((asset, index) => ({ ...asset, weightPercent: Math.round(weights[index] * 1000000) / 10000 }))
}
// A basket starts from the single asset, as its first asset, and keeps the other assets from the last time it was built.
// Returning to a single asset keeps the first one. Lookback is not modelled on a basket, so a basket's initial levels are fixed.
// A rate and no underlier keep the single asset's terms, so moving between either and a single asset changes nothing else.
function setUnderlierKind(kind: UnderlierChoice) {
  beginGesture()
  // A cliquet is measured on a single underlier only, so a basket or a rate starts from the level on the final date.
  if (kind !== 'single' && finalKind.value === 'cliquet') finalKind.value = 'final-date'
  if (kind === 'rate' || (kind !== 'basket' && !isBasket.value)) { /* nothing to carry over */ } else if (kind === 'basket') {
    const first = { kind: assetKind.value, name: assetName.value, initialLevel: initialLevel.value }
    const others = basketAssets.value.slice(1)
    basketAssets.value = others.length ? [{ ...basketAssets.value[0], ...first }, ...others] : withEqualWeights([{ ...first, weightPercent: 0 }, { ...secondAsset, weightPercent: 0 }])
    // The second asset starts with the same return on every date as the single asset, so the basket starts where the asset was.
    const otherLevels = basketLevels.value.slice(1)
    basketLevels.value = [observations.value, ...(otherLevels.length ? otherLevels : [observations.value.map((level) => Math.round(level / initialLevel.value * secondAsset.initialLevel * 100) / 100)])]
    initialKind.value = 'given'
    // The rule is kept from the last basket, unless something chosen since cannot be combined with it.
    if (basketReturnKind.value === 'rank-weighted' && rankWeightedBlockedReason.value) basketReturnKind.value = 'weighted'
  } else {
    const [first] = basketAssets.value
    assetKind.value = first.kind
    assetName.value = first.name
    initialLevel.value = first.initialLevel
    observedLevels.value = basketObservations.value[0]
  }
  underlierKind.value = kind
}
// A new asset starts flat, at its initial level on every date. Adding or removing an asset gives every asset an equal weight again. The
// rank weights keep their total: a new last rank has 0%, and a rank that goes gives its weight to the one above.
function addAsset() {
  beginGesture()
  const names = new Set(basketAssets.value.map(({ name }) => name))
  let n = basketAssets.value.length + 1
  while (names.has(`Synthetic Asset ${n}`)) n++
  basketAssets.value = withEqualWeights([...basketAssets.value, { kind: 'equity', name: `Synthetic Asset ${n}`, initialLevel: 100, weightPercent: 0 }])
  basketLevels.value = [...basketObservations.value, basketObservations.value[0].map(() => 100)]
  rankWeightPercents.value = [...rankWeightPercents.value, 0]
}
function removeAsset(index: number) {
  beginGesture()
  basketAssets.value = withEqualWeights(basketAssets.value.filter((_, i) => i !== index))
  basketLevels.value = basketObservations.value.filter((_, i) => i !== index)
  const ranks = rankWeightPercents.value
  rankWeightPercents.value = [...ranks.slice(0, -2), Math.round((ranks.at(-2)! + ranks.at(-1)!) * 1e6) / 1e6]
  reviewAssetInputs.value = Object.fromEntries(Object.entries(reviewAssetInputs.value).map(([month, levels]) => [month, levels.filter((_, i) => i !== index)]))
}
// The final level as observed levels give it, which is every way a basket's is measured.
const levelDetermination = computed<LevelDetermination>(() => finalKind.value === 'averaging' ? { kind: 'averaging', observationCount: observationCount.value } : { kind: 'final-date' })
const determination = computed<Determination>(() => ({
  initial: initialKind.value === 'lookback' ? { kind: 'lookback', observationCount: lookbackCount.value } : { kind: 'given', level: initialLevel.value },
  final: finalKind.value === 'cliquet' ? { kind: 'cliquet', resets: { frequency: resetFrequency.value }, periodicCap: fractionFrom(periodicCapPercent.value) } : levelDetermination.value,
}))
const lookingBack = computed(() => initialKind.value === 'lookback')
const averaging = computed(() => finalKind.value === 'averaging')
const cliquetSelected = computed(() => finalKind.value === 'cliquet')
// Hypothetical levels after pricing, in date order, as last edited. They are a scenario input, not a note term. The first
// time lookback is chosen they start from the pricing-date level as it is then.
const lookbackLevels = ref<number[]>([])
watch(initialKind, (kind) => {
  if (kind === 'lookback' && !lookbackLevels.value.length) lookbackLevels.value = firstLookbackMoves.map((move) => Math.round(initialLevel.value * (1 + move)))
})
// Hypothetical observed levels, in date order, as last edited. They are a scenario input, not a note term.
const observedLevels = ref<number[]>([startingFinalLevel])

// The part of the note the reader is looking at. It highlights that part's outline row, sentence phrase, JSON lines and chart elements.
const selected = ref<ConceptId>('payoff')
const select = (concept: ConceptId) => { selected.value = concept }
const conceptColors: Record<ConceptId, string> = { wrapper: '#4f6fae', redemption: '#2e8b83', 'adjustment-factor': '#5b8a72', schedule: '#2c8ea3', trigger: '#1f8a70', 'trigger-step': '#7a9a1e', 'call-amount': '#0f766e', 'final-call': '#3d7ea6', 'first-review': '#4d7c9b', autocall: '#1f7a8c', 'issuer-call': '#5c6bc0', 'issuer-schedule': '#5a7fb5', 'issuer-first-review': '#6a78a8', 'issuer-call-amount': '#4f5bab', 'holder-put': '#7b5ea7', 'put-schedule': '#6a6fb0', 'put-first-review': '#80679f', amortization: '#3b7d5c', coupon: '#b5446e', 'coupon-schedule': '#9b4d7a', 'coupon-barrier': '#8a5a00', memory: '#55708a', underlier: '#7a5cb5', asset: '#9c6ade', determination: '#b7791f', 'initial-level': '#8b4f2b', 'final-level': '#6b6412', 'basket-return': '#5f5aa2', payoff: '#42536d', protection: '#2369bd', 'minimum-return': '#4338ca', 'fixed-payment': '#a61e4d', 'digital-return': '#c2255c', 'digital-barrier': '#087f5b', 'tiered-range': '#b8577e', upside: '#2b8a3e', 'measured-from': '#5c7f1a', downside: '#d9480f', cap: '#a23b8c', buffer: '#1aa3b8', barrier: '#9775fa', 'absolute-return': '#d4a017', settlement: '#8d5a3b' }
const conceptStyle = (concept: ConceptId) => ({ '--c': conceptColors[concept] })
const highlighted = (concept: ConceptId) => isHighlighted(selected.value, concept)

// Payoff features are added one at a time to a payoff that starts with none. A removed feature keeps its last value.
// A buffer, barrier or absolute return belongs to downside participation and a cap or upside barrier to upside participation, so each is added under its direction.
// A rebate belongs to the upside barrier.
type FeatureId = 'tiered-range' | 'absolute-both' | 'absolute-return' | 'conditional' | 'barrier' | 'buffer' | 'cap' | 'digital' | 'downside' | 'fixed' | 'minimum' | 'protection' | 'rebate' | 'upside-barrier' | 'upside'
const payoffFeatures: ReadonlyArray<{ id: FeatureId; label: string; description: string; available: boolean; requires?: ParticipationDirection }> = [
  { id: 'absolute-return', label: 'Absolute return', description: 'Pays a fall within the buffer, or ending above the downside barrier, as a gain.', available: true, requires: 'downside' },
  { id: 'absolute-both', label: 'Absolute return (both directions)', description: 'Pays the absolute value of the underlier’s return, a rise or a fall alike, until it goes beyond the feature’s lower or upper barrier. After that it pays a fixed return, or only principal.', available: true },
  { id: 'buffer', label: 'Buffer', description: 'Protects against an initial portion of underlier losses.', available: true, requires: 'downside' },
  { id: 'cap', label: 'Cap', description: 'Limits the return upside participation can add.', available: true, requires: 'upside' },
  { id: 'conditional', label: 'Conditional return', description: 'Pays a fixed return once either barrier is reached, in place of the absolute return.', available: true },
  { id: 'digital', label: 'Digital', description: 'Pays a predefined amount if a stated condition is met.', available: true },
  { id: 'barrier', label: 'Downside barrier', description: 'Downside participation applies only if the underlier ends below a stated level.', available: true, requires: 'downside' },
  { id: 'downside', label: 'Downside participation', description: 'Negative underlier return is multiplied by the downside participation rate until the protection floor applies.', available: true },
  { id: 'fixed', label: 'Fixed payment', description: 'Pays a stated share of principal at maturity, whatever the underlier does, on top of the rest of the payoff.', available: true },
  { id: 'minimum', label: 'Minimum return', description: 'Sets the lowest return paid on principal, whatever the underlier does.', available: true },
  { id: 'protection', label: 'Principal protection', description: 'Sets the minimum contractual maturity payment as a percentage of principal.', available: true },
  { id: 'rebate', label: 'Rebate', description: 'Pays a fixed return in place of upside participation once the upside barrier is reached.', available: true },
  { id: 'upside-barrier', label: 'Upside barrier', description: 'Upside participation applies only if the underlier ends below a stated level. With principal protection, the payoff is what sellers call a shark fin.', available: true, requires: 'upside' },
  { id: 'upside', label: 'Upside participation', description: 'Positive underlier return is multiplied by the upside participation rate.', available: true },
  { id: 'tiered-range', label: 'Tiered range return', description: 'Pays a fixed return that depends on which of several nested ranges the underlier ends in, highest in the narrowest, and principal outside them.', available: true },
]
const participationLabels: Record<ParticipationDirection, string> = { downside: 'Downside participation', upside: 'Upside participation' }
const participationPercent = reactive<Record<ParticipationDirection, number>>({ downside: firstFeatureValues.downside, upside: firstFeatureValues.upside })
const selectedParticipation = reactive<Record<ParticipationDirection, boolean>>({ downside: false, upside: false })
const protectionSelected = ref(false)
const protectionPercent = ref(firstFeatureValues.protection)
const capSelected = ref(false)
const capPercent = ref(firstFeatureValues.cap)
const bufferSelected = ref(false)
const bufferPercent = ref(firstFeatureValues.buffer)
const barrierSelected = ref(false)
const barrierPercent = ref(firstFeatureValues.barrier)
const upsideBarrierSelected = ref(false)
const upsideBarrierPercent = ref(firstFeatureValues.upsideBarrier)
const rebateSelected = ref(false)
const rebatePercent = ref(firstFeatureValues.rebate)
const absoluteSelected = ref(false)
const absolutePercent = ref(firstFeatureValues.absoluteReturn)
// When each barrier is observed. Daily close reads the lowest or highest closing level from pricing to the final date.
const barrierObservation = ref<BarrierObservation>('final')
const upsideBarrierObservation = ref<BarrierObservation>('final')
// Hypothetical lowest and highest closes, as last edited: scenario inputs, not note terms. Left unset, no close goes beyond the
// levels the scenario already states.
const lowestCloseInput = ref<number>()
const highestCloseInput = ref<number>()
const dailyDownside = computed(() => barrierSelected.value && barrierObservation.value === 'daily-close')
const dailyUpside = computed(() => upsideBarrierSelected.value && upsideBarrierObservation.value === 'daily-close')
const dailyDigital = computed(() => digitalSelected.value && digitalObservation.value === 'daily-close')
// The lowest close is read by a daily downside, lower or digital barrier, the highest by a daily upside or upper barrier.
const lowestCloseWanted = computed(() => dailyDownside.value || dailyDigital.value || (bothWaysSelected.value && lowerObservation.value === 'daily-close'))
const highestCloseWanted = computed(() => dailyUpside.value || (bothWaysSelected.value && upperObservation.value === 'daily-close'))
const dailySelected = computed(() => lowestCloseWanted.value || highestCloseWanted.value)
// A daily barrier other than the downside one, which an autocall and a contingent coupon cannot be beside.
const otherDailySelected = computed(() => dailyUpside.value || dailyDigital.value || bothWaysSelected.value)
// Why a barrier cannot be observed daily, or null when it can: the same rules productIssues enforces.
// A barrier read on the lowest close, downside or digital, may be observed daily on a worst-of or a weighted basket too.
const dailyBlockedReason = (barrier: ParticipationDirection | 'digital') => {
  // The downside barrier can be beside an autocall and a contingent coupon: no public note was found with another daily barrier beside
  // them, or with any beside an issuer call.
  if (issuerCalled.value) return 'Not with an issuer call'
  if (barrier !== 'downside' && autocalled.value) return 'Not with an autocall'
  if (barrier !== 'downside' && contingentCoupon.value) return 'Not with a contingent coupon'
  if (barrier === 'upside' && (lookingBack.value || isBasket.value)) return 'Not with lookback or a basket'
  if (barrier !== 'upside' && (lookingBack.value || (isBasket.value && (basketReturnKind.value === 'best-of' || rankWeighted.value)))) return 'Not with lookback, or a best-of or rank-weighted basket'
  if (barrier === 'downside' && absoluteSelected.value) return 'Not with absolute return'
  if (barrier === 'digital' && measuredFromDigital.value && selectedParticipation.upside) return 'Not with upside measured from the digital return'
  return null
}
const minimumSelected = ref(false)
const minimumPercent = ref(firstFeatureValues.minimum)
const fixedSelected = ref(false)
const fixedPercent = ref(firstFeatureValues.fixedPayment)
// A digital return: a fixed return on principal, paid as a floor at or above its barrier, which it owns. The barrier is read on the final date or on every close.
const digitalSelected = ref(false)
// Whether upside participation is measured from the digital return. It has no terms of its own, and needs a digital return.
const measuredFromDigital = ref(false)
const digitalObservation = ref<BarrierObservation>('final')
const digitalPercent = ref(firstFeatureValues.digital)
const digitalBarrierPercent = ref(firstFeatureValues.digitalBarrier)
// Barrier absolute return: a payoff of its own with a lower and an upper barrier, each with its own level and observation, and an
// optional conditional return. Both barriers are observed on every close at first, as the public notes are.
const bothWaysSelected = ref(false)
const bothWaysRate = ref(firstFeatureValues.absoluteReturn)
const lowerBarrierPercent = ref(firstFeatureValues.lowerBarrier)
const upperBarrierPercent = ref(firstFeatureValues.upperBarrier)
const lowerObservation = ref<BarrierObservation>('daily-close')
const upperObservation = ref<BarrierObservation>('daily-close')
const conditionalSelected = ref(false)
const conditionalPercent = ref(firstFeatureValues.conditional)
// A tiered range return: a payoff of its own, with nested ranges narrowest first, each with the return it pays. The ranges keep their last
// values while it is off. They start as the ranges of the crude oil note in docs/wedding-cake.md.
interface TierRow { lowerPercent: number; upperPercent: number; amountPercent: number }
const tieredSelected = ref(false)
const startingTiers: TierRow[] = [{ lowerPercent: 85, upperPercent: 120, amountPercent: 15 }, { lowerPercent: 70, upperPercent: 135, amountPercent: 7.5 }, { lowerPercent: 55, upperPercent: 150, amountPercent: 5 }]
const tierRows = ref<TierRow[]>(startingTiers.map((row) => ({ ...row })))
// On a rate the ranges are rates a year, kept apart from the ranges on a level, so changing the underlier does not read one as the other.
// They start as the ranges of the LIBOR note in docs/wedding-cake.md.
const startingRateTiers: TierRow[] = [{ lowerPercent: 5.25, upperPercent: 5.5, amountPercent: 10 }, { lowerPercent: 5.125, upperPercent: 5.625, amountPercent: 8 }, { lowerPercent: 4.75, upperPercent: 5.75, amountPercent: 6 }]
const rateTierRows = ref<TierRow[]>(startingRateTiers.map((row) => ({ ...row })))
const activeTiers = computed(() => (isRate.value ? rateTierRows : tierRows))
// A new range is wider than the widest, by 5 points each side on a level or a quarter of a point on a rate, and pays half its return,
// so the ranges still nest and fall outwards.
const addTier = () => {
  beginGesture()
  const rows = activeTiers.value
  const step = isRate.value ? 0.25 : 5
  const last = rows.value.at(-1) ?? (isRate.value ? startingRateTiers : startingTiers)[0]
  rows.value = [...rows.value, { lowerPercent: isRate.value ? last.lowerPercent - step : Math.max(last.lowerPercent - step, 1), upperPercent: last.upperPercent + step, amountPercent: Math.round(last.amountPercent * 50) / 100 }]
}
const removeTier = (index: number) => {
  beginGesture()
  const rows = activeTiers.value
  rows.value = rows.value.filter((_, i) => i !== index)
}
const selectedDirections = computed(() => (['downside', 'upside'] as ParticipationDirection[]).filter((direction) => selectedParticipation[direction]))
const isAdded = (id: FeatureId) => id === 'tiered-range' ? tieredSelected.value : id === 'digital' ? digitalSelected.value : id === 'absolute-both' ? bothWaysSelected.value : id === 'conditional' ? conditionalSelected.value : id === 'protection' ? protectionSelected.value : id === 'minimum' ? minimumSelected.value : id === 'fixed' ? fixedSelected.value : id === 'cap' ? capSelected.value : id === 'buffer' ? bufferSelected.value : id === 'barrier' ? barrierSelected.value : id === 'upside-barrier' ? upsideBarrierSelected.value : id === 'rebate' ? rebateSelected.value : id === 'absolute-return' ? absoluteSelected.value : id === 'downside' || id === 'upside' ? selectedParticipation[id] : false
// Why a feature cannot be added yet, or null when it can: it needs its direction first, a buffer and a barrier are not combined,
// and absolute return pays the falls a buffer or barrier keeps from downside participation, so it needs one of them.
// A deposit is repaid in full, so it takes nothing that could pay less than principal; a minimum return is on deposits only.
const depositExcludes: ReadonlyArray<FeatureId> = ['downside', 'buffer', 'barrier', 'protection', 'digital', 'fixed', 'tiered-range']
// Why a redemption cannot be chosen, or null: the same rules productIssues enforces. The one already chosen stays available.
const redemptionBlockedReason = (id: string) => {
  if (id === 'early-redemption' && cliquetSelected.value) return 'not with a cliquet'
  if (id === 'early-redemption' && fixedSelected.value) return 'not with a fixed payment'
  if (id === 'early-redemption' && !scheduled.value && otherDailySelected.value) return 'not with a daily barrier'
  return null
}
// Why a holder put cannot be ticked, or null: the same rules productIssues enforces, in short. Once ticked it stays available, and the
// issues on its row say what no longer fits.
const putBlockedReason = computed(() => {
  if (puttable.value) return null
  const { payoff, underlier: chosen } = note.value
  const rates = payoff.participations.map(({ direction, rate }) => `${direction}:${rate}`).sort().join(' ')
  const plain = payoff.participations.every((participation) => participation.direction === 'downside'
    ? participation.buffer === undefined && participation.barrier === undefined && participation.absoluteReturn === undefined
    : participation.barrier === undefined && participation.cap === undefined && participation.measuredFrom === undefined)
  if (rates !== 'downside:1 upside:1' || !plain || payoff.principalProtection !== undefined || payoff.digitalReturn !== undefined || payoff.barrierAbsoluteReturn !== undefined || payoff.minimumReturn !== undefined || payoff.fixedPayment !== undefined) return 'needs a tracker: 100% each way, nothing else'
  if (chosen?.kind === 'basket' && chosen.determination.basketReturn.kind !== 'weighted') return 'weighted baskets only'
  if (chosen !== undefined && chosen.kind !== 'rate' && chosen.determination.final.kind === 'averaging') return 'not with averaging'
  if (note.value.settlement === 'delivery') return 'not with delivery'
  return null
})
// Why an autocall cannot be ticked, or null: its trigger tests an underlier, a rate has no initial level for it, and a rank-weighted basket is read on the final date only.
const autocallBlockedReason = computed(() => noUnderlier.value ? 'needs an underlier' : isRate.value ? 'not with a rate underlier' : rankWeighted.value ? 'not with a rank-weighted basket' : null)
// Why a contingent coupon cannot be chosen, or null: a daily barrier other than the downside one, a rate underlier, which has no initial level for its barrier, or a
// rank-weighted basket, which is read on the final date only.
const couponBlockedReason = computed(() => cliquetSelected.value ? 'not with a cliquet' : otherDailySelected.value ? 'not with a daily barrier' : autocallBlockedReason.value)
// Why an issuer call cannot be ticked, or null: no public note was found with one beside a daily barrier. Once ticked it stays available.
const issuerBlockedReason = computed(() => !issuerCalled.value && dailySelected.value ? 'not with a daily barrier' : null)
// Early redemption with no underlier, on a rate or on a rank-weighted basket starts with an issuer call, since an autocall cannot read any of them.
watch(redemptionKind, (kind) => {
  // A put ticked before is dropped with no underlier and on a rank-weighted basket too, which take none.
  const takesNoPut = noUnderlier.value || rankWeighted.value
  if (kind === 'early-redemption' && autocallBlockedReason.value && (autocallTicked.value || (takesNoPut && putTicked.value))) {
    autocallTicked.value = false
    if (takesNoPut) putTicked.value = false
    issuerTicked.value = true
  }
  // An issuer call ticked before is dropped beside a daily barrier, which takes an autocall only.
  if (kind === 'early-redemption' && dailySelected.value && issuerTicked.value) {
    issuerTicked.value = false
    autocallTicked.value = true
  }
})
// Why Contingent cannot be chosen, or null: an initial fixed period too, which no contingent coupon read has.
const contingentBlockedReason = computed(() => couponBlockedReason.value ?? (initialFixed.value ? 'not with an initial fixed period' : null))
// Why Rank-weighted cannot be chosen, or null: what reads the basket before the final date, or needs one asset or a straight line.
const rankWeightedBlockedReason = computed(() => averaging.value ? 'not with averaging' : autocalled.value ? 'not with an autocall' : contingentCoupon.value ? 'not with a contingent coupon' : lowestCloseWanted.value ? 'not with a daily barrier' : puttable.value ? 'not with a holder put' : settlementKind.value === 'delivery' ? 'not with delivery' : null)
// Why Rate cannot be chosen as the underlier, or null: only a tiered range return reads a rate, and an autocall's trigger and a contingent
// coupon's barrier are shares of an initial level, which a rate does not have.
const rateBlockedReason = computed(() => !tieredSelected.value ? 'needs a tiered range return' : autocalled.value ? 'not with an autocall' : contingentCoupon.value ? 'not with a contingent coupon' : null)
// Why the product must have an underlier, or null: the first of its terms that reads one. The rule is the one productIssues enforces.
const noneBlockedReason = computed(() => {
  const [reader] = noUnderlier.value ? [] : underlierReaders(note.value)
  return reader === undefined ? null : `${reader} reads it`
})
// Why a range accrual cannot be chosen, or null: a floating rate, which this reference does not combine with one, or amortization, whose
// level instalments need the same coupon on every review.
const rangeAccrualBlockedReason = computed(() => cliquetSelected.value ? 'not with a cliquet' : couponRateKind.value === 'floating' ? 'not with a floating rate' : amortized.value ? 'not with amortization' : null)
// Why a floating rate cannot be chosen, or null: memory, whose payment of a missed floating coupon is not defined, a range accrual, or
// amortization, whose level instalments need a fixed rate.
const floatingBlockedReason = computed(() => cliquetSelected.value ? 'not with a cliquet' : contingentCoupon.value && couponMemory.value ? 'not with memory' : rangeAccrualCoupon.value ? 'not with a range accrual' : amortized.value ? 'not with amortization' : null)
// A floating rate takes no memory, so choosing one drops memory, which a contingent coupon switched back on would otherwise bring back.
watch(floatingCoupon, (floating) => { if (floating) couponMemory.value = false })
// A coupon switched back on keeps its last condition, unless that condition is now blocked: it then comes back non-contingent.
watch(couponSelected, (selected) => {
  if (selected && ((couponCondition.value === 'contingent' && couponBlockedReason.value) || (couponCondition.value === 'range-accrual' && rangeAccrualBlockedReason.value))) couponCondition.value = 'non-contingent'
})
// Why delivery cannot be chosen, or null: the same rules productIssues enforces, in short. Once chosen it stays available, and the issues say what no longer fits.
const deliveryBlockedReason = computed(() => {
  const { payoff, underlier: chosen } = note.value
  const downside = payoff.participations.find((participation): participation is DownsideParticipation => participation.direction === 'downside')
  if (downside === undefined) return 'needs downside participation'
  if (chosen === undefined || chosen.kind === 'rate' || chosen.components.some(({ asset }) => !deliverable(asset.kind))) return 'stocks or funds only'
  if (chosen.kind === 'basket' && chosen.determination.basketReturn.kind !== 'worst-of') return 'one stock or worst-of'
  if (chosen.determination.final.kind === 'averaging') return 'not with averaging'
  if (cliquetSelected.value) return 'not with a cliquet'
  if (fixedSelected.value) return 'not with a fixed payment'
  if ((payoff.principalProtection ?? 0) > 0) return 'not with protection'
  if (downside.rate * (1 - (downside.buffer ?? 0)) > 1 + 1e-9) return 'downside rate too high'
  return null
})
// The features no public note read shows beside a cliquet: every one but participation, a buffer, principal protection and a fixed payment.
const besideCliquet: ReadonlyArray<FeatureId> = ['upside', 'downside', 'buffer', 'protection', 'fixed']
// And those beside a fixed payment: participation and a buffer.
const besideFixed: ReadonlyArray<FeatureId> = ['upside', 'downside', 'buffer']
// Why a fixed payment cannot be added, or null: the same rules productIssues enforces, in short.
const fixedBlockedReason = () => {
  if (endsEarly.value || amortized.value) return 'Not with early redemption'
  if (adjustmentFactor.value !== undefined) return 'Not with an adjustment factor'
  if (settlementKind.value === 'delivery') return 'Not with delivery'
  if (couponSelected.value) return 'Not with a coupon'
  const other = payoffFeatures.find((feature) => isAdded(feature.id) && !besideFixed.includes(feature.id))
  if (other !== undefined) return `Not with ${other.label.toLowerCase()}`
  return selectedDirections.value.length ? null : 'Needs participation'
}
// Why a cliquet cannot be chosen, or null: the same rules productIssues enforces, in short. Once chosen it stays available, and the
// issues on its row say what no longer fits.
const cliquetBlockedReason = computed(() => {
  if (cliquetSelected.value) return null
  if (underlierKind.value !== 'single') return 'single asset only'
  if (lookingBack.value) return 'not with lookback'
  if (wrapper.value === 'deposit') return 'not on a deposit'
  if (endsEarly.value || amortized.value) return 'not with early redemption'
  if (adjustmentFactor.value !== undefined) return 'not with an adjustment factor'
  if (settlementKind.value === 'delivery') return 'not with delivery'
  if (couponSelected.value && (couponCondition.value !== 'non-contingent' || couponRateKind.value === 'floating')) return 'with a fixed coupon only'
  const other = payoffFeatures.find(({ id }) => isAdded(id) && !besideCliquet.includes(id))
  return other === undefined ? null : `not with ${other.label.toLowerCase()}`
})
const blockedReason = (id: FeatureId) => {
  if (cliquetSelected.value && !besideCliquet.includes(id)) return 'Not with a cliquet'
  if (wrapper.value === 'deposit' && depositExcludes.includes(id)) return 'Not on a deposit'
  if (id === 'fixed' && !fixedSelected.value && fixedBlockedReason()) return fixedBlockedReason()
  if (fixedSelected.value && id !== 'fixed' && !besideFixed.includes(id)) return 'Not with a fixed payment'
  // A holder put needs a tracker: participation both ways and nothing else.
  if (puttable.value && id !== 'upside' && id !== 'downside') return 'Not with a holder put'
  if (wrapper.value !== 'deposit' && id === 'minimum') return 'Deposits only'
  // With no underlier only a floor on principal can be added: every other payoff feature reads one.
  if (noUnderlier.value && id !== 'protection' && id !== 'minimum') return 'Needs an underlier'
  // A rate is read as a level, which only a tiered range return reads.
  if (isRate.value && id !== 'tiered-range') return 'Not with a rate underlier'
  // A tiered range return is a payoff of its own, so no other payoff feature is added beside it. A coupon and a call can be; amortization
  // leaves nothing at maturity for it to apply to.
  if (tieredSelected.value && id !== 'tiered-range') return 'Not with a tiered range return'
  if (id === 'tiered-range') {
    if (hasFeatures.value) return 'Not with other payoff features'
    if (amortized.value) return 'Not with amortization'
  }
  // Barrier absolute return is a payoff of its own: it replaces participation, and has no minimum return, lookback, basket or averaging beside it.
  if (id === 'absolute-both' && selectedDirections.value.length) return 'Not with participation'
  if (id === 'absolute-both' && minimumSelected.value) return 'Not with a minimum return'
  if (id === 'absolute-both' && digitalSelected.value) return 'Not with a digital return'
  if (id === 'absolute-both' && scheduled.value) return autocalled.value ? 'Not with an autocall' : 'Not with an issuer call'
  if (id === 'absolute-both' && contingentCoupon.value) return 'Not with a contingent coupon'
  if (id === 'absolute-both' && (lookingBack.value || isBasket.value || averaging.value)) return 'Not with lookback, a basket or averaging'
  if (id === 'conditional' && !bothWaysSelected.value) return 'Needs absolute return in both directions'
  if (bothWaysSelected.value && (id === 'downside' || id === 'upside' || id === 'minimum' || id === 'digital')) return 'Not with absolute return in both directions'
  const requires = payoffFeatures.find((feature) => feature.id === id)?.requires
  if (requires && !selectedParticipation[requires]) return `Needs ${participationLabels[requires].toLowerCase()}`
  if (id === 'barrier' && bufferSelected.value) return 'Not with a buffer'
  if (id === 'buffer' && barrierSelected.value) return 'Not with a downside barrier'
  // A cap and an upside barrier both limit the gain on a rise, and no public note combining them was verified. A rebate is paid by the upside barrier.
  if (id === 'upside-barrier' && capSelected.value) return 'Not with a cap'
  // No public note combines a digital return with an upside barrier, so they are not combined.
  if (id === 'upside-barrier' && digitalSelected.value) return 'Not with a digital return'
  if (id === 'digital' && upsideBarrierSelected.value) return 'Not with an upside barrier'
  if (id === 'cap' && upsideBarrierSelected.value) return 'Not with an upside barrier'
  if (id === 'rebate' && !upsideBarrierSelected.value) return 'Needs an upside barrier'
  if (id === 'absolute-return' && !bufferSelected.value && !barrierSelected.value) return 'Needs a buffer or downside barrier'
  if (id === 'absolute-return' && dailyDownside.value) return 'Not with a daily downside barrier'
  return null
}
// Why a wrapper cannot be chosen, or null when it can. Switching never removes the reader's terms, so a wrapper is
// unavailable while the payoff has a feature it does not allow.
const wrapperBlockedReason = (id: string) => {
  if (id === 'deposit' && cliquetSelected.value) return 'Not with a cliquet'
  if (id === 'deposit' && fixedSelected.value) return 'Not with a fixed payment'
  if (id === 'deposit' && selectedParticipation.downside) return 'Not with downside participation'
  if (id === 'deposit' && protectionSelected.value) return 'Not with principal protection'
  if (id === 'deposit' && digitalSelected.value) return 'Not with a digital return'
  if (id === 'deposit' && tieredSelected.value) return 'Not with a tiered range return'
  if ((id === 'note' || id === 'certificate') && minimumSelected.value) return 'Not with a minimum return'
  return null
}
const setWrapper = (id: string) => {
  if (id !== 'note' && id !== 'certificate' && id !== 'deposit') return
  beginGesture()
  wrapper.value = id
}
const hasFeatures = computed(() => tieredSelected.value || bothWaysSelected.value || digitalSelected.value || protectionSelected.value || minimumSelected.value || fixedSelected.value || capSelected.value || bufferSelected.value || barrierSelected.value || selectedDirections.value.length > 0)

const paletteOpen = ref(false)
const paletteQuery = ref('')
const paletteRoot = ref<HTMLElement | null>(null)
const paletteSearch = ref<HTMLInputElement | null>(null)
const addButton = ref<HTMLButtonElement | null>(null)
const matchingFeatures = computed(() => {
  const query = paletteQuery.value.trim().toLowerCase()
  return payoffFeatures.filter(({ label, description }) => !query || `${label} ${description}`.toLowerCase().includes(query))
})
const openPalette = async () => {
  paletteOpen.value = true
  paletteQuery.value = ''
  await nextTick()
  paletteSearch.value?.focus()
}
const closePalette = (returnFocus = false) => {
  paletteOpen.value = false
  if (returnFocus) addButton.value?.focus()
}
const addFeature = async (id: FeatureId) => {
  const feature = payoffFeatures.find((candidate) => candidate.id === id)
  if (!feature?.available || isAdded(id) || blockedReason(id)) return
  beginGesture()
  if (id === 'protection') protectionSelected.value = true
  else if (id === 'tiered-range') tieredSelected.value = true
  else if (id === 'minimum') minimumSelected.value = true
  else if (id === 'fixed') fixedSelected.value = true
  else if (id === 'digital') digitalSelected.value = true
  else if (id === 'cap') capSelected.value = true
  else if (id === 'buffer') bufferSelected.value = true
  else if (id === 'barrier') barrierSelected.value = true
  else if (id === 'upside-barrier') upsideBarrierSelected.value = true
  else if (id === 'rebate') rebateSelected.value = true
  else if (id === 'absolute-return') absoluteSelected.value = true
  else if (id === 'absolute-both') bothWaysSelected.value = true
  else if (id === 'conditional') conditionalSelected.value = true
  else if (id === 'downside' || id === 'upside') selectedParticipation[id] = true
  paletteOpen.value = false
  await nextTick()
  document.getElementById(`rate-${id}`)?.focus()
}
const removeFeature = async (id: FeatureId) => {
  beginGesture()
  if (id === 'protection') protectionSelected.value = false
  // A rate is read only by a tiered range return, so removing it returns the underlier to the single asset, whose terms a rate keeps.
  else if (id === 'tiered-range') {
    tieredSelected.value = false
    if (isRate.value) underlierKind.value = 'single'
  }
  else if (id === 'minimum') minimumSelected.value = false
  else if (id === 'fixed') fixedSelected.value = false
  else if (id === 'digital') digitalSelected.value = false
  else if (id === 'cap') capSelected.value = false
  else if (id === 'buffer') bufferSelected.value = false
  else if (id === 'barrier') barrierSelected.value = false
  else if (id === 'upside-barrier') upsideBarrierSelected.value = false
  else if (id === 'rebate') rebateSelected.value = false
  else if (id === 'absolute-return') absoluteSelected.value = false
  else if (id === 'absolute-both') bothWaysSelected.value = false
  else if (id === 'conditional') conditionalSelected.value = false
  else if (id === 'downside' || id === 'upside') selectedParticipation[id] = false
  // Removing a direction removes the buffer, barrier or cap that belongs to it, and removing the buffer or barrier removes the
  // absolute return that depends on it.
  if (id === 'downside') { bufferSelected.value = false; barrierSelected.value = false }
  if (id === 'downside' || id === 'buffer' || id === 'barrier') absoluteSelected.value = false
  if (id === 'upside') { capSelected.value = false; upsideBarrierSelected.value = false; rebateSelected.value = false }
  if (id === 'upside' || id === 'digital') measuredFromDigital.value = false
  // A barrier added again is read on the final date, since what was chosen since may not allow every close.
  if (id === 'digital') digitalObservation.value = 'final'
  if (id === 'downside' || id === 'barrier') barrierObservation.value = 'final'
  if (id === 'upside' || id === 'upside-barrier') upsideBarrierObservation.value = 'final'
  if (id === 'upside-barrier') rebateSelected.value = false
  if (id === 'absolute-both') conditionalSelected.value = false
  // The barrier concept belongs to both barriers, so it stays selected while either remains.
  if ((selected.value === 'barrier' && !barrierSelected.value && !upsideBarrierSelected.value && !bothWaysSelected.value) || selected.value === id || (id === 'minimum' && selected.value === 'minimum-return') || (id === 'fixed' && selected.value === 'fixed-payment') || (id === 'digital' && (selected.value === 'digital-return' || selected.value === 'digital-barrier')) || (id === 'downside' && (selected.value === 'buffer' || selected.value === 'barrier' || selected.value === 'absolute-return'))
    || ((id === 'buffer' || id === 'barrier') && selected.value === 'absolute-return') || (id === 'upside' && selected.value === 'cap') || (id === 'absolute-both' && selected.value === 'absolute-return')) selected.value = 'payoff'
  await nextTick()
  addButton.value?.focus()
}
const addFirstMatch = () => {
  const first = matchingFeatures.value.find(({ id, available }) => available && !isAdded(id) && !blockedReason(id))
  if (first) addFeature(first.id)
}
const closeOnOutsidePointer = (event: PointerEvent) => {
  if (paletteOpen.value && !paletteRoot.value?.contains(event.target as Node)) paletteOpen.value = false
  if (activeHint.value && !(event.target as Element).closest('.hint-button, .hint-text, .name-chip')) activeHint.value = null
  if (confirmingStartOver.value && !(event.target as Element).closest('.start-over')) confirmingStartOver.value = false
}
const closeHintOnEscape = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && activeHint.value) activeHint.value = null
  if (event.key === 'Escape' && confirmingStartOver.value) closeStartOver()
}
onMounted(() => {
  document.addEventListener('pointerdown', closeOnOutsidePointer)
  document.addEventListener('keydown', closeHintOnEscape)
})
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', closeOnOutsidePointer)
  document.removeEventListener('keydown', closeHintOnEscape)
})

// A weight or minimum return entered as a percent, as a fraction without the floating-point noise of dividing (33.34 / 100 is 0.33340000000000003).
const fractionFrom = (percent: number) => Math.round(percent * 1e8) / 1e10
// The coupon's rate as the structure states it: a fixed rate a year, or a floating rate's terms.
const couponRate = computed<CouponRate>(() => couponRateKind.value === 'floating'
  ? { reference: referenceName.value, spread: fractionFrom(spreadPercent.value), floor: fractionFrom(floorPercent.value), ...(capWanted.value ? { cap: fractionFrom(capRatePercent.value) } : {}) }
  : fractionFrom(couponRatePercent.value))
// At 100% the factor changes nothing, so the structure leaves it out.
const adjustmentFactor = computed(() => (adjustmentFactorPercent.value === 100 ? undefined : fractionFrom(adjustmentFactorPercent.value)))
// The weights entered so far and how far they are from 100%, so the reader can see what is left to allocate.
const totalOf = (weightPercents: number[]) => {
  const total = Math.round(weightPercents.reduce((sum, weightPercent) => sum + weightPercent, 0) * 100) / 100
  if (!Number.isFinite(total)) return 'total —'
  const gap = Math.round((100 - total) * 100) / 100
  return gap === 0 ? `total ${formatAmount(total)}%` : `total ${formatAmount(total)}% · ${formatAmount(Math.abs(gap))}% ${gap > 0 ? 'left' : 'over'}`
}
const weightTotal = computed(() => totalOf(basketAssets.value.map(({ weightPercent }) => weightPercent)))
const rankWeightTotal = computed(() => totalOf(rankWeightPercents.value))
// Each weight sits on its asset. Each initial level refers to its asset by name, as the note states it.
const underlier = computed<Underlier | undefined>(() => noUnderlier.value ? undefined : isRate.value ? { kind: 'rate', name: rateName.value, final: { kind: 'final-date' } }
  : !isBasket.value
  ? { kind: 'single', components: [{ asset: { kind: assetKind.value, name: assetName.value } }], determination: determination.value }
  : {
      kind: 'basket',
      components: basketAssets.value.map(({ kind, name, weightPercent }) => weighted.value ? { asset: { kind, name }, weight: fractionFrom(weightPercent) } : { asset: { kind, name } }),
      determination: {
        initial: { kind: 'given', levels: basketAssets.value.map(({ name, initialLevel }) => ({ asset: name, level: initialLevel })) },
        final: levelDetermination.value,
        basketReturn: basketReturnKind.value === 'rank-weighted' ? { kind: 'rank-weighted', weights: rankWeightPercents.value.map(fractionFrom) } : { kind: basketReturnKind.value },
      },
    })
const note = computed<Product>(() => ({
  wrapper: wrapper.value,
  principalAmount: principal.value,
  term: { months: termMonths.value },
  redemption: endsEarly.value || amortized.value
    ? {
        kind: 'early-redemption',
        mechanisms: [
          // The instalments are paid on the coupon reviews, so amortization takes the coupon's schedule.
          ...(amortized.value ? [{ kind: 'amortization' as const, schedule: { frequency: couponFrequency.value }, method: 'level-payment' as const }] : []),
          ...(autocalled.value ? [{
            kind: 'autocall' as const,
            schedule: statedSchedule.value ? { months: statedMonths.value } : { frequency: reviewFrequency.value },
            trigger: fractionFrom(triggerPercent.value),
            // Every term the outline shows is stated, including one at its default, so the structure reads as the outline does. Stated
            // months have no first review month: the first of them is the first review.
            ...(statedSchedule.value ? {} : { firstReviewMonth: firstReviewMonth.value }),
            triggerStep: fractionFrom(triggerStepPercent.value),
            callAmount: fractionFrom(callAmountPercent.value),
            callAmountBasis: callAmountBasis.value,
            callOnFinalReview: callOnFinal.value,
          }] : []),
          ...(issuerCalled.value ? [{ kind: 'issuer-call' as const, schedule: issuerSchedule.value, ...(issuerStatedSchedule.value ? {} : { firstReviewMonth: issuerFirstReviewMonth.value }), callAmount: fractionFrom(issuerAmountPercent.value), callAmountBasis: issuerAmountBasis.value }] : []),
          ...(puttable.value ? [{ kind: 'holder-put' as const, schedule: { frequency: putFrequency.value }, firstReviewMonth: putFirstReviewMonth.value }] : []),
        ],
        adjustmentFactor: adjustmentFactor.value,
      }
    : { kind: 'bullet', adjustmentFactor: adjustmentFactor.value },
  coupon: !couponSelected.value ? undefined
    : contingentCoupon.value ? { schedule: { frequency: couponFrequency.value }, rate: couponRate.value, barrier: fractionFrom(couponBarrierPercent.value), memory: couponMemory.value }
      : rangeAccrualCoupon.value ? { schedule: { frequency: couponFrequency.value }, rate: couponRate.value, accrual: { reference: accrualReference.value, upperBound: fractionFrom(accrualBoundPercent.value), ...(accrualLowerWanted.value ? { lowerBound: fractionFrom(accrualLowerPercent.value) } : {}) } }
      : { schedule: { frequency: couponFrequency.value }, ...(initialFixed.value ? { initialFixedPeriod: { rate: fractionFrom(initialFixedPercent.value), months: initialFixedMonths.value } } : {}), rate: couponRate.value },
  settlement: settlementKind.value === 'delivery' ? 'delivery' : undefined,
  underlier: underlier.value,
  payoff: {
    participations: withSubFeatures(selectedDirections.value.map((direction) => ({ direction, rate: participationPercent[direction] / 100 })), {
      buffer: bufferSelected.value ? bufferPercent.value / 100 : undefined,
      barrier: barrierSelected.value ? { level: barrierPercent.value / 100, observation: barrierObservation.value } : undefined,
      upsideBarrier: upsideBarrierSelected.value ? { level: fractionFrom(upsideBarrierPercent.value), observation: upsideBarrierObservation.value, rebate: rebateSelected.value ? fractionFrom(rebatePercent.value) : undefined } : undefined,
      absoluteReturn: absoluteSelected.value ? { rate: absolutePercent.value / 100 } : undefined,
      cap: capSelected.value ? capPercent.value / 100 : undefined,
      measuredFrom: measuredFromDigital.value && digitalSelected.value ? 'digital-return' : undefined,
    }),
    barrierAbsoluteReturn: bothWaysSelected.value ? {
      rate: bothWaysRate.value / 100,
      lowerBarrier: { level: fractionFrom(lowerBarrierPercent.value), observation: lowerObservation.value },
      upperBarrier: { level: fractionFrom(upperBarrierPercent.value), observation: upperObservation.value },
      conditionalReturn: conditionalSelected.value ? fractionFrom(conditionalPercent.value) : undefined,
    } : undefined,
    principalProtection: protectionSelected.value ? protectionPercent.value / 100 : undefined,
    digitalReturn: digitalSelected.value ? { amount: fractionFrom(digitalPercent.value), barrier: { level: fractionFrom(digitalBarrierPercent.value), observation: digitalObservation.value } } : undefined,
    minimumReturn: minimumSelected.value ? fractionFrom(minimumPercent.value) : undefined,
    fixedPayment: fixedSelected.value ? fractionFrom(fixedPercent.value) : undefined,
    tieredRange: tieredSelected.value ? { tiers: activeTiers.value.value.map(({ lowerPercent, upperPercent, amountPercent }) => ({ lowerBound: fractionFrom(lowerPercent), upperBound: fractionFrom(upperPercent), amount: fractionFrom(amountPercent) })) } : undefined,
  },
}))
const jsonLines = computed(() => structureLines(note.value))
// With an autocall the payment rule is what is paid at maturity, when the product has not been called.
const formula = computed(() => amortized.value ? amortizationFormula() : [...paymentFormula(note.value).map((line) => endsEarly.value && line.lead === 'Payment' ? { ...line, lead: 'At maturity' } : line), ...settlementFormula(note.value), ...couponFormula(note.value), ...redemptionFormula(note.value)])
const formulaWords = computed(() => {
  if (amortized.value) return amortizationInWords(note.value)
  const words = paymentInWords(note.value)
  const anyway = noUnderlier.value ? '' : ', whatever the underlier does'
  const coupon = !note.value.coupon ? ''
    : note.value.coupon.accrual !== undefined ? ` On each coupon review it also pays a range accrual coupon, in proportion to the days of the period its reference was in range${anyway}.`
    : note.value.coupon.barrier === undefined ? ` On each coupon review it also pays a ${initialFixed.value ? 'coupon, at a fixed rate in the initial fixed period and then at that review’s reference rate plus the spread within its bounds' : floatingCoupon.value ? 'floating coupon, at that review’s reference rate plus the spread within its bounds' : 'fixed coupon'}${anyway}.`
      : floatingCoupon.value ? ' On each coupon review at or above the coupon barrier it also pays a floating coupon, at that review’s reference rate plus the spread within its bounds.'
      : ` On each coupon review at or above the coupon barrier it also pays a coupon${note.value.coupon.memory ? ', with any coupons missed before it' : ''}.`
  // The payment rule in words starts with "The", "Each" or, for a tiered range return, "If", which the call's clause lowers; an
  // underlier's name would keep its capital.
  const lowered = /^(The|Each|If) /.test(words) ? `${words[0].toLowerCase()}${words.slice(1)}` : words
  const unless = scheduled.value && puttable.value ? 'If it is not called or put' : scheduled.value ? 'If it is not called' : 'If it is not put'
  return `${endsEarly.value ? `${unless}, ${lowered}` : words}${coupon}`
})
// What the final level on the chart belongs to: the asset, or the basket.
const underlierLabel = computed(() => isBasket.value ? 'the basket' : assetName.value.trim() || 'the underlier')
// Copies the JSON exactly as shown. The label says whether it worked, then returns to "Copy" after a moment.
const copyState = ref<'idle' | 'copied' | 'failed'>('idle')
let copyReset: ReturnType<typeof setTimeout> | undefined
const copyJson = async () => {
  try {
    await navigator.clipboard.writeText(jsonLines.value.map(({ text }) => text).join('\n'))
    copyState.value = 'copied'
  } catch {
    copyState.value = 'failed'
  }
  clearTimeout(copyReset)
  copyReset = setTimeout(() => { copyState.value = 'idle' }, 2000)
}
onBeforeUnmount(() => clearTimeout(copyReset))
const issues = computed(() => productIssues(note.value))
const errors = computed(() => issues.value.map(({ message }) => message))
const issuesFor = (...fields: ProductIssueField[]) => issues.value.filter(({ field, mechanism }) => mechanism !== 'issuer-call' && mechanism !== 'holder-put' && mechanism !== 'amortization' && fields.includes(field)).map(({ message }) => message)
// A basket's weights are on its assets, or on its ranks beside the rule, and their issues are shown where they are.
const basketAssetIssues = computed(() => rankWeighted.value ? issuesFor('underlierName', 'basketComponents') : issuesFor('underlierName', 'basketComponents', 'weights'))
const basketReturnIssues = computed(() => rankWeighted.value ? issuesFor('weights', 'basketReturn') : issuesFor('basketReturn'))
// A holder put's issues about its reviews are shown on those rows, and those about what it is combined with on its own row.
const putIssuesFor = (...fields: ProductIssueField[]) => issues.value.filter(({ field, mechanism }) => mechanism === 'holder-put' && fields.includes(field)).map(({ message }) => message)
const putIssues = computed(() => issues.value.filter(({ field, mechanism }) => mechanism === 'holder-put' && field !== 'schedule' && field !== 'firstReviewMonth').map(({ message }) => message))
// Amortization's issues are about what it is combined with, so they are all shown on its row.
const amortizationIssues = computed(() => issues.value.filter(({ mechanism }) => mechanism === 'amortization').map(({ message }) => message))
const issuerIssuesFor = (...fields: ProductIssueField[]) => issues.value.filter(({ field, mechanism }) => mechanism === 'issuer-call' && fields.includes(field)).map(({ message }) => message)
const summary = computed(() => summarize(note.value))
// The names in view when a drag starts, held until it ends so their row does not appear or vanish and move the chart under the pointer.
const frozenNames = ref<MarketingName[] | null>(null)
const names = computed(() => frozenNames.value ?? marketingNames(note.value))
const nameHintKey = (name: MarketingName) => `name:${name.name}`
const nameHintId = (name: MarketingName) => `${name.name.toLowerCase().replace(/[^a-z]+/g, '-')}-hint`
// A name that rests on one part of the note selects that part. One that rests on several selects the whole payoff.
const openName = (name: MarketingName) => {
  select(name.concepts.length === 1 ? name.concepts[0] : 'payoff')
  toggleHint(nameHintKey(name))
}
const category = computed(() => productCategory(note.value))
// The observed levels fitted to the count the determination reads. While the count is invalid they are left as they are.
// A cliquet reads one level at the end of each period.
const cliquetPeriods = computed(() => {
  const cliquet = cliquetOf(note.value)
  return cliquet === undefined || issuesFor('resets', 'term').length ? undefined : cliquetPeriodsOf(note.value.term, cliquet)
})
// Whether a count of observed levels is one to fit to. The counts are checked here, not by their issues, since a count left invalid
// reports none while the product has no underlier.
const averagingCountInvalid = computed(() => averaging.value && !isObservationCount(observationCount.value))
const observations = computed(() => {
  if (cliquetSelected.value) return cliquetPeriods.value === undefined ? observedLevels.value : fitObservations(observedLevels.value, cliquetPeriods.value)
  return averagingCountInvalid.value ? observedLevels.value : fitObservations(observedLevels.value, observationCountOf(levelDetermination.value))
})
const setObservation = (index: number, level: number) => { observedLevels.value = observations.value.map((current, i) => i === index ? level : current) }
// Each basket asset's observed levels, fitted to the count in the same way.
const basketObservations = computed(() => basketLevels.value.map((levels) => averagingCountInvalid.value ? levels : fitObservations(levels, observationCountOf(levelDetermination.value))))
const setBasketObservation = (asset: number, index: number, level: number) => {
  basketLevels.value = basketObservations.value.map((levels, a) => a === asset ? levels.map((current, i) => i === index ? level : current) : levels)
}
// The chart handle sets the final level. With averaging it moves every observed level together, so the path keeps its shape.
// For a basket it sets the basket level, by moving every asset's return by the same amount.
const setFinalLevel = (level: number) => {
  if (!isBasket.value) observedLevels.value = shiftToAverage(observations.value, level)
  else if (basketMeasure.value) basketLevels.value = shiftReturns(basketObservations.value, basketAssets.value.map(({ initialLevel }) => initialLevel), level / basketStartingLevel - 1 - basketMeasure.value.basketReturn)
}
const finalError = computed(() => {
  if (isRate.value) return Number.isFinite(finalRatePercent.value) && finalRatePercent.value >= -5 && finalRatePercent.value <= 20 ? '' : 'The rate on the final date must be between −5% and 20% a year.'
  if (isBasket.value) return basketObservations.value.flat().every((level) => Number.isFinite(level) && level >= 0) ? '' : averaging.value ? 'Each observed level must be zero or greater.' : 'Each final level must be zero or greater.'
  // The next period's return is measured from a level, so only the last can be zero.
  if (cliquetSelected.value) return observations.value.every((level, index) => Number.isFinite(level) && (level > 0 || (level === 0 && index === observations.value.length - 1))) ? '' : 'Each observed level must be greater than zero, except the last, which can be zero.'
  return observations.value.every((level) => Number.isFinite(level) && level >= 0) ? '' : averaging.value ? 'Each observed level must be zero or greater.' : 'Final level must be zero or greater.'
})
// The levels after pricing fitted to the lookback count, in the same way. Without lookback there are none.
const afterPricing = computed(() => !lookingBack.value ? [] : !isObservationCount(lookbackCount.value) ? lookbackLevels.value : fitLookbackObservations(lookbackLevels.value, lookbackCount.value))
const setAfterPricing = (index: number, level: number) => { lookbackLevels.value = afterPricing.value.map((current, i) => i === index ? level : current) }
// The levels the initial end of the determination reads: with lookback, the pricing-date level and those after it.
const initialObservations = computed(() => lookingBack.value ? [initialLevel.value, ...afterPricing.value] : [])
const lookbackError = computed(() => initialObservations.value.every((level) => Number.isFinite(level) && level > 0) ? '' : 'Each observed level must be greater than zero.')
// The chart and scenarios need only the initial level; the calculation also needs the final level. An amortizing note reads no level
// and hides every hypothetical one, the lookback levels too, so it needs only valid terms. A product with no underlier reads none either, and
// has no initial level, but its coupon can read a reference.
const readsNoLevel = computed(() => amortized.value || noUnderlier.value)
const initialValid = computed(() => errors.value.length === 0 && !noUnderlier.value && !lookbackError.value)
const valid = computed(() => amortized.value ? errors.value.length === 0
  : noUnderlier.value ? errors.value.length === 0 && !referenceRateError.value && !accrualShareError.value
  : initialValid.value && !finalError.value && !referenceRateError.value && !accrualShareError.value)
// The payoff reads the final level. An amortizing note has no payoff, and nor has a product with no underlier.
const payoffValid = computed(() => valid.value && !readsNoLevel.value)
// A basket measured asset by asset: each return, the weighted return, and the basket's two levels the payoff reads.
const basketMeasure = computed(() => payoffValid.value && note.value.underlier?.kind === 'basket' ? basketBreakdown(note.value.underlier, basketObservations.value) : null)
// The initial level every calculation reads, as the initial end of the determination produces it. A basket starts at 100.
const determinedInitialLevel = computed(() => !initialValid.value ? Number.NaN : isBasket.value ? basketStartingLevel : initialLevelFrom(determination.value.initial, initialObservations.value))
// Marks the observed level, or tied levels, that set the lookback level.
const isLowest = (level: number) => Number.isFinite(determinedInitialLevel.value) && level === determinedInitialLevel.value
const finalLevel = computed(() => {
  const { underlier: read } = note.value
  if (!payoffValid.value) return Number.NaN
  if (basketMeasure.value) return basketMeasure.value.levels.final
  return read?.kind === 'single' ? singleFinalLevel({ ...note.value, underlier: read }, observations.value) : observations.value[0]
})
// A cliquet's periods, for the table of levels, and what the chart says it is measured by.
const cliquetMeasure = computed(() => payoffValid.value && cliquetSelected.value ? cliquetBreakdown(note.value, observations.value) : null)
// Its point on the chart is not a handle, since many paths give the same sum: the levels are set in the calculation.
const cliquetPhrase = computed(() => `the sum of ${observations.value.length} ${resetFrequency.value} returns of ${underlierLabel.value}, each counted up to ${twoDecimalPercent(periodicCapPercent.value / 100)}`)
const signedTwoDecimal = (value: number) => `${value < 0 ? '−' : value > 0 ? '+' : ''}${twoDecimalPercent(Math.abs(value))}`
// The closes a barrier observed daily reads. A close is a level on a date in the period, so none can be beyond the initial level
// or any level observed on the final or averaging dates; the reader's level is moved in to stay within them.
// A basket's lowest close is a basket level, so it stays within the starting level and the basket's final level. The levels on the
// reviews are closes too, so the lowest close stays within them; one that is not a level yet, such as a blank, is left to its own error.
const lowestClose = computed(() => lowestCloseWanted.value && initialValid.value ? Math.min(Number.isFinite(lowestCloseInput.value) ? Math.max(0, lowestCloseInput.value as number) : Infinity, determinedInitialLevel.value, ...(isBasket.value ? [finalLevel.value] : observations.value), ...reviewLevels.value.filter((level) => Number.isFinite(level) && level >= 0)) : undefined)
const highestClose = computed(() => highestCloseWanted.value && initialValid.value ? Math.max(Number.isFinite(highestCloseInput.value) ? highestCloseInput.value as number : -Infinity, determinedInitialLevel.value, ...observations.value) : undefined)
// What the scenario gives the last coupon review, which is all it states at the end of the term for a product with no underlier.
const couponInputs = computed<NoLevels>(() => ({ ...(floatingCoupon.value ? { lastReferenceRate: lastReferenceRate.value } : {}), ...(rangeAccrualCoupon.value ? { lastAccrualShare: lastAccrualShare.value } : {}) }))
// The levels the scenario gives the payment: the determined initial and final levels, and the closes a daily barrier reads. The
// breakdown, the payment at the end of the term and the redemption outcome all read these, so they cannot disagree.
const scenarioLevels = computed(() => ({ ...couponInputs.value, ...(isRate.value ? { finalRate: fractionFrom(finalRatePercent.value) } : {}), initial: determinedInitialLevel.value, final: finalLevel.value, lowestClose: lowestClose.value, highestClose: highestClose.value}))
const breakdown = computed(() => payoffValid.value ? paymentBreakdown(note.value, scenarioLevels.value) : null)
// What the product pays at the end of its term from the final level, if no earlier review called it. It is the payment the chart
// draws, and differs from the payment only when the final review is a call.
const endPayment = computed(() => payoffValid.value ? paymentAtEnd(note.value, scenarioLevels.value) : null)
// The dates on which a level is read before the end of the term: an autocall's reviews and a coupon's, a date on both once. The last
// review reads the final level, which has its own field.
const datesBeforeLast = computed(() => reviewDates(note.value).slice(0, -1))
// Until the reader sets one, a level is a little below what the date tests, so the product is not called and the payoff is what the chart
// shows: a call review's trigger less a tenth, which moves with the step, or 90% of the initial level on a date that is only a coupon review.
const defaultReviewFraction = (date: ReviewDate) => {
  const terms = autocallOf(note.value.redemption)
  const trigger = terms === undefined || date.call === undefined ? 1 : triggerAtReview(terms, date.call)
  return (Number.isFinite(trigger) ? Math.max(trigger, 0) : 1) * 0.9
}
const defaultReviewLevel = (date: ReviewDate) => (Number.isFinite(determinedInitialLevel.value) ? determinedInitialLevel.value : 100) * defaultReviewFraction(date)
// A basket is read on each date as one level, from the level of each asset by the basket's own rule.
const reviewAssetLevels = computed(() => datesBeforeLast.value.map((date) => basketAssets.value.map(({ initialLevel }, asset) => reviewAssetInputs.value[date.month]?.[asset] ?? initialLevel * defaultReviewFraction(date))))
const reviewLevels = computed(() => {
  const { underlier } = note.value
  if (underlier?.kind === 'basket') return reviewAssetLevels.value.map((levels) => initialValid.value && levels.every((level) => Number.isFinite(level) && level >= 0) ? basketLevelFrom(underlier, levels) : Number.NaN)
  return datesBeforeLast.value.map((date) => reviewLevelInputs.value[date.month] ?? defaultReviewLevel(date))
})
const setReviewLevel = (index: number, level: number) => { reviewLevelInputs.value = { ...reviewLevelInputs.value, [datesBeforeLast.value[index].month]: level } }
const setReviewAssetLevel = (index: number, asset: number, level: number) => {
  reviewAssetInputs.value = { ...reviewAssetInputs.value, [datesBeforeLast.value[index].month]: reviewAssetLevels.value[index].map((current, a) => a === asset ? level : current) }
}
const reviewError = computed(() => (isBasket.value ? reviewAssetLevels.value.flat() : reviewLevels.value).every((level) => Number.isFinite(level) && level >= 0) ? '' : 'Each review level must be zero or greater.')
// The review the issuer calls on in the scenario, when it is one the issuer can call on. A choice that the schedule or the first review
// has since ruled out is no call, so the outcome never reads a review that cannot call.
const issuerCallableReviews = computed(() => issuerCalled.value ? (scheduleReviews({ months: termMonths.value }, issuerSchedule.value, issuerFirstReviewMonth.value) ?? []).slice(0, -1) : [])
const issuerCallChoice = computed(() => issuerCallableReviews.value.find(({ review }) => review === issuerCallsOn.value)?.review)
// The review the holder puts on in the scenario, when it is one the holder can put on, in the same way.
const puttableReviews = computed(() => {
  const count = reviewCount({ term: { months: termMonths.value }, schedule: { frequency: putFrequency.value }, firstMonth: putFirstReviewMonth.value })
  return puttable.value && count !== undefined ? Array.from({ length: Math.max(0, count - 1) }, (_, index) => index + 1) : []
})
const putChoice = computed(() => holderPutsOn.value !== null && puttableReviews.value.includes(holderPutsOn.value) ? holderPutsOn.value : undefined)
const putMonths = (review: number) => putFirstReviewMonth.value + (review - 1) * monthsPerReview[putFrequency.value]
// The put review's place among the dates the review table reads a level on, if it is one: its level is then that row's.
const putReadIndex = computed(() => putChoice.value === undefined ? -1 : datesBeforeLast.value.findIndex(({ month }) => month === putMonths(putChoice.value!)))
const putLevel = computed(() => putLevelInput.value ?? (Number.isFinite(determinedInitialLevel.value) ? determinedInitialLevel.value : 100) * 1.1)
const putLevelError = computed(() => putChoice.value !== undefined && putReadIndex.value === -1 && !(Number.isFinite(putLevel.value) && putLevel.value >= 0) ? 'The level on the put review must be zero or greater.' : '')
const putSelection = computed({ get: () => putChoice.value ?? null, set: (review: number | null) => { holderPutsOn.value = review } })
// How the product ended and what its coupon paid, for a product with a call, a put or a coupon. A bullet product with none pays its payoff.
const redemption = computed(() => (endsEarly.value || couponSelected.value) && valid.value && !reviewError.value && !putLevelError.value && (readsNoLevel.value || breakdown.value)
  ? redemptionOutcome(note.value, reviewLevels.value, noUnderlier.value ? couponInputs.value : scenarioLevels.value, {
      issuerCallsOnReview: issuerCalled.value ? issuerCallChoice.value : undefined,
      holderPut: putChoice.value === undefined ? undefined : { review: putChoice.value, ...(putReadIndex.value === -1 ? { level: putLevel.value } : {}) },
      referenceRates: floatingCoupon.value ? referenceRates.value.slice(0, -1) : undefined,
      accrualShares: rangeAccrualCoupon.value ? accrualShares.value.slice(0, -1) : undefined,
    })
  : null)
const issuerCallSelection = computed({ get: () => issuerCallChoice.value ?? null, set: (review: number | null) => { issuerCallsOn.value = review } })
const pathOptions = computed(() => initialValid.value ? pathScenarios(note.value, determinedInitialLevel.value) : [])
const loadPath = (event: Event) => {
  const choice = event.target as HTMLSelectElement
  const path = pathOptions.value[Number(choice.value)]
  choice.value = ''
  if (!path) return
  const months = datesBeforeLast.value.map(({ month }) => month)
  reviewLevelInputs.value = Object.fromEntries(path.reviewLevels.map((level, index) => [months[index], level]))
  // A path is a basket level, so every asset moves by the same share of its initial level, which gives that level under any basket rule.
  reviewAssetInputs.value = Object.fromEntries(path.reviewLevels.map((level, index) => [months[index], basketAssets.value.map(({ initialLevel }) => Math.round(initialLevel * level / basketStartingLevel * 100) / 100)]))
  if (path.finalLevel !== undefined) setFinalLevel(path.finalLevel)
  // A path pays what its own levels give, so a lowest close set before it is cleared.
  lowestCloseInput.value = undefined
}
// The reviews of a floating coupon. Each takes a reference rate a year from the scenario, which the reader sets in the review table; the
// last is read with the final level. Rates on reviews after a call stay set but are not read. A review in an initial fixed period takes none.
const floatingReviews = computed(() => {
  const { term, coupon } = note.value
  return floatingCoupon.value && coupon ? (scheduleReviews(term, coupon.schedule) ?? []).filter(({ month }) => !inInitialFixedPeriod(coupon, month)) : []
})
const referenceRatePercentOn = (month: number) => referenceRateInputs.value[month] ?? startingReferenceRatePercent
const referenceRates = computed(() => floatingReviews.value.map(({ month }) => fractionFrom(referenceRatePercentOn(month))))
const lastReferenceRate = computed(() => referenceRates.value.at(-1) ?? Number.NaN)
// The last review's rate for a line drawn for another product, such as the ghost of the one before an edit, which may float when this
// one does not: the rate set for the end of the term, or the starting rate.
const chartLastReferenceRate = computed(() => {
  const rate = fractionFrom(referenceRatePercentOn(termMonths.value))
  return Number.isFinite(rate) ? rate : startingReferenceRatePercent / 100
})
const referenceRateError = computed(() => referenceRates.value.every((rate) => Number.isFinite(rate) && rate >= referenceRateLimits.min && rate <= referenceRateLimits.max) ? '' : 'Each reference rate must be between −5% and 20% a year.')
const setReferenceRate = (month: number, rate: number) => { referenceRateInputs.value = { ...referenceRateInputs.value, [month]: rate } }
// Sets every review to the first review's rate, so the reader can then change one quarter at a time.
const sameReferenceRate = () => {
  const first = floatingReviews.value[0]
  if (first === undefined) return
  const rate = referenceRatePercentOn(first.month)
  referenceRateInputs.value = Object.fromEntries(floatingReviews.value.map(({ month }) => [month, rate]))
}
const referenceRatesSame = computed(() => floatingReviews.value.every(({ month }) => referenceRatePercentOn(month) === referenceRatePercentOn(floatingReviews.value[0].month)))
// The reviews of a range accrual, in the same way: each takes the share of its period's days in range from the scenario, in the review
// table, and the last is read with the final level.
const accrualReviews = computed(() => rangeAccrualCoupon.value && note.value.coupon ? scheduleReviews(note.value.term, note.value.coupon.schedule) ?? [] : [])
const accrualSharePercentOn = (month: number) => accrualShareInputs.value[month] ?? startingAccrualSharePercent
const accrualShares = computed(() => accrualReviews.value.map(({ month }) => fractionFrom(accrualSharePercentOn(month))))
const lastAccrualShare = computed(() => accrualShares.value.at(-1) ?? Number.NaN)
// The last review's share for a line drawn for another product, such as the ghost, as for the reference rate.
const chartLastAccrualShare = computed(() => {
  const share = fractionFrom(accrualSharePercentOn(termMonths.value))
  // A share outside 0 to 1 is refused by the payment, so the ghost falls back to the starting share rather than fail.
  return Number.isFinite(share) && share >= 0 && share <= 1 ? share : startingAccrualSharePercent / 100
})
const accrualShareError = computed(() => accrualShares.value.every((share) => Number.isFinite(share) && share >= 0 && share <= 1) ? '' : 'Each share of days in range must be between 0% and 100%.')
const setAccrualShare = (month: number, share: number) => { accrualShareInputs.value = { ...accrualShareInputs.value, [month]: share } }
// Sets every review to the first review's share.
const sameAccrualShare = () => {
  const first = accrualReviews.value[0]
  if (first === undefined) return
  const share = accrualSharePercentOn(first.month)
  accrualShareInputs.value = Object.fromEntries(accrualReviews.value.map(({ month }) => [month, share]))
}
const accrualSharesSame = computed(() => accrualReviews.value.every(({ month }) => accrualSharePercentOn(month) === accrualSharePercentOn(accrualReviews.value[0].month)))
// The reviews of a fixed coupon. It reads no level, so they are not among the dates a level is read on, and are found by month.
const fixedCouponReviews = computed(() => {
  const { coupon } = note.value
  return coupon === undefined || coupon.barrier !== undefined ? [] : scheduleReviews(note.value.term, coupon.schedule) ?? []
})
// The coupon review that falls on a date, if any.
const couponReviewOn = (date: ReviewDate) => date.coupon ?? fixedCouponReviews.value.find(({ month }) => month === date.month)?.review
const reviewRows = computed(() => reviewTableRows(note.value))
// Whether the review table has a level column: only when some review before the last reads a level. A floating coupon on a product
// that reads none has a table for its reference rates alone.
const readsLevels = computed(() => datesBeforeLast.value.length > 0)
const reviewHeading = computed(() => {
  const levels = `hypothetical level of ${underlierLabel.value} on each review; the last reads the final level`
  if (rangeAccrualCoupon.value) return readsLevels.value ? `Reviews: ${levels}, and the hypothetical share of each coupon period’s days in range` : 'Coupon reviews: hypothetical share of each period’s days in range'
  if (!floatingCoupon.value) return `Reviews: ${levels}`
  return readsLevels.value ? `Reviews: ${levels}, and the hypothetical reference rate a year on each ${initialFixed.value ? 'floating ' : ''}coupon review` : `Coupon reviews: hypothetical reference rate a year on each${initialFixed.value ? ' floating one' : ''}`
})
// Whether a date is the last call review and that review is the maturity, not a call: an autocall that does not call on its final review.
const maturityReview = (date: ReviewDate) => date.call !== undefined && date.month === note.value.term.months && !autocallOf(note.value.redemption)?.callOnFinalReview
// What each date is a review of, for the review table: the call's review, the coupon's, or both.
const reviewLabel = (date: ReviewDate) => [date.call === undefined ? '' : maturityReview(date) ? 'Maturity' : `Call ${date.call}`, couponReviewOn(date) === undefined ? '' : `Coupon ${couponReviewOn(date)}`].filter(Boolean).join(' · ')
// The level a call review needs, as the call reads it: the trigger of that review, as a share of the initial level. None on a date that
// is not a call review.
const reviewTrigger = (date: ReviewDate) => {
  const terms = autocallOf(note.value.redemption)
  return terms === undefined || date.call === undefined || maturityReview(date) || !Number.isFinite(determinedInitialLevel.value) ? Number.NaN : barrierLevelAt(triggerAtReview(terms, date.call), determinedInitialLevel.value)
}
// Whether a date is after the one the product ended on, so nothing is read on it.
const ended = (date: ReviewDate) => redemption.value?.calledAtReview !== undefined && date.month > redemption.value.months
const reviewTest = (date: ReviewDate) => {
  if (!redemption.value || date.call === undefined) return ''
  if (ended(date)) return 'Ended'
  if (redemption.value.endedBy === 'issuer-call' && date.month === redemption.value.months) return 'Issuer called'
  if (redemption.value.endedBy === 'holder-put' && date.month === redemption.value.months) return 'Put'
  if (maturityReview(date)) return 'Maturity'
  return redemption.value.tests.find((test) => test.review === date.call)?.called ? 'Called' : 'Not called'
}
// What a coupon review paid, for the review table, worked out from the rate, or that it missed. A review after
// a call is not tested.
const reviewCoupon = (date: ReviewDate) => {
  const review = couponReviewOn(date)
  if (!redemption.value || !note.value.coupon || review === undefined) return ''
  if (ended(date)) return 'Ended'
  const test = redemption.value.coupons.find((candidate) => candidate.review === review)
  return test ? couponCell(note.value, test) : '—'
}
// A product called before the last review never reaches its final date, so the final level does not set its payment. It is still
// what the chart's dot and the comparison steps read, so the field stays, dimmed, and says so.
const finalUnused = computed(() => {
  const outcome = redemption.value
  if (!outcome || outcome.calledAtReview === undefined || (outcome.endedBy !== 'holder-put' && outcome.calledAtReview >= outcome.reviews)) return ''
  return `Not used for the payment: the product was ${outcome.endedBy === 'holder-put' ? 'put' : 'called'} on review ${outcome.calledAtReview}, before the final date. It still sets the chart's dot and the comparison under "If it had run to maturity".`
})
// A called product does not read its downside barrier, on the final review too, where the final level is still read.
const lowestCloseUnused = computed(() => redemption.value?.calledAtReview === undefined ? '' : `Not used for the payment: the product was called on review ${redemption.value.calledAtReview}, and the barrier is read only at maturity. It still sets the comparison under "If it had run to maturity".`)
// What the holder receives in shares at the end of the term. A product called earlier has paid in cash.
const delivery = computed(() => breakdown.value && redemption.value?.calledAtReview === undefined
  ? deliveryFrom(note.value, breakdown.value, scenarioLevels.value.final, basketMeasure.value ?? undefined)
  : undefined)
const outcomeSentence = computed(() => {
  if (amortized.value) return redemption.value ? explainAmortization(note.value, redemption.value) : ''
  if (!breakdown.value && !(noUnderlier.value && valid.value)) return ''
  const maturity = breakdown.value ? [explainOutcome(note.value, breakdown.value), explainDelivery(note.value, delivery.value)].filter(Boolean).join(' ') : explainRepayment(note.value)
  if (!redemption.value) return maturity
  const early = explainRedemption(note.value, redemption.value)
  const coupons = explainCoupons(note.value, redemption.value)
  return [early, redemption.value.calledAtReview === undefined ? maturity : '', coupons].filter(Boolean).join(' ')
})
const formatAmount = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 2 })
const formatPercent = (value: number) => `${(value * 100).toFixed(1).replace(/\.0$/, '')}%`
const twoDecimalPercent = (value: number) => `${(value * 100).toLocaleString('en-US', { maximumFractionDigits: 2 })}%`
// A return with its sign, as the calculation shows it: +10%, −43.7%.
const signedPercent = (value: number) => `${value < 0 ? '−' : '+'}${formatPercent(Math.abs(value))}`
const chartDescription = computed(() => {
  const { coupon } = note.value
  const withCoupon = !coupon ? ''
    : coupon.barrier === undefined ? ` At every final level, the payment at the end of the term also includes the last review’s ${coupon.accrual !== undefined ? 'range accrual' : floatingCoupon.value ? 'floating' : 'fixed'} coupon.`
      : ' At and above the coupon barrier, the payment at the end of the term also includes the last review’s coupon.'
  const withDelivery = note.value.settlement === 'delivery' ? ' Where shares are delivered, the line shows their value on the final date.' : ''
  const text = `${payoffDescription.value}${withCoupon}${withDelivery}`
  return !cliquetSelected.value ? text : text.replace(/underlier returns/g, 'cliquet returns').replace(/falls within the buffer/g, 'negative returns within the buffer').replace(/every final level/g, 'every cliquet return')
})
const payoffDescription = computed(() => {
  if (!hasFeatures.value) return 'Contractual maturity payment stays at principal for every final level.'
  if (tieredSelected.value) return 'Contractual maturity payment is principal plus a fixed return while the final level is in a range, highest in the narrowest range, and principal outside every range, so the line steps up towards the middle and down again.'
  if (bothWaysSelected.value) return `Contractual maturity payment rises with the size of the underlier’s move, up or down, between the two barriers, then drops to ${conditionalSelected.value ? 'principal plus the conditional return' : 'principal'} beyond each.${dailySelected.value ? ' A dashed line shows the payment if a barrier had been reached on an earlier close.' : ''}`
  const fall = selectedParticipation.downside
    ? `${absoluteSelected.value ? `rises with falls ${barrierSelected.value ? 'that end at or above the downside barrier, then drops by the whole fall below it' : 'within the buffer, then drops at the buffer level'} and falls` : bufferSelected.value ? `stays at principal for falls within the buffer, then falls` : barrierSelected.value ? 'stays at principal for falls that end at or above the barrier, then drops by the whole fall below it and falls' : 'falls'} with negative underlier returns${protectionSelected.value ? ' until the protection floor applies' : ', but not below zero'}`
    : 'stays at principal for negative underlier returns'
  const rise = selectedParticipation.upside ? `rises with ${measuredFromDigital.value && digitalSelected.value ? 'underlier returns above the digital return' : 'positive underlier returns'}${capSelected.value ? ' until the cap applies' : upsideBarrierSelected.value ? `, until the upside barrier is reached, then drops to ${rebateSelected.value ? 'principal plus the rebate' : 'principal'}` : ''}` :'stays at principal for flat or positive underlier returns'
  const digitalText = digitalSelected.value ? ` At or above ${formatPercent(digitalBarrierPercent.value / 100)} of the ${lookingBack.value ? 'lookback' : 'initial'} level it pays at least ${formatAmount(principal.value * (1 + digitalPercent.value / 100))}, principal plus the digital return, so the payment jumps there${dailyDigital.value ? ', unless a close went below it' : ''}.` : ''
  const lifted = (text: string) => !fixedSelected.value ? text : text.replace(/at principal/g, 'at principal plus the fixed payment').replace('not below zero', 'not below the fixed payment')
  return `Contractual maturity payment ${lifted(fall)}. It ${lifted(rise)}.${digitalText}${minimumSelected.value ? ' It never falls below principal plus the minimum return.' : ''}${dailySelected.value ? ' A dashed line shows the payment if the barrier had been reached on an earlier close.' : ''}`
})

const calculation = computed(() => {
  // An amortizing note pays its instalments whatever the underlier does, so it has no payoff steps.
  if (amortized.value) return redemption.value ? amortizationSteps(note.value, redemption.value).map((step, index) => ({ ...step, n: index + 1 })) : []
  const b = breakdown.value
  if (!b && !(noUnderlier.value && valid.value)) return []
  const maturity = !b ? repaymentSteps(note.value) : calculationSteps(note.value, b, observations.value, initialObservations.value, basketMeasure.value ?? undefined)
  if (!redemption.value) return maturity
  // Reviews come first. When the product was called its payoff steps are what it would have paid at maturity, so they are muted.
  const early = redemptionSteps(note.value, redemption.value)
  const called = redemption.value.calledAtReview !== undefined
  // A called product's annualised return is the one over the months it lasted, in the early steps, so the maturity one is left out. With a
  // coupon the product pays on several reviews, so the annualised return reads them all, and the payoff payment is not the last step:
  // the closing steps add the last coupon, the total paid and the return.
  const couponed = note.value.coupon !== undefined
  const payoff = maturity.filter((step) => !((called || couponed) && step.title === 'Annualised return')).map((step) => ({ ...step, muted: step.muted || called, result: step.result && !called && !couponed }))
  // A heading has no number, so the steps are numbered without it.
  let n = 0
  return [...early, ...payoff, ...couponClosingSteps(note.value, redemption.value)].map((step) => ({ ...step, n: step.heading ? 0 : ++n }))
})

// The calculation path: the payoff line built one rule at a time, in the calculation's order (see docs/calculation-path.md). The
// stages at the final level are the scenario's point on each line. The line reads the final level only, as the chart draws it, so the
// closes a barrier observed daily reads are left out here and named in the aside.
const lineLevels = computed(() => ({ initial: scenarioLevels.value.initial, final: scenarioLevels.value.final, lastReferenceRate: scenarioLevels.value.lastReferenceRate, lastAccrualShare: scenarioLevels.value.lastAccrualShare }))
const pathStages = computed(() => breakdown.value && !isRate.value ? lineStages(note.value, paymentBreakdown(note.value, lineLevels.value), lineLevels.value) : [])
const pathAside = computed(() => breakdown.value && (!(scheduled.value || couponSelected.value) || redemption.value) ? scenarioAside(note.value, scenarioLevels.value, redemption.value ?? undefined) : '')
// The stage shown, or null when no path is shown, and the stage it is changing from while a step animates.
const pathAt = ref<number | null>(null)
const pathFrom = ref<number | null>(null)
const pathProgress = ref(1)
const playing = ref(false)
const lastStage = computed(() => pathStages.value.length - 1)
let pathFrame = 0
let playTimer: ReturnType<typeof setTimeout> | undefined
// Motion is an explanation the reader asks for: only a step forward animates, and not at all with reduced motion.
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
function goToStage(index: number, animate = true) {
  cancelAnimationFrame(pathFrame)
  const from = pathAt.value
  pathAt.value = index
  pathFrom.value = from
  if (!animate || from === null || index !== from + 1 || reducedMotion()) {
    pathProgress.value = 1
    return
  }
  pathProgress.value = 0
  const start = performance.now()
  const tick = (now: number) => {
    pathProgress.value = Math.min(1, (now - start) / 450)
    if (pathProgress.value < 1) pathFrame = requestAnimationFrame(tick)
  }
  pathFrame = requestAnimationFrame(tick)
}
function pausePath() {
  playing.value = false
  clearTimeout(playTimer)
}
// Each stage holds long enough to read; one that changes nothing holds for less.
function schedulePlay() {
  clearTimeout(playTimer)
  const changed = pathAt.value === null || (pathLines.value?.changed[pathAt.value] ?? true)
  playTimer = setTimeout(() => {
    if (!playing.value || pathAt.value === null) return
    if (pathAt.value >= lastStage.value) return pausePath()
    goToStage(pathAt.value + 1)
    schedulePlay()
  }, changed ? 1800 : 500)
}
function playPath() {
  if (!pathStages.value.length) return
  if (pathAt.value === null || pathAt.value >= lastStage.value) goToStage(0, false)
  playing.value = true
  schedulePlay()
}
const stepPath = (delta: number) => {
  pausePath()
  goToStage(clamp((pathAt.value ?? -1) + delta, 0, lastStage.value), delta > 0)
}
// Changing a term, the scenario or the selection ends the path at once, so a change is still shown instantly.
function endPath() {
  pausePath()
  cancelAnimationFrame(pathFrame)
  pathAt.value = null
  pathFrom.value = null
}
const pathKey = (event: KeyboardEvent) => {
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    event.preventDefault()
    stepPath(event.key === 'ArrowRight' ? 1 : -1)
  } else if (event.key === 'Escape') endPath()
}
onBeforeUnmount(endPath)
// The stage of each calculation step, so a step in the list can be jumped to, and the stage shown.
const stageOfStep = computed(() => {
  const first = new Map<string, number>()
  pathStages.value.forEach(({ step }, index) => { if (!first.has(step)) first.set(step, index) })
  return first
})
const currentStage = computed(() => pathAt.value === null ? null : pathStages.value[pathAt.value] ?? null)
const jumpToStep = (title: string) => {
  const index = stageOfStep.value.get(title)
  if (index === undefined) return
  pausePath()
  goToStage(index, false)
  // On a narrow screen the list is below the chart: bring the chart into view, leaving focus on the step. Nothing moves if it shows.
  chartSvg.value?.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' })
}
const pathStatus = computed(() => {
  const stage = currentStage.value
  if (!stage || pathAt.value === null) return null
  const previous = pathStages.value[pathAt.value - 1]
  const n = calculation.value.find(({ title }) => title === stage.step)?.n
  const change = changeText(lineLevels.value.final / lineLevels.value.initial - 1)
  return {
    // Numbered as the list numbers the step, so the bar and the list agree. A step the list does not show has no number.
    title: `${n ? `Step ${n} · ` : ''}${stage.step}`,
    progress: `${pathAt.value + 1} of ${pathStages.value.length}`,
    detail: stage.detail,
    // What the rule does to the scenario's point.
    point: !previous || Math.abs(previous.amount - stage.amount) < 1e-9 ? `At ${change}: ${formatAmount(stage.amount)}${previous ? ', unchanged' : ''}` : `At ${change}: ${formatAmount(previous.amount)} → ${formatAmount(stage.amount)}`,
    aside: pathAt.value === lastStage.value ? pathAside.value : '',
  }
})

// The chart. Its vertical axis is fitted to the payoff (see chart/geometry.ts), and handles on it edit the same values the outline fields edit.
const viewBoxWidth = 620
const plot: Plot = { left: 50, right: 590, top: 35, bottom: 310 }
// The coupon rate chart: a floating coupon's rate against its reference rate, with a dot for each review the scenario reads. Reviews
// after a call are not read, so they have no dot. It is drawn only while the rates are valid, as the payoff chart is.
const couponPlot: Plot = { left: 50, right: 590, top: 24, bottom: 200 }
const couponChart = computed(() => {
  const terms = note.value.coupon === undefined ? undefined : floatingRateOf(note.value.coupon)
  if (!floatingCoupon.value || terms === undefined || errors.value.length || referenceRateError.value) return null
  const read = floatingReviews.value.map((review, index) => ({ ...review, reference: referenceRates.value[index] })).filter(({ month }) => redemption.value === null || month <= redemption.value.months)
  const line = couponRateLine(terms, read.map(({ reference }) => reference))
  const x = (reference: number) => couponPlot.left + (reference - line.low) / (line.high - line.low) * (couponPlot.right - couponPlot.left)
  const y = (rate: number) => couponPlot.bottom - rate / line.top * (couponPlot.bottom - couponPlot.top)
  const points = (list: Array<{ reference: number; rate: number }>) => list.map(({ reference, rate }) => `${x(reference)},${y(rate)}`).join(' ')
  return {
    line: points(line.points),
    unbounded: points(line.unbounded),
    floorLabel: { x: x(line.low) + 8, y: y(terms.floor) - 8, text: `Floor ${ratePercentText(terms.floor)}` },
    capLabel: terms.cap === undefined ? null : { x: x(line.high) - 8, y: y(terms.cap) - 8, text: `Cap ${ratePercentText(terms.cap)}` },
    zeroX: x(0),
    dots: read.map(({ review, month, reference }) => {
      const rate = couponRateOn(terms, reference)
      return { review, x: x(reference), y: y(rate), title: `Review ${review}, month ${month}: reference rate ${ratePercentText(reference)}, coupon rate ${ratePercentText(rate)}` }
    }),
    xTicks: rateTicks(line.low, line.high).map((reference) => ({ x: x(reference), label: ratePercentText(reference), zero: Math.abs(reference) < 1e-9 })),
    yTicks: rateTicks(0, line.top).map((rate) => ({ y: y(rate), label: ratePercentText(rate) })),
    description: `${couponRateDescription(terms)} ${read.length === 0 ? 'No floating review was reached.' : `${read.length === 1 ? 'One review is' : `${read.length} reviews are`} marked at the reference rates of the scenario.`}`,
  }
})
// A tiered range return on a rate, drawn against the rate on the final date: a step for each stretch between bounds, a filled dot where a
// bound pays the inner range, and a dot at the scenario's rate. A coupon on a rate reads no level, so its last coupon raises every step
// alike, as the index chart adds it. It is drawn only while the terms, the rate and any reference rate or share are valid.
const rateChart = computed(() => {
  const tiered = note.value.payoff.tieredRange
  if (!isRate.value || tiered === undefined || errors.value.length || finalError.value || referenceRateError.value || accrualShareError.value || breakdown.value === null) return null
  const levels = scenarioLevels.value
  const lastCoupon = note.value.coupon === undefined ? 0 : couponPerReview(note.value, levels.lastReferenceRate, levels.lastAccrualShare)
  const principalAmount = principal.value
  const paid = (amount: number) => principalAmount * (1 + amount) + lastCoupon
  const { low, high, steps } = tieredRateSteps(tiered.tiers)
  const top = Math.max(...tiered.tiers.map(({ amount }) => amount))
  // The amount axis runs from a little below principal to a little above the most any range pays, with the last coupon.
  const bottomAmount = principalAmount * (1 - top / 4)
  const topAmount = principalAmount * (1 + top * 1.25) + lastCoupon
  const x = (rate: number) => couponPlot.left + (rate - low) / (high - low) * (couponPlot.right - couponPlot.left)
  const y = (amount: number) => couponPlot.bottom - (amount - bottomAmount) / (topAmount - bottomAmount) * (couponPlot.bottom - couponPlot.top)
  const rate = levels.finalRate!
  const inView = rate >= low && rate <= high
  const payment = paymentAtEnd(note.value, levels)
  return {
    steps: steps.map(({ from, to, amount }) => ({ x1: x(from), x2: x(to), y: y(paid(amount)) })),
    // A bound pays the inner range, so the inner step ends in a filled dot and the outer one starts with an open one.
    bounds: tiered.tiers.flatMap(({ lowerBound, upperBound, amount }) => [lowerBound, upperBound].map((bound) => ({ x: x(bound), y: y(paid(amount)) }))),
    principalY: y(principalAmount),
    principalLabel: `Principal ${formatAmount(principalAmount)}`,
    dot: inView ? { x: x(rate), y: y(payment), title: `Rate ${tierRateText(rate)}: payment ${formatAmount(payment)}${lastCoupon ? ', with the last coupon' : ''}` } : null,
    xTicks: tieredRateTicks(low, high).map((tick) => ({ x: x(tick), label: tierRateText(tick) })),
    // Principal keeps its tick when the last coupon lifts the steps above it.
    yTicks: [...new Set([principalAmount, ...[0, ...tiered.tiers.map(({ amount }) => amount)].map(paid)])].map((amount) => ({ y: y(amount), label: formatAmount(amount) })),
    hasCoupon: lastCoupon !== 0,
    description: tieredRateDescription(tiered.tiers, principalAmount, lastCoupon),
  }
})
const chartSvg = ref<SVGSVGElement | null>(null)
const chartScale = ref(1)
const chartObserver = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(([entry]) => { chartScale.value = Math.max((entry?.contentRect.width || viewBoxWidth) / viewBoxWidth, 0.3) })
watch(chartSvg, (svg, previous) => {
  if (previous) chartObserver?.unobserve(previous)
  if (svg) chartObserver?.observe(svg)
})
onBeforeUnmount(() => chartObserver?.disconnect())

// On wide screens the outline and the JSON stay beside the longer preview. A column taller than the window scrolls with the page
// until its bottom is in view, then holds there, so none of it is out of reach.
const outlinePanel = ref<HTMLElement | null>(null)
const jsonPanel = ref<HTMLElement | null>(null)
const fitStickyTops = () => {
  for (const panel of [outlinePanel.value, jsonPanel.value]) panel?.style.setProperty('--stick-top', `${Math.min(18, window.innerHeight - panel.offsetHeight - 18)}px`)
}
const columnObserver = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fitStickyTops)
onMounted(() => {
  for (const panel of [outlinePanel.value, jsonPanel.value]) if (panel) columnObserver?.observe(panel)
  window.addEventListener('resize', fitStickyTops)
})
onBeforeUnmount(() => {
  columnObserver?.disconnect()
  window.removeEventListener('resize', fitStickyTops)
})
const hitRadius = computed(() => 22 / chartScale.value)
const handleRadius = computed(() => 8 * Math.max(1, 0.7 / chartScale.value))
// Chart text is scaled up as the chart shrinks, so it stays legible on narrow screens.
const labelScale = computed(() => clamp(1 / chartScale.value, 1, 1.6))

// The payoff line from before the current gesture stays as a faint ghost, so the reader can see what a change did.
const ghostNote = ref<Product | null>(null)
function beginGesture() { ghostNote.value = JSON.parse(JSON.stringify(note.value)) as Product }
const focusRow = (concept: ConceptId) => { select(concept); beginGesture() }

type HandleId = 'floor' | 'slope' | 'cap' | 'digital' | 'digital-barrier' | 'buffer' | 'barrier' | 'upside-barrier' | 'lower-barrier' | 'upper-barrier' | 'final'
// The floor is the minimum return on a deposit that has one, and protection otherwise. The two cannot both be present.
const floorConcept = computed<ConceptId>(() => minimumSelected.value ? 'minimum-return' : 'protection')
const handleConcept = (id: HandleId): ConceptId | null => id === 'floor' ? floorConcept.value : { slope: 'upside', cap: 'cap', digital: 'digital-return', 'digital-barrier': 'digital-barrier', buffer: 'buffer', barrier: 'barrier', 'upside-barrier': 'barrier', 'lower-barrier': 'barrier', 'upper-barrier': 'barrier', final: null }[id] as ConceptId | null
const dragging = ref<HandleId | null>(null)
// The axis in view when a drag starts, held until it ends so the line does not move under the pointer.
const frozenAxis = ref<AmountAxis | null>(null)
const svgPoint = (event: PointerEvent) => {
  const matrix = chartSvg.value?.getScreenCTM()
  const point = new DOMPoint(event.clientX, event.clientY)
  return matrix ? point.matrixTransform(matrix.inverse()) : point
}
const focusHandle = (id: HandleId) => {
  const concept = handleConcept(id)
  if (!concept) return
  select(concept)
  beginGesture()
}
const startDrag = (id: HandleId, event: PointerEvent) => {
  const target = event.currentTarget as SVGGElement
  event.preventDefault()
  target.setPointerCapture(event.pointerId)
  target.focus({ preventScroll: true })
  dragging.value = id
  frozenAxis.value = chart.value?.axis ?? null
  frozenNames.value = names.value
  focusHandle(id)
}
const dragMove = (id: HandleId, event: PointerEvent) => {
  if (dragging.value !== id) return
  const point = svgPoint(event)
  const top = chart.value?.axis.top ?? 0
  if (id === 'floor' && minimumSelected.value) minimumPercent.value = minimumReturnFromY(point.y, principal.value, top, plot)
  else if (id === 'floor') protectionPercent.value = protectionFromY(point.y, principal.value, top, plot)
  else if (id === 'slope') participationPercent.upside = digitalMeasure.value !== undefined
    ? upsideRateAboveDigitalFromY(point.y, principal.value, top, plot, digitalMeasure.value, slopeGapAboveDigital(digitalMeasure.value, capFraction.value))
    : upsideRateFromY(point.y, principal.value, top, plot, capFraction.value, upsideBarrierFraction.value, note.value.payoff.fixedPayment)
  else if (id === 'cap') capPercent.value = capFromY(point.y, principal.value, top, plot)
  else if (id === 'digital') digitalPercent.value = digitalFromY(point.y, principal.value, top, plot)
  else if (id === 'digital-barrier') digitalBarrierPercent.value = digitalBarrierFromX(point.x, axisScale.value, plot, determinedInitialLevel.value)
  else if (id === 'buffer') bufferPercent.value = bufferFromX(point.x, axisScale.value, plot, determinedInitialLevel.value)
  else if (id === 'barrier') barrierPercent.value = barrierFromX(point.x, axisScale.value, plot, determinedInitialLevel.value)
  else if (id === 'upside-barrier') upsideBarrierPercent.value = upsideBarrierFromX(point.x, axisScale.value, plot, determinedInitialLevel.value)
  else if (id === 'lower-barrier') lowerBarrierPercent.value = barrierFromX(point.x, axisScale.value, plot, determinedInitialLevel.value)
  else if (id === 'upper-barrier') upperBarrierPercent.value = upsideBarrierFromX(point.x, axisScale.value, plot, determinedInitialLevel.value)
  else setFinalLevel(finalLevelFromX(point.x, axisScale.value, plot))
}
const endDrag = () => {
  dragging.value = null
  frozenAxis.value = null
  frozenNames.value = null
}
const keyHandle = (id: HandleId, event: KeyboardEvent) => {
  const delta = keyDelta(event.key, event.shiftKey, id === 'slope' ? 5 : 1)
  if (delta === null) return
  event.preventDefault()
  if (id === 'floor' && minimumSelected.value) minimumPercent.value = clampMinimumReturn(minimumPercent.value + delta)
  else if (id === 'floor') protectionPercent.value = clampProtection(protectionPercent.value + delta)
  else if (id === 'slope') participationPercent.upside = clampUpsideRate(participationPercent.upside + delta)
  else if (id === 'cap') capPercent.value = clampCap(capPercent.value + delta)
  else if (id === 'digital') digitalPercent.value = clampDigital(digitalPercent.value + delta)
  else if (id === 'digital-barrier') digitalBarrierPercent.value = clampDigitalBarrier(digitalBarrierPercent.value + delta)
  // A larger buffer sits further left, so the left and right keys move the handle the way they point.
  else if (id === 'buffer') bufferPercent.value = clampBuffer(bufferPercent.value + (event.key === 'ArrowLeft' || event.key === 'ArrowRight' ? -delta : delta))
  else if (id === 'barrier') barrierPercent.value = clampBarrier(barrierPercent.value + delta)
  else if (id === 'upside-barrier') upsideBarrierPercent.value = clampUpsideBarrier(upsideBarrierPercent.value + delta)
  else if (id === 'lower-barrier') lowerBarrierPercent.value = clampBarrier(lowerBarrierPercent.value + delta)
  else if (id === 'upper-barrier') upperBarrierPercent.value = clampUpsideBarrier(upperBarrierPercent.value + delta)
  else setFinalLevel(clampFinalLevel(finalLevel.value + delta, axisScale.value))
}

// The chart's horizontal axis is the underlier's change, from −100% to +100% of the level the return is measured from: the
// initial level, the lookback level, or the basket's starting level. With lookback, editing a level can rescale it.
const axisScale = computed(() => determinedInitialLevel.value)
// The cap as a fraction of principal, or undefined when the note has none. The slope handle's position depends on it.
// A cliquet has no cap of its own, but its line ends at the highest return its periods can add up to, so the handle stays below that.
const capFraction = computed(() => capSelected.value ? capPercent.value / 100 : highestCliquetReturn(note.value))
// The digital return, as a fraction, when upside participation is measured from it. The slope and the handles on it start there.
const digitalMeasure = computed(() => measuredFromDigital.value && digitalSelected.value ? digitalPercent.value / 100 : undefined)
// The upside barrier as a fraction of the level the return is measured from, while it is above it. The slope handle stays below it.
const upsideBarrierFraction = computed(() => upsideBarrierSelected.value && upsideBarrierPercent.value > 100 ? upsideBarrierPercent.value / 100 : undefined)
const chartHighlight = computed(() => ({
  initial: highlighted('initial-level'),
  final: highlighted('final-level'),
}))
// A feature is selected when the reader picks one part of the payoff rather than the whole of it, which is selected at rest.
const featureSelected = computed(() => selected.value !== 'payoff')
// Each regime is drawn in its concept's colour and labelled with what that concept does.
const regimeConcept = computed<Record<Regime, ConceptId>>(() => ({ tier: 'tiered-range', principal: 'payoff', buffer: 'buffer', barrier: 'barrier', 'upside-barrier': 'barrier', 'event-below': 'barrier', 'event-above': 'barrier', absolute: 'absolute-return', downside: 'downside', upside: 'upside', floor: floorConcept.value, digital: 'digital-return', cap: 'cap', call: 'final-call' }))
// The order labels claim space in, after the selected feature's: the features that bend the line first, principal last.
const labelPriority: ReadonlyArray<PayoffLabelKey> = ['final-call', 'cap', 'tiered-range', 'digital-return', 'absolute-return', 'buffer', 'barrier', 'upside-barrier', 'event-below', 'event-above', 'breach', 'upside-breach', 'protection', 'minimum-return', 'downside', 'upside', 'lowest', 'payoff']
// A change of the underlier, as the axis and the bubble show it: +30%, −5%, 0%.
const changeText = (change: number) => Math.abs(change) < 5e-4 ? '0%' : signedPercent(change)
const chart = computed(() => {
  // A floating coupon's last coupon is drawn at the last review's reference rate, and a range accrual's at its share, so the chart needs a valid one.
  // A rate is read as a level, not as a change from an initial level, so it has a chart of its own against the rate.
  if (isRate.value || !initialValid.value || referenceRateError.value || accrualShareError.value) return null
  const principalAmount = principal.value
  const initial = determinedInitialLevel.value
  const scale = axisScale.value
  const end = scale * levelAxisFactor
  // A cliquet's line ends at the highest return it can have, every period at its cap, when that is inside the axis.
  const cliquet = cliquetSelected.value
  const lineEndOf = (product: Product) => Math.min(end, initial * (1 + (highestCliquetReturn(product) ?? Infinity)))
  const axisLevelsOf = (product: Product) => {
    const lineEnd = lineEndOf(product)
    return [...Array.from({ length: 257 }, (_, i) => end * i / 256).filter((level) => level < lineEnd), lineEnd]
  }
  // The final levels to sample for a note. A jump, at a barrier or where absolute return stops, adds the level itself and one
  // just to the side it does not pay like: just below it for a downside barrier or buffer, just above it for an upside barrier,
  // which is reached only above its level. The line can then break there. A note can have two, a barrier on each direction.
  const levelsFor = (product: Product, jumpList: Jump[] = []) => {
    const axisLevels = axisLevelsOf(product)
    const jumpsInView = jumpList.filter(({ level }) => level > 0 && level < end)
    return [...axisLevels.filter((level) => !jumpsInView.some((jump) => jump.level === level)), ...jumpsInView.flatMap(({ level, paysAbove }) => paysAbove ? [level * (1 - 1e-9), level] : [level, level * (1 + 1e-9)])].sort((a, b) => a - b)
  }
  // A jump is where the payment changes at once between two neighbouring samples at the same place.
  const jumpsIn = (levels: number[], values: number[]) => levels.map((level, i) => i > 0 && level - levels[i - 1] < end * 1e-6 && Math.abs(values[i] - values[i - 1]) > principalAmount * 1e-9)
  // The payment at each final level on the axis, measured from the determined initial level.
  const lastRate = scenarioLevels.value.lastReferenceRate
  const lastShare = scenarioLevels.value.lastAccrualShare
  const at = (level: number) => ({ initial, final: level, lastReferenceRate: lastRate, lastAccrualShare: lastShare })
  const barrierAt = barrierSelected.value ? initial * barrierPercent.value / 100 : undefined
  const upsideBarrierAt = upsideBarrierSelected.value ? barrierLevelAt(fractionFrom(upsideBarrierPercent.value), initial) : undefined
  const jumpList = jumpsOf(note.value, initial)
  const levels = levelsFor(note.value, jumpList)
  const breakdowns = levels.map((level) => paymentBreakdown(note.value, at(level)))
  // At and above the trigger of a final review that is a call, the product is called instead of paying the payoff.
  const finalCall = finalCallLevel(note.value, initial)
  const isCall = (level: number) => finalCall !== undefined && level >= finalCall
  // A coupon adds the last review's coupon at and above its barrier, which only the payment at the end of the term includes.
  const values = levels.map((level, i) => isCall(level) || note.value.coupon ? paymentAtEnd(note.value, at(level)) : breakdowns[i].payment)
  const jumps = jumpsIn(levels, values)
  // A barrier observed on every close adds a dashed line: the payment had the barrier been reached on an earlier close. It is
  // drawn only where it differs from the line, which is the payment when the barrier was not reached.
  const branchValues = levels.map((level) => reachedPayment(note.value, at(level)) ?? Number.NaN)
  const branchRuns = Number.isNaN(branchValues[0]) ? [] : differingRuns(values, branchValues, principalAmount * 1e-6)
  const { minimumReturn } = note.value.payoff
  const floorAmount = principalAmount * (minimumReturn !== undefined ? 1 + minimumReturn : note.value.payoff.principalProtection ?? 0)
  const hasFloor = protectionSelected.value || minimumSelected.value
  const capAmount = principalAmount * (1 + (upsideOf(note.value)?.cap ?? 0))
  // The cap stays in view even where the payoff does not reach it.
  const axis = frozenAxis.value ?? fitAmountAxis(Math.max(...values, ...branchValues.filter((value) => !Number.isNaN(value)), capSelected.value ? capAmount : 0, cliquet ? endPayment.value ?? 0 : 0), principalAmount)
  const x = (level: number) => levelToX(level, scale, plot)
  const y = (amount: number) => amountToY(amount, axis.top, plot)
  const pinnedY = (amount: number) => clamp(y(amount), plot.top, plot.bottom)
  const point = (level: number, value: number) => `${x(level)},${y(value)}`
  const samples: Sample[] = levels.map((level, i) => ({ point: point(level, values[i]), regime: isCall(level) ? 'call' : regimeOf(breakdowns[i]), jump: jumps[i] }))
  const pieces = splitAtJumps(samples)
  const branchPieces = branchRuns.map(({ start, end: last }) => levels.slice(start, last + 1).map((level, i) => point(level, branchValues[start + i])).join(' '))
  const segments = splitByRegime(samples)
  const runs = regimeRuns(samples.map(({ regime }) => regime), jumps)
  // The note is read against a payment that moves 1:1 with the underlier: zero at −100%, twice principal at +100%.
  const underlierY = (level: number) => y(principalAmount * level / initial)
  // A selected feature shades the gap between the note and the 1:1 line where it sets the payment.
  // A cliquet has no 1:1 line: its axis is not the underlier's move, and a reader would take the line for it.
  const shades = !featureSelected.value || cliquet ? [] : runs.filter(({ regime }) => highlighted(regimeConcept.value[regime])).map(({ regime, start, end: last }) => {
    const span = levels.slice(start, last + 1)
    return { concept: regimeConcept.value[regime], points: [...span.map((level, i) => point(level, values[start + i])), ...span.slice().reverse().map((level) => `${x(level)},${underlierY(level)}`)].join(' ') }
  })
  // Droplines mark where the rule changes, from the line down to the axis. At a jump they start from the higher end.
  const drops = runs.slice(1).map(({ start }) => ({ x: x(levels[start]), y: Math.min(y(values[start]), y(values[start - 1])) }))
  const ghost = ghostNote.value
  // The levels after pricing are not note terms, so the ghost reads the current ones, fitted to its own lookback count.
  const ghostInitialEnd = ghost?.underlier?.kind === 'rate' ? undefined : ghost?.underlier?.determination.initial
  const ghostObservations = ghostInitialEnd?.kind === 'lookback' ? [initialLevel.value, ...fitLookbackObservations(lookbackLevels.value, initialObservationCountOf(ghostInitialEnd) - 1)] : []
  // A ghost of the other kind of underlier is not drawn: its horizontal axis measures something else. Nor is one measured
  // from another level, since the axis is the change from the current one.
  const ghostDrawable = ghost?.underlier !== undefined && ghost.underlier.kind === underlierKind.value && (cliquetOf(ghost) !== undefined) === cliquet && productIssues(ghost).length === 0 && ghostObservations.every((level) => Number.isFinite(level) && level > 0)
  const ghostInitial = !ghostDrawable || ghost.underlier === undefined || ghost.underlier.kind === 'rate' ? Number.NaN : ghost.underlier.kind === 'basket' ? basketStartingLevel : initialLevelFrom(ghost.underlier.determination.initial, ghostObservations)
  const ghostOnAxis = ghostDrawable && ghostInitial === initial
  const ghostLevels = ghostOnAxis ? levelsFor(ghost, jumpsOf(ghost, ghostInitial)) : []
  const ghostValues = ghostOnAxis ? ghostLevels.map((level) => paymentAtEnd(ghost, { initial: ghostInitial, final: level, lastReferenceRate: chartLastReferenceRate.value, lastAccrualShare: chartLastAccrualShare.value })) : []
  const ghostJumps = jumpsIn(ghostLevels, ghostValues)
  const ghostPieces = ghostOnAxis ? splitAtJumps(ghostLevels.map((level, i) => ({ point: point(level, ghostValues[i]), jump: ghostJumps[i] }))) : []
  const finalHandle = endPayment.value === null ? null : { x: x(clamp(finalLevel.value, 0, end)), y: pinnedY(endPayment.value) }
  // The bubble gives the change, the final level it comes from, and the payment.
  // A cliquet's final level is a calculated number, so its bubble gives the return alone, and says when it is beyond the axis.
  const offChart = finalLevel.value < 0 || finalLevel.value > end ? ', off the chart' : ''
  const bubbleText = endPayment.value === null ? '' : cliquet ? `Cliquet return ${signedTwoDecimal(finalLevel.value / initial - 1)}${offChart} → ${formatAmount(endPayment.value)}` : `${changeText(finalLevel.value / initial - 1)} (${formatAmount(finalLevel.value)}) → ${formatAmount(endPayment.value)}`
  const labelWidth = (text: string) => text.length * 6.4 * labelScale.value
  const bubbleWidth = 16 + labelWidth(bubbleText)
  // The cap handle sits where the line actually bends flat. When the upside rate is too low for that to be in view,
  // it falls back to a fixed spot on the cap's level instead of floating over the wrong-coloured segment.
  const upsideRate = selectedParticipation.upside ? participationPercent.upside / 100 : undefined
  const measure = digitalMeasure.value
  const cap = upsideOf(note.value)?.cap ?? 0
  const bindAtReturn = capSelected.value ? (measure !== undefined && upsideRate ? initial * (1 + measure + (cap - measure) / upsideRate) : capBindLevel(initial, cap, upsideRate)) : undefined
  // The cap binds where the return the payoff reads reaches it, which the adjustment factor moves along the axis.
  const bindLevel = bindAtReturn === undefined ? undefined : bindAtReturn / (note.value.redemption.adjustmentFactor ?? 1)
  const capOnCurve = bindLevel !== undefined && bindLevel <= end
  const capHandleX = capSelected.value ? (capOnCurve ? x(bindLevel as number) : plot.left + (plot.right - plot.left) * 0.8) : null
  // The bubble normally sits above its dot. It drops below near the top of the plot, or when it would cover a handle.
  const bubbleX = finalHandle && clamp(finalHandle.x - bubbleWidth / 2, plot.left + 2, plot.right - bubbleWidth - 2)
  // The buffer handle sits where losses start, on the principal line or the fixed payment above it. With absolute return the payment jumps
  // there, and the handle sits on the end the buffer level pays, at the top of the jump.
  const bufferAt = bufferLevel(initial, bufferPercent.value / 100)
  const bufferX = bufferSelected.value ? x(bufferAt) : null
  const bufferY = absoluteSelected.value || fixedSelected.value ? pinnedY(paymentAtEnd(note.value, at(bufferAt))) : y(principalAmount)
  // The barrier handle sits at the barrier on the principal line, where the payment is still principal. With absolute return
  // the payment there is the gain, at the top of the jump.
  const barrierX = barrierAt === undefined ? null : x(barrierAt)
  const barrierY = barrierAt !== undefined && absoluteSelected.value ? pinnedY(paymentAtEnd(note.value, at(barrierAt))) : y(principalAmount)
  const ring = handleRadius.value + 5
  const slopeGap = measure === undefined ? undefined : slopeGapAboveDigital(measure, capFraction.value)
  // The handle sits where the return the payoff reads is the one its drag assumes, which the adjustment factor moves along the axis.
  const slopeAt = (measure === undefined ? slopeLevel(initial, capFraction.value, upsideBarrierFraction.value) : initial * (1 + measure + (slopeGap ?? 0))) / (note.value.redemption.adjustmentFactor ?? 1)
  // The upside barrier handle sits on the end the barrier level pays, as the buffer handle does with absolute return: the
  // rebate, or principal, which is where the line continues from the jump.
  const upsideBarrierX = upsideBarrierAt === undefined ? null : x(upsideBarrierAt)
  const upsideBarrierY = upsideBarrierAt === undefined ? 0 : pinnedY(paymentAtEnd(note.value, at(upsideBarrierAt)))
  // Barrier absolute return's handles sit at each barrier, on the end the barrier level itself pays: the absolute return.
  const lowerBarrierAt = bothWaysSelected.value ? barrierLevelAt(fractionFrom(lowerBarrierPercent.value), initial) : undefined
  const upperBarrierAt = bothWaysSelected.value ? barrierLevelAt(fractionFrom(upperBarrierPercent.value), initial) : undefined
  const lowerBarrierHandle = lowerBarrierAt === undefined ? null : { x: x(lowerBarrierAt), y: pinnedY(paymentAtEnd(note.value, at(lowerBarrierAt))) }
  const upperBarrierHandle = upperBarrierAt === undefined ? null : { x: x(upperBarrierAt), y: pinnedY(paymentAtEnd(note.value, at(upperBarrierAt))) }
  // The digital barrier handle sits at the barrier, on the end the barrier level pays: the digital floor, at the top of the jump. The
  // amount handle sits on the flat stretch of that floor, halfway from the barrier to where participation passes it, or to the edge of
  // the axis when nothing does.
  const digital = note.value.payoff.digitalReturn
  const digitalBarrierAt = digital === undefined ? undefined : barrierLevelAt(digital.barrier.level, initial)
  const digitalFloorAmount = digital === undefined ? 0 : principalAmount * (1 + digital.amount)
  const digitalBarrierHandle = digitalBarrierAt === undefined ? null : { x: x(digitalBarrierAt), y: pinnedY(paymentAtEnd(note.value, at(digitalBarrierAt))) }
  const passesAt = digital !== undefined && measure !== undefined ? initial * (1 + digital.amount) : digital !== undefined && upsideRate ? initial * (1 + digital.amount / upsideRate) : Infinity
  const digitalHandle = digitalBarrierAt === undefined ? null : { x: x((digitalBarrierAt + Math.min(passesAt, end)) / 2), y: pinnedY(digitalFloorAmount) }
  const otherHandles = [
    capHandleX === null ? null : { x: capHandleX, y: pinnedY(capAmount) },
    selectedParticipation.upside && slopeGap !== 0 ? { x: x(slopeAt), y: pinnedY(paymentAtEnd(note.value, at(slopeAt))) } : null,
    upsideBarrierX === null ? null : { x: upsideBarrierX, y: upsideBarrierY },
    digitalHandle,
    digitalBarrierHandle,
    // The two ends of the jump at a final review's call are marks on the line too, so the bubble does not sit over the top of the fin.
    ...jumps.flatMap((jump, i) => jump && levels[i] === finalCall ? [{ x: x(levels[i]), y: y(values[i]) }, { x: x(levels[i]), y: y(values[i - 1]) }] : []),
  ]
  const coversHandle = finalHandle !== null && bubbleX !== null && otherHandles.some((handle) => handle !== null && bubbleX < handle.x + ring && bubbleX + bubbleWidth > handle.x - ring && finalHandle.y - 34 < handle.y + ring && finalHandle.y - 12 > handle.y - ring)
  const bubble = finalHandle && bubbleX !== null ? { text: bubbleText, width: bubbleWidth, x: bubbleX, y: finalHandle.y < plot.top + 40 || coversHandle ? finalHandle.y + 16 : finalHandle.y - 34 } : null
  // Labels say what each piece of the line does. Each sits by the middle of the longest stretch its concept sets, and they
  // are placed in priority order, the selected feature's first, clear of the bubble, the final-level dot and the principal label.
  const texts = payoffLabels(note.value, lastRate, lastShare)
  // A minimum return or a fixed payment puts the line just above principal, so the principal label goes under its line instead of over it.
  const principalBelow = minimumSelected.value || fixedSelected.value
  const longest = new Map<PayoffLabelKey, RegimeRun>()
  for (const run of runs) {
    // An upside barrier is the barrier concept, but its piece has its own label beside the barrier on downside participation.
    const key: PayoffLabelKey = run.regime === 'upside-barrier' || run.regime === 'event-below' || run.regime === 'event-above' ? run.regime : regimeConcept.value[run.regime]
    const current = longest.get(key)
    if (texts[key] && (!current || run.end - run.start > current.end - current.start)) longest.set(key, run)
  }
  // A label points at the middle of its stretch, or at a quarter of the way along either side when the middle is crowded.
  const along = (run: RegimeRun) => [0.5, 0.25, 0.75].map((share) => Math.round(run.start + (run.end - run.start) * share))
  const anchors = new Map<PayoffLabelKey, number[]>([...longest].map(([key, run]) => [key, along(run)]))
  // The lowest payment is at a fall to zero, the first sample. A cap reached only beyond the axis is labelled at the last.
  // Where the floor of zero sets it, there is nothing to label unless a fixed payment is added to it.
  if (texts.lowest && runs[0] && (fixedSelected.value || regimeConcept.value[runs[0].regime] !== floorConcept.value)) anchors.set('lowest', [0])
  if (texts.cap && !anchors.has('cap')) anchors.set('cap', [levels.length - 1])
  // The dashed line is labelled by the middle of its longest stretch, like the pieces of the line.
  const longestBranch = branchRuns.reduce<RegimeRun | null>((best, run) => !best || run.end - run.start > best.end - best.start ? { regime: 'principal', ...run } : best, null)
  if (texts['upside-breach'] && texts.breach) {
    // A barrier on each side observed daily: the dashed line below the initial level is the downside's, and above it the upside's.
    const branchIndices = branchRuns.flatMap(({ start, end: last }) => Array.from({ length: last - start + 1 }, (_, i) => start + i))
    const pick = (indices: number[]) => [0.5, 0.25, 0.75].map((share) => indices[Math.min(indices.length - 1, Math.floor(indices.length * share))])
    const below = branchIndices.filter((i) => levels[i] < initial)
    const above = branchIndices.filter((i) => levels[i] > initial)
    if (below.length) anchors.set('breach', pick(below))
    if (above.length) anchors.set('upside-breach', pick(above))
  } else if (texts.breach && longestBranch) anchors.set('breach', along(longestBranch))
  const lineHeight = 13 * labelScale.value
  const first = selected.value as PayoffLabelKey
  const order = [...(featureSelected.value && anchors.has(first) ? [first] : []), ...labelPriority.filter((key) => !(featureSelected.value && key === first))]
  const requests = order.filter((key) => anchors.has(key)).map((key) => {
    const lines = wrapWords(texts[key] as string, 26)
    return { id: key, lines, anchors: (anchors.get(key) as number[]).map((i) => ({ x: x(levels[i]), y: y(key === 'breach' || key === 'upside-breach' ? branchValues[i] : values[i]) })), width: Math.max(...lines.map((line) => line.length)) * 6.2 * labelScale.value + 6, height: lines.length * lineHeight + 4 }
  })
  const obstacles: Box[] = [
    { x: plot.left + 4, y: y(principalAmount) + (principalBelow ? 2 : -18 * labelScale.value), width: 20 + labelWidth(`Principal ${formatAmount(principalAmount)}`), height: 16 * labelScale.value },
    ...(bubble ? [{ x: bubble.x, y: bubble.y, width: bubble.width, height: 22 }] : []),
    ...(finalHandle ? [{ x: finalHandle.x - ring, y: finalHandle.y - ring, width: ring * 2, height: ring * 2 }] : []),
    // Labels keep off the note's line and the 1:1 line, so the text never sits on a line it describes.
    ...levels.filter((_, i) => i % 2 === 0).flatMap((level, i) => [{ x: x(level), y: y(values[i * 2]), width: 0, height: 0 }, ...(cliquet ? [] : [{ x: x(level), y: underlierY(level), width: 0, height: 0 }])]),
    ...branchRuns.flatMap(({ start, end: last }) => levels.slice(start, last + 1).filter((_, i) => i % 2 === 0).map((level, i) => ({ x: x(level), y: y(branchValues[start + i * 2]), width: 0, height: 0 }))),
  ]
  const labels = placeLabels(requests, obstacles, plot).map((label) => ({
    ...label,
    lines: requests.find(({ id }) => id === label.id)?.lines ?? [],
    from: leaderStart(label),
    // The lowest payment is where downside participation ends, so it belongs to it.
    concept: (label.id === 'lowest' ? 'downside' : label.id === 'upside-barrier' || label.id === 'event-below' || label.id === 'event-above' || label.id === 'breach' || label.id === 'upside-breach' ? 'barrier' : label.id) as ConceptId,
  }))
  return {
    axis,
    // The final levels the line is sampled at, and where a level and an amount are on the chart, for the calculation path.
    levels,
    xOf: x,
    yOf: y,
    pieces,
    branchPieces,
    segments,
    shades,
    drops,
    labels,
    lineHeight,
    underlierPoints: cliquet ? '' : `${x(0)},${underlierY(0)} ${x(end)},${underlierY(end)}`,
    ghostPieces: ghostPieces.join('|') !== pieces.join('|') ? ghostPieces : [],
    // Each jump has a mark at both ends, in the colour of the piece it ends: filled at the payment the jump level pays, open at
    // the payment on the other side, which the level itself does not pay. That is the higher end for a downside barrier or buffer
    // and the lower end for an upside barrier. A small jump stays visible this way.
    jumpMarks: jumps.flatMap((jump, i) => {
      if (!jump) return []
      const closedFirst = jumpList.some(({ level, paysAbove }) => !paysAbove && levels[i - 1] === level)
      const [closed, open] = closedFirst ? [i - 1, i] : [i, i - 1]
      return [{ x: x(levels[i]), closedY: y(values[closed]), openY: y(values[open]), closed: regimeConcept.value[samples[closed].regime], open: regimeConcept.value[samples[open].regime] }]
    }),
    principalY: y(principalAmount),
    principalBelow,
    // Compact labels (such as 1.5K) keep large principals inside the left margin.
    amountTicks: Array.from({ length: Math.round(axis.top / axis.step) + 1 }, (_, i) => axis.step * i).map((amount) => ({ y: y(amount), label: amount.toLocaleString('en-US', { notation: 'compact', maximumFractionDigits: 2 }) })),
    returnTicks: returnTicks.map((change) => ({ x: x(initial * (1 + change)), label: changeText(change), zero: change === 0 })),
    initialX: x(initial),
    end,
    bufferHandle: bufferX === null ? null : { x: bufferX, y: bufferY },
    barrierHandle: barrierX === null ? null : { x: barrierX, y: barrierY },
    upsideBarrierHandle: upsideBarrierX === null ? null : { x: upsideBarrierX, y: upsideBarrierY },
    digitalHandle,
    digitalBarrierHandle,
    lowerBarrierHandle,
    upperBarrierHandle,
    capHandle: otherHandles[0],
    // The floor handle sits a quarter of the way across, on the floor's level.
    floorHandle: hasFloor ? { x: plot.left + (plot.right - plot.left) * 0.25, y: y(floorAmount) } : null,
    slopeHandle: otherHandles[1],
    finalHandle,
    bubble,
  }
})

// Every stage's line, at the final levels the chart samples, and whether each changes the line from the one before. Worked out once
// when the path opens, not on every step.
const pathOpen = computed(() => pathAt.value !== null)
const pathLines = computed(() => {
  const c = chart.value
  if (!pathOpen.value || !c) return null
  const initial = determinedInitialLevel.value
  const rows = c.levels.map((final) => lineStages(note.value, paymentBreakdown(note.value, { initial, final }), { initial, final }).map(({ amount }) => amount))
  const lines = pathStages.value.map((_, k) => rows.map((row) => row[k]))
  const changed = lines.map((line, k) => k === 0 || line.some((value, i) => Math.abs(value - lines[k - 1][i]) > principal.value * 1e-9))
  return { lines, changed }
})
// The calculation path on the chart: the current stage's line in its rule's colour, the line before it faint and dashed, the gap
// between them shaded, and the scenario's point on the line. A step forward morphs one line into the next.
const easeInOut = (t: number) => t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
const trace = computed(() => {
  const c = chart.value
  const lines = pathLines.value
  const stage = currentStage.value
  const at = pathAt.value
  if (!c || !lines || !stage || at === null) return null
  const current = lines.lines[at]
  const previous = at > 0 ? lines.lines[at - 1] : null
  const t = pathFrom.value === at - 1 ? easeInOut(pathProgress.value) : 1
  const between = (from: number, to: number) => from + (to - from) * t
  const shown = previous ? current.map((value, i) => between(previous[i], value)) : current
  // The line breaks where the payment jumps: two samples at the same level that pay differently.
  const piecesOf = (values: number[]) => splitAtJumps(c.levels.map((level, i) => ({ point: `${c.xOf(level)},${c.yOf(values[i])}`, jump: i > 0 && level - c.levels[i - 1] < c.end * 1e-6 && Math.abs(values[i] - values[i - 1]) > principal.value * 1e-9 })))
  const shade = previous && lines.changed[at] ? [...c.levels.map((level, i) => `${c.xOf(level)},${c.yOf(shown[i])}`), ...c.levels.map((level, i) => `${c.xOf(level)},${c.yOf(previous[i])}`).reverse()].join(' ') : null
  const before = pathStages.value[at - 1]
  const x = c.xOf(clamp(lineLevels.value.final, 0, c.end))
  const y = clamp(c.yOf(before ? between(before.amount, stage.amount) : stage.amount), plot.top, plot.bottom)
  const text = formatAmount(stage.amount)
  const right = x + 14 + text.length * 6.6 * labelScale.value + 12 < plot.right
  return {
    pieces: piecesOf(shown),
    previous: previous && lines.changed[at] ? piecesOf(previous) : [],
    shade,
    concept: stage.concept,
    point: { x, y },
    label: { text, x: right ? x + 12 : x - 12, anchor: right ? 'start' : 'end', y: clamp(y - 10, plot.top + 10, plot.bottom - 4) },
  }
})
watch(pathStages, endPath)
watch(selected, endPath)

// A sample product is opened from the menu or from its address, ?example=slug. Opening one sets every term from it and returns every
// scenario input and term it leaves out to where a first visit starts, so the menu and the address open it the same way.
function loadProduct(product: Product, finalLevels?: number[]) {
  // A percent from a fraction, without floating-point noise: 1.39 × 100 is 138.99999999999997.
  const percent = (fraction: number) => Math.round(fraction * 1e8) / 1e6
  // Weights keep two more places, all that fractionFrom keeps, so that twelve weights of 1/12 still add up to 100%.
  const weightPercentFrom = (weight: number) => Math.round(weight * 1e10) / 1e8
  const { redemption: terms, coupon, underlier: loaded, payoff } = product
  wrapper.value = product.wrapper
  principal.value = product.principalAmount
  termMonths.value = product.term.months
  const autocall = autocallOf(terms)
  const issuerCall = issuerCallOf(terms)
  const holderPut = holderPutOf(terms)
  redemptionKind.value = terms.kind
  const amortization = amortizationOf(terms)
  autocallTicked.value = autocall !== undefined || (issuerCall === undefined && holderPut === undefined && amortization === undefined)
  issuerTicked.value = issuerCall !== undefined
  putTicked.value = holderPut !== undefined
  amortizeTicked.value = amortization !== undefined
  const statedReviews = autocall !== undefined && isExplicitSchedule(autocall.schedule) ? autocall.schedule.months : undefined
  statedSchedule.value = statedReviews !== undefined
  statedMonthsText.value = statedReviews?.join(', ') ?? '12'
  chosenFrequency.value = autocall === undefined || isExplicitSchedule(autocall.schedule) ? null : autocall.schedule.frequency
  const issuerStatedReviews = issuerCall !== undefined && isExplicitSchedule(issuerCall.schedule) ? issuerCall.schedule.months : undefined
  issuerStatedSchedule.value = issuerStatedReviews !== undefined
  issuerStatedMonthsText.value = issuerStatedReviews?.join(', ') ?? '12'
  chosenIssuerFrequency.value = issuerCall === undefined || isExplicitSchedule(issuerCall.schedule) ? null : issuerCall.schedule.frequency
  chosenPutFrequency.value = holderPut?.schedule.frequency ?? null
  triggerPercent.value = autocall ? percent(autocall.trigger) : 100
  triggerStepPercent.value = percent(autocall?.triggerStep ?? 0)
  adjustmentFactorPercent.value = percent(terms.adjustmentFactor ?? 1)
  callAmountPercent.value = autocall ? percent(autocall.callAmount) : 8
  issuerAmountPercent.value = issuerCall ? percent(issuerCall.callAmount) : 0
  // A first review one period in is where the control starts, so it is left to follow the frequency.
  const followed = (mechanism: ReviewedMechanism | undefined) => (mechanism?.firstReviewMonth === undefined || isExplicitSchedule(mechanism.schedule) || mechanism.firstReviewMonth === monthsPerReview[mechanism.schedule.frequency] ? null : mechanism.firstReviewMonth)
  chosenFirstReviewMonth.value = followed(autocall)
  chosenIssuerFirstReviewMonth.value = followed(issuerCall)
  chosenPutFirstReviewMonth.value = followed(holderPut)
  callAmountBasis.value = autocall?.callAmountBasis ?? 'flat'
  issuerAmountBasis.value = issuerCall?.callAmountBasis ?? 'flat'
  callOnFinal.value = autocall?.callOnFinalReview ?? false
  couponSelected.value = coupon !== undefined
  couponCondition.value = coupon?.accrual !== undefined ? 'range-accrual' : coupon?.barrier === undefined ? 'non-contingent' : 'contingent'
  accrualReference.value = coupon?.accrual?.reference ?? 'Synthetic 10-year rate'
  accrualBoundPercent.value = coupon?.accrual !== undefined ? percent(coupon.accrual.upperBound) : 5
  accrualLowerWanted.value = coupon?.accrual?.lowerBound !== undefined
  accrualLowerPercent.value = coupon?.accrual?.lowerBound !== undefined ? percent(coupon.accrual.lowerBound) : 0
  settlementKind.value = product.settlement ?? 'cash'
  const floatingTerms = coupon === undefined ? undefined : floatingRateOf(coupon)
  couponRateKind.value = floatingTerms === undefined ? 'fixed' : 'floating'
  couponRatePercent.value = coupon !== undefined && floatingTerms === undefined ? percent(coupon.rate as number) : firstFeatureValues.coupon
  referenceName.value = floatingTerms?.reference ?? 'Synthetic overnight rate'
  spreadPercent.value = floatingTerms ? percent(floatingTerms.spread) : 2.75
  floorPercent.value = floatingTerms ? percent(floatingTerms.floor) : 0
  initialFixedWanted.value = coupon?.initialFixedPeriod !== undefined
  initialFixedPercent.value = coupon?.initialFixedPeriod !== undefined ? percent(coupon.initialFixedPeriod.rate) : 5
  initialFixedMonths.value = coupon?.initialFixedPeriod?.months ?? 12
  capWanted.value = floatingTerms?.cap !== undefined
  capRatePercent.value = floatingTerms?.cap !== undefined ? percent(floatingTerms.cap) : 7
  couponBarrierPercent.value = coupon?.barrier !== undefined ? percent(coupon.barrier) : firstFeatureValues.couponBarrier
  couponMemory.value = coupon?.memory ?? false
  chosenCouponFrequency.value = coupon?.schedule.frequency ?? null
  // The single asset's terms, and a basket's assets with their weights. A basket that has no weights is given equal ones, which are
  // read only if the reader chooses a weighted basket.
  underlierKind.value = loaded?.kind ?? 'none'
  finalKind.value = loaded === undefined || loaded.kind === 'rate' ? 'final-date' : loaded.determination.final.kind
  const loadedCliquet = cliquetOf(product)
  resetFrequency.value = loadedCliquet?.resets.frequency ?? startingResets
  periodicCapPercent.value = loadedCliquet ? percent(loadedCliquet.periodicCap) : startingPeriodicCapPercent
  observationCount.value = loaded !== undefined && loaded.kind !== 'rate' && loaded.determination.final.kind === 'averaging' ? loaded.determination.final.observationCount : firstObservationCount
  rateName.value = loaded?.kind === 'rate' ? loaded.name : startingRateName
  if (loaded === undefined || loaded.kind === 'rate') {
    // A rate, or no underlier, keeps the single asset's terms as a fresh visit has them, for a return to a single asset.
    assetKind.value = startingComponent.asset.kind
    assetName.value = startingComponent.asset.name
    initialKind.value = 'given'
    initialLevel.value = startingInitialLevel
    lookbackCount.value = firstLookbackMoves.length
    basketReturnKind.value = 'weighted'
    basketAssets.value = []
    rankWeightPercents.value = startingRankWeightPercents(2)
  } else if (loaded.kind === 'single') {
    const [{ asset }] = loaded.components
    const { initial } = loaded.determination
    assetKind.value = asset.kind
    assetName.value = asset.name
    initialKind.value = initial.kind
    initialLevel.value = initial.kind === 'given' ? initial.level : startingInitialLevel
    lookbackCount.value = initial.kind === 'lookback' ? initial.observationCount : firstLookbackMoves.length
    basketReturnKind.value = 'weighted'
    basketAssets.value = []
    rankWeightPercents.value = startingRankWeightPercents(2)
  } else {
    const { levels } = loaded.determination.initial
    assetKind.value = startingComponent.asset.kind
    assetName.value = startingComponent.asset.name
    initialKind.value = 'given'
    initialLevel.value = startingInitialLevel
    lookbackCount.value = firstLookbackMoves.length
    const { basketReturn } = loaded.determination
    basketReturnKind.value = basketReturn.kind
    rankWeightPercents.value = basketReturn.kind === 'rank-weighted' ? basketReturn.weights.map(weightPercentFrom) : startingRankWeightPercents(loaded.components.length)
    const assets = loaded.components.map(({ asset, weight }) => ({ kind: asset.kind, name: asset.name, initialLevel: levels.find((level) => level.asset === asset.name)?.level ?? 100, weightPercent: weight === undefined ? 0 : weightPercentFrom(weight) }))
    basketAssets.value = loaded.components.every(({ weight }) => weight !== undefined) ? assets : withEqualWeights(assets)
  }
  const downside = payoff.participations.find((participation): participation is DownsideParticipation => participation.direction === 'downside')
  const upside = upsideOf(product)
  selectedParticipation.downside = downside !== undefined
  selectedParticipation.upside = upside !== undefined
  participationPercent.downside = downside ? percent(downside.rate) : firstFeatureValues.downside
  participationPercent.upside = upside ? percent(upside.rate) : firstFeatureValues.upside
  bufferSelected.value = downside?.buffer !== undefined
  bufferPercent.value = downside?.buffer !== undefined ? percent(downside.buffer) : firstFeatureValues.buffer
  barrierSelected.value = downside?.barrier !== undefined
  barrierPercent.value = downside?.barrier ? percent(downside.barrier.level) : firstFeatureValues.barrier
  barrierObservation.value = downside?.barrier?.observation ?? 'final'
  absoluteSelected.value = downside?.absoluteReturn !== undefined
  absolutePercent.value = downside?.absoluteReturn ? percent(downside.absoluteReturn.rate) : firstFeatureValues.absoluteReturn
  measuredFromDigital.value = upside?.measuredFrom === 'digital-return'
  digitalObservation.value = payoff.digitalReturn?.barrier.observation ?? 'final'
  capSelected.value = upside?.cap !== undefined
  capPercent.value = upside?.cap !== undefined ? percent(upside.cap) : firstFeatureValues.cap
  upsideBarrierSelected.value = upside?.barrier !== undefined
  upsideBarrierPercent.value = upside?.barrier ? percent(upside.barrier.level) : firstFeatureValues.upsideBarrier
  upsideBarrierObservation.value = upside?.barrier?.observation ?? 'final'
  rebateSelected.value = upside?.barrier?.rebate !== undefined
  rebatePercent.value = upside?.barrier?.rebate !== undefined ? percent(upside.barrier.rebate) : firstFeatureValues.rebate
  const bothWays = payoff.barrierAbsoluteReturn
  bothWaysSelected.value = bothWays !== undefined
  bothWaysRate.value = bothWays ? percent(bothWays.rate) : firstFeatureValues.absoluteReturn
  lowerBarrierPercent.value = bothWays ? percent(bothWays.lowerBarrier.level) : firstFeatureValues.lowerBarrier
  upperBarrierPercent.value = bothWays ? percent(bothWays.upperBarrier.level) : firstFeatureValues.upperBarrier
  lowerObservation.value = bothWays?.lowerBarrier.observation ?? 'daily-close'
  upperObservation.value = bothWays?.upperBarrier.observation ?? 'daily-close'
  conditionalSelected.value = bothWays?.conditionalReturn !== undefined
  conditionalPercent.value = bothWays?.conditionalReturn !== undefined ? percent(bothWays.conditionalReturn) : firstFeatureValues.conditional
  protectionSelected.value = payoff.principalProtection !== undefined
  protectionPercent.value = payoff.principalProtection !== undefined ? percent(payoff.principalProtection) : firstFeatureValues.protection
  digitalSelected.value = payoff.digitalReturn !== undefined
  digitalPercent.value = payoff.digitalReturn ? percent(payoff.digitalReturn.amount) : firstFeatureValues.digital
  digitalBarrierPercent.value = payoff.digitalReturn ? percent(payoff.digitalReturn.barrier.level) : firstFeatureValues.digitalBarrier
  minimumSelected.value = payoff.minimumReturn !== undefined
  minimumPercent.value = payoff.minimumReturn !== undefined ? percent(payoff.minimumReturn) : firstFeatureValues.minimum
  fixedSelected.value = payoff.fixedPayment !== undefined
  fixedPercent.value = payoff.fixedPayment !== undefined ? percent(payoff.fixedPayment) : firstFeatureValues.fixedPayment
  tieredSelected.value = payoff.tieredRange !== undefined
  const loadedTiers = payoff.tieredRange?.tiers.map(({ lowerBound, upperBound, amount }) => ({ lowerPercent: percent(lowerBound), upperPercent: percent(upperBound), amountPercent: percent(amount) }))
  tierRows.value = loadedTiers && loaded?.kind !== 'rate' ? loadedTiers : startingTiers.map((row) => ({ ...row }))
  rateTierRows.value = loadedTiers && loaded?.kind === 'rate' ? loadedTiers : startingRateTiers.map((row) => ({ ...row }))
  finalRatePercent.value = startingFinalRatePercent
  // The scenario starts where a first visit does: the starting final level, a basket's assets each up by the same share unless the
  // sample states their final levels, and no review levels, closes, issuer choice or holder choice set by hand.
  observedLevels.value = [startingFinalLevel]
  lookbackLevels.value = initialKind.value === 'lookback' ? firstLookbackMoves.map((move) => Math.round(initialLevel.value * (1 + move))) : []
  basketLevels.value = basketAssets.value.map(({ initialLevel: level }, i) => [finalLevels?.[i] ?? Math.round(level * startingFinalLevel / startingInitialLevel * 100) / 100])
  reviewLevelInputs.value = {}
  reviewAssetInputs.value = {}
  referenceRateInputs.value = {}
  accrualShareInputs.value = {}
  issuerCallsOn.value = null
  holderPutsOn.value = null
  putLevelInput.value = undefined
  lowestCloseInput.value = undefined
  highestCloseInput.value = undefined
  ghostNote.value = null
  selected.value = 'payoff'
  activeHint.value = null
}
const route = useRoute()
const router = useRouter()
// The builder's state as a fresh visit has it: the terms and the scenario, taken before the address can open a sample. Start over has
// nothing to do while the builder still shows it.
const builderState = () => JSON.stringify([note.value, observedLevels.value, lookbackLevels.value, basketLevels.value, reviewLevelInputs.value, reviewAssetInputs.value,
  referenceRateInputs.value, accrualShareInputs.value, issuerCallsOn.value, holderPutsOn.value, putLevelInput.value, lowestCloseInput.value, highestCloseInput.value])
const freshState = builderState()
const atStart = computed(() => builderState() === freshState)
const openSample = computed(() => sampleBySlug(route.query.example))
// The address opens the sample it names. An address naming no sample is dropped, and the builder keeps what it shows.
watch(() => route.query.example, (slug) => {
  if (openSample.value) loadProduct(openSample.value.product, openSample.value.finalLevels)
  else if (slug !== undefined) router.replace({ query: { ...route.query, example: undefined } })
}, { immediate: true })
// Once the terms differ from the sample, the address no longer names it, so it never claims a product the builder does not show.
watch(note, (current) => {
  if (openSample.value && !sameProduct(current, openSample.value.product)) router.replace({ query: { ...route.query, example: undefined } })
})
// Start over returns to square one, a fresh visit's builder. A model that differs from the starting note is lost, so it asks first.
const confirmingStartOver = ref(false)
const cancelStartOver = ref<HTMLButtonElement | null>(null)
const startOverButton = ref<HTMLButtonElement | null>(null)
const closeStartOver = () => {
  confirmingStartOver.value = false
  startOverButton.value?.focus()
}
const requestStartOver = async () => {
  if (atStart.value) return
  if (!sameProduct(note.value, startingProduct) && !confirmingStartOver.value) {
    confirmingStartOver.value = true
    await nextTick()
    cancelStartOver.value?.focus()
    return
  }
  // The address must stop naming a sample first, or the new builder would open it.
  if (route.query.example !== undefined) await router.replace({ query: { ...route.query, example: undefined } })
  startOver()
}
// The menu replaces the address rather than adding to the history, so Back leaves the builder rather than stepping through samples.
const chooseSample = (event: Event) => {
  const slug = (event.target as HTMLSelectElement).value
  if (slug) router.replace({ query: { ...route.query, example: slug } })
}
</script>

<template>
  <div class="site-shell">
    <main class="page">
      <div class="intro">
        <h1>Structured products, built from their parts.</h1>
        <p>See how each feature changes what the product pays, and why.</p>
        <div class="sample-picker"><label for="sample-select">Start from a sample</label><select id="sample-select" class="sample-select" :value="openSample?.slug ?? ''" @change="chooseSample($event)"><option value="">Open a sample product…</option><optgroup v-for="group in sampleGroups" :key="group.label" :label="group.label"><option v-for="sample in group.samples" :key="sample.slug" :value="sample.slug">{{ sample.name }}</option></optgroup></select><button type="button" class="hint-button" :class="{ unseen: !openSample }" :disabled="!openSample" aria-label="About this sample's source" aria-controls="sample-hint" :aria-expanded="activeHint === 'sample'" @click="toggleHint('sample')">ⓘ</button><p v-if="openSample && activeHint === 'sample'" id="sample-hint" class="hint-text" role="tooltip">Modelled on <a :href="openSample.source.url" target="_blank" rel="noopener">{{ openSample.source.title }}</a>{{ openSample.product.underlier ? ', with synthetic underliers starting at 100' : '' }}.{{ openSample.source.note ? ` ${openSample.source.note}` : '' }}<span class="hint-category">A public filing, shown for its structure, not as a recommendation.</span></p></div>
      </div>

      <p class="summary-sentence" aria-live="polite"><template v-for="(segment, index) in summary" :key="index"><button v-if="segment.concept" type="button" :class="['concept', { on: highlighted(segment.concept) }]" :style="conceptStyle(segment.concept)" :aria-pressed="highlighted(segment.concept)" @click="select(segment.concept)">{{ segment.text }}</button><span v-else>{{ segment.text }}</span></template></p>

      <div v-if="names.length" class="names"><span id="names-label" class="names-label">Often marketed as</span><div class="names-list" role="group" aria-labelledby="names-label"><button v-for="name in names" :key="name.name" type="button" class="name-chip" :aria-expanded="activeHint === nameHintKey(name)" :aria-controls="nameHintId(name)" @click="openName(name)">{{ name.name }}</button></div><template v-for="name in names" :key="name.name"><p v-if="activeHint === nameHintKey(name)" :id="nameHintId(name)" class="hint-text" role="tooltip">{{ name.reason }}<span v-if="category" class="hint-category">Category: {{ category }}</span></p></template></div>

      <div class="workspace">
        <section ref="outlinePanel" class="panel outline" aria-label="Product structure">
          <header class="panel-head"><h2>Structure</h2><p>What the product is made of</p><div class="start-over"><button ref="startOverButton" type="button" class="start-over-button" :aria-disabled="atStart" aria-label="Start over" :title="atStart ? 'Start over: this is already the starting note' : 'Start over'" aria-controls="start-over-confirm" :aria-expanded="confirmingStartOver" @click="confirmingStartOver ? closeStartOver() : requestStartOver()"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 3v3.5H6"/><path d="M2.9 6.5A5.5 5.5 0 1 1 3.4 11"/></svg></button><div v-if="confirmingStartOver" id="start-over-confirm" class="start-over-popover" role="alertdialog" aria-labelledby="start-over-question"><p id="start-over-question">Discard this model and go back to the starting note?</p><div class="start-over-actions"><button ref="cancelStartOver" type="button" class="start-over-action" @click="closeStartOver()">Cancel</button><button type="button" class="start-over-action danger" @click="requestStartOver">Start over</button></div></div></div></header>
          <ul class="tree">
            <li :class="['node', { sel: highlighted('wrapper') }]" :style="conceptStyle('wrapper')">
              <div class="nrow" @click="select('wrapper')" @focusin="focusRow('wrapper')">
                <span class="nlabel">Wrapper<HintToggle id="wrapper" about="wrapper" :text="hints.wrapper" :active="activeHint === 'wrapper'" @toggle="toggleHint('wrapper')" /></span>
                <span class="ctrl pick"><select aria-label="Wrapper" :value="note.wrapper" @change="setWrapper(($event.target as HTMLSelectElement).value)"><option v-for="option in wrapperOptions" :key="option.id" :value="option.id" :disabled="!option.available || !!wrapperBlockedReason(option.id)">{{ option.label }}{{ !option.available ? ' (unavailable)' : wrapperBlockedReason(option.id) ? ` (${wrapperBlockedReason(option.id)?.toLowerCase()})` : '' }}</option></select></span>
                <span class="ctrl-line">
                  <span class="ctrl"><label for="principal">Principal</label><HintToggle id="principal" about="principal" :text="hints.principal" :active="activeHint === 'principal'" @toggle="toggleHint('principal')" /><NumberInput id="principal" v-model="principal" class="num" /></span>
                  <span class="ctrl"><label for="term">Term</label><HintToggle id="term" about="term" :text="hints.term" :active="activeHint === 'term'" @toggle="toggleHint('term')" /><NumberInput id="term" v-model="termMonths" class="num count" /><span class="unit">months{{ termYears ? ` (${termYears})` : '' }}</span></span>
                </span>
              </div>
              <ul v-if="issuesFor('principalAmount', 'term').length" class="errors" role="alert"><li v-for="message in issuesFor('principalAmount', 'term')" :key="message">{{ message }}</li></ul>
              <ul>
                <li :class="['node', { sel: highlighted('redemption') }]" :style="conceptStyle('redemption')">
                  <div class="nrow" @click="select('redemption')" @focusin="focusRow('redemption')">
                    <span class="nlabel">Redemption<HintToggle id="redemption" about="redemption" :text="hints.redemption" :active="activeHint === 'redemption'" @toggle="toggleHint('redemption')" /></span>
                    <span class="ctrl pick"><select id="redemption-kind" aria-label="Redemption" :value="redemptionKind" @change="redemptionKind = ($event.target as HTMLSelectElement).value as 'bullet' | 'early-redemption'"><option v-for="option in redemptionOptions" :key="option.id" :value="option.id" :disabled="!option.available || !!redemptionBlockedReason(option.id)">{{ option.label }}{{ !option.available ? ' (unavailable)' : redemptionBlockedReason(option.id) ? ` (${redemptionBlockedReason(option.id)})` : '' }}</option></select></span>
                  </div>
                  <ul v-if="redemptionKind === 'early-redemption'">
                    <li :class="['node', { sel: highlighted('autocall') }]" :style="conceptStyle('autocall')">
                      <div class="nrow" @click="select('autocall')" @focusin="focusRow('autocall')">
                        <span class="nlabel"><label :class="['mechanism-check', { unavailable: autocallBlockedReason && !autocalled }]"><input id="mechanism-autocall" type="checkbox" :checked="autocalled" :disabled="onlyMechanism('autocall') || (!!autocallBlockedReason && !autocalled)" :title="onlyMechanism('autocall') ? 'Choose Bullet for no early redemption' : undefined" @click.stop @change="setCall('autocall', ($event.target as HTMLInputElement).checked)">Autocallable{{ autocallBlockedReason && !autocalled ? ` (${autocallBlockedReason})` : '' }}</label><HintToggle id="mechanism-autocall" about="autocallable redemption" :text="hints['mechanism-autocall']" :active="activeHint === 'mechanism-autocall'" @toggle="toggleHint('mechanism-autocall')" /></span>
                      </div>
                      <ul v-if="autocalled">
                        <li :class="['node', { sel: highlighted('schedule') }]" :style="conceptStyle('schedule')">
                          <div class="nrow" @click="select('schedule')" @focusin="focusRow('schedule')">
                            <span class="nlabel">Reviews<HintToggle id="schedule" about="the review schedule" :text="hints.schedule" :active="activeHint === 'schedule'" @toggle="toggleHint('schedule')" /></span>
                            <span class="ctrl pick"><select id="review-frequency" v-model="reviewChoice" aria-label="Review frequency"><option v-for="option in reviewFrequencyOptions" :key="option.id" :value="option.id">{{ option.label }}</option><option value="stated">On stated months</option></select></span>
                          </div>
                          <p v-if="reviewNudge && !issuesFor('schedule').length" class="nudge">{{ reviewNudge }}</p>
                          <ul v-if="issuesFor('schedule').length" class="errors" role="alert"><li v-for="message in issuesFor('schedule')" :key="message">{{ message }}</li></ul>
                        </li>
                        <li v-if="statedSchedule" :class="['node', { sel: highlighted('schedule') }]" :style="conceptStyle('schedule')">
                          <div class="nrow" @click="select('schedule')" @focusin="focusRow('schedule')">
                            <span class="nlabel">Months<HintToggle id="stated-months" about="the stated months" :text="hints['stated-months']" :active="activeHint === 'stated-months'" @toggle="toggleHint('stated-months')" /></span>
                            <span class="ctrl"><input id="stated-months" v-model="statedMonthsText" class="num months-list" type="text" inputmode="numeric" aria-label="Stated months: the months of the call reviews, from the start of the term, separated by commas" @focus="beginGesture" /><span class="unit">months in</span></span>
                          </div>
                        </li>
                        <li v-else :class="['node', { sel: highlighted('first-review') }]" :style="conceptStyle('first-review')">
                          <div class="nrow" @click="select('first-review')" @focusin="focusRow('first-review')">
                            <span class="nlabel">First review<HintToggle id="first-review" about="the first review" :text="hints['first-review']" :active="activeHint === 'first-review'" @toggle="toggleHint('first-review')" /></span>
                            <span class="ctrl"><NumberInput id="first-review" v-model="firstReviewMonth" class="num rate" aria-label="First review: months from the start of the term" /><span class="unit">months in</span></span>
                          </div>
                          <ul v-if="issuesFor('firstReviewMonth').length" class="errors" role="alert"><li v-for="message in issuesFor('firstReviewMonth')" :key="message">{{ message }}</li></ul>
                        </li>
                        <li :class="['node', { sel: highlighted('trigger') }]" :style="conceptStyle('trigger')">
                          <div class="nrow" @click="select('trigger')" @focusin="focusRow('trigger')">
                            <span class="nlabel">Call trigger<HintToggle id="trigger" about="the call trigger" :text="hints.trigger" :active="activeHint === 'trigger'" @toggle="toggleHint('trigger')" /></span>
                            <span class="ctrl"><NumberInput id="call-trigger" v-model="triggerPercent" class="num rate" aria-label="Call trigger: level (% of the initial level)" /><span class="unit">%</span></span>
                          </div>
                          <ul v-if="issuesFor('trigger').length" class="errors" role="alert"><li v-for="message in issuesFor('trigger')" :key="message">{{ message }}</li></ul>
                        </li>
                        <li :class="['node', { sel: highlighted('trigger-step') }]" :style="conceptStyle('trigger-step')">
                          <div class="nrow" @click="select('trigger-step')" @focusin="focusRow('trigger-step')">
                            <span class="nlabel">Trigger step<HintToggle id="trigger-step" about="the trigger step" :text="hints['trigger-step']" :active="activeHint === 'trigger-step'" @toggle="toggleHint('trigger-step')" /></span>
                            <span class="ctrl"><NumberInput id="trigger-step" v-model="triggerStepPercent" class="num rate" aria-label="Trigger step: change on each later review (% of the initial level, negative steps down)" /><span class="unit">%</span></span>
                          </div>
                          <ul v-if="issuesFor('triggerStep').length" class="errors" role="alert"><li v-for="message in issuesFor('triggerStep')" :key="message">{{ message }}</li></ul>
                        </li>
                        <li :class="['node', { sel: highlighted('call-amount') }]" :style="conceptStyle('call-amount')">
                          <div class="nrow" @click="select('call-amount')" @focusin="focusRow('call-amount')">
                            <span class="nlabel">Call amount<HintToggle id="call-amount" about="the call amount" :text="hints['call-amount']" :active="activeHint === 'call-amount'" @toggle="toggleHint('call-amount')" /></span>
                            <span class="ctrl"><NumberInput id="call-amount-input" v-model="callAmountPercent" class="num rate" aria-label="Call amount: paid above principal (% of principal)" /><span class="unit">%</span></span>
                          </div>
                          <ul v-if="issuesFor('callAmount').length" class="errors" role="alert"><li v-for="message in issuesFor('callAmount')" :key="message">{{ message }}</li></ul>
                        </li>
                        <li :class="['node', { sel: highlighted('call-amount') }]" :style="conceptStyle('call-amount')">
                          <div class="nrow" @click="select('call-amount')" @focusin="focusRow('call-amount')">
                            <span class="nlabel">Call amount is<HintToggle id="call-basis" about="how the call amount is stated" :text="hints['call-basis']" :active="activeHint === 'call-basis'" @toggle="toggleHint('call-basis')" /></span>
                            <span class="ctrl pick"><select id="call-basis" v-model="callAmountBasis" aria-label="Call amount is"><option value="flat">Flat</option><option value="per-year">Per year</option></select></span>
                          </div>
                        </li>
                        <li :class="['node', { sel: highlighted('final-call') }]" :style="conceptStyle('final-call')">
                          <div class="nrow" @click="select('final-call')" @focusin="focusRow('final-call')">
                            <span class="nlabel">Final review<HintToggle id="final-call" about="the final review" :text="hints['final-call']" :active="activeHint === 'final-call'" @toggle="toggleHint('final-call')" /></span>
                            <span class="ctrl pick"><select id="final-call" v-model="callOnFinal" aria-label="Final review"><option :value="false">Pays the maturity payoff</option><option :value="true">Is a call too</option></select></span>
                          </div>
                        </li>
                      </ul>
                    </li>
                    <li :class="['node', { sel: highlighted('issuer-call') }]" :style="conceptStyle('issuer-call')">
                      <div class="nrow" @click="select('issuer-call')" @focusin="focusRow('issuer-call')">
                        <span class="nlabel"><label :class="['mechanism-check', { unavailable: issuerBlockedReason }]"><input id="mechanism-issuer-call" type="checkbox" :checked="issuerCalled" :disabled="onlyMechanism('issuer') || !!issuerBlockedReason" :title="onlyMechanism('issuer') ? 'Choose Bullet for no early redemption' : undefined" @click.stop @change="setCall('issuer', ($event.target as HTMLInputElement).checked)">Issuer callable{{ issuerBlockedReason ? ` (${issuerBlockedReason})` : '' }}</label><HintToggle id="mechanism-issuer-call" about="issuer callable redemption" :text="hints['mechanism-issuer-call']" :active="activeHint === 'mechanism-issuer-call'" @toggle="toggleHint('mechanism-issuer-call')" /></span>
                      </div>
                      <ul v-if="issuerCalled">
                        <li :class="['node', { sel: highlighted('issuer-schedule') }]" :style="conceptStyle('issuer-schedule')">
                          <div class="nrow" @click="select('issuer-schedule')" @focusin="focusRow('issuer-schedule')">
                            <span class="nlabel">Reviews<HintToggle id="issuer-schedule" about="the issuer call’s reviews" :text="hints['schedule']" :active="activeHint === 'issuer-schedule'" @toggle="toggleHint('issuer-schedule')" /></span>
                            <span class="ctrl pick"><select id="issuer-review-frequency" v-model="issuerReviewChoice" aria-label="Issuer call: review frequency"><option v-for="option in reviewFrequencyOptions" :key="option.id" :value="option.id">{{ option.label }}</option><option value="stated">On stated months</option></select></span>
                          </div>
                          <ul v-if="issuerIssuesFor('schedule').length" class="errors" role="alert"><li v-for="message in issuerIssuesFor('schedule')" :key="message">{{ message }}</li></ul>
                        </li>
                        <li v-if="issuerStatedSchedule" :class="['node', { sel: highlighted('issuer-schedule') }]" :style="conceptStyle('issuer-schedule')">
                          <div class="nrow" @click="select('issuer-schedule')" @focusin="focusRow('issuer-schedule')">
                            <span class="nlabel">Months<HintToggle id="issuer-stated-months" about="the issuer call’s stated months" :text="hints['issuer-stated-months']" :active="activeHint === 'issuer-stated-months'" @toggle="toggleHint('issuer-stated-months')" /></span>
                            <span class="ctrl"><input id="issuer-stated-months" v-model="issuerStatedMonthsText" class="num months-list" type="text" inputmode="numeric" aria-label="Issuer call: stated months of the call reviews, from the start of the term, separated by commas" @focus="beginGesture" /><span class="unit">months in</span></span>
                          </div>
                        </li>
                        <li v-else :class="['node', { sel: highlighted('issuer-first-review') }]" :style="conceptStyle('issuer-first-review')">
                          <div class="nrow" @click="select('issuer-first-review')" @focusin="focusRow('issuer-first-review')">
                            <span class="nlabel">First review<HintToggle id="issuer-first-review" about="the issuer call’s first review" :text="hints['first-review']" :active="activeHint === 'issuer-first-review'" @toggle="toggleHint('issuer-first-review')" /></span>
                            <span class="ctrl"><NumberInput id="issuer-first-review" v-model="issuerFirstReviewMonth" class="num rate" aria-label="Issuer call: first review, months from the start of the term" /><span class="unit">months in</span></span>
                          </div>
                          <ul v-if="issuerIssuesFor('firstReviewMonth').length" class="errors" role="alert"><li v-for="message in issuerIssuesFor('firstReviewMonth')" :key="message">{{ message }}</li></ul>
                        </li>
                        <li :class="['node', { sel: highlighted('issuer-call-amount') }]" :style="conceptStyle('issuer-call-amount')">
                          <div class="nrow" @click="select('issuer-call-amount')" @focusin="focusRow('issuer-call-amount')">
                            <span class="nlabel">Call amount<HintToggle id="issuer-call-amount" about="the issuer call’s amount" :text="hints['call-amount']" :active="activeHint === 'issuer-call-amount'" @toggle="toggleHint('issuer-call-amount')" /></span>
                            <span class="ctrl"><NumberInput id="issuer-call-amount-input" v-model="issuerAmountPercent" class="num rate" aria-label="Issuer call: amount paid above principal (% of principal)" /><span class="unit">%</span></span>
                          </div>
                          <ul v-if="issuerIssuesFor('callAmount').length" class="errors" role="alert"><li v-for="message in issuerIssuesFor('callAmount')" :key="message">{{ message }}</li></ul>
                        </li>
                        <li :class="['node', { sel: highlighted('issuer-call-amount') }]" :style="conceptStyle('issuer-call-amount')">
                          <div class="nrow" @click="select('issuer-call-amount')" @focusin="focusRow('issuer-call-amount')">
                            <span class="nlabel">Call amount is<HintToggle id="issuer-call-basis" about="how the issuer call’s amount is stated" :text="hints['call-basis']" :active="activeHint === 'issuer-call-basis'" @toggle="toggleHint('issuer-call-basis')" /></span>
                            <span class="ctrl pick"><select id="issuer-call-basis" v-model="issuerAmountBasis" aria-label="Issuer call: call amount is"><option value="flat">Flat</option><option value="per-year">Per year</option></select></span>
                          </div>
                        </li>
                      </ul>
                    </li>
                    <li :class="['node', { sel: highlighted('amortization') }]" :style="conceptStyle('amortization')">
                      <div class="nrow" @click="select('amortization')" @focusin="focusRow('amortization')">
                        <span class="nlabel"><label :class="['mechanism-check', { unavailable: tieredSelected && !amortized }]"><input id="mechanism-amortizing" type="checkbox" :checked="amortized" :disabled="amortized || tieredSelected" :title="amortized ? 'Tick a call, or choose Bullet, for no amortization' : undefined" @click.stop @change="setAmortizing(($event.target as HTMLInputElement).checked)">Amortizing{{ tieredSelected && !amortized ? ' (not with a tiered range return)' : '' }}</label><HintToggle id="mechanism-amortizing" about="amortizing redemption" :text="hints['mechanism-amortizing']" :active="activeHint === 'mechanism-amortizing'" @toggle="toggleHint('mechanism-amortizing')" /></span>
                        <span v-if="amortized" class="ctrl"><span class="unit">On the coupon reviews</span></span>
                      </div>
                      <ul v-if="amortizationIssues.length" class="errors" role="alert"><li v-for="message in amortizationIssues" :key="message">{{ message }}</li></ul>
                    </li>
                    <li :class="['node', { sel: highlighted('holder-put') }]" :style="conceptStyle('holder-put')">
                      <div class="nrow" @click="select('holder-put')" @focusin="focusRow('holder-put')">
                        <span class="nlabel"><label :class="['mechanism-check', { unavailable: putBlockedReason }]"><input id="mechanism-puttable" type="checkbox" :checked="puttable" :disabled="onlyMechanism('put') || !!putBlockedReason" :title="onlyMechanism('put') ? 'Choose Bullet for no early redemption' : undefined" @click.stop @change="setCall('put', ($event.target as HTMLInputElement).checked)">Puttable{{ putBlockedReason ? ` (${putBlockedReason})` : '' }}</label><HintToggle id="mechanism-puttable" about="puttable redemption" :text="hints['mechanism-puttable']" :active="activeHint === 'mechanism-puttable'" @toggle="toggleHint('mechanism-puttable')" /></span>
                      </div>
                      <ul v-if="putIssues.length" class="errors" role="alert"><li v-for="message in putIssues" :key="message">{{ message }}</li></ul>
                      <ul v-if="puttable">
                        <li :class="['node', { sel: highlighted('put-schedule') }]" :style="conceptStyle('put-schedule')">
                          <div class="nrow" @click="select('put-schedule')" @focusin="focusRow('put-schedule')">
                            <span class="nlabel">Reviews<HintToggle id="put-schedule" about="the holder put’s reviews" :text="hints['schedule']" :active="activeHint === 'put-schedule'" @toggle="toggleHint('put-schedule')" /></span>
                            <span class="ctrl pick"><select id="put-review-frequency" v-model="putFrequency" aria-label="Holder put: review frequency"><option v-for="option in reviewFrequencyOptions" :key="option.id" :value="option.id">{{ option.label }}</option></select></span>
                          </div>
                          <ul v-if="putIssuesFor('schedule').length" class="errors" role="alert"><li v-for="message in putIssuesFor('schedule')" :key="message">{{ message }}</li></ul>
                        </li>
                        <li :class="['node', { sel: highlighted('put-first-review') }]" :style="conceptStyle('put-first-review')">
                          <div class="nrow" @click="select('put-first-review')" @focusin="focusRow('put-first-review')">
                            <span class="nlabel">First review<HintToggle id="put-first-review" about="the holder put’s first review" :text="hints['first-review']" :active="activeHint === 'put-first-review'" @toggle="toggleHint('put-first-review')" /></span>
                            <span class="ctrl"><NumberInput id="put-first-review" v-model="putFirstReviewMonth" class="num rate" aria-label="Holder put: first review, months from the start of the term" /><span class="unit">months in</span></span>
                          </div>
                          <ul v-if="putIssuesFor('firstReviewMonth').length" class="errors" role="alert"><li v-for="message in putIssuesFor('firstReviewMonth')" :key="message">{{ message }}</li></ul>
                        </li>
                      </ul>
                    </li>
                  </ul>
                  <ul>
                    <li :class="['node', { sel: highlighted('adjustment-factor') }]" :style="conceptStyle('adjustment-factor')">
                      <div class="nrow" @click="select('adjustment-factor')" @focusin="focusRow('adjustment-factor')">
                        <span class="nlabel">Adjustment factor<HintToggle id="adjustment-factor" about="the adjustment factor" :text="hints['adjustment-factor']" :active="activeHint === 'adjustment-factor'" @toggle="toggleHint('adjustment-factor')" /></span>
                        <span class="ctrl"><NumberInput id="adjustment-factor-input" v-model="adjustmentFactorPercent" class="num rate" aria-label="Adjustment factor (% the final level is multiplied by)" /><span class="unit">%</span></span>
                      </div>
                      <ul v-if="issuesFor('adjustmentFactor').length" class="errors" role="alert"><li v-for="message in issuesFor('adjustmentFactor')" :key="message">{{ message }}</li></ul>
                    </li>
                  </ul>
                </li>
                <li :class="['node', { sel: highlighted('coupon') }]" :style="conceptStyle('coupon')">
                  <div class="nrow" @click="select('coupon')" @focusin="focusRow('coupon')">
                    <span class="nlabel">Coupon<HintToggle id="coupon" about="the coupon" :text="hints.coupon" :active="activeHint === 'coupon'" @toggle="toggleHint('coupon')" /></span>
                    <span class="ctrl pick"><select id="coupon-kind" v-model="couponSelected" aria-label="Coupon"><option :value="false">None</option><option :value="true" :disabled="!couponSelected && fixedSelected">Paid on reviews{{ !couponSelected && fixedSelected ? ' (not with a fixed payment)' : '' }}</option></select></span>
                  </div>
                  <ul v-if="couponSelected">
                    <li :class="['node', { sel: highlighted('coupon-schedule') }]" :style="conceptStyle('coupon-schedule')">
                      <div class="nrow" @click="select('coupon-schedule')" @focusin="focusRow('coupon-schedule')">
                        <span class="nlabel">Reviews<HintToggle id="coupon-schedule" about="the coupon reviews" :text="hints['coupon-schedule']" :active="activeHint === 'coupon-schedule'" @toggle="toggleHint('coupon-schedule')" /></span>
                        <span class="ctrl pick"><select id="coupon-frequency" v-model="couponFrequency" aria-label="Coupon review frequency"><option v-for="option in reviewFrequencyOptions" :key="option.id" :value="option.id">{{ option.label }}</option></select></span>
                      </div>
                      <p v-if="scheduled && callFrequency !== undefined" class="nudge"><button type="button" class="link-button" :disabled="couponFrequency === callFrequency" @click.stop="copyCallReviews">Same as the calls</button>{{ couponFrequency === callFrequency ? ': the coupon is reviewed on the call dates' : `: the calls are ${reviewFrequencyOptions.find(({ id }) => id === callFrequency)!.label.toLowerCase()}` }}</p>
                      <ul v-if="issuesFor('couponSchedule').length" class="errors" role="alert"><li v-for="message in issuesFor('couponSchedule')" :key="message">{{ message }}</li></ul>
                    </li>
                    <li :class="['node', { sel: highlighted('coupon') }]" :style="conceptStyle('coupon')">
                      <div class="nrow" @click="select('coupon')" @focusin="focusRow('coupon')">
                        <span class="nlabel">Type<HintToggle id="coupon-condition" about="the type of coupon" :text="hints['coupon-condition']" :active="activeHint === 'coupon-condition'" @toggle="toggleHint('coupon-condition')" /></span>
                        <span class="ctrl pick"><select id="coupon-condition" v-model="couponCondition" aria-label="Coupon type"><option value="non-contingent">Non-contingent</option><option value="contingent" :disabled="!contingentCoupon && !!contingentBlockedReason">Contingent{{ !contingentCoupon && contingentBlockedReason ? ` (${contingentBlockedReason})` : '' }}</option><option value="range-accrual" :disabled="!rangeAccrualCoupon && !!rangeAccrualBlockedReason">Range accrual{{ !rangeAccrualCoupon && rangeAccrualBlockedReason ? ` (${rangeAccrualBlockedReason})` : '' }}</option></select></span>
                      </div>
                      <ul v-if="rangeAccrualCoupon">
                        <li class="node" :style="conceptStyle('coupon')">
                          <div class="nrow" @click="select('coupon')" @focusin="focusRow('coupon')">
                            <span class="nlabel">Reference<HintToggle id="accrual-reference" about="the range accrual's reference" :text="hints['accrual-reference']" :active="activeHint === 'accrual-reference'" @toggle="toggleHint('accrual-reference')" /></span>
                            <span class="ctrl"><input id="accrual-reference" v-model="accrualReference" type="text" aria-label="Range accrual reference name"></span>
                          </div>
                        </li>
                        <li class="node" :style="conceptStyle('coupon')">
                          <div class="nrow" @click="select('coupon')" @focusin="focusRow('coupon')">
                            <span class="nlabel">Range<HintToggle id="accrual-range" about="the range" :text="hints['accrual-range']" :active="activeHint === 'accrual-range'" @toggle="toggleHint('accrual-range')" /></span>
                            <span class="ctrl pick"><select id="accrual-lower-wanted" v-model="accrualLowerWanted" aria-label="Range"><option :value="false">At or below a level</option><option :value="true">Between two levels</option></select></span>
                          </div>
                        </li>
                        <li v-if="accrualLowerWanted" class="node" :style="conceptStyle('coupon')">
                          <div class="nrow" @click="select('coupon')" @focusin="focusRow('coupon')">
                            <span class="nlabel">Lower bound<HintToggle id="accrual-lower" about="the lower bound of the range" :text="hints['accrual-lower']" :active="activeHint === 'accrual-lower'" @toggle="toggleHint('accrual-lower')" /></span>
                            <span class="ctrl"><NumberInput id="accrual-lower" v-model="accrualLowerPercent" class="num rate" aria-label="Lower bound: in range at or above (% a year)" /><span class="unit">% a year</span></span>
                          </div>
                        </li>
                        <li class="node" :style="conceptStyle('coupon')">
                          <div class="nrow" @click="select('coupon')" @focusin="focusRow('coupon')">
                            <span class="nlabel">Upper bound<HintToggle id="accrual-bound" about="the upper bound of the range" :text="hints['accrual-bound']" :active="activeHint === 'accrual-bound'" @toggle="toggleHint('accrual-bound')" /></span>
                            <span class="ctrl"><NumberInput id="accrual-bound" v-model="accrualBoundPercent" class="num rate" aria-label="Upper bound: in range at or below (% a year)" /><span class="unit">% a year</span></span>
                          </div>
                        </li>
                      </ul>
                      <ul v-if="contingentCoupon">
                        <li :class="['node', { sel: highlighted('coupon-barrier') }]" :style="conceptStyle('coupon-barrier')">
                          <div class="nrow" @click="select('coupon-barrier')" @focusin="focusRow('coupon-barrier')">
                            <span class="nlabel">Coupon barrier<HintToggle id="coupon-barrier" about="the coupon barrier" :text="hints['coupon-barrier']" :active="activeHint === 'coupon-barrier'" @toggle="toggleHint('coupon-barrier')" /></span>
                            <span class="ctrl"><NumberInput id="coupon-barrier" v-model="couponBarrierPercent" class="num rate" aria-label="Coupon barrier: level (% of the initial level)" /><span class="unit">%</span></span>
                          </div>
                        </li>
                        <li :class="['node', { sel: highlighted('memory') }]" :style="conceptStyle('memory')">
                          <div class="nrow" @click="select('memory')" @focusin="focusRow('memory')">
                            <span class="nlabel">Memory<HintToggle id="memory" about="memory" :text="hints.memory" :active="activeHint === 'memory'" @toggle="toggleHint('memory')" /></span>
                            <span class="ctrl pick"><select id="coupon-memory" v-model="couponMemory" aria-label="Memory"><option :value="false">Without memory</option><option :value="true" :disabled="!couponMemory && floatingCoupon">With memory{{ !couponMemory && floatingCoupon ? ' (not with a floating rate)' : '' }}</option></select></span>
                          </div>
                        </li>
                      </ul>
                    </li>
                    <li :class="['node', { sel: highlighted('coupon') }]" :style="conceptStyle('coupon')">
                      <div class="nrow" @click="select('coupon')" @focusin="focusRow('coupon')">
                        <span class="nlabel">Rate<HintToggle id="coupon-rate" about="the coupon rate" :text="hints['coupon-rate']" :active="activeHint === 'coupon-rate'" @toggle="toggleHint('coupon-rate')" /></span>
                        <span class="ctrl"><select id="coupon-rate-kind" v-model="couponRateKind" class="rate-kind" aria-label="Coupon rate type"><option value="fixed">Fixed</option><option value="floating" :disabled="!floatingCoupon && !!floatingBlockedReason">Floating{{ !floatingCoupon && floatingBlockedReason ? ` (${floatingBlockedReason})` : '' }}</option></select><template v-if="!floatingCoupon"><NumberInput id="coupon-rate" v-model="couponRatePercent" class="num rate" aria-label="Coupon rate (% of principal a year)" /><span class="unit">% a year</span></template></span>
                      </div>
                      <ul v-if="floatingCoupon">
                        <li v-if="couponCondition === 'non-contingent'" class="node" :style="conceptStyle('coupon')">
                          <div class="nrow" @click="select('coupon')" @focusin="focusRow('coupon')">
                            <span class="nlabel">Initial fixed period<HintToggle id="initial-fixed-period" about="the initial fixed period" :text="hints['initial-fixed-period']" :active="activeHint === 'initial-fixed-period'" @toggle="toggleHint('initial-fixed-period')" /></span>
                            <span class="ctrl"><select id="initial-fixed-wanted" v-model="initialFixedWanted" class="rate-kind" aria-label="Initial fixed period"><option :value="false">None</option><option :value="true">At first</option></select></span>
                          </div>
                          <ul v-if="initialFixedWanted">
                            <li class="node" :style="conceptStyle('coupon')">
                              <div class="nrow" @click="select('coupon')" @focusin="focusRow('coupon')">
                                <span class="nlabel">Fixed rate</span>
                                <span class="ctrl"><NumberInput id="initial-fixed-rate" v-model="initialFixedPercent" class="num rate" aria-label="Initial fixed period: coupon rate (% a year)" /><span class="unit">% a year</span></span>
                              </div>
                            </li>
                            <li class="node" :style="conceptStyle('coupon')">
                              <div class="nrow" @click="select('coupon')" @focusin="focusRow('coupon')">
                                <span class="nlabel">Length</span>
                                <span class="ctrl"><NumberInput id="initial-fixed-months" v-model="initialFixedMonths" class="num rate" aria-label="Initial fixed period: length (months from the start of the term)" /><span class="unit">months</span></span>
                              </div>
                            </li>
                          </ul>
                        </li>
                        <li class="node" :style="conceptStyle('coupon')">
                          <div class="nrow" @click="select('coupon')" @focusin="focusRow('coupon')">
                            <span class="nlabel">Reference rate<HintToggle id="reference-rate" about="the reference rate" :text="hints['reference-rate']" :active="activeHint === 'reference-rate'" @toggle="toggleHint('reference-rate')" /></span>
                            <span class="ctrl"><input id="reference-name" v-model="referenceName" type="text" aria-label="Reference rate name"></span>
                          </div>
                        </li>
                        <li class="node" :style="conceptStyle('coupon')">
                          <div class="nrow" @click="select('coupon')" @focusin="focusRow('coupon')">
                            <span class="nlabel">Spread<HintToggle id="coupon-spread" about="the spread" :text="hints['coupon-spread']" :active="activeHint === 'coupon-spread'" @toggle="toggleHint('coupon-spread')" /></span>
                            <span class="ctrl"><NumberInput id="coupon-spread" v-model="spreadPercent" class="num rate" aria-label="Spread (% a year, added to the reference rate)" /><span class="unit">% a year</span></span>
                          </div>
                        </li>
                        <li class="node" :style="conceptStyle('coupon')">
                          <div class="nrow" @click="select('coupon')" @focusin="focusRow('coupon')">
                            <span class="nlabel">Floor<HintToggle id="coupon-floor" about="the floor" :text="hints['coupon-floor']" :active="activeHint === 'coupon-floor'" @toggle="toggleHint('coupon-floor')" /></span>
                            <span class="ctrl"><NumberInput id="coupon-floor" v-model="floorPercent" class="num rate" aria-label="Floor (minimum coupon rate, % a year)" /><span class="unit">% a year</span></span>
                          </div>
                        </li>
                        <li class="node" :style="conceptStyle('coupon')">
                          <div class="nrow" @click="select('coupon')" @focusin="focusRow('coupon')">
                            <span class="nlabel">Cap<HintToggle id="coupon-cap" about="the cap on the coupon rate" :text="hints['coupon-cap']" :active="activeHint === 'coupon-cap'" @toggle="toggleHint('coupon-cap')" /></span>
                            <span class="ctrl"><select id="coupon-cap-wanted" v-model="capWanted" class="rate-kind" aria-label="Cap on the coupon rate"><option :value="false">None</option><option :value="true">At most</option></select><template v-if="capWanted"><NumberInput id="coupon-cap" v-model="capRatePercent" class="num rate" aria-label="Cap (maximum coupon rate, % a year)" /><span class="unit">% a year</span></template></span>
                          </div>
                        </li>
                      </ul>
                    </li>
                  </ul>
                  <ul v-if="issuesFor('coupon').length" class="errors" role="alert"><li v-for="message in issuesFor('coupon')" :key="message">{{ message }}</li></ul>
                </li>
                <li :class="['node', { sel: highlighted('settlement') }]" :style="conceptStyle('settlement')">
                  <div class="nrow" @click="select('settlement')" @focusin="focusRow('settlement')">
                    <span class="nlabel">Settlement<HintToggle id="settlement" about="settlement" :text="hints.settlement" :active="activeHint === 'settlement'" @toggle="toggleHint('settlement')" /></span>
                    <span class="ctrl pick"><select id="settlement-kind" v-model="settlementKind" aria-label="Settlement"><option value="cash">Cash</option><option value="delivery" :disabled="settlementKind !== 'delivery' && !!deliveryBlockedReason">Delivery{{ settlementKind !== 'delivery' && deliveryBlockedReason ? ` (${deliveryBlockedReason})` : '' }}</option></select></span>
                  </div>
                  <ul v-if="issuesFor('settlement').length" class="errors" role="alert"><li v-for="message in issuesFor('settlement')" :key="message">{{ message }}</li></ul>
                </li>
                <li :class="['node', { sel: highlighted('underlier') }]" :style="conceptStyle('underlier')">
                  <div class="nrow" @click="select('underlier')" @focusin="focusRow('underlier')">
                    <span class="nlabel">Underlier<HintToggle id="underlier" about="underlier" :text="hints.underlier" :active="activeHint === 'underlier'" @toggle="toggleHint('underlier')" /></span>
                    <span class="ctrl pick"><select id="underlier-kind" aria-label="Underlier" :value="underlierKind" @change="setUnderlierKind(($event.target as HTMLSelectElement).value as UnderlierChoice)"><option v-for="option in underlierOptions" :key="option.id" :value="option.id" :disabled="!option.available || (option.id === 'basket' && (dailySelected || bothWaysSelected)) || (option.id === 'rate' && !!rateBlockedReason) || (option.id === 'none' && !!noneBlockedReason)">{{ option.label }}{{ option.available ? (option.id === 'basket' && bothWaysSelected ? ' (not with barrier absolute return)' : option.id === 'basket' && dailySelected ? ' (not with a daily barrier)' : option.id === 'rate' && rateBlockedReason ? ` (${rateBlockedReason})` : option.id === 'none' && noneBlockedReason ? ` (${noneBlockedReason})` : '') : ' (unavailable)' }}</option></select></span>
                  </div>
                  <ul v-if="issuesFor('underlier').length" class="errors" role="alert"><li v-for="message in issuesFor('underlier')" :key="message">{{ message }}</li></ul>
                  <ul v-if="!noUnderlier">
                    <li v-if="isRate" :class="['node', { sel: highlighted('final-level') }]" :style="conceptStyle('final-level')">
                      <div class="nrow" @click="select('final-level')" @focusin="focusRow('final-level')">
                        <span class="nlabel">Rate<HintToggle id="rate-underlier" about="rate" :text="hints['rate-underlier']" :active="activeHint === 'rate-underlier'" @toggle="toggleHint('rate-underlier')" /></span>
                        <span class="ctrl block"><label for="rate-name">Name</label><input id="rate-name" v-model="rateName" type="text" placeholder="Synthetic 6-month rate" /></span>
                        <span class="unit">read on the final date</span>
                      </div>
                      <ul v-if="issuesFor('underlierName').length" class="errors" role="alert"><li v-for="message in issuesFor('underlierName')" :key="message">{{ message }}</li></ul>
                    </li>
                    <li v-else-if="!isBasket" :class="['node', { sel: highlighted('asset') }]" :style="conceptStyle('asset')">
                      <div class="nrow" @click="select('asset')" @focusin="focusRow('asset')">
                        <span class="nlabel">Asset<HintToggle id="asset" about="asset" :text="hints.asset" :active="activeHint === 'asset'" @toggle="toggleHint('asset')" /></span>
                        <span class="ctrl pick"><select v-model="assetKind" aria-label="Asset type"><option v-for="option in assetOptions" :key="option.id" :value="option.id">{{ option.label }}</option></select></span>
                        <span class="ctrl block"><label for="asset-name">Name</label><input id="asset-name" v-model="assetName" type="text" placeholder="Synthetic Index" /></span>
                      </div>
                      <ul v-if="issuesFor('underlierName').length" class="errors" role="alert"><li v-for="message in issuesFor('underlierName')" :key="message">{{ message }}</li></ul>
                    </li>
                    <template v-else>
                      <li v-for="(asset, index) in basketAssets" :key="index" :class="['node', { sel: highlighted('asset') }]" :style="conceptStyle('asset')">
                        <div class="nrow" @click="select('asset')" @focusin="focusRow('asset')">
                          <span class="nlabel">Asset<HintToggle v-if="index === 0" id="asset" about="asset" :text="hints.asset" :active="activeHint === 'asset'" @toggle="toggleHint('asset')" /></span>
                          <span class="ctrl pick"><select v-model="asset.kind" :aria-label="`Asset ${index + 1} type`"><option v-for="option in assetOptions" :key="option.id" :value="option.id">{{ option.label }}</option></select></span>
                          <button v-if="basketAssets.length > 2" type="button" class="xbtn" :aria-label="`Remove ${asset.name.trim() || `asset ${index + 1}`}`" @click.stop="removeAsset(index)">×</button>
                          <span class="ctrl block"><label :for="`asset-name-${index}`">Name</label><input :id="`asset-name-${index}`" v-model="asset.name" type="text" placeholder="Synthetic Asset" /></span>
                          <span v-if="weighted" class="ctrl block"><label :for="`weight-${index}`">Weight</label><HintToggle v-if="index === 0" id="weight" about="weight" :text="hints.weight" :active="activeHint === 'weight'" @toggle="toggleHint('weight')" /><NumberInput :id="`weight-${index}`" v-model="asset.weightPercent" class="num rate" /><span class="unit">%</span></span>
                        </div>
                      </li>
                      <li class="addrow"><button type="button" class="addbtn" @click="addAsset">＋ Add asset</button><output v-if="weighted" class="unit weights-total" aria-live="polite">Weights: {{ weightTotal }}</output></li>
                      <li v-if="basketAssetIssues.length" class="addrow"><ul class="errors" role="alert"><li v-for="message in basketAssetIssues" :key="message">{{ message }}</li></ul></li>
                    </template>
                    <li v-if="!isRate" :class="['node', { sel: highlighted('determination') }]" :style="conceptStyle('determination')">
                      <div class="nrow" @click="select('determination')" @focusin="focusRow('determination')">
                        <span class="nlabel">Determination<HintToggle id="determination" about="determination" :text="hints.determination" :active="activeHint === 'determination'" @toggle="toggleHint('determination')" /></span>
                      </div>
                      <ul>
                        <li :class="['node', { sel: highlighted('initial-level') }]" :style="conceptStyle('initial-level')">
                          <div class="nrow" @click="select('initial-level')" @focusin="focusRow('initial-level')">
                            <span class="nlabel">Initial level<HintToggle id="initial-level" about="initial level" :text="hints['initial-level']" :active="activeHint === 'initial-level'" @toggle="toggleHint('initial-level')" /></span>
                            <span class="ctrl pick"><select id="initial-determination" v-model="initialKind" aria-label="Initial level"><option v-for="option in initialDeterminationOptions" :key="option.id" :value="option.id" :title="option.description" :disabled="option.id === 'lookback' && (isBasket || dailySelected || bothWaysSelected || cliquetSelected)">{{ option.label }}{{ option.id === 'lookback' ? (isBasket ? ' (single asset only)' : bothWaysSelected ? ' (not with barrier absolute return)' : dailySelected ? ' (not with a daily barrier)' : cliquetSelected ? ' (not with a cliquet)' : '') : '' }}</option></select></span>
                            <span v-if="lookingBack" class="ctrl block wraps"><label for="lookback-count">Observations after pricing</label><HintToggle id="lookback-count" about="observations after pricing" :text="hints['lookback-observations']" :active="activeHint === 'lookback-observations'" @toggle="toggleHint('lookback-observations')" /><NumberInput id="lookback-count" v-model="lookbackCount" class="num count" /></span>
                            <span v-if="lookingBack" class="ctrl block wraps"><span class="flabel">Observed levels</span><span class="unit">Hypothetical, set in the calculation</span></span>
                            <template v-else-if="isBasket"><span v-for="(asset, index) in basketAssets" :key="index" class="ctrl block"><label :for="`initial-level-${index}`">{{ asset.name.trim() || `Asset ${index + 1}` }}</label><NumberInput :id="`initial-level-${index}`" v-model="asset.initialLevel" class="num" /></span></template>
                            <span v-else class="ctrl block"><label for="initial-level-value">Level</label><NumberInput id="initial-level-value" v-model="initialLevel" class="num" /></span>
                          </div>
                          <ul v-if="issuesFor('initialLevel', 'lookbackObservationCount').length" class="errors" role="alert"><li v-for="message in issuesFor('initialLevel', 'lookbackObservationCount')" :key="message">{{ message }}</li></ul>
                        </li>
                        <li :class="['node', { sel: highlighted('final-level') }]" :style="conceptStyle('final-level')">
                          <div class="nrow" @click="select('final-level')" @focusin="focusRow('final-level')">
                            <span class="nlabel">Final level<HintToggle id="final-level" about="final level" :text="hints['final-level']" :active="activeHint === 'final-level'" @toggle="toggleHint('final-level')" /></span>
                            <span class="ctrl pick"><select id="final-determination" v-model="finalKind" aria-label="Final level"><option v-for="option in finalDeterminationOptions" :key="option.id" :value="option.id" :title="option.description" :disabled="(option.id === 'averaging' && (bothWaysSelected || rankWeighted)) || (option.id === 'cliquet' && !!cliquetBlockedReason)">{{ option.label }}{{ option.id === 'averaging' && bothWaysSelected ? ' (not with barrier absolute return)' : option.id === 'averaging' && rankWeighted ? ' (not with a rank-weighted basket)' : option.id === 'cliquet' && cliquetBlockedReason ? ` (${cliquetBlockedReason})` : '' }}</option></select></span>
                            <span v-if="averaging" class="ctrl block"><label for="observation-count">Observations</label><HintToggle id="observation-count" about="observations" :text="hints.observations" :active="activeHint === 'observations'" @toggle="toggleHint('observations')" /><NumberInput id="observation-count" v-model="observationCount" class="num count" /></span>
                            <template v-if="cliquetSelected">
                              <span class="ctrl block"><label for="reset-frequency">Resets</label><HintToggle id="reset-frequency" about="resets" :text="hints.resets" :active="activeHint === 'resets'" @toggle="toggleHint('resets')" /><select id="reset-frequency" v-model="resetFrequency"><option v-for="option in reviewFrequencyOptions" :key="option.id" :value="option.id">{{ option.label }}</option></select></span>
                              <span class="ctrl block"><label for="periodic-cap">Periodic cap</label><HintToggle id="periodic-cap" about="periodic cap" :text="hints['periodic-cap']" :active="activeHint === 'periodic-cap'" @toggle="toggleHint('periodic-cap')" /><NumberInput id="periodic-cap" v-model="periodicCapPercent" class="num" /><span class="unit">%</span></span>
                            </template>
                            <span class="ctrl block wraps"><span class="flabel">{{ averaging || cliquetSelected ? 'Observed levels' : isBasket ? 'Levels on the final date' : 'Level on the final date' }}</span><span class="unit">{{ amortized ? 'Not read: no payment depends on it' : averaging || cliquetSelected || isBasket ? 'Hypothetical, set in the calculation' : 'Hypothetical, set on the chart' }}</span></span>
                          </div>
                          <ul v-if="issuesFor('observationCount', 'cliquet', 'resets', 'periodicCap').length" class="errors" role="alert"><li v-for="message in issuesFor('observationCount', 'cliquet', 'resets', 'periodicCap')" :key="message">{{ message }}</li></ul>
                        </li>
                        <li v-if="isBasket" :class="['node', { sel: highlighted('basket-return') }]" :style="conceptStyle('basket-return')">
                          <div class="nrow" @click="select('basket-return')" @focusin="focusRow('basket-return')">
                            <span class="nlabel long">Return combination<HintToggle id="basket-return" about="return combination" :text="hints['basket-return']" :active="activeHint === 'basket-return'" @toggle="toggleHint('basket-return')" /></span>
                            <span class="ctrl pick"><select v-model="basketReturnKind" aria-label="Return combination"><option v-for="option in basketReturnOptions" :key="option.id" :value="option.id" :title="option.description" :disabled="option.id === 'rank-weighted' && !rankWeighted && !!rankWeightedBlockedReason">{{ option.label }}{{ option.id === 'rank-weighted' && !rankWeighted && rankWeightedBlockedReason ? ` (${rankWeightedBlockedReason})` : '' }}</option></select></span>
                            <template v-if="rankWeighted">
                              <span v-for="(label, index) in rankWeightLabels" :key="index" class="ctrl block"><label :for="`rank-weight-${index}`">{{ label }}</label><HintToggle v-if="index === 0" id="rank-weight" about="rank weights" :text="hints['rank-weight']" :active="activeHint === 'rank-weight'" @toggle="toggleHint('rank-weight')" /><NumberInput :id="`rank-weight-${index}`" v-model="rankWeightPercents[index]" class="num rate" /><span class="unit">%</span></span>
                              <output class="unit weights-total" aria-live="polite">Weights: {{ rankWeightTotal }}</output>
                            </template>
                          </div>
                          <ul v-if="basketReturnIssues.length" class="errors" role="alert"><li v-for="message in basketReturnIssues" :key="message">{{ message }}</li></ul>
                        </li>
                      </ul>
                    </li>
                  </ul>
                </li>
                <li :class="['node', { sel: highlighted('payoff') }]" :style="conceptStyle('payoff')">
                  <div class="nrow" @click="select('payoff')" @focusin="focusRow('payoff')">
                    <span class="nlabel">Payoff<HintToggle id="payoff" about="payoff" :text="hints.payoff" :active="activeHint === 'payoff'" @toggle="toggleHint('payoff')" /></span>
                  </div>
                  <ul v-if="issuesFor('participations').length" class="errors" role="alert"><li v-for="message in issuesFor('participations')" :key="message">{{ message }}</li></ul>
                  <ul>
                    <li v-if="selectedParticipation.downside" :class="['node', { sel: highlighted('downside') }]" :style="conceptStyle('downside')">
                      <div class="nrow" @click="select('downside')" @focusin="focusRow('downside')">
                        <span class="nlabel">Downside participation<HintToggle id="downside" about="downside participation rate" :text="hints.downside" :active="activeHint === 'downside'" @toggle="toggleHint('downside')" /></span>
                        <span class="ctrl"><NumberInput id="rate-downside" v-model="participationPercent.downside" class="num rate" aria-label="Downside participation rate (%)" /><span class="unit">%</span><button type="button" class="xbtn" aria-label="Remove downside participation" @click.stop="removeFeature('downside')">×</button></span>
                      </div>
                      <ul>
                        <li v-if="bufferSelected" :class="['node', { sel: highlighted('buffer') }]" :style="conceptStyle('buffer')">
                          <div class="nrow" @click="select('buffer')" @focusin="focusRow('buffer')">
                            <span class="nlabel">Buffer<HintToggle id="buffer" about="buffer" :text="hints.buffer" :active="activeHint === 'buffer'" @toggle="toggleHint('buffer')" /></span>
                            <span class="ctrl"><NumberInput id="rate-buffer" v-model="bufferPercent" class="num rate" aria-label="Buffer: fall absorbed (%)" /><span class="unit">%</span><button type="button" class="xbtn" aria-label="Remove buffer" @click.stop="removeFeature('buffer')">×</button></span>
                          </div>
                          <ul v-if="issuesFor('buffer').length" class="errors" role="alert"><li v-for="message in issuesFor('buffer')" :key="message">{{ message }}</li></ul>
                        </li>
                        <li v-if="barrierSelected" :class="['node', { sel: highlighted('barrier') }]" :style="conceptStyle('barrier')">
                          <div class="nrow" @click="select('barrier')" @focusin="focusRow('barrier')">
                            <span class="nlabel">Downside barrier<HintToggle id="barrier" about="downside barrier" :text="hints.barrier" :active="activeHint === 'barrier'" @toggle="toggleHint('barrier')" /></span>
                            <span class="ctrl"><NumberInput id="rate-barrier" v-model="barrierPercent" class="num rate" :aria-label="`Downside barrier: level (% of the ${lookingBack ? 'lookback' : 'initial'} level)`" /><span class="unit">%</span><button type="button" class="xbtn" aria-label="Remove downside barrier" @click.stop="removeFeature('barrier')">×</button></span>
                            <span class="ctrl block"><label for="barrier-observation">Observed</label><select id="barrier-observation" v-model="barrierObservation"><option value="final">Final date</option><option value="daily-close" :disabled="dailyBlockedReason('downside') !== null">Daily close{{ dailyBlockedReason('downside') ? ` (${dailyBlockedReason('downside')!.toLowerCase()})` : '' }}</option></select></span>
                          </div>
                          <ul v-if="issuesFor('barrier').length" class="errors" role="alert"><li v-for="message in issuesFor('barrier')" :key="message">{{ message }}</li></ul>
                        </li>
                        <li v-if="absoluteSelected" :class="['node', { sel: highlighted('absolute-return') }]" :style="conceptStyle('absolute-return')">
                          <div class="nrow" @click="select('absolute-return')" @focusin="focusRow('absolute-return')">
                            <span class="nlabel">Absolute return<HintToggle id="absolute-return" about="absolute return rate" :text="hints['absolute-return']" :active="activeHint === 'absolute-return'" @toggle="toggleHint('absolute-return')" /></span>
                            <span class="ctrl"><NumberInput id="rate-absolute-return" v-model="absolutePercent" class="num rate" aria-label="Absolute return rate (%)" /><span class="unit">%</span><button type="button" class="xbtn" aria-label="Remove absolute return" @click.stop="removeFeature('absolute-return')">×</button></span>
                          </div>
                          <ul v-if="issuesFor('absoluteReturn').length" class="errors" role="alert"><li v-for="message in issuesFor('absoluteReturn')" :key="message">{{ message }}</li></ul>
                        </li>
                      </ul>
                    </li>
                    <li v-if="selectedParticipation.upside" :class="['node', { sel: highlighted('upside') }]" :style="conceptStyle('upside')">
                      <div class="nrow" @click="select('upside')" @focusin="focusRow('upside')">
                        <span class="nlabel">Upside participation<HintToggle id="upside" about="upside participation rate" :text="hints.upside" :active="activeHint === 'upside'" @toggle="toggleHint('upside')" /></span>
                        <span class="ctrl"><NumberInput id="rate-upside" v-model="participationPercent.upside" class="num rate" aria-label="Upside participation rate (%)" /><span class="unit">%</span><button type="button" class="xbtn" aria-label="Remove upside participation" @click.stop="removeFeature('upside')">×</button></span>
                      </div>
                      <ul>
                        <li v-if="digitalSelected" :class="['node', { sel: highlighted('measured-from') }]" :style="conceptStyle('measured-from')">
                          <div class="nrow" @click="select('measured-from')" @focusin="focusRow('measured-from')">
                            <span class="nlabel">Measured from<HintToggle id="measured-from" about="what a rise is measured from" :text="hints['measured-from']" :active="activeHint === 'measured-from'" @toggle="toggleHint('measured-from')" /></span>
                            <span class="ctrl pick"><select id="measured-from" v-model="measuredFromDigital" aria-label="Upside participation is measured from"><option :value="false">Initial level</option><option :value="true" :disabled="dailyDigital">Digital return level ({{ formatPercent(1 + digitalPercent / 100) }}){{ dailyDigital ? ' (not with a daily digital barrier)' : '' }}</option></select></span>
                          </div>
                        </li>
                        <li v-if="capSelected" :class="['node', { sel: highlighted('cap') }]" :style="conceptStyle('cap')">
                          <div class="nrow" @click="select('cap')" @focusin="focusRow('cap')">
                            <span class="nlabel">Cap<HintToggle id="cap" about="cap" :text="hints.cap" :active="activeHint === 'cap'" @toggle="toggleHint('cap')" /></span>
                            <span class="ctrl"><NumberInput id="rate-cap" v-model="capPercent" class="num rate" aria-label="Cap: maximum return on principal (%)" /><span class="unit">%</span><button type="button" class="xbtn" aria-label="Remove cap" @click.stop="removeFeature('cap')">×</button></span>
                          </div>
                          <ul v-if="issuesFor('cap').length" class="errors" role="alert"><li v-for="message in issuesFor('cap')" :key="message">{{ message }}</li></ul>
                        </li>
                        <li v-if="upsideBarrierSelected" :class="['node', { sel: highlighted('barrier') }]" :style="conceptStyle('barrier')">
                          <div class="nrow" @click="select('barrier')" @focusin="focusRow('barrier')">
                            <span class="nlabel">Upside barrier<HintToggle id="upside-barrier" about="upside barrier" :text="hints['upside-barrier']" :active="activeHint === 'upside-barrier'" @toggle="toggleHint('upside-barrier')" /></span>
                            <span class="ctrl"><NumberInput id="rate-upside-barrier" v-model="upsideBarrierPercent" class="num rate" :aria-label="`Upside barrier: level (% of the ${lookingBack ? 'lookback' : 'initial'} level)`" /><span class="unit">%</span><button type="button" class="xbtn" aria-label="Remove upside barrier" @click.stop="removeFeature('upside-barrier')">×</button></span>
                            <span class="ctrl block"><label for="upside-barrier-observation">Observed</label><select id="upside-barrier-observation" v-model="upsideBarrierObservation"><option value="final">Final date</option><option value="daily-close" :disabled="dailyBlockedReason('upside') !== null">Daily close{{ dailyBlockedReason('upside') ? ` (${dailyBlockedReason('upside')!.toLowerCase()})` : '' }}</option></select></span>
                          </div>
                          <ul v-if="issuesFor('upsideBarrier').length" class="errors" role="alert"><li v-for="message in issuesFor('upsideBarrier')" :key="message">{{ message }}</li></ul>
                          <ul v-if="rebateSelected">
                            <li :class="['node', { sel: highlighted('barrier') }]" :style="conceptStyle('barrier')">
                              <div class="nrow" @click="select('barrier')" @focusin="focusRow('barrier')">
                                <span class="nlabel">Rebate<HintToggle id="rebate" about="rebate" :text="hints.rebate" :active="activeHint === 'rebate'" @toggle="toggleHint('rebate')" /></span>
                                <span class="ctrl"><NumberInput id="rate-rebate" v-model="rebatePercent" class="num rate" aria-label="Rebate: return paid on principal (%)" /><span class="unit">%</span><button type="button" class="xbtn" aria-label="Remove rebate" @click.stop="removeFeature('rebate')">×</button></span>
                              </div>
                            </li>
                          </ul>
                        </li>
                      </ul>
                    </li>
                    <li v-if="bothWaysSelected" :class="['node', { sel: highlighted('absolute-return') }]" :style="conceptStyle('absolute-return')">
                      <div class="nrow" @click="select('absolute-return')" @focusin="focusRow('absolute-return')">
                        <span class="nlabel long">Absolute return (both directions)<HintToggle id="absolute-both" about="absolute return in both directions" :text="hints['absolute-both']" :active="activeHint === 'absolute-both'" @toggle="toggleHint('absolute-both')" /></span>
                        <span class="ctrl"><NumberInput id="rate-absolute-both" v-model="bothWaysRate" class="num rate" aria-label="Absolute return rate (%)" /><span class="unit">%</span><button type="button" class="xbtn" aria-label="Remove absolute return in both directions" @click.stop="removeFeature('absolute-both')">×</button></span>
                      </div>
                      <ul v-if="issuesFor('barrierAbsoluteReturn').length" class="errors" role="alert"><li v-for="message in issuesFor('barrierAbsoluteReturn')" :key="message">{{ message }}</li></ul>
                      <ul>
                        <li :class="['node', { sel: highlighted('barrier') }]" :style="conceptStyle('barrier')">
                          <div class="nrow" @click="select('barrier')" @focusin="focusRow('barrier')">
                            <span class="nlabel">Lower barrier<HintToggle id="lower-barrier" about="lower barrier" :text="hints['lower-barrier']" :active="activeHint === 'lower-barrier'" @toggle="toggleHint('lower-barrier')" /></span>
                            <span class="ctrl"><NumberInput id="rate-lower-barrier" v-model="lowerBarrierPercent" class="num rate" aria-label="Lower barrier: level (% of the initial level)" /><span class="unit">%</span></span>
                            <span class="ctrl block"><label for="lower-barrier-observation">Observed</label><select id="lower-barrier-observation" v-model="lowerObservation"><option value="final">Final date</option><option value="daily-close">Daily close</option></select></span>
                          </div>
                          <ul v-if="issuesFor('lowerBarrier').length" class="errors" role="alert"><li v-for="message in issuesFor('lowerBarrier')" :key="message">{{ message }}</li></ul>
                        </li>
                        <li :class="['node', { sel: highlighted('barrier') }]" :style="conceptStyle('barrier')">
                          <div class="nrow" @click="select('barrier')" @focusin="focusRow('barrier')">
                            <span class="nlabel">Upper barrier<HintToggle id="upper-barrier" about="upper barrier" :text="hints['upper-barrier']" :active="activeHint === 'upper-barrier'" @toggle="toggleHint('upper-barrier')" /></span>
                            <span class="ctrl"><NumberInput id="rate-upper-barrier" v-model="upperBarrierPercent" class="num rate" aria-label="Upper barrier: level (% of the initial level)" /><span class="unit">%</span></span>
                            <span class="ctrl block"><label for="upper-barrier-observation">Observed</label><select id="upper-barrier-observation" v-model="upperObservation"><option value="final">Final date</option><option value="daily-close">Daily close</option></select></span>
                          </div>
                          <ul v-if="issuesFor('upperBarrier').length" class="errors" role="alert"><li v-for="message in issuesFor('upperBarrier')" :key="message">{{ message }}</li></ul>
                        </li>
                        <li v-if="conditionalSelected" :class="['node', { sel: highlighted('barrier') }]" :style="conceptStyle('barrier')">
                          <div class="nrow" @click="select('barrier')" @focusin="focusRow('barrier')">
                            <span class="nlabel">Conditional return<HintToggle id="conditional" about="conditional return" :text="hints.conditional" :active="activeHint === 'conditional'" @toggle="toggleHint('conditional')" /></span>
                            <span class="ctrl"><NumberInput id="rate-conditional" v-model="conditionalPercent" class="num rate" aria-label="Conditional return: return paid on principal (%)" /><span class="unit">%</span><button type="button" class="xbtn" aria-label="Remove conditional return" @click.stop="removeFeature('conditional')">×</button></span>
                          </div>
                          <ul v-if="issuesFor('conditionalReturn').length" class="errors" role="alert"><li v-for="message in issuesFor('conditionalReturn')" :key="message">{{ message }}</li></ul>
                        </li>
                      </ul>
                    </li>
                    <li v-if="tieredSelected" :class="['node', { sel: highlighted('tiered-range') }]" :style="conceptStyle('tiered-range')">
                      <div class="nrow" @click="select('tiered-range')" @focusin="focusRow('tiered-range')">
                        <span class="nlabel long">Tiered range return<HintToggle id="tiered-range" about="tiered range return" :text="hints['tiered-range']" :active="activeHint === 'tiered-range'" @toggle="toggleHint('tiered-range')" /></span>
                        <span class="ctrl"><button type="button" class="xbtn" aria-label="Remove tiered range return" @click.stop="removeFeature('tiered-range')">×</button></span>
                      </div>
                      <ul v-if="issuesFor('tieredRange').length" class="errors" role="alert"><li v-for="message in issuesFor('tieredRange')" :key="message">{{ message }}</li></ul>
                      <ul>
                        <li v-for="(row, index) in activeTiers.value" :key="`${underlierKind}-${index}`" :class="['node', { sel: highlighted('tiered-range') }]" :style="conceptStyle('tiered-range')">
                          <div class="nrow" @click="select('tiered-range')" @focusin="focusRow('tiered-range')">
                            <span class="nlabel tier-no" :title="`Range ${index + 1}`">{{ index + 1 }}</span>
                            <span class="ctrl tier"><NumberInput :id="index === 0 ? 'rate-tiered-range' : `tier-${index + 1}-lower`" v-model="row.lowerPercent" class="num rate" :aria-label="`Range ${index + 1}: lower bound (${isRate ? '% a year' : '% of the initial level'})`" /><span class="unit">to</span><NumberInput :id="`tier-${index + 1}-upper`" v-model="row.upperPercent" class="num rate" :aria-label="`Range ${index + 1}: upper bound (${isRate ? '% a year' : '% of the initial level'})`" /><span class="unit">%</span><label :for="`tier-${index + 1}-amount`" class="unit">pays</label><NumberInput :id="`tier-${index + 1}-amount`" v-model="row.amountPercent" class="num rate" :aria-label="`Range ${index + 1}: return on principal (%)`" /><span class="unit">%</span><button v-if="activeTiers.value.length > 1" type="button" class="xbtn" :aria-label="`Remove range ${index + 1}`" @click.stop="removeTier(index)">×</button></span>
                          </div>
                        </li>
                        <li class="addrow"><button type="button" class="addbtn" @click="addTier">＋ Add range</button></li>
                      </ul>
                    </li>
                    <li v-if="protectionSelected" :class="['node', { sel: highlighted('protection') }]" :style="conceptStyle('protection')">
                      <div class="nrow" @click="select('protection')" @focusin="focusRow('protection')">
                        <span class="nlabel">Principal protection<HintToggle id="protection" about="principal protection" :text="hints.protection" :active="activeHint === 'protection'" @toggle="toggleHint('protection')" /></span>
                        <span class="ctrl"><NumberInput id="rate-protection" v-model="protectionPercent" class="num rate" aria-label="Principal protection (%)" /><span class="unit">%</span><button type="button" class="xbtn" aria-label="Remove principal protection" @click.stop="removeFeature('protection')">×</button></span>
                      </div>
                      <ul v-if="issuesFor('principalProtection').length" class="errors" role="alert"><li v-for="message in issuesFor('principalProtection')" :key="message">{{ message }}</li></ul>
                    </li>
                    <li v-if="minimumSelected" :class="['node', { sel: highlighted('minimum-return') }]" :style="conceptStyle('minimum-return')">
                      <div class="nrow" @click="select('minimum-return')" @focusin="focusRow('minimum-return')">
                        <span class="nlabel">Minimum return<HintToggle id="minimum-return" about="minimum return" :text="hints['minimum-return']" :active="activeHint === 'minimum-return'" @toggle="toggleHint('minimum-return')" /></span>
                        <span class="ctrl"><NumberInput id="rate-minimum" v-model="minimumPercent" class="num rate" aria-label="Minimum return on principal (%)" /><span class="unit">%</span><button type="button" class="xbtn" aria-label="Remove minimum return" @click.stop="removeFeature('minimum')">×</button></span>
                      </div>
                      <ul v-if="issuesFor('minimumReturn').length" class="errors" role="alert"><li v-for="message in issuesFor('minimumReturn')" :key="message">{{ message }}</li></ul>
                    </li>
                    <li v-if="digitalSelected" :class="['node', { sel: highlighted('digital-return') }]" :style="conceptStyle('digital-return')">
                      <div class="nrow" @click="select('digital-return')" @focusin="focusRow('digital-return')">
                        <span class="nlabel">Digital return<HintToggle id="digital" about="digital return" :text="hints.digital" :active="activeHint === 'digital'" @toggle="toggleHint('digital')" /></span>
                        <span class="ctrl"><NumberInput id="rate-digital" v-model="digitalPercent" class="num rate" aria-label="Digital return on principal (%)" /><span class="unit">%</span><button type="button" class="xbtn" aria-label="Remove digital return" @click.stop="removeFeature('digital')">×</button></span>
                      </div>
                      <ul v-if="issuesFor('digitalReturn').length" class="errors" role="alert"><li v-for="message in issuesFor('digitalReturn')" :key="message">{{ message }}</li></ul>
                      <ul>
                        <li :class="['node', { sel: highlighted('digital-barrier') }]" :style="conceptStyle('digital-barrier')">
                          <div class="nrow" @click="select('digital-barrier')" @focusin="focusRow('digital-barrier')">
                            <span class="nlabel">Digital barrier<HintToggle id="digital-barrier" about="digital barrier" :text="hints['digital-barrier']" :active="activeHint === 'digital-barrier'" @toggle="toggleHint('digital-barrier')" /></span>
                            <span class="ctrl"><NumberInput id="rate-digital-barrier" v-model="digitalBarrierPercent" class="num rate" :aria-label="`Digital barrier: level (% of the ${lookingBack ? 'lookback' : 'initial'} level)`" /><span class="unit">%</span></span>
                            <span class="ctrl block"><label for="digital-barrier-observation">Observed</label><select id="digital-barrier-observation" v-model="digitalObservation"><option value="final">Final date</option><option value="daily-close" :disabled="dailyBlockedReason('digital') !== null">Daily close{{ dailyBlockedReason('digital') ? ` (${dailyBlockedReason('digital')!.toLowerCase()})` : '' }}</option></select></span>
                          </div>
                        </li>
                      </ul>
                    </li>
                    <li v-if="fixedSelected" :class="['node', { sel: highlighted('fixed-payment') }]" :style="conceptStyle('fixed-payment')">
                      <div class="nrow" @click="select('fixed-payment')" @focusin="focusRow('fixed-payment')">
                        <span class="nlabel">Fixed payment<HintToggle id="fixed-payment" about="fixed payment" :text="hints['fixed-payment']" :active="activeHint === 'fixed-payment'" @toggle="toggleHint('fixed-payment')" /></span>
                        <span class="ctrl"><NumberInput id="rate-fixed" v-model="fixedPercent" class="num rate" aria-label="Fixed payment (% of principal)" /><span class="unit">%</span><button type="button" class="xbtn" aria-label="Remove fixed payment" @click.stop="removeFeature('fixed')">×</button></span>
                      </div>
                      <ul v-if="issuesFor('fixedPayment').length" class="errors" role="alert"><li v-for="message in issuesFor('fixedPayment')" :key="message">{{ message }}</li></ul>
                    </li>
                    <li v-if="!hasFeatures" class="empty-payoff">
                      <p>This {{ wrapper }} only repays principal. Add a feature, such as {{ noUnderlier ? '' : 'upside participation or ' }}{{ wrapper === 'deposit' ? 'a minimum return' : 'principal protection' }}, to change what it pays.</p>
                    </li>
                    <li ref="paletteRoot" class="addrow"@keydown.esc="closePalette(true)">
                      <button ref="addButton" type="button" class="addbtn" aria-haspopup="dialog" :aria-expanded="paletteOpen" @click="paletteOpen ? closePalette() : openPalette()">＋ Add feature</button>
                      <div v-if="paletteOpen" class="menu" role="dialog" aria-label="Add a payoff feature">
                        <input ref="paletteSearch" v-model="paletteQuery" type="search" class="search" placeholder="Search features" aria-label="Search features" @keydown.enter.prevent="addFirstMatch" />
                        <div class="mlist">
                          <button v-for="feature in matchingFeatures" :key="feature.id" type="button" :class="['mitem', { off: !feature.available || isAdded(feature.id) || blockedReason(feature.id) }]" :aria-disabled="!feature.available || isAdded(feature.id) || blockedReason(feature.id) ? 'true' : undefined" @click="addFeature(feature.id)">
                            <b>{{ feature.label }}<span v-if="!feature.available" class="badge">Unavailable</span><span v-else-if="isAdded(feature.id)" class="badge">Added</span><span v-else-if="blockedReason(feature.id)" class="badge">{{ blockedReason(feature.id) }}</span></b>
                            <small>{{ feature.description }}</small>
                          </button>
                          <p v-if="!matchingFeatures.length" class="empty-menu">No matching feature.</p>
                        </div>
                      </div>
                    </li>
                  </ul>
                </li>
              </ul>
            </li>
          </ul>
        </section>

        <section class="panel preview" aria-label="Payoff preview">
          <header class="panel-head"><h2>Payoff at {{ wrapper === 'deposit' ? 'maturity' : 'redemption' }}</h2><p>{{ noUnderlier ? 'What it pays, and when' : amortized ? 'What it pays on each review, whatever the underlier does' : scheduled ? (autocalled && callOnFinal ? 'What it pays at the end of its term for each hypothetical final level, if no earlier review called it. At or above the last trigger, the final review calls it' : 'What it pays if held to the end of its term, for each hypothetical final level') : cliquetSelected ? 'What it pays for each hypothetical cliquet return' : 'What it pays for each hypothetical final level' }}</p></header>
          <template v-if="chart && !amortized">
            <svg ref="chartSvg" :class="['chart', { 'feature-selected': featureSelected, tracing: trace }]" viewBox="0 0 620 350" role="group" :aria-label="chartDescription" :style="{ '--label': `${11 * labelScale}px` }">
              <defs><clipPath id="plot-clip"><rect :x="plot.left" :y="plot.top" :width="plot.right - plot.left" :height="plot.bottom - plot.top"/></clipPath></defs>
              <line :x1="plot.left" :y1="plot.bottom" :x2="plot.right" :y2="plot.bottom" class="axis-line"/><line :x1="plot.left" :y1="plot.top" :x2="plot.left" :y2="plot.bottom" class="axis-line"/>
              <line :x1="plot.left" :y1="chart.principalY" :x2="plot.right" :y2="chart.principalY" class="ref-line principal"/>
              <line v-if="chartHighlight.initial" :x1="chart.initialX" :y1="plot.top" :x2="chart.initialX" :y2="plot.bottom" class="highlight-line" :style="conceptStyle('initial-level')"/>
              <line v-for="(drop, index) in chart.drops" :key="`drop-${index}`" :x1="drop.x" :y1="drop.y" :x2="drop.x" :y2="plot.bottom" class="drop-line"/>
              <g clip-path="url(#plot-clip)">
                <polygon v-for="(shade, index) in chart.shades" :key="`shade-${index}`" :points="shade.points" class="shade" :style="conceptStyle(shade.concept)"/>
                <polyline v-if="chart.underlierPoints" :points="chart.underlierPoints" class="underlier-line"/>
                <polyline v-for="(piece, index) in chart.ghostPieces" :key="`ghost-${index}`" :points="piece" class="ghost-line"/>
                <polyline v-for="(piece, index) in chart.pieces" :key="`casing-${index}`" :points="piece" class="payoff-casing"/>
                <polyline v-for="(segment, index) in chart.segments" :key="index" :points="segment.points" class="payoff-line" :style="conceptStyle(regimeConcept[segment.regime])"/>
                <polyline v-for="(piece, index) in chart.branchPieces" :key="`branch-${index}`" :points="piece" class="branch-line" :style="conceptStyle('barrier')"/>
                <g v-for="(mark, index) in chart.jumpMarks" :key="`jump-${index}`" aria-hidden="true"><circle :cx="mark.x" :cy="mark.openY" r="5" class="jump-open" :style="conceptStyle(mark.open)"/><circle :cx="mark.x" :cy="mark.closedY" r="5" class="jump-closed" :style="conceptStyle(mark.closed)"/></g>
              </g>
              <line v-if="chart.finalHandle && chartHighlight.final" :x1="chart.finalHandle.x" :y1="chart.finalHandle.y" :x2="chart.finalHandle.x" :y2="plot.bottom" class="highlight-line" :style="conceptStyle('final-level')"/>
              <line v-if="chart.finalHandle" :x1="chart.finalHandle.x" :y1="chart.finalHandle.y" :x2="chart.finalHandle.x" :y2="plot.bottom" class="final-guide"/>
              <g v-for="tick in chart.amountTicks" :key="tick.y"><line :x1="plot.left - 4" :y1="tick.y" :x2="plot.left" :y2="tick.y" class="axis-line"/><text :x="plot.left - 7" :y="tick.y" text-anchor="end" dominant-baseline="middle" class="axis-label">{{ tick.label }}</text></g>
              <text :x="plot.left + 2" y="24" class="axis-label">Payment</text>
              <line :x1="plot.left + 4" :y1="chart.principalY + (chart.principalBelow ? 10 : -10)" :x2="plot.left + 16" :y2="chart.principalY + (chart.principalBelow ? 10 : -10)" class="ref-swatch principal"/><text :x="plot.left + 20" :y="chart.principalY + (chart.principalBelow ? 14 : -6)" class="ref-label">Principal {{ formatAmount(principal) }}</text>
              <text v-for="tick in chart.returnTicks" :key="tick.label" :x="tick.x" y="331" text-anchor="middle" :class="['axis-label', { zero: tick.zero }]">{{ tick.label }}</text>
              <g v-for="label in chart.labels" :key="label.id" :class="['feature-label', { on: featureSelected && highlighted(label.concept) }]" aria-hidden="true">
                <path :d="`M${label.from.x},${label.from.y} L${label.anchor.x},${label.anchor.y}`" class="leader"/>
                <text v-for="(line, index) in label.lines" :key="index" :x="label.x + 3" :y="label.y + chart.lineHeight * (index + 1) - 1" class="ref-label">{{ line }}</text>
              </g>
              <g v-if="trace" class="trace" aria-hidden="true" :style="conceptStyle(trace.concept)">
                <g clip-path="url(#plot-clip)">
                  <polygon v-if="trace.shade" :points="trace.shade" class="trace-shade"/>
                  <polyline v-for="(piece, index) in trace.previous" :key="`before-${index}`" :points="piece" class="trace-previous"/>
                  <polyline v-for="(piece, index) in trace.pieces" :key="`casing-${index}`" :points="piece" class="trace-casing"/>
                  <polyline v-for="(piece, index) in trace.pieces" :key="`line-${index}`" :points="piece" class="trace-line"/>
                </g>
                <line :x1="trace.point.x" :y1="trace.point.y" :x2="trace.point.x" :y2="plot.bottom" class="final-guide"/>
                <circle :cx="trace.point.x" :cy="trace.point.y" r="6" class="trace-point"/>
                <text :x="trace.label.x" :y="trace.label.y" :text-anchor="trace.label.anchor" class="ref-label trace-label">{{ trace.label.text }}</text>
              </g>
              <g v-if="chart.bubble && !trace" class="bubble" :transform="`translate(${chart.bubble.x} ${chart.bubble.y})`"><rect :width="chart.bubble.width" height="22" rx="6"/><text :x="chart.bubble.width / 2" y="15" text-anchor="middle">{{ chart.bubble.text }}</text></g>
              <g v-if="chart.floorHandle" :class="['handle', { on: highlighted(floorConcept) }]" :style="conceptStyle(floorConcept)" :transform="`translate(${chart.floorHandle.x} ${chart.floorHandle.y})`" tabindex="0" role="slider" aria-orientation="vertical" :aria-label="minimumSelected ? 'Minimum return' : 'Principal protection'" :aria-valuemin="minimumSelected ? 1 : 0" aria-valuemax="100" :aria-valuenow="minimumSelected ? minimumPercent : protectionPercent" :aria-valuetext="minimumSelected ? `${minimumPercent}% minimum return` : `${protectionPercent}% protection`" @pointerdown="startDrag('floor', $event)" @pointermove="dragMove('floor', $event)" @pointerup="endDrag" @pointercancel="endDrag" @keydown="keyHandle('floor', $event)" @focus="focusHandle('floor')">
                <circle class="handle-ring" :r="handleRadius + 5"/><circle :r="hitRadius" fill="transparent"/><circle class="handle-dot" :r="handleRadius"/>
              </g>
              <g v-if="chart.digitalHandle" :class="['handle', { on: highlighted('digital-return') }]" :style="conceptStyle('digital-return')" :transform="`translate(${chart.digitalHandle.x} ${chart.digitalHandle.y})`" tabindex="0" role="slider" aria-orientation="vertical" aria-label="Digital return" aria-valuemin="1" aria-valuemax="100" :aria-valuenow="digitalPercent" :aria-valuetext="`${digitalPercent}% digital return`" @pointerdown="startDrag('digital', $event)" @pointermove="dragMove('digital', $event)" @pointerup="endDrag" @pointercancel="endDrag" @keydown="keyHandle('digital', $event)" @focus="focusHandle('digital')">
                <circle class="handle-ring" :r="handleRadius + 5"/><circle :r="hitRadius" fill="transparent"/><circle class="handle-dot" :r="handleRadius"/>
              </g>
              <g v-if="chart.digitalBarrierHandle" :class="['handle', { on: highlighted('digital-barrier') }]" :style="conceptStyle('digital-barrier')" :transform="`translate(${chart.digitalBarrierHandle.x} ${chart.digitalBarrierHandle.y})`" tabindex="0" role="slider" aria-orientation="horizontal" aria-label="Digital barrier" aria-valuemin="1" aria-valuemax="100" :aria-valuenow="digitalBarrierPercent" :aria-valuetext="`Digital barrier at ${digitalBarrierPercent}% of the ${lookingBack ? 'lookback' : 'initial'} level`" @pointerdown="startDrag('digital-barrier', $event)" @pointermove="dragMove('digital-barrier', $event)" @pointerup="endDrag" @pointercancel="endDrag" @keydown="keyHandle('digital-barrier', $event)" @focus="focusHandle('digital-barrier')">
                <circle class="handle-ring" :r="handleRadius + 5"/><circle :r="hitRadius" fill="transparent"/><circle class="handle-dot" :r="handleRadius"/>
              </g>
              <g v-if="chart.capHandle" :class="['handle', { on: highlighted('cap') }]" :style="conceptStyle('cap')" :transform="`translate(${chart.capHandle.x} ${chart.capHandle.y})`" tabindex="0" role="slider" aria-orientation="vertical" aria-label="Cap" aria-valuemin="1" aria-valuemax="100" :aria-valuenow="capPercent" :aria-valuetext="`${capPercent}% maximum return`" @pointerdown="startDrag('cap', $event)" @pointermove="dragMove('cap', $event)" @pointerup="endDrag" @pointercancel="endDrag" @keydown="keyHandle('cap', $event)" @focus="focusHandle('cap')">
                <circle class="handle-ring" :r="handleRadius + 5"/><circle :r="hitRadius" fill="transparent"/><circle class="handle-dot" :r="handleRadius"/>
              </g>
              <g v-if="chart.bufferHandle" :class="['handle', { on: highlighted('buffer') }]" :style="conceptStyle('buffer')" :transform="`translate(${chart.bufferHandle.x} ${chart.bufferHandle.y})`" tabindex="0" role="slider" aria-orientation="horizontal" aria-label="Buffer" aria-valuemin="1" aria-valuemax="100" :aria-valuenow="bufferPercent" :aria-valuetext="`${bufferPercent}% buffer`" @pointerdown="startDrag('buffer', $event)" @pointermove="dragMove('buffer', $event)" @pointerup="endDrag" @pointercancel="endDrag" @keydown="keyHandle('buffer', $event)" @focus="focusHandle('buffer')">
                <circle class="handle-ring" :r="handleRadius + 5"/><circle :r="hitRadius" fill="transparent"/><circle class="handle-dot" :r="handleRadius"/>
              </g>
              <g v-if="chart.barrierHandle" :class="['handle', { on: highlighted('barrier') }]" :style="conceptStyle('barrier')" :transform="`translate(${chart.barrierHandle.x} ${chart.barrierHandle.y})`" tabindex="0" role="slider" aria-orientation="horizontal" aria-label="Downside barrier" aria-valuemin="1" aria-valuemax="99" :aria-valuenow="barrierPercent" :aria-valuetext="`Downside barrier at ${barrierPercent}% of the ${lookingBack ? 'lookback' : 'initial'} level`" @pointerdown="startDrag('barrier', $event)" @pointermove="dragMove('barrier', $event)" @pointerup="endDrag" @pointercancel="endDrag" @keydown="keyHandle('barrier', $event)" @focus="focusHandle('barrier')">
                <circle class="handle-ring" :r="handleRadius + 5"/><circle :r="hitRadius" fill="transparent"/><circle class="handle-dot" :r="handleRadius"/>
              </g>
              <g v-if="chart.upsideBarrierHandle" :class="['handle', { on: highlighted('barrier') }]" :style="conceptStyle('barrier')" :transform="`translate(${chart.upsideBarrierHandle.x} ${chart.upsideBarrierHandle.y})`" tabindex="0" role="slider" aria-orientation="horizontal" aria-label="Upside barrier" aria-valuemin="101" aria-valuemax="200" :aria-valuenow="upsideBarrierPercent" :aria-valuetext="`Upside barrier at ${upsideBarrierPercent}% of the ${lookingBack ? 'lookback' : 'initial'} level`" @pointerdown="startDrag('upside-barrier', $event)" @pointermove="dragMove('upside-barrier', $event)" @pointerup="endDrag" @pointercancel="endDrag" @keydown="keyHandle('upside-barrier', $event)" @focus="focusHandle('upside-barrier')">
                <circle class="handle-ring" :r="handleRadius + 5"/><circle :r="hitRadius" fill="transparent"/><circle class="handle-dot" :r="handleRadius"/>
              </g>
              <g v-if="chart.lowerBarrierHandle" :class="['handle', { on: highlighted('barrier') }]" :style="conceptStyle('barrier')" :transform="`translate(${chart.lowerBarrierHandle.x} ${chart.lowerBarrierHandle.y})`" tabindex="0" role="slider" aria-orientation="horizontal" aria-label="Lower barrier" aria-valuemin="1" aria-valuemax="99" :aria-valuenow="lowerBarrierPercent" :aria-valuetext="`Lower barrier at ${lowerBarrierPercent}% of the initial level`" @pointerdown="startDrag('lower-barrier', $event)" @pointermove="dragMove('lower-barrier', $event)" @pointerup="endDrag" @pointercancel="endDrag" @keydown="keyHandle('lower-barrier', $event)" @focus="focusHandle('lower-barrier')">
                <circle class="handle-ring" :r="handleRadius + 5"/><circle :r="hitRadius" fill="transparent"/><circle class="handle-dot" :r="handleRadius"/>
              </g>
              <g v-if="chart.upperBarrierHandle" :class="['handle', { on: highlighted('barrier') }]" :style="conceptStyle('barrier')" :transform="`translate(${chart.upperBarrierHandle.x} ${chart.upperBarrierHandle.y})`" tabindex="0" role="slider" aria-orientation="horizontal" aria-label="Upper barrier" aria-valuemin="101" aria-valuemax="200" :aria-valuenow="upperBarrierPercent" :aria-valuetext="`Upper barrier at ${upperBarrierPercent}% of the initial level`" @pointerdown="startDrag('upper-barrier', $event)" @pointermove="dragMove('upper-barrier', $event)" @pointerup="endDrag" @pointercancel="endDrag" @keydown="keyHandle('upper-barrier', $event)" @focus="focusHandle('upper-barrier')">
                <circle class="handle-ring" :r="handleRadius + 5"/><circle :r="hitRadius" fill="transparent"/><circle class="handle-dot" :r="handleRadius"/>
              </g>
              <g v-if="chart.slopeHandle":class="['handle', { on: highlighted('upside') }]" :style="conceptStyle('upside')" :transform="`translate(${chart.slopeHandle.x} ${chart.slopeHandle.y})`" tabindex="0" role="slider" aria-orientation="vertical" aria-label="Upside participation rate" aria-valuemin="5" aria-valuemax="200" :aria-valuenow="participationPercent.upside" :aria-valuetext="`${participationPercent.upside}% upside participation`" @pointerdown="startDrag('slope', $event)" @pointermove="dragMove('slope', $event)" @pointerup="endDrag" @pointercancel="endDrag" @keydown="keyHandle('slope', $event)" @focus="focusHandle('slope')">
                <circle class="handle-ring" :r="handleRadius + 5"/><circle :r="hitRadius" fill="transparent"/><circle class="handle-dot" :r="handleRadius"/>
              </g>
              <g v-if="chart.finalHandle && cliquetSelected" class="final-dot" :transform="`translate(${chart.finalHandle.x} ${chart.finalHandle.y})`" role="img" :aria-label="chart.bubble?.text"><circle class="handle-dot" :r="handleRadius"/></g>
              <g v-else-if="chart.finalHandle" class="handle final-dot" :transform="`translate(${chart.finalHandle.x} ${chart.finalHandle.y})`" tabindex="0" role="slider" :aria-label="`Hypothetical final level of ${underlierLabel}`" aria-valuemin="0" :aria-valuemax="Math.floor(chart.end)" :aria-valuenow="finalLevel" :aria-valuetext="`Final level ${formatAmount(finalLevel)}, payment ${formatAmount(endPayment ?? 0)}`" @pointerdown="startDrag('final', $event)" @pointermove="dragMove('final', $event)" @pointerup="endDrag" @pointercancel="endDrag" @keydown="keyHandle('final', $event)">
                <circle class="handle-ring" :r="handleRadius + 5"/><circle :r="hitRadius" fill="transparent"/><circle class="handle-dot" :r="handleRadius"/>
              </g>
            </svg>
            <div v-if="cliquetSelected" class="chart-axis-title">Cliquet return: {{ cliquetPhrase }} →</div>
            <div v-else class="chart-axis-title">Change in {{ isBasket ? `the basket from its starting level${averaging ? `, each asset averaged over ${observationCount} observed levels` : ''}` : `${underlierLabel} from its ${lookingBack ? 'lookback' : 'initial'} level${averaging ? `, averaged over ${observations.length} observed levels` : ''}` }} →</div>
            <ul class="chart-legend" aria-label="Key"><li :style="conceptStyle('payoff')"><span class="legend-swatch" aria-hidden="true"></span>The {{ wrapper }}</li><li v-if="!cliquetSelected"><span class="legend-swatch underlier" aria-hidden="true"></span>Moving 1:1 with {{ isBasket ? 'the basket' : underlierLabel }}</li></ul>
            <div class="path-bar" role="group" aria-label="Calculation path" @keydown="pathKey">
              <div class="path-buttons">
                <button type="button" class="path-button" aria-label="Previous step" title="Previous step (←)" :disabled="pathAt === null || pathAt === 0" @click="stepPath(-1)"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M10 3.5L5.5 8l4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
                <button type="button" class="path-button play" :aria-label="playing ? 'Pause' : 'Play how the payoff is built'" :title="playing ? 'Pause' : 'Play how the payoff is built'" :disabled="!pathStages.length" @click="playing ? pausePath() : playPath()"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path v-if="playing" d="M5 3.5v9M11 3.5v9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path v-else d="M5 3l8 5-8 5z" fill="currentColor"/></svg></button>
                <button type="button" class="path-button" aria-label="Next step" title="Next step (→)" :disabled="!pathStages.length || pathAt === lastStage" @click="stepPath(1)"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M6 3.5L10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
                <button type="button" class="path-button" aria-label="Close the path" title="Close the path (Esc)" :disabled="pathAt === null" @click="endPath"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
              </div>
              <p class="path-status" aria-live="polite"><template v-if="pathStatus"><b>{{ pathStatus.title }}<span class="path-progress">{{ pathStatus.progress }}</span></b><span>{{ pathStatus.detail }}</span><span class="path-point">{{ pathStatus.point }}</span><span v-if="pathStatus.aside" class="path-aside">{{ pathStatus.aside }}</span></template><template v-else><b>How the payoff is built</b><span>Play or step through it: the line starts moving 1:1 with {{ cliquetSelected ? 'the cliquet return' : isBasket ? 'the basket' : underlierLabel }}, and each rule reshapes it until it is what the {{ wrapper }} pays.</span></template></p>
            </div>
            <p class="chart-hint">Point at the chart to show its handles, then drag one, or focus one and use the arrow keys. Shift takes bigger steps. {{ cliquetSelected ? '' : 'Select a feature to shade what it changes. ' }}A faint line shows the payoff before your last change.</p>
          </template>
          <section v-else-if="rateChart" class="coupon-rate" aria-labelledby="rate-chart-heading">
            <p class="chart-hint">The payment at maturity for each rate on the final date<template v-if="rateChart.hasCoupon">, with the last coupon</template>: the narrowest range that holds the rate pays, a bound belonging to every range it closes, and principal alone outside every range.</p>
            <svg class="chart coupon-chart" viewBox="0 0 620 240" role="img" :aria-label="rateChart.description" :style="conceptStyle('tiered-range')">
              <line :x1="couponPlot.left" :y1="couponPlot.bottom" :x2="couponPlot.right" :y2="couponPlot.bottom" class="axis-line"/><line :x1="couponPlot.left" :y1="couponPlot.top" :x2="couponPlot.left" :y2="couponPlot.bottom" class="axis-line"/>
              <line :x1="couponPlot.left" :y1="rateChart.principalY" :x2="couponPlot.right" :y2="rateChart.principalY" class="ref-line principal"/>
              <line v-for="(step, index) in rateChart.steps" :key="`casing-${index}`" :x1="step.x1" :y1="step.y" :x2="step.x2" :y2="step.y" class="payoff-casing"/>
              <line v-for="(step, index) in rateChart.steps" :key="`step-${index}`" :x1="step.x1" :y1="step.y" :x2="step.x2" :y2="step.y" class="payoff-line"/>
              <circle v-for="(bound, index) in rateChart.bounds" :key="`bound-${index}`" :cx="bound.x" :cy="bound.y" r="3.5" class="rate-dot"/>
              <circle v-if="rateChart.dot" :cx="rateChart.dot.x" :cy="rateChart.dot.y" r="6" class="rate-dot"><title>{{ rateChart.dot.title }}</title></circle>
              <g v-for="tick in rateChart.yTicks" :key="tick.label"><line :x1="couponPlot.left - 4" :y1="tick.y" :x2="couponPlot.left" :y2="tick.y" class="axis-line"/><text :x="couponPlot.left - 7" :y="tick.y" text-anchor="end" dominant-baseline="middle" class="axis-label">{{ tick.label }}</text></g>
              <text v-for="tick in rateChart.xTicks" :key="tick.label" :x="tick.x" y="220" text-anchor="middle" class="axis-label">{{ tick.label }}</text>
            </svg>
            <div class="chart-axis-title">Rate on the final date, a year →</div>
          </section>
          <p v-else-if="amortized && valid" class="help">An amortizing note has no payoff to draw: every instalment is the same{{ noUnderlier ? '' : ', whatever the final level' }}, and nothing is outstanding at maturity. The calculation and the payments below show what it pays.</p>
          <p v-else-if="noUnderlier && valid" class="help">This {{ wrapper }} reads no underlier, so there is no payoff to draw against one. The calculation below shows what it pays.</p>
          <p v-else class="help">Enter valid terms to see {{ noUnderlier ? 'what it pays' : 'the payoff' }}.</p>
          <section v-if="couponChart && ((chart && !amortized) || noUnderlier)" class="coupon-rate" aria-labelledby="coupon-rate-heading">
            <h3 id="coupon-rate-heading">Coupon rate</h3>
            <p class="chart-hint">The rate a year each review pays, for each reference rate: the reference rate plus the spread, held at the floor{{ note.coupon && typeof note.coupon.rate !== 'number' && note.coupon.rate.cap !== undefined ? ' and the cap' : '' }}.{{ initialFixed ? ` For the first ${firstMonthsPhrase(initialFixedMonths)} the coupon is instead a fixed ${twoDecimalPercent(initialFixedPercent / 100)} a year.` : '' }} {{ couponChart.dots.length ? 'A dot marks each review the scenario reads.' : 'No floating review was reached.' }}</p>
            <svg class="chart coupon-chart" viewBox="0 0 620 240" role="img" :aria-label="couponChart.description" :style="conceptStyle('coupon')">
              <defs><clipPath id="coupon-plot-clip"><rect :x="couponPlot.left" :y="couponPlot.top" :width="couponPlot.right - couponPlot.left" :height="couponPlot.bottom - couponPlot.top"/></clipPath></defs>
              <line :x1="couponPlot.left" :y1="couponPlot.bottom" :x2="couponPlot.right" :y2="couponPlot.bottom" class="axis-line"/><line :x1="couponPlot.left" :y1="couponPlot.top" :x2="couponPlot.left" :y2="couponPlot.bottom" class="axis-line"/>
              <line :x1="couponChart.zeroX" :y1="couponPlot.top" :x2="couponChart.zeroX" :y2="couponPlot.bottom" class="ref-line initial"/>
              <g clip-path="url(#coupon-plot-clip)">
                <polyline :points="couponChart.unbounded" class="underlier-line"/>
                <polyline :points="couponChart.line" class="payoff-casing"/>
                <polyline :points="couponChart.line" class="payoff-line"/>
              </g>
              <circle v-for="dot in couponChart.dots" :key="dot.review" :cx="dot.x" :cy="dot.y" r="5" class="rate-dot"><title>{{ dot.title }}</title></circle>
              <g v-for="tick in couponChart.yTicks" :key="tick.y"><line :x1="couponPlot.left - 4" :y1="tick.y" :x2="couponPlot.left" :y2="tick.y" class="axis-line"/><text :x="couponPlot.left - 7" :y="tick.y" text-anchor="end" dominant-baseline="middle" class="axis-label">{{ tick.label }}</text></g>
              <text v-for="tick in couponChart.xTicks" :key="tick.label" :x="tick.x" y="220" text-anchor="middle" :class="['axis-label', { zero: tick.zero }]">{{ tick.label }}</text>
              <text :x="couponChart.floorLabel.x" :y="couponChart.floorLabel.y" class="ref-label">{{ couponChart.floorLabel.text }}</text>
              <text v-if="couponChart.capLabel" :x="couponChart.capLabel.x" :y="couponChart.capLabel.y" text-anchor="end" class="ref-label">{{ couponChart.capLabel.text }}</text>
            </svg>
            <div class="chart-axis-title">Reference rate a year →</div>
            <ul class="chart-legend" aria-label="Key"><li :style="conceptStyle('coupon')"><span class="legend-swatch" aria-hidden="true"></span>Coupon rate</li><li><span class="legend-swatch underlier" aria-hidden="true"></span>Reference rate + spread, without the floor or cap</li></ul>
          </section>


          <section class="calculation" aria-labelledby="calculation-heading">
            <h3 id="calculation-heading">How the payment is worked out</h3>
            <!-- An amortizing note and a product with no underlier read no level, so they have no levels to set. -->
            <template v-if="!readsNoLevel">
            <div v-if="lookingBack" class="hint-field"><div class="field-heading"><span id="lookback-levels-label" class="observed-heading">Lookback level: hypothetical levels of {{ underlierLabel }} on the lookback dates</span><button type="button" class="hint-button" aria-label="About the lookback level" aria-controls="lookback-levels-hint" :aria-expanded="activeHint === 'lookback-levels'" @click="toggleHint('lookback-levels')">ⓘ</button><p v-if="activeHint === 'lookback-levels'" id="lookback-levels-hint" class="hint-text" role="tooltip">Hypothetical levels on the pricing date and each lookback date after it, earliest first. The lowest of them is the lookback level, which the return is measured from. Changing them does not change the {{ wrapper }}'s terms.</p></div><div class="observed-levels" role="group" aria-labelledby="lookback-levels-label" :style="conceptStyle('initial-level')"><span class="observed-op" aria-hidden="true">min(</span><span class="observed-cell"><label for="lookback-pricing" class="observed-name">Pricing<template v-if="isLowest(initialLevel)"> · lowest</template></label><NumberInput id="lookback-pricing" v-model="initialLevel" :class="['observed-input', { lowest: isLowest(initialLevel) }]" /></span><template v-for="(level, index) in afterPricing" :key="index"><span class="observed-op" aria-hidden="true">,</span><span class="observed-cell"><label :for="`lookback-${index}`" class="observed-name">Obs {{ index + 1 }}<template v-if="isLowest(level)"> · lowest</template></label><NumberInput :id="`lookback-${index}`" :model-value="level" :class="['observed-input', { lowest: isLowest(level) }]" @update:model-value="setAfterPricing(index, $event)" /></span></template><span class="observed-op" aria-hidden="true">) =</span><span class="observed-cell"><span class="observed-name">Lookback level</span><output class="observed-result" aria-live="polite">{{ Number.isFinite(determinedInitialLevel) ? formatAmount(determinedInitialLevel) : '—' }}</output></span></div></div>
            <p v-if="lookbackError" class="errors" role="alert">{{ lookbackError }}</p>
            <div v-if="isRate" class="hint-field"><div class="field-heading"><label for="final-rate">Final rate: hypothetical rate of {{ rateName.trim() || 'the rate' }} on the final date, % a year</label><button type="button" class="hint-button" aria-label="About the final rate" aria-controls="final-rate-hint" :aria-expanded="activeHint === 'final-rate'" @click="toggleHint('final-rate')">ⓘ</button><p v-if="activeHint === 'final-rate'" id="final-rate-hint" class="hint-text" role="tooltip">A hypothetical rate for this scenario, as a rate a year. The ranges read it as it is. Changing it does not change the {{ wrapper }}'s terms.</p></div><NumberInput id="final-rate" v-model="finalRatePercent" class="final-input" /></div>
            <div v-else-if="isBasket" :class="['hint-field', { unused: finalUnused }]"><div class="field-heading"><span id="basket-levels-label" class="observed-heading">{{ averaging ? 'Final levels: hypothetical levels of each asset on the averaging dates' : 'Final levels: hypothetical level of each asset on the final date' }}</span><button type="button" class="hint-button" aria-label="About the basket's final levels" aria-controls="basket-levels-hint" :aria-expanded="activeHint === 'basket-levels'" @click="toggleHint('basket-levels')">ⓘ</button><p v-if="activeHint === 'basket-levels'" id="basket-levels-hint" class="hint-text" role="tooltip">{{ finalUnused }} Hypothetical levels for this scenario, earliest first. Each asset's return is measured from its own initial level{{ averaging ? ' to the average of its levels' : '' }}. Dragging the final level on the chart moves every asset's return by the same amount. Changing them does not change the {{ wrapper }}'s terms.</p></div><div class="table-wrap basket-levels" :style="conceptStyle('final-level')"><table aria-labelledby="basket-levels-label"><thead><tr><th scope="col">Asset</th><th v-for="(_, index) in basketObservations[0]" :key="index" scope="col">{{ averaging ? `Obs ${index + 1}${index === basketObservations[0].length - 1 ? ' · final date' : ''}` : 'Final date' }}</th><th v-if="averaging" scope="col">Final level</th><th scope="col">Return</th></tr></thead><tbody><tr v-for="(levels, asset) in basketObservations" :key="asset"><th scope="row">{{ basketAssets[asset].name.trim() || `Asset ${asset + 1}` }}</th><td v-for="(level, index) in levels" :key="index"><NumberInput :model-value="level" class="observed-input" :aria-label="`${basketAssets[asset].name.trim() || `Asset ${asset + 1}`}, ${averaging ? `observation ${index + 1}` : 'final date'}`" @update:model-value="setBasketObservation(asset, index, $event)" /></td><td v-if="averaging"><output class="observed-result" aria-live="polite">{{ basketMeasure ? formatAmount(basketMeasure.components[asset].finalLevel) : '—' }}</output></td><td class="asset-return">{{ basketMeasure ? signedPercent(basketMeasure.components[asset].componentReturn) : '—' }}</td></tr></tbody></table></div></div>
            <div v-else-if="cliquetSelected" class="hint-field"><div class="field-heading"><span id="cliquet-levels-label" class="observed-heading">Observed levels: hypothetical level of {{ underlierLabel }} at the end of each period</span><button type="button" class="hint-button" aria-label="About the levels at the end of each period" aria-controls="cliquet-levels-hint" :aria-expanded="activeHint === 'cliquet-levels'" @click="toggleHint('cliquet-levels')">ⓘ</button><p v-if="activeHint === 'cliquet-levels'" id="cliquet-levels-hint" class="hint-text" role="tooltip">Hypothetical levels for this scenario, earliest first. Each period’s return is measured from the level before it, so changing one level changes two returns. Changing them does not change the {{ wrapper }}'s terms.</p></div>
              <div class="table-wrap basket-levels review-levels" :style="conceptStyle('final-level')" tabindex="0" role="region" aria-labelledby="cliquet-levels-label"><table aria-labelledby="cliquet-levels-label"><thead><tr><th scope="col">Period</th><th scope="col">Month</th><th scope="col">Level</th><th scope="col" class="payment-amount">Return</th><th scope="col" class="payment-amount">Counted</th></tr></thead><tbody><tr v-for="(level, index) in observations" :key="index"><th scope="row">{{ index + 1 }}</th><td>{{ (index + 1) * monthsPerReview[resetFrequency] }}</td><td><NumberInput :id="`period-level-${index + 1}`" :model-value="level" class="observed-input" :aria-label="`Level at the end of period ${index + 1}`" @update:model-value="setObservation(index, $event)" /></td><td class="payment-amount">{{ cliquetMeasure ? signedTwoDecimal(cliquetMeasure.periods[index].periodReturn) : '—' }}</td><td class="payment-amount">{{ cliquetMeasure ? signedTwoDecimal(cliquetMeasure.periods[index].countedReturn) : '—' }}</td></tr></tbody><tfoot><tr><th scope="row" colspan="4">Cliquet return</th><td class="payment-amount"><output aria-live="polite">{{ cliquetMeasure ? signedTwoDecimal(cliquetMeasure.cliquetReturn) : '—' }}</output></td></tr></tfoot></table></div></div>
            <div v-else-if="averaging" :class="['hint-field', { unused: finalUnused }]"><div class="field-heading"><span id="observed-levels-label" class="observed-heading">Final level: hypothetical levels of {{ underlierLabel }} on the averaging dates</span><button type="button" class="hint-button" aria-label="About the averaged final level" aria-controls="observed-levels-hint" :aria-expanded="activeHint === 'observed-levels'" @click="toggleHint('observed-levels')">ⓘ</button><p v-if="activeHint === 'observed-levels'" id="observed-levels-hint" class="hint-text" role="tooltip">{{ finalUnused }} Hypothetical levels on each averaging date, earliest first. Their average is the final level. Changing them does not change the {{ wrapper }}'s terms.</p></div><div class="observed-levels" role="group" aria-labelledby="observed-levels-label" :style="conceptStyle('final-level')"><template v-for="(level, index) in observations" :key="index"><span v-if="index > 0" class="observed-op" aria-hidden="true">+</span><span class="observed-cell"><label :for="`observation-${index}`" class="observed-name">Obs {{ index + 1 }}<template v-if="index === observations.length - 1"> · final date</template></label><NumberInput :id="`observation-${index}`" :model-value="level" class="observed-input" @update:model-value="setObservation(index, $event)" /></span></template><span class="observed-op" aria-hidden="true">÷ {{ observations.length }} =</span><span class="observed-cell"><span class="observed-name">Final level</span><output class="observed-result" aria-live="polite">{{ Number.isFinite(finalLevel) ? formatAmount(finalLevel) : '—' }}</output></span></div></div>
            <div v-else :class="['hint-field', { unused: finalUnused }]"><div class="field-heading"><label for="final-level">Final level: hypothetical level of {{ underlierLabel }} on the final date</label><button type="button" class="hint-button" aria-label="About the final level" aria-controls="final-level-hint" :aria-expanded="activeHint === 'final-level'" @click="toggleHint('final-level')">ⓘ</button><p v-if="activeHint === 'final-level'" id="final-level-hint" class="hint-text" role="tooltip">{{ finalUnused }} A hypothetical level for this scenario. Changing it does not change the {{ wrapper }}'s terms.</p></div><NumberInput id="final-level" :model-value="observations[0]" :title="finalUnused || undefined" class="final-input" @update:model-value="setObservation(0, $event)" /></div>
            <p v-if="finalError" class="errors" role="alert">{{ finalError }}</p>
            <div v-if="lowestCloseWanted && lowestClose !== undefined" :class="['hint-field', { unused: lowestCloseUnused }]"><div class="field-heading"><label for="lowest-close">Lowest close: hypothetical lowest close of {{ underlierLabel }}</label><button type="button" class="hint-button" aria-label="About the lowest close" aria-controls="lowest-close-hint" :aria-expanded="activeHint === 'lowest-close'" @click="toggleHint('lowest-close')">ⓘ</button><p v-if="activeHint === 'lowest-close'" id="lowest-close-hint" class="hint-text" role="tooltip">{{ lowestCloseUnused }} {{ hints['lowest-close'] }}</p></div><NumberInput id="lowest-close" :title="lowestCloseUnused || undefined" :model-value="lowestClose" class="final-input" @update:model-value="lowestCloseInput = $event" /></div>
            <div v-if="highestCloseWanted && highestClose !== undefined" class="hint-field"><div class="field-heading"><label for="highest-close">Highest close: hypothetical highest close of {{ underlierLabel }}</label><button type="button" class="hint-button" aria-label="About the highest close" aria-controls="highest-close-hint" :aria-expanded="activeHint === 'highest-close'" @click="toggleHint('highest-close')">ⓘ</button><p v-if="activeHint === 'highest-close'" id="highest-close-hint" class="hint-text" role="tooltip">{{ hints['highest-close'] }}</p></div><NumberInput id="highest-close" :model-value="highestClose" class="final-input" @update:model-value="highestCloseInput = $event" /></div>
            </template>
            <div v-if="datesBeforeLast.length || floatingCoupon || rangeAccrualCoupon" class="hint-field">
              <div class="field-heading"><span id="review-levels-label" class="observed-heading">{{ reviewHeading }}</span><button v-if="floatingCoupon" type="button" class="link-button" :disabled="referenceRatesSame" @click="sameReferenceRate">Same rate for every review</button><button v-if="rangeAccrualCoupon" type="button" class="link-button" :disabled="accrualSharesSame" @click="sameAccrualShare">Same share for every review</button><select v-if="datesBeforeLast.length" class="path-select" aria-label="Load a path" @change="loadPath($event)"><option value="">Load a path…</option><option v-for="(path, index) in pathOptions" :key="path.name" :value="index">{{ path.name }}</option></select></div>
              <div class="table-wrap basket-levels review-levels" :style="conceptStyle(autocalled ? 'trigger' : 'coupon')" tabindex="0" role="region" aria-labelledby="review-levels-label"><table aria-labelledby="review-levels-label"><thead><tr><th scope="col">Month</th><th scope="col">Review</th><th v-if="autocalled" scope="col" class="review-trigger">Trigger</th><template v-if="readsLevels"><template v-if="isBasket"><th v-for="(asset, a) in basketAssets" :key="a" scope="col">{{ asset.name.trim() || `Asset ${a + 1}` }}</th><th scope="col">Basket level</th></template><th v-else scope="col">Level</th></template><th v-if="floatingCoupon" scope="col">Reference rate</th><th v-if="rangeAccrualCoupon" scope="col">Days in range</th><th v-if="autocalled" scope="col">Test</th><th v-if="note.coupon" scope="col">Coupon</th></tr></thead><tbody><tr v-for="{ date, index, final } in reviewRows" :key="date.month"><th scope="row">{{ date.month }}</th><td class="review-name">{{ reviewLabel(date) }}</td><td v-if="autocalled" class="review-trigger">{{ Number.isFinite(reviewTrigger(date)) ? formatAmount(reviewTrigger(date)) : '—' }}</td><template v-if="!readsLevels" /><template v-else-if="final"><td v-if="isBasket" :colspan="basketAssets.length" class="review-unread" title="Each asset's final level is set above">—</td><td title="The final level, set above"><output class="observed-result" aria-live="polite">{{ Number.isFinite(finalLevel) ? formatAmount(finalLevel) : '—' }}</output></td></template><td v-else-if="index === undefined" :colspan="isBasket ? basketAssets.length + 1 : 1" class="review-unread" title="A non-contingent coupon reads no level">—</td><template v-else-if="isBasket"><td v-for="(assetLevel, a) in reviewAssetLevels[index]" :key="a"><NumberInput :model-value="assetLevel" class="observed-input" :aria-label="`${basketAssets[a].name.trim() || `Asset ${a + 1}`}, month ${date.month}`" @update:model-value="setReviewAssetLevel(index, a, $event)" /></td><td><output class="observed-result" aria-live="polite">{{ Number.isFinite(reviewLevels[index]) ? formatAmount(reviewLevels[index]) : '—' }}</output></td></template><td v-else><NumberInput :model-value="reviewLevels[index]" class="observed-input" :aria-label="`Level in month ${date.month}`" @update:model-value="setReviewLevel(index, $event)" /></td><td v-if="floatingCoupon"><template v-if="couponReviewOn(date) !== undefined && note.coupon && inInitialFixedPeriod(note.coupon, date.month)">Fixed {{ twoDecimalPercent(initialFixedPercent / 100) }}</template><span v-else-if="couponReviewOn(date) !== undefined" class="rate-cell"><NumberInput :id="`reference-rate-${date.month}`" :model-value="referenceRatePercentOn(date.month)" class="observed-input" :aria-label="`Reference rate in month ${date.month} (% a year)`" @update:model-value="setReferenceRate(date.month, $event)" /><span class="unit">%</span></span><template v-else>—</template></td><td v-if="rangeAccrualCoupon"><span v-if="couponReviewOn(date) !== undefined" class="rate-cell"><NumberInput :id="`accrual-share-${date.month}`" :model-value="accrualSharePercentOn(date.month)" class="observed-input" :aria-label="`Days in range in month ${date.month} (% of the period)`" @update:model-value="setAccrualShare(date.month, $event)" /><span class="unit">%</span></span><template v-else>—</template></td><td v-if="autocalled" class="review-test-cell"><span v-if="reviewTest(date)" :class="['review-test', { called: reviewTest(date) === 'Called' || reviewTest(date) === 'Issuer called', ended: reviewTest(date) === 'Ended' }]">{{ reviewTest(date) }}</span></td><td v-if="note.coupon" class="review-test-cell"><span v-if="reviewCoupon(date)" :class="['review-test', { ended: reviewCoupon(date).startsWith('Missed') || reviewCoupon(date) === 'Ended' || reviewCoupon(date) === '—' }]" :style="conceptStyle('coupon')">{{ reviewCoupon(date) }}</span></td></tr></tbody></table></div>
              <p v-if="reviewError" class="errors" role="alert">{{ reviewError }}</p>
              <p v-if="referenceRateError" class="errors" role="alert">{{ referenceRateError }}</p><p v-if="accrualShareError" class="errors" role="alert">{{ accrualShareError }}</p>
            </div>
            <div v-if="puttable && puttableReviews.length" class="hint-field">
              <div class="field-heading"><label for="holder-put-review" class="observed-heading">The holder’s choice in this scenario</label><HintToggle id="holder-choice" about="the holder’s choice" :text="hints['holder-choice']" :active="activeHint === 'holder-choice'" @toggle="toggleHint('holder-choice')" /><select id="holder-put-review" v-model="putSelection" class="path-select"><option :value="null">The holder does not put</option><option v-for="review in puttableReviews" :key="review" :value="review">Puts on review {{ review }} of {{ puttableReviews.length }}, after {{ putMonths(review) }} {{ putMonths(review) === 1 ? 'month' : 'months' }}</option></select></div>
            </div>
            <div v-if="putChoice !== undefined && putReadIndex === -1" class="hint-field">
              <div class="field-heading"><label for="put-level">Put level: hypothetical level of {{ underlierLabel }} in month {{ putMonths(putChoice) }}</label><HintToggle id="put-level" about="the put level" :text="hints['put-level']" :active="activeHint === 'put-level'" @toggle="toggleHint('put-level')" /></div>
              <NumberInput id="put-level" :model-value="putLevel" class="observed-input" @update:model-value="putLevelInput = $event" />
              <p v-if="putLevelError" class="errors" role="alert">{{ putLevelError }}</p>
            </div>
            <div v-if="issuerCalled && issuerCallableReviews.length" class="hint-field">
              <div class="field-heading"><label for="issuer-call-review" class="observed-heading">The issuer’s choice in this scenario</label><HintToggle id="issuer-choice" about="the issuer’s choice" :text="hints['issuer-choice']" :active="activeHint === 'issuer-choice'" @toggle="toggleHint('issuer-choice')" /><select id="issuer-call-review" v-model="issuerCallSelection" class="path-select"><option :value="null">The issuer does not call</option><option v-for="{ review, month } in issuerCallableReviews" :key="review" :value="review">Calls on review {{ review }} of {{ issuerCallableReviews.length }}, after {{ month }} {{ month === 1 ? 'month' : 'months' }}</option></select></div>
            </div>
            <div class="formula" role="group" aria-label="Payment rule"><div v-for="(line, index) in formula" :key="index" :class="['fline', { limit: !line.lead }]"><span class="flead">{{ line.lead }}</span><span class="feq">{{ line.lead ? '=' : '' }}</span><span class="fexpr"><template v-for="(segment, part) in line.segments" :key="part"><span v-if="segment.concept" :class="['fterm', { on: highlighted(segment.concept) }]" :style="conceptStyle(segment.concept)">{{ segment.text }}</span><template v-else>{{ segment.text }}</template></template></span></div><p class="fwords"><b>In words:</b> {{ formulaWords }}</p></div>
            <ol class="calc-steps" aria-live="polite"><li v-for="step in calculation" :key="`${step.n}-${step.title}`" :class="{ hl: !step.heading && step.concept && highlighted(step.concept), muted: step.muted, result: step.result, heading: step.heading, traceable: !step.heading && stageOfStep.has(step.title), current: currentStage?.step === step.title }" :tabindex="!step.heading && stageOfStep.has(step.title) ? 0 : undefined" :aria-current="currentStage?.step === step.title ? 'step' : undefined" :title="!step.heading && stageOfStep.has(step.title) ? 'Show this step on the chart' : undefined" @click="jumpToStep(step.title)" @keydown.enter.prevent="jumpToStep(step.title)" @keydown.space.prevent="jumpToStep(step.title)"><template v-if="step.heading"><b>{{ step.title }}</b><span class="calc-how">{{ step.how }}</span></template><template v-else><span class="calc-n">{{ step.n }}</span><b>{{ step.title }}</b><span class="calc-value">{{ step.value }}</span><span class="calc-how">{{ step.how }}</span></template></li></ol>
            <div v-if="note.coupon && redemption" class="payments">
              <h4 id="payments-heading">Payments</h4>
              <p class="payments-note">{{ redemption.instalments ? 'What it pays on each review: the coupon on the principal outstanding before the review, and the principal the rest of the instalment repays.' : 'What it pays in this scenario, and when.' }}{{ note.settlement === 'delivery' ? ' A delivery of shares is shown at its value on the final date.' : '' }}</p>
              <div class="table-wrap basket-levels review-levels" tabindex="0" role="region" aria-labelledby="payments-heading"><table aria-labelledby="payments-heading"><thead><tr><th scope="col">Month</th><th v-if="redemption.instalments" scope="col" class="payment-amount">Outstanding</th><th scope="col" class="payment-amount">Coupon</th><th scope="col" class="payment-amount">{{ redemption.instalments ? 'Principal' : 'Redemption' }}</th><th scope="col" class="payment-amount">Paid</th></tr></thead><tbody><tr v-for="(payment, index) in redemption.payments" :key="payment.month"><th scope="row">{{ payment.month }}</th><td v-if="redemption.instalments" class="payment-amount">{{ formatAmount(redemption.instalments[index].outstanding) }}</td><td class="payment-amount">{{ payment.coupon ? formatAmount(payment.coupon) : '—' }}</td><td class="payment-amount">{{ redemption.instalments || index === redemption.payments.length - 1 ? formatAmount(payment.redemption) : '—' }}</td><td class="payment-amount">{{ formatAmount(payment.amount) }}</td></tr></tbody></table></div>
            </div>
            <p v-if="outcomeSentence" class="outcome" aria-live="polite">{{ outcomeSentence }}</p>
          </section>
          <p v-if="chart || (readsNoLevel && valid)" class="explanation">All amounts are illustrative.</p>
        </section>

        <aside ref="jsonPanel" class="panel structure-json" aria-labelledby="structure-json-heading">
          <header class="panel-head"><h2 id="structure-json-heading">Structure JSON<span v-if="errors.length" class="badge invalid">Invalid terms</span></h2><p>{{ errors.length ? 'A live draft containing invalid terms. Correct the highlighted terms before treating it as a valid structure.' : 'The same terms as data' }}</p><a class="schema-link" :href="`${baseUrl}product.schema.json`" target="_blank" rel="noopener noreferrer" aria-label="JSON Schema for this structure (opens in a new tab)">Schema ↗</a></header>
          <div class="json-wrap">
            <button type="button" :class="['copybtn', copyState]" aria-label="Copy the structure JSON" :title="copyState === 'copied' ? 'Copied' : copyState === 'failed' ? 'Copy failed' : 'Copy JSON'" @click="copyJson">
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                <path v-if="copyState === 'copied'" d="M3 8.5l3.2 3L13 4.5"/>
                <path v-else-if="copyState === 'failed'" d="M8 3.5v5.5M8 12v.01"/>
                <template v-else><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 3.5v-.5A1.5 1.5 0 0 0 9 1.5H3.5A1.5 1.5 0 0 0 2 3v5.5A1.5 1.5 0 0 0 3.5 10h.5"/></template>
              </svg>
            </button>
            <span class="visually-hidden" role="status">{{ copyState === 'copied' ? 'Structure JSON copied' : copyState === 'failed' ? 'Could not copy the structure JSON' : '' }}</span>
            <pre><code><span v-for="(line, index) in jsonLines" :key="index" :class="['jl', { on: line.concept && highlighted(line.concept) }]">{{ line.text }}</span></code></pre>
          </div>
        </aside>
      </div>

    </main>
  </div>
</template>
