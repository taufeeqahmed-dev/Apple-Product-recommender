# Concise comparison summary

The approved Northstar v1.3 phase adds **Key differences** above the existing full table inside
Compare recommendations. It was developed on `feature/comparison-summary-v1.3` from `main` at
`44ec4d1` after PR #10. The existing shortlist, table values, headers, caption and dialog controls
are retained. The summary is optional presentation, not another recommendation system.

## Boundary

```js
const summary = buildComparisonSummary({ output, candidates, catalogue });
```

`js/comparison-summary-presentation.js` consumes the current engine result, the existing
`getComparisonCandidates(output)` selection and the same validated catalogue. It never invokes the
engine, imports rules, derives needs, checks eligibility, reranks products or accesses DOM, storage,
editing state, URLs or network services. No independent cache or product catalogue exists.

`results.js` builds the model when comparison opens. Each opening uses the current result's candidates;
saved edits replace the result and its opener through the existing render flow. Restore/shared adoption
recalculate normally, then reconstruct comparison. No comparison model, source disclosure state or
option ID enters persistence, serialization or shared payloads.

## Return contract

Non-`ok` outcomes, absent candidates and fewer than two candidates return `null`. Otherwise every
top-level field below is required. Arrays can be empty. The result and all nested objects/arrays are
detached and deeply frozen; no input is mutated or frozen.

| Field | Contract |
| --- | --- |
| `candidates` | Two or three original identities in supplied comparison order. Each has `optionId`, `optionLabel`, `productId`, `displayName`, `configurationName`, `resultGroup`, `groupLabel`, `groupRank`, `matchType`. All are required/non-null. |
| `differences` | Ordered fact rows with differing values, incomplete evidence or incomparable price contexts. |
| `sharedFacts` | Ordered fact rows supported and equal for every compared configuration; no implication that all specifications are identical. |
| `assessments` | One entry for each candidate after the first displayed option. Each has `optionId`, `productId`, `resultGroup` and nullable `comparison`, `consideration`, `advantage`. |
| `sources` | Used catalogue source references in candidate order, then original source-array order. |
| `notices` | Conservative missing-evidence notice when needed; otherwise empty. |
| `groupNote` | Explains that option numbers identify displayed configurations, while rankings apply within each group. |
| `provenanceNote` | Identifies recorded catalogue snapshots and separates specification context from ranking causation. |

Each fact row requires `code`, `label`, `path`, `values`, nullable `text` and nullable `notice`.
`text` is the shared-fact sentence, or `null` for a difference row. Each value requires `optionId`,
`productId`, nullable numeric `value`, `text`, `sourceIndexes`, nullable `priceContext` and nullable
`monetaryDifference`. Missing evidence uses `value: null`, no source indexes and neutral unavailable
wording; it never supplies zero or establishes an equality. A wholly unsupported field is omitted.

`priceContext`, when present, contains the original `currency`, `region`, `snapshotDate`, plus
`matchesCatalogueContext` and `sourceMatchesSnapshot` booleans. `monetaryDifference` contains
`referenceOptionId`, signed integer `amountMinor` and display `text`. It is relative to Option 1,
and is explicitly factual even when the compared products belong to different result groups.

An assessment `comparison` contains `referenceProductId`, `referenceOptionId`, `code`, `evidencePath`,
`message` and nullable `closeRankingMessage`. A `consideration` contains nullable `evidencePath` and
`message`; the path is null only for the neutral absence-of-listed-compromise statement. An `advantage`
contains `evidencePath`, `component`, original `label`, `difference` and an explicitly assessed `message`.

Each source reference requires `optionId`, `productId`, `sourceIndex`, original `url`, `type`,
`recordedDate`, copied `supportsFields` and descriptive `label`. Indexes refer to the original
catalogue product. These references do not represent fresh verification of Apple's pages.

## Facts, provenance and ordering

Fact rows always follow **recorded price, unified memory, built-in storage, marketed screen size,
weight**, skipping unsupported fields. Differences and shared facts each preserve that order.
Values retain candidate order; assessments retain candidate order after Option 1. No ordering relies
on incidental object-key order. Catalogue product-array order does not affect output.

Facts require a non-null finite value and source coverage for the exact field or a dot-separated
ancestor. `facts.weight` does not support `facts.weightKg`. Price, memory and storage also require
safe integer values. Source URLs/dates must be valid existing Apple UK/support references. No source
is borrowed from a neighbouring fact or invented. Units and numeric precision are retained: GBP minor
units, GB (TB display at the existing 1,000 GB convention), marketed inches and kilograms.

