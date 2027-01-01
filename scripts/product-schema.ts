import { createGenerator } from 'ts-json-schema-generator'
import { productExamples } from './product-examples'

type Json = Record<string, any>

export const schemaId = 'https://sthotakura.github.io/spire/product.schema.json'

// Rules that tie fields together and are also written into the schema as conditions, below.
const rulesInSchema = [
  'A product has an underlier when one of its terms reads one: participation, absolute return in both directions, a digital return, a tiered range return, an autocall, a holder put, a contingent coupon, delivery, or an adjustment factor other than 1.',
  'Barrier absolute return replaces participation: with it, participations is empty and there is no minimum return.',
  'A deposit has no downside participation and no principal protection, and a minimum return is for deposits only.',
  'A tiered range return’s bounds are rates a year from −0.05 to 0.2 on a rate underlier, and fractions of the initial level above 0 and at most 2 on any other.',
]

// Rules only validateProduct checks. A schema describes shape and ranges, and a second copy of these is where the two would drift.
const rulesInValidator = [
  'Each participation direction appears at most once.',
  'A buffer and a downside barrier cannot both apply to a downside participation, and absolute return on a fall needs one of them.',
  'An upside barrier and a cap cannot both apply to an upside participation.',
  'A downside or digital barrier observed daily needs a single underlier with a fixed initial level, or a worst-of or weighted basket; an upside barrier or a barrier of barrier absolute return observed daily needs a single underlier with a fixed initial level. A daily downside barrier cannot be combined with absolute return on a fall.',
  'Barrier absolute return needs a single underlier with a fixed initial level and a final level on the final date: no lookback, basket or averaging.',
  'A minimum return is less than any cap.',
  'Upside participation measured from the digital return needs a digital return, observed on the final date.',
  'A digital return is not available on a deposit, is less than any cap, and cannot be combined with an upside barrier, barrier absolute return or a minimum return.',
  'A basket needs unique asset names and one initial level for each asset and no other.',
  'A weighted basket needs a weight on each asset, adding up to 1. A worst-of or best-of basket has no weights.',
  'A rank-weighted basket needs one rank weight for each asset, adding up to 1, and no weight on an asset. It is read on the final date only: it cannot be combined with an averaged final level, an autocall or a contingent coupon.',
  'Each early redemption mechanism appears at most once.',
  'The term must hold a whole number of periods of each schedule: at least two for an autocall, an issuer call, a holder put or amortization, and at least one for a coupon.',
  'Stated months, for an autocall or an issuer call only, rise, appear once each and come before the end of the term, and a call on stated months has no first review month.',
  'An issuer call or a holder put cannot be combined with a barrier observed on every close. An autocall or a contingent coupon can be combined with a downside barrier observed that way, but not with an upside or digital barrier or a barrier of barrier absolute return.',
  'An adjustment factor other than 1 cannot be combined with a buffer, a barrier, a digital return, barrier absolute return, a tiered range return or delivery.',
  'Memory needs a coupon barrier: a non-contingent coupon, which has none, is paid on every review.',
  'A floating rate has no memory, and its cap, if any, is at or above its floor.',
  'An initial fixed period needs a floating rate and no coupon barrier. It is a whole number of coupon periods and shorter than the term.',
  'A range accrual coupon has a fixed rate and no barrier, and any lower bound is below its upper bound.',
  'Amortization is the only mechanism of its redemption, on a note. It needs a non-contingent coupon at a fixed rate, with no range accrual, on the same schedule, a payoff with no features, and no adjustment factor other than 1.',
  'Delivery needs downside participation; one stock or fund share, or a worst-of basket of stocks or fund shares; a final level on the final date; no principal protection; and downside rate × (1 − buffer) of at most 1.',
  'An autocall trigger stays above zero, and at most 200% of the initial level, on every review that can call, after its step. The first review of an autocall, an issuer call or a holder put is a whole number of periods in, and leaves at least one review that can call or put.',
  'A tiered range return has each range inside the next and wider, each paying less than the one inside it, and is a payoff of its own: no participation, principal protection, digital return, barrier absolute return or minimum return. It is on a note or a certificate, in cash.',
  'A rate underlier needs a tiered range return, the only payoff that reads a level and not a return from an initial level. It cannot take an autocall or a contingent coupon, which read a share of an initial level.',
  'A cliquet has from 2 to 24 periods. It needs a note or a certificate, a fixed initial level, bullet redemption with no adjustment factor other than 1, and cash settlement. Beside it the payoff can have participation, a buffer, principal protection and a fixed payment, and the only coupon is a non-contingent one at a fixed rate.',
  'A fixed payment needs upside or downside participation, a note or a certificate, bullet redemption with no adjustment factor other than 1, and cash settlement, with no coupon. Beside it the payoff can have a buffer and no other feature. A rate underlier cannot have one.',
  'A holder put needs a tracker: upside and downside participation at 100% each and no other payoff feature. It cannot be combined with a worst-of, best-of or rank-weighted basket, an averaged final level or delivery.',
]

// Names for the variants a union spells out inline, keyed by the value of the key that tells them apart. A variant that is a named
// type is named by its definition.
const variantTitles: Record<string, string> = {
  given: 'Fixed initial level',
  lookback: 'Lookback initial level',
  'final-date': 'Final level on the final date',
  averaging: 'Averaged final level',
  weighted: 'Weighted basket return',
  'worst-of': 'Worst-of basket return',
  'best-of': 'Best-of basket return',
  'rank-weighted': 'Rank-weighted basket return',
  bullet: 'Bullet redemption',
}
const variantOf = (member: Json): string | undefined => member.properties?.kind?.const ?? member.properties?.direction?.const ?? member.const

