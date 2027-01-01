# Project status

Last updated: 12 December 2026

## Project goal

Northstar is an unofficial Computer Science portfolio project that helps people choose a MacBook
without requiring them to understand chip names or benchmarks. Version 1.2 adds shareable and
resumable recommendation decision state while retaining local deterministic recommendation
calculation against the compatible current engine and verified catalogue.

Northstar is independent and is not affiliated with, endorsed by or sponsored by Apple Inc.
Verified Apple facts remain separate from Northstar's internal suitability judgements.

## Current release state

- `main` is the stable v1.2.0 production baseline.
- Northstar v1.2.0 is the current stable production version. PR #3 introduced the main v1.2 feature
  set; PR #4 added the final production UX polish. Both are merged into `main`, deployed through
  GitHub Pages and covered by the recorded production smoke checks.
- Northstar v1.1.0 remains preserved as the previous stable tagged release.
- v1.2 Phases 1–5 are reviewed, committed and included in the merged production version.
- The `v1.2.0` tag and GitHub Release `Northstar v1.2.0` are published (21 September 2026),
  with the tag pointing to released commit `63ff711`.
- Release-finalisation documentation is reviewed, committed, pushed and merged through PR #5.
- PRs #7–#13 completed the planned v1.3 functional scope. The feature set is frozen for release readiness.

## Independent version metadata

| Concern | Version |
| --- | --- |
| Application/package | `1.2.0` production |
| Questionnaire schema | `3` |
| Questionnaire-state schema | `1` |
| URL transport | `1` |
| Recommendation rules | `2.1.0` |
| Verified catalogue | 12 December 2026 review, nine available and one retained historical configuration |

## v1.3 release readiness · R1 catalogue correction

The functional freeze covers Recommendation Insights, Decision Brief, completed-state edit
cancellation, Blocked-result Recovery, Comparison Summary, the budget-cap correction and
Questionnaire Clarification. PR #13 completed this work on 12 December 2026.