Consumed source fields must be primitives: URL, recorded date and type are strings, and every coverage
entry is a non-empty string. Object/boxed values, mixed or sparse coverage arrays and mutable URL
objects are rejected through the existing `TypeError` boundary. Accepted coverage arrays are copied;
caller-owned source records and nested objects remain unfrozen. An absent optional source list still
omits unsupported evidence rather than creating replacement sources.

Currency must also be a non-empty primitive string before its three-letter format is checked; no
boxed value or custom string conversion is accepted. Invalid currency omits that option's price
evidence and monetary differences while preserving independently supported facts. Product IDs must
be non-empty primitive strings as well as agreeing across the supplied candidate, engine match and
catalogue record; matching object references cannot establish a configuration identity. An invalid ID
uses the existing `TypeError` summary-omission path. Neither case changes the full comparison table.

The screen row describes marketed size only; it does not relabel it as the measured diagonal.
The complete table still supplies both fields, chip information and external-display details.

Price values carry their individual snapshot dates and currency. A monetary difference requires:

- both supported prices;
- matching currency and market, also matching the calculation catalogue's context;
- identical recorded snapshot dates;
- each price's named source supporting the price and having that same recorded date.

The catalogue defines no acceptable age tolerance, so the summary does not invent one. Independently
supported recorded prices remain available when the comparison is unsupported; the monetary difference
is omitted and neutral context explains why. Equal amounts in incompatible contexts are not shared
prices. No conversion, live-price claim or value-for-money assessment is made.

## Groups, ordering and assessments

The existing comparison selection supplies up to three distinct products: primary first, then
stretch alternatives. Option numbers identify the corresponding table columns, not one combined
ranking. Primary results can themselves be stretch-classified under Stretch budget mode, so the
summary never labels the primary group universally within target.

The helper resolves original engine matches from candidate identity/group/order. A lower candidate's
`rankingExplanation.comparedWithProductId` must identify its displayed **same-group leader**. Candidate
three can therefore refer directly to Option 1. In a one-primary/two-stretch shortlist, the second
stretch candidate refers to Option 2. A separate stretch-group leader gets no invented comparison
against the primary leader. No adjacent-candidate comparison is synthesized.

Supported original factors are `ranking-score`, `total-score`, `stretch-budget-adjustment`,
`tie-compromises`, `tie-price`, `tie-product-id`, and `tie-workload`, `tie-primaryUses`,
`tie-multitaskingMemory`, `tie-portabilityWeight`, `tie-screenSize`, `tie-externalDisplays`.
Messages retain their existing meaning. Stable-ID ties use neutral wording already established by
the Decision Brief: ordering does not indicate a stronger fit. Equal fit scores alone do not establish
such a tie. Budget-adjusted ordering may retain a negative raw-fit gap without explanation rewriting.

The existing `close-ranking` qualification is shown only for candidate two in the overall leading
group, the exact pair the engine confidence reason describes. It is not propagated to candidate three
or a secondary stretch group, and it does not imply Moderate/Low confidence.

Each alternative retains its existing first compromise, without another severity sort. An original
component advantage can also be shown as a Northstar assessment; it is not necessarily the deciding
factor. In particular, `portabilityWeight` blends preferences and does not establish that a product
is lighter. Memory alone does not establish workload suitability. Facts never independently explain
ranking. The leader's reasons, answer evidence and confidence disclosure are not repeated here.

The recommendation-insights contract remains unchanged: its runner-up reference still covers only
the selected leader's same-group second candidate. This helper uses original engine annotations for
the broader existing comparison selection and does not expand insight `factPairs` or evidence IDs.

## Rendering, accessibility and failures

The summary is a labelled section with an H3, nested headings, lists and a definition list. It is
single-column at every viewport. Long labels wrap, with no fixed-height clipping or new horizontal
scroll area. The existing full table retains its own named, keyboard-focusable scroll region.

Catalogue sources use a native, closed-by-default details/summary disclosure. Descriptive source links
include recorded dates and new-tab notices. Closed links are excluded from normal keyboard navigation;
new interactive targets are at least 44 by 44 CSS px. Visible focus and reduced-motion behavior are
preserved. There is no new live region, focus trap or announcement of the entire summary.

Opening still focuses the dialog heading. Close/Escape restore the existing opener. Recalculation
closes the dialog and retains results-heading focus. Source disclosure state is recreated on opening.

Missing optional evidence omits unsafe claims. Unknown or wrong-reference ranking annotations omit
their ordering/advantage content while retaining independent supported considerations. Fundamental
identity/order/catalogue/source inconsistency throws `TypeError` at the optional presentation boundary.
`results.js` constructs the full table first; summary construction/rendering failure keeps that table,
dialog controls, recommendations, Decision Brief and terminal recovery usable. No replacement evidence
or recommendation is fabricated.

See [testing.md](testing.md) for actual automated evidence and remaining manual verification.