// Three changes to what the generator writes:
// - A union becomes oneOf, not anyOf. Every union here is told apart by a constant key or by type, so exactly one member matches, and oneOf
//   says that and gives tools the variants to offer.
// - An inline variant gets a title, so a reader sees its name and not only its shape.
// - A $ref with other keywords beside it becomes an allOf holding the $ref. Draft-07 ignores the siblings of a $ref, so a strict
//   reader would lose the description beside it.
function tidy(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(tidy)
  if (node === null || typeof node !== 'object') return node
  const out: Json = {}
  for (const [key, value] of Object.entries(node as Json)) out[key === 'anyOf' ? 'oneOf' : key] = tidy(value)
  if (Array.isArray(out.oneOf)) {
    out.oneOf = out.oneOf.map((member: Json) => {
      const title = member.$ref === undefined && member.title === undefined ? variantTitles[variantOf(member) ?? ''] : undefined
      return title === undefined ? member : { title, ...member }
    })
  }
  if (typeof out.$ref === 'string' && Object.keys(out).length > 1) {
    const { $ref, ...rest } = out
    return { allOf: [{ $ref }], ...rest }
  }
  return out
}

// The conditions for rulesInSchema. Boolean false for a property means it must be absent.
const payoffConditions: Json = {
  if: { required: ['barrierAbsoluteReturn'] },
  then: { type: 'object', properties: { participations: { type: 'array', maxItems: 0 }, minimumReturn: false } },
}
// The bounds of a tiered range return have one range on a rate and another on any other underlier.
const tierBounds = (limits: Json): Json => ({
  type: 'object',
  properties: { payoff: { type: 'object', properties: { tieredRange: { type: 'object', properties: { tiers: { type: 'array', items: { type: 'object', properties: { lowerBound: limits, upperBound: limits } } } } } } } },
})
const tierConditions: Json = {
  if: { required: ['underlier'], properties: { underlier: { type: 'object', required: ['kind'], properties: { kind: { const: 'rate' } } } } },
  then: tierBounds({ type: 'number', minimum: -0.05, maximum: 0.2 }),
  else: tierBounds({ type: 'number', exclusiveMinimum: 0, maximum: 2 }),
}
// The terms that read the underlier, as underlierReaders in src/domain/note.ts lists them: with any of these the product needs one.
const reads = (field: string, value: Json): Json => ({ type: 'object', required: [field], properties: { [field]: value } })
const mechanismOf = (kind: string): Json => reads('mechanisms', { type: 'array', contains: reads('kind', { const: kind }) })
const underlierConditions: Json = {
  if: {
    anyOf: [
      reads('payoff', {
        anyOf: [
          reads('participations', { type: 'array', minItems: 1 }),
          ...['barrierAbsoluteReturn', 'digitalReturn', 'tieredRange'].map((feature) => ({ type: 'object', required: [feature] })),
        ],
      }),
      reads('redemption', { anyOf: [mechanismOf('autocall'), mechanismOf('holder-put'), reads('adjustmentFactor', { not: { const: 1 } })] }),
      reads('coupon', { type: 'object', required: ['barrier'] }),
      reads('settlement', { const: 'delivery' }),
    ],
  },
  then: { required: ['underlier'] },
}
const rootConditions: Json = {
  if: { required: ['wrapper'], properties: { wrapper: { const: 'deposit' } } },
  then: {
    type: 'object',
    properties: {
      payoff: {
        type: 'object',
        properties: {
          principalProtection: false,
          participations: { type: 'array', items: { not: { type: 'object', required: ['direction'], properties: { direction: { const: 'downside' } } } } },
        },
      },
    },
  },
  else: { type: 'object', properties: { payoff: { type: 'object', properties: { minimumReturn: false } } } },
}

// The JSON Schema of a product, generated from the domain types so the types stay the one source of truth. Descriptions and numeric
// limits come from the JSDoc on the types in src/domain/note.ts. It describes shape, variants and ranges, and four rules that tie
// fields together; validateProduct enforces all the rules.
export function buildProductSchema(): Record<string, unknown> {
  const generator = createGenerator({
    path: 'src/domain/note.ts',
    tsconfig: 'tsconfig.json',
    type: 'Product',
    expose: 'export',
    topRef: false,
    jsDoc: 'extended',
    additionalProperties: false,
    sortProps: false,
    skipTypeCheck: true,
  })
  const { $schema, description, ...generated } = generator.createSchema('Product') as Json
  const { definitions, ...body } = tidy(generated) as Json
  body.properties.payoff = { ...body.properties.payoff, ...payoffConditions }
  return {
    $schema,
    $id: schemaId,
    title: 'SPIRe product',
    description: [
      description,
      '',
      'This schema gives shape, variants and ranges. These rules that tie fields together are written into it as conditions:',
      ...rulesInSchema.map((rule) => `- ${rule}`),
      '',
      'These are checked by validateProduct, not by the schema:',
      ...rulesInValidator.map((rule) => `- ${rule}`),
    ].join('\n'),
    ...body,
    allOf: [rootConditions, tierConditions, underlierConditions],
    examples: productExamples.map(([, product]) => JSON.parse(JSON.stringify(product))),
    definitions,
  }
}

// The schema as committed: two-space JSON with a final newline.
export const productSchemaText = () => `${JSON.stringify(buildProductSchema(), null, 2)}\n`