The Apple UK review confirmed nine exact offers at their recorded prices. The 14-inch M5
MacBook Pro with 16 GB memory and 1 TB storage is unavailable through Apple's UK new-product
store. Its stable ID, model specifications and 31 July 2026 price snapshot remain in the catalogue.
The engine excludes it from recommendations and budget alternatives. The current selector
supports availability alone. Model-specific Apple Support pages now back Pro specifications
and display counts. See [R1 evidence and verification](docs/testing.md#v13-r1-catalogue-verification).

Local verification passed 330 Node tests, 53 JavaScript syntax checks and 183 Playwright
executions across three viewport projects. The 81 historical comparisons preserved surviving
scores and filter outcomes. Pre-R1 saved and shared development answers now yield one
recommendation with a Decision Brief and preserve their canonical bytes and URL fragment.

The 28 December 2026 independent review returned Verdict 2 with two Low findings and
zero Critical, High or Medium findings. The approved scope extension corrected the High
confidence explanation for single, tied and closely ranked results and clarified the
availability notice for unavailable and unknown entries. Both regressions failed on the
original wording and passed after correction. The catalogue and recommendation logic
retain their reviewed fingerprints. [R1 review and verification](docs/testing.md#independent-review-and-targeted-presentation-corrections)

The corrected suite passed 332 Node tests, 53 JavaScript syntax checks and 183 Playwright
executions. The two new tests cover the revised messages. The 14 additional browser checks
were separate from the suite. Manual zoom, physical iPhone/Safari, VoiceOver and Narrator
checks remain outstanding.

## v1.3 Decision Clarity: first implementation phase

Historical branch: `feature/recommendation-insights-v1.3`, based on `c133db9` after housekeeping PR #6.

The explicitly approved pure-layer phase implements `buildRecommendationInsights({ output,
catalogue })` in `js/recommendation-insights.js`, with focused tests, scenario fixtures and contract
documentation. It returns deterministic, deeply frozen evidence connecting existing user answers,
derived needs, sourced catalogue references and Northstar assessments. Engine reason/requirement
order is preserved, and runner-up comparison uses only candidate two in the same result group.

Fact pairs remain contextual; refinement opportunities identify reduced-specificity answers and
existing edit destinations without predicting changes. Terminal outcomes return explicit null/empty
fields with no confidence, fabricated evidence or suggestions. No upstream contract changes were
needed. The comparison includes an explicit `evidenceId` for its existing deciding-factor annotation.

The v1.3 pure recommendation-insights layer is implemented and committed; PR #7 records this phase's
integration history. Its approved contract is unchanged by the separately approved Decision Brief
phase below. Recommendation behaviour, product data, rules, questionnaire and state/URL schemas,
persistence, sharing and all version/release metadata remain unchanged.

See [the insight contract](docs/recommendation-insights.md) and
[local verification evidence](docs/testing.md#v13-pure-insight-layer-verification).

## v1.3 Decision Brief: approved visible implementation

Developed on `feature/decision-brief-v1.3`, from synchronized `main` at `9054c08` after merged PR #7.

The explicitly approved **Why this fits** phase is complete and committed; PR #8 records this phase's
integration history. A separate pure presentation helper resolves existing insight references into
immutable display data. The actual eligible leader receives two existing reasons, its main
consideration, the original
same-group runner annotation and Moderate/Low qualification where applicable. Remaining explanations
and supporting labelled evidence are available in a closed native disclosure. Source dates remain
the recorded catalogue dates; no new product verification is claimed.

The brief is rebuilt after completion, saved edits, restoration and shared-state adoption. Narrow
explanation failure handling preserves the existing recommendation cards and reasons/compromises.
Secondary cards and the existing comparison, confidence, answer-review and blocked-result experiences
retain their behaviour. No scoring, ranking, eligibility, product, questionnaire/schema, persistence,
sharing or release/version changes were made. Further UI features require separately approved scope.

Recorded local and PR #8 CI verification: **237 Node tests**, **45 JavaScript syntax checks** and
**60 Playwright tests** pass; diff/whitespace checks also pass. Desktop, tablet, mobile and 320 px
visual inspection and native keyboard disclosure checks found no horizontal overflow. Actual 200%
browser zoom, VoiceOver, Narrator and physical iPhone/Safari verification remain outstanding;
reduced-motion coverage is automated. Full measurements and limitations are in
[Decision Brief verification](docs/testing.md#v13-decision-brief-verification).
At the Decision Brief checkpoint, blocked-result recovery, broader comparison redesign and
refinement-action UI remained separately scoped future phases. The approved recovery phase is below.

## v1.3 prerequisite: completed edit cancellation

The narrowly approved fix is implemented, committed and pushed. It was developed on
`fix/completed-edit-cancellation-v1.3`, from synchronized `main` at `0cc984c`; PR #9 records its
integration history. Cancelling a completed questionnaire edit previously restored
answers while retaining an earlier edit position, causing `invalid-complete-current-question` during
state reconstruction and hiding otherwise valid sharing controls. Cancellation now restores the
final visible question for the original answers, using the same position helper as successful edit
completion. No questionnaire, serialization, persistence, URL, recommendation, product, Decision
Brief or version contracts changed; this prerequisite introduced no recovery interface.

Local verification passes **244 Node tests**, **45 JavaScript syntax checks** and **66 Playwright
tests**, with canonical before/after state equality, unchanged saved bytes/shared URLs, preserved
results and edit-control focus, and working sharing after cancellation. Details and the reproduced
failure are in [cancellation verification](docs/testing.md#completed-edit-cancellation-prerequisite-verification).
PR #9 CI passed for the committed implementation with the same full-suite totals. The earlier local
verification remains a historical checkpoint; no new production or manual accessibility evidence is claimed.

## v1.3 blocked-result recovery

The approved implementation was developed on `feature/blocked-result-recovery-v1.3` from `main` at
`5081aec` after PR #9. A pure, deterministic and deeply frozen recovery model projects existing engine
blocker evidence into existing answer-edit destinations for `budget-limited` and `no-match` results.
The visible panel preserves current requirements, groups related must-haves and keeps specific
value edits available. It never relaxes an answer, predicts a match or recommends excluded products.

Editing reuses existing reconciliation, Save and PR #9 cancellation. Results-heading focus after
save is preserved. Central entry guards and disabled result-edit buttons prevent repeated or stale
actions from replacing an active draft. Cancel returns focus to the visible originating action,
its closed disclosure's summary, or the current results heading if the old action was replaced.
Defensive validation cross-checks requirements against the existing profile helper and recorded
filter thresholds; contradictory claims or budget context are omitted without replacement evidence.
Recovery is reconstructed after restore/shared adoption and never enters persistence or shared
payloads. Successful recommendations,
the Decision Brief, rules, catalogue, schemas, persistence/sharing contracts and release version
remain unchanged. Broader comparison redesign, refinement-action UI and scenario simulation remain
outside this phase. See [the recovery contract](docs/blocked-result-recovery.md) and
[verification evidence](docs/testing.md#v13-blocked-result-recovery-verification).

Recorded local verification after the three review corrections: **277 Node tests**, **49 JavaScript
syntax checks** and **114 Playwright tests** pass, including 48 recovery browser checks across
desktop, tablet and mobile projects; diff/whitespace checks pass.
Automated 320px keyboard, focus, target-size and overflow checks and
the earlier desktop/320px screenshot inspection pass. Actual 200% zoom, VoiceOver, Narrator and physical
iPhone/Safari verification remain outstanding; no new production or release verification is claimed.

## v1.3 concise comparison summary

The approved Key differences phase adds an optional single-column summary above the existing full
comparison table. It was developed on `feature/comparison-summary-v1.3` from synchronized `main` at
`44ec4d1` after merged PR #10. A separate pure helper returns deterministic, detached and deeply frozen
configuration identities, sourced differences/shared facts, existing same-group ordering explanations,
first compromises and supported component advantages.

Candidate selection/order, full table values/headers/caption and dialog controls remain intact.
Display option numbers are explicitly separate from group rank. Recorded prices retain their dates;
monetary differences require matching currency, market and snapshot/source dates. Stable-ID ties are
neutral and close-ranking wording applies only to the original leading pair. Missing optional facts
and unsupported annotations are omitted; optional summary failure preserves the detailed table.
Source fields require primitive strings, including every coverage entry; malformed objects are
rejected without retaining or freezing caller-owned references.

The native source disclosure, visible keyboard focus and single-column wrapping extend comparison
without changing the Decision Brief, recovery, cancellation implementation, recommendation engine,
rules, catalogue, schemas, persistence/sharing or application version 1.2.0. Broader comparison controls,
custom shortlist sorting and hypothetical previews remain outside this phase. The contract is in
[comparison-summary.md](docs/comparison-summary.md); actual checks and manual limitations are recorded
in [testing.md](docs/testing.md#v13-concise-comparison-summary-verification).

Recorded verification after source-isolation hardening: **316 Node tests**, **53 JavaScript syntax checks**
and **162 Playwright executions** pass, including 48 new comparison executions across desktop/tablet/mobile. Diff checks,
320px keyboard/focus/target-size checks, source disclosure containment and emulated screenshot review
pass. Actual 200% zoom, VoiceOver, Narrator and physical iPhone/Safari remain outstanding. No new
production, CI, release or Apple-fact verification is claimed for this checkpoint.

## v1.3 prerequisite: questionnaire budget cap options

Checkpoint A was developed on `fix/questionnaire-budget-cap-options` from `7e5dda9`,
the deployed Comparison Summary baseline. When a numeric preferred budget changed,
the questionnaire reconciled the saved cap but kept displaying the old choices. A local browser
probe confirmed that clicking an obsolete cap could leave the maximum blank and Continue would
save the target and flexibility without a cap. Lowering the target could also hide valid choices.

The renderer now compares available option IDs as well as visible control IDs. It rebuilds
dependent choices from reconciled answers using the existing profile helpers and keeps focus on
the budget radio that initiated the change. Valid selections carry through, invalid selections
clear once with the existing announcement, and users choose any replacement themselves.

The focused regressions failed nine times on the original renderer and pass all nine executions
after the correction. They cover the £4,500 boundary, optional and explicit no-limit answers,
Continue and Back, and completed-result Save and Cancel with canonical sharing. Full local checks
passed with **326 Node tests**, **53 JavaScript syntax checks**, **171 Playwright tests** and a clean
`git diff --check`. The change
preserves recommendation decisions for identical answers, rules `2.1.0`, the verified catalogue,
questionnaire/state/URL schemas and persistence, Decision Brief, Blocked-result Recovery,
Comparison Summary and application version `1.2.0`.

PR [#12](https://github.com/taufeeqahmed-dev/Apple-Product-recommender/pull/12) merged Checkpoint A as
`2421e16`. The [GitHub Pages deployment](https://github.com/taufeeqahmed-dev/Apple-Product-recommender/actions/runs/49018648671)
passed validation on that commit. Ten production smoke journeys passed across desktop and 320px
Edge viewports, and the deployed questionnaire JavaScript matched the merged Git blob byte for byte.
Existing release tags and records were preserved, including `v1.2.0` at `63ff711`.
See [Checkpoint A verification](docs/testing.md#v13-budget-cap-options-correction-verification).
Actual 200% browser zoom, physical iPhone/Safari, VoiceOver and Narrator remain outstanding.

## v1.3 questionnaire clarification

Checkpoint B clarifies how No, Maybe and Yes affect budget ranking, how to leave the optional
maximum unset, and how Essential workload applies Northstar's capability and memory estimates.
Choosing None keeps any existing budget cap and storage minimum. The existing renderer supplies
the single Optional marker. The three help strings use the existing fieldset descriptions.

All other question-definition fields and dependency rules match the Checkpoint A baseline.
Across 244 identical-answer scenarios, complete engine outputs, canonical saved bytes and shared
URLs matched byte for byte. Local verification passed **13 focused definition tests**,
**12 focused Playwright executions**, **327 Node tests**, **53 JavaScript syntax checks** and
**174 Playwright executions** with zero retries. The 320px wrapping and keyboard checks passed.
See [Checkpoint B verification](docs/testing.md#v13-questionnaire-clarification-verification) for the
automated results and outstanding manual checks.

## v1.2 Phase 1 foundation

- Minimal sparse state containing stable question/control and option IDs only.
- State-schema versioning independent from application, questionnaire and recommendation rules.
- Separate validation for resumable `in-progress` and fully answered `complete` state.
- Explicit allowlist reconstruction without merging imported objects.
- Strict rejection of unknown, stale, hidden, incompatible, duplicate and structurally unsafe data.
- Deterministic canonical JSON with definition-ordered answer keys and multi-select values.
- A 4,096 UTF-8 byte bound on serialized input and output.
- No labels, display content, product facts or recommendation output in serialized state.
- Focused unit coverage for valid, partial, complete, hostile, round-trip and size-boundary cases.

The full internal contract and rejection policy are documented in
`docs/state-serialization.md`.

## v1.2 Phase 2 foundation

- A dedicated browser-storage boundary using `northstar.questionnaire-state.v1`.
- Best-effort canonical auto-save after stable valid answer, navigation, completion and saved-edit
  changes, with duplicate writes avoided.
- Explicit, keyboard-operable Continue/Start again prompt rather than silent restoration.
- Validated reconstruction through questionnaire-state invariants for partial and complete sessions.
- Current-engine/current-catalogue recalculation after completed-session restoration.
- Confirmed restart clearing and cancelled restart preservation.
- Safe handling of missing, throwing, malformed, incompatible and stale storage.
- Browser/device-only privacy wording and a documented most-recent-valid-save multi-tab policy.

The full persistence, privacy, restore and failure contract is documented in
`docs/local-persistence.md`.

## v1.2 release assessment

- All Phase 1–4 state, persistence, transport and share UX works together in the complete regression
  suite.
- The shared-complete browser journey now verifies current recalculation, editing, canonical local
  re-persistence/share-fragment refresh and top-three comparison.
- Local Lighthouse achieved 93/100/100/100 mobile and 94/100/100/100 desktop in
  Performance/Accessibility/Best Practices/SEO order.
- Production-base URL measurements range from 235 characters for an initial partial link to 1,234
  characters for the broadest current valid complete link.
- Local 320 px reflow review found no horizontal overflow; Safari, physical iPhone, VoiceOver,
  representative Windows screen-reader and production Lighthouse checks remain pending.
- Production smoke testing passed for homepage loading, questionnaire completion, partial-progress
  reload and Continue, recommendation results, Share results / Copy link, opening a shared link in a
  fresh browser context, malformed-link recovery, the 390×844 layout and keyboard-only navigation.
- The final post-PR #4 production smoke check confirmed **Keep my saved questionnaire** on the
  deployed shared-questionnaire panel and placed **Close sharing** beneath the **Share this result**
  heading at mobile width as intended.
- README, architecture, testing, portfolio, project status and the v1.2 release checklist have been
  reconciled with the deployed production status; release-finalisation documentation is complete.
- No critical or high product defect was found. Phase 5 fixed documentation drift; PR #4 then made
  the reviewed wording and narrow-layout UX polish without changing v1.2 state or recommendation
  behaviour.

## v1.2 release verification

| Check | Result |
| --- | --- |
| Complete `node --test` suite | 167 passed, 0 failed |
| JavaScript syntax | 39 files passed, 0 failed |
| Playwright browser suite | 36 passed, 0 failed |
| Local Lighthouse mobile | 93 / 100 / 100 / 100 |
| Local Lighthouse desktop | 94 / 100 / 100 / 100 |
| `git diff --check` | Passed |
| Protected product/source paths | Unmodified |

The current architecture is documented in `docs/architecture.md`, complete verification evidence in
`docs/testing.md`, and remaining manual and production verification items in `docs/release-v1.2.md`.

## v1.2 Phase 4 foundation

- Complete-results-only **Share results** action over the reviewed Phase 3 exporter.
- Clipboard API copy with visible and politely announced success.
- Labelled readonly manual-copy fallback for missing, throwing or rejected Clipboard APIs.
- Concise privacy wording that identifies recoverable choices, excludes browser metadata/accounts
  and explains current-engine/current-catalogue recalculation.
- Visible and announced complete-import feedback plus clearer partial-import and invalid-link recovery
  wording.
- Keyboard focus management, inline non-modal disclosure and responsive long-URL containment.
- No Web Share API dependency and no state-schema, transport or recommendation changes.

The full user-interface, privacy, accessibility and fallback behavior is documented in
`docs/share-ux.md`.

## v1.2 Phase 4 verification

| Check | Result |
| --- | --- |
| New Phase 4 unit tests | 12 passed, 0 failed |
| Complete `node --test` suite | 167 passed, 0 failed |
| JavaScript syntax | 39 files passed, 0 failed |
| Playwright browser suite | 36 passed, 0 failed |
| New Phase 4 browser cases | 2 cases × 3 viewport projects = 6 passed |
| `git diff --check` | Passed |
| Protected product/source paths | Unmodified |

## v1.2 Phase 3 foundation

- Versioned dependency-free `#northstar=v1.<base64url>` URL transport.
- Independent 5,462-character encoded and 4,096-byte decoded bounds.
- Strict transport, UTF-8 and Phase 1 state validation before reconstruction.
- Valid shared state precedence without startup access to local questionnaire storage.
- Explicit shared-state adoption before canonical Phase 2 persistence can replace local progress.
- Accessible recovery for malformed, incompatible, oversized, stale or tampered links.
- Canonical `replaceState` URL hygiene without additional history entries.
- Partial adaptive resume and complete current-engine/current-catalogue recalculation.
- Root and GitHub Pages repository-subpath compatibility.

The full transport, precedence, privacy and failure contract is documented in
`docs/shareable-urls.md`.

## v1.2 Phase 3 verification

| Check | Result |
| --- | --- |
| New Phase 3 unit tests | 25 passed, 0 failed |
| Complete `node --test` suite | 155 passed, 0 failed |
| JavaScript syntax | 37 files passed, 0 failed |
| Playwright browser suite | 30 passed, 0 failed |
| `git diff --check` | Passed |
| Protected product/source paths | Unmodified |

## v1.2 Phase 2 verification

| Check | Result |
| --- | --- |
| New Phase 2 unit tests | 21 passed, 0 failed |
| Complete `node --test` suite | 130 passed, 0 failed |
| JavaScript syntax | 34 files passed, 0 failed |
| Playwright browser suite | 15 passed, 0 failed |
| `git diff --check` | Passed |
| Protected product/source paths | Unmodified |

## v1.2 Phase 1 verification

| Check | Result |
| --- | --- |
| Focused state-contract unit tests | 42 passed, 0 failed |
| Complete `node --test` suite | 109 passed, 0 failed |
| Pre-existing v1.1 tests within the suite | 67 passed, 0 failed |
| JavaScript syntax | 32 files passed, 0 failed |
| Playwright browser regression suite | 9 passed, 0 failed |
| `git diff --check` | Passed |
| Protected product/source paths | Unmodified |

## v1.1 questionnaire baseline

- Seven core steps and at most two conditional essential-detail steps.
- Budget amount/flexibility and portability/screen controls are combined into logical screens.
- Per-use radio follow-ups are replaced by one tailored multi-select activity step.
- One multitasking question derives a concurrent-memory signal without a separate duration question.
- A final Essential requirements step replaces repeated treatment-mode questions.
- Battery, connection and ownership questions are removed from the main questionnaire.
- Immediate clearing and accessible announcement of newly irrelevant dependent answers.
- Deliberate v1 and v2 compatibility migration into questionnaire schema 3.
- Pure deterministic engine output with exact, closest, stretch-budget, budget-limited and genuine
  no-match distinctions.
- Confidence uses evaluated dimensions only and appears only when an eligible recommendation exists;
  terminal outcomes explain blocking requirements instead of showing a confidence panel.
- Compact grouped answer summaries, targeted editing and accessible top-three comparison.
- A final plain-language pass keeps technical terms only where they name real activities or verified
  product facts, moves selection guidance into associated help and places score detail in disclosures.
- Calm visible progress labels avoid repeatedly foregrounding adaptive total changes while exact step
  counts remain available to assistive technology.

## v1.1 verification baseline

- Added exact-version development-only Playwright testing; production remains framework-free.
- Added nine browser tests across desktop, tablet and mobile target viewports.
- Added a dependency-free static preview server and cross-platform JavaScript syntax runner.
- Updated the Pages workflow to gate deployment on unit, syntax and browser tests.
- Re-ran all unit, migration, engine and recommendation-quality scenarios.
- Recorded local Lighthouse mobile and desktop results and remaining manual checks.
- Updated the algorithm, testing, README, repository guidance, release checklist and portfolio case
  study for v1.1.

## Verification summary

| Check | Result |
| --- | --- |
| Full `node --test` suite | 67 passed, 0 failed |
| Legacy migration scenarios within the suite | 5 passed, 0 failed |
| Recommendation-quality scenarios within the suite | 11 passed, 0 failed |
| JavaScript syntax | 30 files passed, 0 failed |
| Playwright browser suite | 9 passed, 0 failed |
| Local Lighthouse mobile | 100 / 100 / 100 / 100 |
| Local Lighthouse desktop | 100 / 100 / 100 / 100 |

Lighthouse category order is Performance, Accessibility, Best Practices and SEO. These historical
v1.1 audits used Lighthouse 13.4.1 with Microsoft Edge 151.0.4129.21 against the verified local
candidate; this report does not claim a production Lighthouse result for v1.1.

## Protected boundaries confirmed

- `js/products.js` is unchanged.
- `js/product-schema.js` is unchanged.
- `sources/` is unchanged and remains read-only.
- Verified Apple facts are unchanged.
- Production code has no framework or runtime dependency.
- Verified product facts and capability/fit matrices are unchanged. Rules 2.1 removes ownership
  from active scoring and removes unsupported confidence caps; remaining numeric weights are unchanged.

## Next work and verification limitations

v1.2.0 release-finalisation is complete, and `main` is the stable production baseline. Remaining
manual device, assistive-technology, browser and production Lighthouse checks stay explicitly open in
`docs/release-v1.2.md`; publishing the release does not establish those results. v1.3 is in release
readiness. Preserve the existing v1.2.0 tag and GitHub
Release when making later changes on `main`.
