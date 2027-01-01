# Northstar testing and verification report

## v1.3 R1 catalogue verification

On 12 December 2026 the Apple UK audit checked all ten configurations. Nine exact buying
pages showed the recorded GBP prices and enabled Add to Bag after declining trade-in and
AppleCare. The audit stopped before adding any items. These checks establish offers in the
UK new-product store. Local stock and delivery were outside the check.

| Configuration | Verified UK offer |
| --- | --- |
| Neo 13-inch, A18 Pro, 8 GB / 256 GB | [£699](https://www.apple.com/uk/shop/buy-mac/macbook-neo/silver-256gb) |
| Neo 13-inch, A18 Pro, 8 GB / 512 GB | [£799](https://www.apple.com/uk/shop/buy-mac/macbook-neo/silver-512gb) |
| Air 13-inch, M5, 8-core GPU, 16 GB / 512 GB | [£1,299](https://www.apple.com/uk/shop/buy-mac/macbook-air/13-inch-silver-m5-chip-10-core-cpu-8-core-gpu-16gb-memory-512gb-storage) |
| Air 13-inch, M5, 10-core GPU, 16 GB / 512 GB | [£1,399 configured offer](https://www.apple.com/uk/shop/buy-mac/macbook-air/13-inch-silver-m5-chip-10-core-cpu-10-core-gpu-16gb-memory-512gb-storage) |
| Air 15-inch, M5, 10-core GPU, 16 GB / 512 GB | [£1,499](https://www.apple.com/uk/shop/buy-mac/macbook-air/15-inch-silver-m5-chip-10-core-cpu-10-core-gpu-16gb-memory-512gb-storage) |
| Pro 14-inch, M5 Pro, 24 GB / 1 TB | [£2,499](https://www.apple.com/uk/shop/buy-mac/macbook-pro/14-inch-silver-standard-display-apple-m5-pro-chip-15-core-cpu-16-core-gpu-24gb-memory-1tb-storage) |
| Pro 14-inch, M5 Max, 36 GB / 2 TB | [£4,099](https://www.apple.com/uk/shop/buy-mac/macbook-pro/14-inch-silver-standard-display-apple-m5-max-chip-18-core-cpu-32-core-gpu-36gb-memory-2tb-storage) |
| Pro 16-inch, M5 Pro, 24 GB / 1 TB | [£2,999](https://www.apple.com/uk/shop/buy-mac/macbook-pro/16-inch-silver-standard-display-apple-m5-pro-chip-18-core-cpu-20-core-gpu-24gb-memory-1tb-storage) |
| Pro 16-inch, M5 Max, 36 GB / 2 TB | [£4,399](https://www.apple.com/uk/shop/buy-mac/macbook-pro/16-inch-silver-standard-display-apple-m5-max-chip-18-core-cpu-32-core-gpu-36gb-memory-2tb-storage) |

The [original 14-inch M5 buying link](https://www.apple.com/uk/shop/buy-mac/macbook-pro/14-inch-silver-standard-display-apple-m5-chip-10-core-cpu-10-core-gpu-16gb-memory-1tb-storage)
redirected to the range. The [14-inch selector](https://www.apple.com/uk/shop/buy-mac/macbook-pro/14-inch)
offered M6, M5 Pro and M5 Max. The record `macbook-pro-14-m5-10cpu-10gpu-16gb-1tb` retains
its historical £1,999 offer and buying-source date of 31 July 2026. The July selection could
no longer be replayed. The selector supports only the December `unavailable` status. Its
starting price applies to the range. The configured Air's device-specific VAT wording remained
unverified. All tax fields retain null.

Family pages support identity. Each continuing buying source shares its date with its price
and availability. Technical checks used [Neo](https://www.apple.com/uk/macbook-neo/specs/),
[Air](https://www.apple.com/uk/macbook-air/specs/), [14-inch M5](https://support.apple.com/en-gb/125405),
[14-inch M5 Pro and Max](https://support.apple.com/en-gb/126318) and
[16-inch M5 Pro and Max](https://support.apple.com/en-gb/126319). Display counts use
[Neo](https://support.apple.com/en-gb/126473), Air specifications and the direct
[M5](https://support.apple.com/en-gb/149463), [M5 Pro](https://support.apple.com/en-gb/149461)
and [M5 Max](https://support.apple.com/en-gb/149458) articles. The extra selector source
follows the existing four Pro source positions.

The engine comparison loaded the original catalogue from `949dd8c` in memory. Across 81 valid
answer sets, surviving products retained their scores, adjustments, classifications, filter
outcomes and relative order. Eight historical output digests still pass using the original
catalogue date and availability inputs. Development lost its runner-up and confidence moved
from 100 to 90. With 1 TB and a strict £2,000 cap the sole match became budget-limited, with
the £2,499 M5 Pro £499 above the cap. A flexible £2,000 target and £4,500 cap retained four
stretch options and lost the sole primary result. Confidence moved from 68 to 80.
The everyday Air shortlist retained its order. Multiple hard blockers still produced no-match.

The two-candidate fixture uses a £3,000 cap for the two M5 Pro sizes. The one-primary fixture
uses £2,500. The shared budget-edit journey selects heavy multitasking to bring the £2,499
Pro into the visible shortlist before lowering the cap. The original development answers
remain covered by saved-session and shared-link tests with pre-R1 canonical bytes and fragment.

The first Node run exposed 46 catalogue-dependent failures. Two boxed-currency assertions
needed the new pair's screen difference. A later check exposed an accidental restoration of
the old flexible cap during test editing. The first desktop sample passed six of seven.
The original moderate multitasking journey put the £2,499 Pro fourth. An initial test edit
placed the new setup outside the test and prevented discovery. Moving it inside corrected
the setup. Final local verification passed 192 focused Node tests, 330 total Node tests
and syntax checks for 53 JavaScript files. The complete headless Edge Playwright run passed
183 executions with zero retries, 61 each on desktop, tablet and mobile. The three new cases
per viewport covered local restoration, shared adoption and the stretch-only to budget-limited
edit. Git diff checks passed. The runner reported its existing colour environment warning.

Actual 200% browser zoom, physical iPhone/Safari, VoiceOver and Narrator remain outstanding.

### Independent review and targeted presentation corrections

The independent review dated 28 December 2026 returned Verdict 2, safe to commit after
specific minor corrections. It reported zero Critical, High or Medium findings and two Low
findings. The approved extension covers two strings, their results UI regressions and this
verification record. The review corroborated the nine UK offers and the unavailable M5,
with ten retained configurations and 38 sources. The catalogue keeps its 12 December
verification dates and the original July price evidence.

The reviewer reported 4,259 distinct answer sets, 38,331 surviving-product evaluations,
all 86 questionnaire options, 124,813 evidence-reference resolutions and 16 additional
320px journeys. These temporary probes found zero unexplained recommendation differences.
The review reproduced the original 46 expected failures, confirmed all four comparison
input-isolation protections and matched the eight historical digests. The permanent
baseline was 330 Node tests, 53 syntax checks and 183 Playwright executions, 61 per project
with zero retries. Catalogue validation and the Git diff check passed.

- C1 replaces the claim of useful separation with “Northstar considers the detail in your answers, the available options and how well the top match fits your needs and budget.”
  The results test checks the rendered High label, points and engine reasons for a single
  match, a tied pair, close and wider gaps, and a stretch-only group.
- C2 uses “Some configurations were excluded because they could not be confirmed as available in the verified catalogue.”
  The results test checks the notice, unchanged answers and existing edit destinations for
  budget-limited and no-match results with both unavailable and unknown availability.

Both new assertions failed against the original copy and passed after correction. Seven
before-and-after probes matched on status, group counts, displayed order, fit scores,
ranking factors, confidence and reasons, recovery destinations and nearest budget context.
Fourteen additional headless Edge checks covered these scenarios at 320px and 1440px. The
messages wrapped without clipping or horizontal overflow. The checks recorded no console
or page errors. These browser probes are separate from the permanent suite.

The catalogue, engine and rules matched their pre-correction SHA-256 fingerprints.
Application 1.2.0, rules 2.1.0, catalogue schema 1.0.0, questionnaire schema 3, state
schema 1, URL transport 1 and storage key `northstar.questionnaire-state.v1` are preserved.

Final local verification passed 194 focused Node tests, including 55 results and recovery
tests, and 332 Node tests overall. The two new results UI tests account for the increase.
All 53 JavaScript syntax checks and 183 Playwright executions passed, with 61 per viewport
project and zero retries. Catalogue validation returned zero errors. The Git diff check
passed after removal of a trailing blank line. The runner emitted its existing colour
environment warning. Actual 200% browser zoom, physical iPhone/Safari, VoiceOver and
Narrator remain outstanding.

## v1.3 questionnaire clarification verification

Local verification on 12 December 2026 used Checkpoint B from the merged and deployed Checkpoint A
commit `2421e16edc916ed961ade9214600d62005752118`.

The focused definition tests pin the three approved help strings and verify that selecting None
removes the Essential workload capability and memory thresholds while preserving an existing
£2,000 budget cap, a 512 GB storage minimum and workload preferences. Validation continues to
reject None combined with another must-have. Existing engine tests cover separate Flexible results,
Stretch results in the main ranking and the existing budget adjustment.

The browser tests verify all three fieldset accessible descriptions, a single Optional marker,
native keyboard selection and focus on Cancel and Save. At 320px all three help strings wrap
without horizontal overflow. The existing budget journeys still exercise cap refresh, strict,
flexible and stretch modes, the £4,500 boundary, omitted versus explicit no-limit answers,
Continue and Back, and completed edits with shared answers. Existing saved-session and share
journeys exercise the unchanged restoration paths.

A separate Node comparison loaded the base and current definitions in isolated processes. Across
244 scenarios combining four answer fixtures with all valid budget selections, complete
recommendation outputs, canonical stored bytes, shared URLs and parsed round trips matched byte
for byte. The question definitions and dependencies also matched after excluding the three
approved help fields. Two additional 320px browser probes restored a saved session and a share URL
generated from the pre-change definition. Both restored the same recommendation cards, preserved
saved bytes and URL on Cancel, and placed the help outside live regions.

| Local check | Observed result |
| --- | --- |
| Focused questionnaire definition tests | 13 passed |
| Focused questionnaire Playwright tests | 12 passed |
| Complete Node suite | 327 passed |
| JavaScript syntax checks | 53 files passed |
| Complete Playwright suite | 174 passed, 58 per project, 0 retries |
| `git diff --check` | Passed |

Browser verification used local headless Edge with emulated viewport widths. The Playwright runner
logged its existing `NO_COLOR` and `FORCE_COLOR` warning. Actual 200% browser zoom, physical
iPhone/Safari, VoiceOver and Narrator remain outstanding.

## v1.3 budget cap options correction verification

Local verification on 6 December 2026 used `fix/questionnaire-budget-cap-options` from
`7e5dda9303babe927ad5d57103f97a6fdb7979fb`, the deployed Comparison Summary baseline.

A local 320 × 844 Edge probe reproduced the defect before the renderer changed. With a £1,000
preferred budget, Maybe and a £2,000 maximum selected, raising the target to £2,500 cleared
the saved maximum. The form still offered £1,500, £2,000 and £2,500 alongside the valid choices.
Clicking the stale £2,000 option left no maximum checked. Continue advanced with only
`budgetTarget: "up-to-2500"` and `budgetMode: "flexible"` saved. Returning with Back refreshed
the options. Lowering the target to £1,000 then left the newly valid £1,500, £2,000 and £2,500
options missing until the next render.

The change handler previously compared visible control IDs alone. It now compares the visible
control IDs and their ordered option IDs through `getVisibleControls()` and
`getAvailableControlOptions()`, using state after reconciliation for the new choices.
When the structure changes, the existing render path restores focus to the selected radio
that triggered the change. The checked-state sync path handles changes that leave the option
lists intact. The existing clearing announcement runs once when reconciliation removes a cap.

Three browser cases cover the displayed IDs and accessible names separately from checked and
saved state. They cover raising and lowering the target, retaining a valid cap, clearing an
invalid cap, native radio arrow keys, focus, Continue, Back and the £4,500 boundary. That
boundary offers only **No absolute maximum**. Leaving the optional control unanswered omits
`absoluteBudget` from canonical state. Selecting **No absolute maximum** stores `no-absolute-limit`.
A completed result reopened from a share link exercises both Cancel and Save. Cancel preserves
saved bytes, the URL and the results, and returns focus to Edit budget. Saving a newly available
£1,500 cap refreshes the recommendations and the shared payload.

The focused suite failed all nine executions against the original renderer on exact option-list
assertions. Raising retained obsolete options, the £4,500 target still displayed numeric caps,
and lowering during a results edit omitted newly valid options. After the correction all nine
executions passed across desktop, tablet and mobile projects, with 320 × 844 reflow and keyboard
coverage in the mobile project.

| Local check | Observed result |
| --- | --- |
| Focused Playwright before the correction | 9 failed on stale option lists |
| Focused Playwright after the correction | 9 passed |
| `node --test` | 326 passed |
| `node scripts/check-javascript-syntax.mjs` | 53 JavaScript files checked, 0 failures |
| Complete Playwright suite | 171 passed, 57 per project, 0 retries |
| `git diff --check` | Passed |

Browser runs used isolated local headless Edge contexts. Playwright logged a benign warning about
both `NO_COLOR` and `FORCE_COLOR` being set. Actual 200% browser zoom, physical iPhone/Safari,
VoiceOver and Narrator remain outstanding.

For identical valid answers, the correction preserves recommendation rankings, scores, eligibility
and confidence, including strict, flexible and stretch budget semantics. Application `1.2.0`,
rules `2.1.0`, questionnaire schema `3`, state schema `1`, URL transport `1`, question and option IDs,
the catalogue, saved-state format and key, and canonical sharing remain intact. Decision Brief,
Blocked-result Recovery and Comparison Summary use their existing result and edit flows.

### Checkpoint A production verification

[PR #12](https://github.com/taufeeqahmed-dev/Apple-Product-recommender/pull/12) merged as `2421e16`.
The [Pages workflow](https://github.com/taufeeqahmed-dev/Apple-Product-recommender/actions/runs/49018648671)
passed 326 Node tests, 53 JavaScript syntax checks and 171 Playwright executions before deploying
that commit. The live questionnaire JavaScript matched the merged Git blob byte for byte. All ten
production smoke journeys passed in isolated desktop and 320px Edge contexts. They covered budget
cap changes, both no-limit representations, Save and Cancel, restoration, share adoption, Decision
Brief, Blocked-result Recovery and Comparison Summary. Existing release records and tags were
preserved, including `v1.2.0` at `63ff711`.

## v1.3 concise comparison summary verification

Verification completed: 20 October 2026

Developed on `feature/comparison-summary-v1.3` from synchronized `main` at `44ec4d1`, after merged
PR #10. The approved [Key differences implementation](comparison-summary.md) adds an optional pure
comparison presentation and a single-column summary above the existing full table.

The initial comparison checkpoint passed 25 helper tests and 309 Node tests. Source-isolation
hardening then passed 32 helper tests, 28 results UI tests and 316 Node tests. The table below records
verification after the currency/identity primitive-boundary correction; the earlier test/fixture
history and manual limitations remain preserved below.

| Check | Result |
| --- | --- |
| Focused comparison-summary helper tests | 41 passed, 0 failed |
| Results UI suite | 29 passed, including 8 new comparison tests |
| Complete `node --test` suite | 326 passed, 0 failed, 0 skipped, 0 cancelled |
| JavaScript syntax checks | 53 JavaScript files passed, 0 failed |
| Focused desktop comparison browser suite | 16 passed |
| New comparison browser coverage in complete run | 16 cases × 3 viewport projects = 48 passed |
| Complete desktop 1440×900 | 54 passed |
| Complete tablet 768×1024 | 54 passed |
| Complete mobile 390×844 | 54 passed |
| Complete Playwright suite | 162 passed, 0 failed, no retries |
| Additional malformed currency/ID browser probes | 2 passed at 320×844 |
| `git diff --check` | Passed |

Pure-helper coverage checks deterministic field/candidate/source ordering, detached deep immutability,
unchanged mutable inputs, two/three/single configurations, terminal outcomes, exact field source
coverage, recorded dates, minor-unit price differences and incompatible price contexts. It covers
missing evidence, supported equalities, mixed groups, third-candidate references to the group leader,
close rankings with High confidence, engine-generated stable-ID and compromise/price ties, a real
budget-adjustment case with a negative raw-fit gap, rare annotation contracts and conservative failures.
Synthetic catalogue/annotation fixtures are explicitly labelled tests, not production fact changes.

The source-isolation review reproductions confirmed that a mixed coverage array retained and froze a
caller-owned object, while an accepted mutable URL object could alter the returned summary. Before
the correction, three new helper regressions failed with missing expected rejection; the corrected
helper rejects malformed coverage and non-string URLs through the existing optional-summary boundary.
Seven added helper tests cover malformed/missing source fields, mixed/sparse coverage, URL objects,
unchanged and unfrozen caller inputs, detached immutable references, mutation after construction and
original source ordering/provenance. All eight existing valid scenario models are byte-for-byte
unchanged. The existing results UI fallback test now also covers both reported malformed-source cases.

The subsequent primitive-boundary audit reproduced boxed currency retention and freezing of its
caller-owned nested data. It also found the equivalent case where one boxed product ID was shared
across the candidate, engine match and catalogue record. Two primitive-string guards correct these
cases without coercion or upstream changes. Invalid currency omits unsafe price evidence; invalid
identity uses the existing optional-summary failure path.

Nine added helper tests check boxed/custom/non-string currencies, zero custom string conversions,
unchanged input property descriptors, unfrozen caller objects, disjoint input/output references,
post-construction mutation, valid GBP presentation and related primitive boundaries. Five of these
regressions failed before the guards were added; all 41 helper tests pass afterward. The audit also
checks market, amounts, dates, source coverage/URLs, configuration labels, group/classification/rank
identities, ranking text and optional facts. No other primitive-retention gap was found. All eight
valid scenario models again remain byte-for-byte unchanged.

One additional results UI test verifies unchanged full-table cells for both unsafe currency and ID
fixtures. Two automated browser probes inject these malformed inputs at the optional helper boundary
and confirm omission, unchanged table/results/Decision Brief, native Tab navigation/Escape focus restoration
and no console or page errors. No browser spec or production renderer changes were needed.

Recorded-DOM tests verify summary-before-table placement, H3/nested heading structure, distinct
fact/assessment labels, matching configuration/group/classification identities, unchanged table
cells/headers/caption, named keyboard-scroll region, native closed source disclosure, descriptive
links/dates, no duplicate IDs/live regions, missing facts and construction/rendering fallback.

Browser journeys verify two/three options, primary/stretch boundaries including one primary plus
two stretch alternatives, stretch-only and stretch-classified primary results, close rankings and
complete ties. They cover single-result behavior, existing Decision Brief preservation, Cancel,
saved-edit recalculation, local restoration, shared adoption and unchanged saved bytes/shared fragments
while opening/closing comparison. Optional helper failure leaves the existing table and results usable.
New journeys assert no console or uncaught page errors. Existing recovery, cancellation, adaptive
reconciliation, persistence, sharing and GitHub Pages subpath journeys also pass.

These are local automated headless Microsoft Edge checks with desktop/tablet/mobile viewport
emulation. The source disclosure keyboard case also runs at 320×844 with reduced motion emulated:
Tab/Enter opening, source-link reachability when open, Tab skipping hidden links after closing,
reopening, Escape/Close return focus, visible focus, unique IDs and at least 44×44 CSS px new targets
pass. The pre-existing comparison keyboard journey includes the new source summary in its Tab order
and retains scoped table scrolling. No summary live region or custom focus trap was added.

Automated layout checks and separately captured screenshots were inspected at 1440×900, 768×1024,
390×844 and 320×844. Configuration/assessment text wraps in one column; page, dialog and summary
show no horizontal overflow. The detailed table retains horizontal scrolling at tablet/mobile/320px
and fits the tested desktop viewport. Long configuration/source labels are covered by browser fixtures.
Screenshot inspection is visual evidence from an emulated browser, not a physical-device check.

An initial sandboxed browser launch stalled before test execution and was terminated; browser checks
then ran with the local server/Edge permitted. During test authoring, one desktop pass reported four
failed checks: an assumed first budget compromise, focus-style inspection of an unfocused control,
a Save fixture that correctly became budget-limited, and an artificial unbroken catalogue name causing
overflow in existing result cards outside the summary. Test expectations/fixtures were corrected;
the unbroken name wrapped inside the new summary, and no existing card behavior was changed. The
subsequent focused desktop run and complete suite above passed without retries. No reproducible
production defect or full-suite failure remains from those checks.

Actual 200% browser zoom, physical iPhone/Safari, VoiceOver, Narrator and other previously documented
manual/device checks remain outstanding. No production deployment, CI run, new Apple verification or
release verification is claimed by this local implementation checkpoint.

The engine, rules 2.1.0, catalogue, insight/Decision Brief contracts, recovery, PR #9 cancellation,
questionnaire schema 3, state schema 1, URL transport 1, persistence/share formats and application
version 1.2.0 are unchanged. No comparison metadata is serialized or persisted.

## v1.3 blocked-result recovery verification

Date: 18 October 2026

Developed on `feature/blocked-result-recovery-v1.3` from `main` at `5081aec` after merged PR #9.
The approved [recovery implementation](blocked-result-recovery.md) adds deliberate existing-answer
edit routes for `budget-limited` and `no-match`; no automatic relaxation or hypothetical preview exists.

The initial implementation checkpoint passed 15 recovery-model tests, 18 results UI tests,
265 Node tests, 49 syntax checks and 102 Playwright tests. The table below records verification
after correcting repeated edit entry, disclosure focus restoration and contradictory recovery evidence.

| Check | Result |
| --- | --- |
| Focused recovery-model tests | 24 passed, 0 failed |
| Focused results UI suite | 21 passed, including 9 recovery tests |
| Focused correction Playwright regressions | 4 cases × 3 viewport projects = 12 passed |
| Complete `node --test` suite | 277 passed, 0 failed, 0 skipped, 0 cancelled |
| JavaScript syntax checks | 49 JavaScript files passed, 0 failed |
| Recovery Playwright journeys | 16 cases × 3 viewport projects = 48 passed |
| Complete Playwright desktop 1440×900 | 38 passed |
| Complete Playwright tablet 768×1024 | 38 passed |
| Complete Playwright mobile 390×844 | 38 passed |
| Complete Playwright suite | 114 passed, 0 failed |
| `git diff --check` | Passed |

Pure-model tests cover deterministic ordering, detached deep immutability, unchanged mutable input,
exact failed-filter/answer references, supported question/control mappings, grouped/deduplicated
actions, strict/flexible/stretch budget limits, catalogue limitations, unavailable destinations,
inactive requirements, no actionable blockers and outcome separation. An availability-only engine
fixture proves that catalogue limitations do not create requirement-edit actions. Recorded-DOM tests
cover terminal-only rendering, heading/section semantics, exact editor callback targets and return
buttons, grouped native disclosure, fallback and placement before answer review.

The added evidence regressions rejected the earlier implementation before the correction. They now
cover answer/profile mismatches and contradictory filter thresholds for all seven supported codes,
plus negative/non-finite or inconsistent budget amounts, product references, exclusion prices,
non-budget failures and preferred targets. Unsafe claims/actions are omitted without replacing
evidence. All eight representative valid models (multiple, storage, screen, weight, monitors and
strict/flexible/stretch budgets) remained byte-for-byte identical across this correction.

The repeated-action and closed-disclosure browser regressions also failed before their fixes and
pass afterward. Tests verify disabled result-edit controls and guarded synthetic/stale clicks,
unchanged active drafts, cancellation, later editing, and focus on a visible origin, closed summary
or current heading after replacement. Open, closed and reopened disclosure cases retain logical Tab
navigation at 320px. Recorded-DOM tests cover the non-live editing instruction and evidence rejection
while retaining the original terminal explanation and general answer editors.

Playwright exercises budget and storage recovery, grouped must-have edits with dependent-answer
clearing, direct weight/screen/monitor edits, unchanged Save, restored/shared terminal results,
cancellation and optional-model failure. Cancellation checks preserve saved bytes, shared fragments,
generated links, original terminal content and announcement text, with no draft persistence writes.
A grouped cancellation also restores the original dependent Essential answers. An instrumented
browser-only engine counter confirms unchanged Save recalculates exactly once. Existing successful
recommendations, Decision Brief, editing, cancellation, persistence and sharing regressions pass.

These are local automated headless Microsoft Edge tests using desktop/tablet/mobile viewport
emulation. The new keyboard journey also runs at 320×844 with reduced motion emulated: native
disclosure open/close, keyboard reachability and hidden-control skipping, visible focus, originating
action or closed-summary focus after cancel, results-heading focus after save, unique IDs, at least
44×44 CSS px new targets and no horizontal overflow pass. Recovery journeys assert no console or
uncaught page errors. The full correction suite passed without retries or timeout failures.
At the initial implementation checkpoint, desktop and 320px screenshots of the multiple-blocker
panel were inspected for wrapping and single-column presentation. Supporting answer references stay
in the model; the panel displays concise requirement summaries instead of repeating full answers.

Actual 200% browser zoom, physical iPhone/Safari, VoiceOver, Narrator and other previously documented
manual/device checks remain outstanding. Viewport emulation and screenshot inspection are not
physical-device or assistive-technology evidence. This checkpoint is not production or release
verification.

Only downstream recovery orchestration, rendering and styling change production behaviour. The
engine, rules 2.1.0, catalogue, questionnaire definition/profile/state, insight and Decision Brief
modules, persistence, schemas, URL transport, shared payloads and application version 1.2.0 are
unchanged. PR #9's cancellation implementation is reused without another state change.

## Completed edit cancellation prerequisite verification

Historical pre-commit verification checkpoint: 4 October 2026

Branch: `fix/completed-edit-cancellation-v1.3`, from synchronized `main` at `0cc984c`.
The fix is implemented, committed and pushed; PR #9 records its integration history.
At this prerequisite checkpoint, blocked-result recovery had not begun.

The focused regression failed before the fix: cancelling a budget edit restored the original
completed answers but left `currentQuestionId` at `budget`. `createQuestionnaireState` rejected
reconstruction with `invalid-complete-current-question`. The same regression passes after extracting
the existing final-visible-question positioning into one helper used by both `finishEditing` and
`cancelEditing`; cancellation selects that position from the restored original answers.

| Check | Result |
| --- | --- |
| Focused questionnaire-state suite | 13 passed, 0 failed, including 7 new regressions |
| Focused saved/shared cancellation browser cases | 2 cases × 3 viewport projects = 6 passed |
| Complete `node --test` suite | 244 passed, 0 failed, 0 skipped, 0 cancelled |
| `node scripts/check-javascript-syntax.mjs` | 45 JavaScript files passed, 0 failed |
| Playwright desktop 1440×900 | 22 passed |
| Playwright tablet 768×1024 | 22 passed |
| Playwright mobile 390×844 | 22 passed |
| Complete Playwright suite | 66 passed, 0 failed |
| `git diff --check` | Passed |

Unit coverage verifies unchanged original answers, complete status, no pending change, the final
visible question, byte-identical canonical serialization, valid sharing and identical generated
share URLs. Draft cases include hidden budget controls, cleared activities after changing primary
uses, changed activities, a cleared exact-screen Essential after changing screen preference, hidden
Essential details and a newly revealed detail with a temporary edit position.

The browser regressions exercise saved-session restoration and shared-state adoption before editing.
They verify no questionnaire storage writes during draft editing/cancellation, unchanged stored bytes
and active URL, unchanged recommendation-card content and open Decision Brief, retained results
announcement text, keyboard cancellation returning focus to the originating edit button, and an
identical copied share link after cancellation. Reload/resume or shared adoption still restores the
original results. Existing successful edit/save and Decision Brief regressions also pass.

The initial shared-case test setup used fragment-only navigation, which did not reload the document
or run startup import. Loading the shared link in a new document corrected that test assumption;
no production sharing change was needed. The focused rerun and full browser suite pass.

Only questionnaire-state positioning changed in production. Schemas, serialization, persistence
keys, URL transport, recommendation logic, product data, Decision Brief rendering and release
metadata remain unchanged. The table above records historical local automated Edge/viewport checks,
not deployment or physical accessibility evidence. Actual 200% zoom, VoiceOver, Narrator and physical iPhone/Safari
verification remain outstanding.

Committed implementation checkpoint: [PR #9 CI passed on 14 October 2026](https://github.com/taufeeqahmed-dev/Apple-Product-recommender/actions/runs/38565953306)
for `be10d5be13493971546b647d13cba0a1482d73af`, with **244 Node tests**, **45 JavaScript syntax checks**
and **66 Playwright tests** passed. This CI evidence supplements the historical pre-commit results
above; it does not replace the outstanding manual checks.

## v1.3 Decision Brief verification

Date: 3 October 2026

Developed on `feature/decision-brief-v1.3`, from synchronized `main` at `9054c08` after merged PR #7.
PR #8 records this phase's integration history.

### Historical pre-commit verification checkpoint

The following local results were captured before the separately approved first visible Decision
Clarity implementation was committed. They remain historical verification evidence, not a
deployment, CI run or v1.3 release assessment.

| Check | Result |
| --- | --- |
| New focused presentation tests | 26 passed, 0 failed |
| New rendered-card content tests | 6 passed, 0 failed |
| Focused presentation and complete results-UI unit suites | 38 passed, 0 failed |
| Complete `node --test` suite | 237 passed, 0 failed, 0 skipped, 0 cancelled |
| `node scripts/check-javascript-syntax.mjs` | 45 JavaScript files passed, 0 failed |
| Playwright desktop 1440×900 | 20 passed |
| Playwright tablet 768×1024 | 20 passed |
| Playwright mobile 390×844 | 20 passed |
| Complete Playwright suite | 60 passed, 0 failed |
| New Decision Brief browser cases | 8 cases × 3 viewport projects = 24 passed |
| Existing browser cases with result-presence assertions updated | 36 passed |
| `git diff --check` and new-file whitespace review | Passed |
| Insight contract, engine/profile/rules, catalogue, schemas, persistence, URLs and version metadata | Unmodified |

Presentation tests cover deterministic/frozen/detached output, exact results with no or minor
compromise, closest/major compromise, primary and stretch-only leaders, exact same-group runner
references, single results, close ranking, neutral stable-ID ties, Moderate/Low qualification,
multiple target-attaining workload contributors, optional missing provenance, recorded sources/dates
and all terminal outcomes. Eight representative scenarios also preserve complete engine output
before/after presentation and after fresh calculation. Existing pinned engine-output regressions
remain unchanged. Rendered-card tests verify leader-only placement, H4 structure, native closed
disclosure, labels, no duplicated leader reason/compromise blocks and legacy fallback.

The new browser cases cover normal completion, exact/closest/stretch-only results, native keyboard
Enter/Space disclosure operation, save versus cancel edits, restoration/shared-state/reload rebuilds,
absence of evidence in saved state, and synthetic insight and presentation failures retaining valid
recommendations. Every case checks runtime errors. The narrow-layout case explicitly uses 320×844
with reduced-motion emulation and checks page/brief containment, automatic scroll behaviour and
44×44 CSS px minimum source-link/summary targets. Existing no-match, restart, restore, refresh and
shared-complete journeys also assert brief presence or absence as appropriate.

The first browser run found an incorrect keyboard-test assumption that the disclosure was the first
Tab stop after the results heading; the existing restart control comes first. The test now follows
normal Tab order. No production change was needed. The complete rerun passed all 60 tests.

### Local visual and keyboard checks

The Codex in-app Chromium browser was used against the local preview, separately from the automated
Edge suite. A study/documents, moderate-multitasking, portable 13-inch, strict £1,500 and 256 GB
scenario was completed through the visible questionnaire. The resulting Exact leader retained its
two engine reasons, neutral no-significant-compromise wording and existing tie/close-ranking text.

- At 1440×900, the brief remains vertical inside the emphasized leader; existing headings and
  results-heading focus are preserved. Enter opens and Space closes the native disclosure while
  retaining summary focus; the existing visible focus outline remains present.
- At 768×1024, the open disclosure and longer runner configuration wrap inside the card.
- At 390×844 and 320×844, product/configuration, reason, evidence and source text wrap without
  truncation or horizontal page/brief overflow. The 320 px summary measured 197×46.39 CSS px;
  visible source links measured 197 px wide and at least 62.38 px high.
- Recorded verification and price snapshot dates remain 31 July 2026; links use descriptive Apple
  source text. No Apple page was re-verified for this phase.

Actual 200% browser zoom could not be activated in the available in-app browser: zoom shortcuts
left viewport width and pixel ratio unchanged, and no zoom control was exposed. It remains an open
manual check. Reduced-motion behaviour is covered by Playwright, not a manually changed OS setting.
No physical-device, Safari/WebKit, screen-reader, production smoke or new Lighthouse result is claimed.

### Committed-branch verification checkpoint

The committed implementation at `fc0d759` passed PR #8 CI:
[Pull request CI run 37133211769](https://github.com/taufeeqahmed-dev/Apple-Product-recommender/actions/runs/37133211769).
The logs confirm **237 Node tests passed**, **45 JavaScript syntax checks passed** and **60 Playwright
tests passed**. The final review also confirmed `git diff --check` passed for that committed branch.
CI uses Chromium with desktop, tablet and mobile viewport emulation; these checks do not replace
manual accessibility or physical-device verification. Actual 200% browser zoom, VoiceOver,
Narrator/Windows screen reader and physical iPhone/Safari checks remain outstanding.

## v1.3 pure insight layer verification

Date: 1 October 2026

Historical branch: `feature/recommendation-insights-v1.3`; the approved pure phase is committed and
merged through PR #7. At that phase there was no application wiring or visible insight UI. The
following remain its local results, not a deployment or v1.3 release assessment.

| Check | Result |
| --- | --- |
| New focused insight unit tests | 30 passed, 0 failed |
| New complete-engine scenario regressions | 8 passed, 0 failed |
| Focused insight and recommendation-quality suites, including existing quality tests | 49 passed, 0 failed |
| Complete `node --test` suite | 205 passed, 0 failed, 0 skipped, 0 cancelled |
| `node scripts/check-javascript-syntax.mjs` | 42 JavaScript files passed, 0 failed |
| Existing Playwright desktop 1440×900 | 12 passed |
| Existing Playwright tablet 768×1024 | 12 passed |
| Existing Playwright mobile 390×844 | 12 passed |
| Complete existing Playwright suite | 36 passed, 0 failed |
| `git diff --check` and new-file whitespace review | Passed |
| Application, product, rules, questionnaire, persistence, URL and version paths | Unmodified |

The new unit tests verify deterministic ordering independently of object-key insertion order;
deep freezing, detached output and unchanged inputs; resolvable evidence and source provenance;
workload contributor traceability; hard versus soft requirements; engine-ordered reasons and
compromises; exact/closest/stretch and single-candidate results; same-group-only runner comparison;
negative raw-fit gaps under budget adjustment; tied/close results; non-predictive refinements; all
four terminal statuses; hidden-answer rejection; and unsupported/inconsistent contract failures.

The eight scenario fixtures cover everyday study/portability, Docker/local databases, cybersecurity
VMs, creative photo/video, Essential workload, a portability compromise, uncertain answers and a
close ranking. Readable expectations and pinned complete-engine JSON digests preserve every rank,
score, exclusion, confidence and explanation from the unchanged `c133db9` baseline. Tests also
compare full engine output before/after building insights and after a fresh calculation.

The builder is called directly by these tests. Existing local Edge browser journeys confirm the
unchanged application's questionnaire, results, sharing, persistence, keyboard and viewport
regressions still pass. They do not validate a future insight interface. No new UI/browser tests,
production smoke checks, Lighthouse measurements, physical-device checks or assistive-technology
results are claimed. The historical v1.2 evidence and outstanding manual limitations below remain
unchanged. See [the insight contract](recommendation-insights.md) for data shapes and ordering.

## v1.2 release verification

Automated verification date: 29 August 2026

Production smoke-test date: 31 August 2026

Final UX-polish production smoke confirmation: 18 September 2026

Release source: `main`; PR #3 introduced the main v1.2 feature set and PR #4 added the final UX
polish, with both deployed through GitHub Pages

Release-finalisation documentation: complete and merged into `main` through PR #5

Status: v1.2.0 is the current stable production release, formally tagged and published as the GitHub
Release `Northstar v1.2.0` on 21 September 2026. Outstanding verification limitations remain below.

### Automated results

| Check | Result |
| --- | --- |
| Complete `pnpm test` suite | 167 passed, 0 failed, 0 skipped, 0 cancelled |
| `pnpm check:syntax` | 39 JavaScript files passed, 0 failed |
| Playwright desktop 1440×900 | 12 passed |
| Playwright tablet 768×1024 | 12 passed |
| Playwright mobile 390×844 | 12 passed |
| Complete Playwright suite | 36 passed, 0 failed |
| `git diff --check` | Passed |
| Protected `js/products.js` and `sources/` diff | Empty |

The 167-test suite covers the v1.1 catalogue, schema, migration, recommendation-engine and quality
baseline plus v1.2 canonical serialization, separate partial/complete validation, size boundaries,
dangerous object shapes, malformed/tampered state, persistence failures, trusted restoration,
versioned URL transport, startup precedence, deterministic sharing and Clipboard API outcomes.

### Manual production smoke verification

Production URL:
[https://taufeeqahmed-dev.github.io/Apple-Product-recommender/](https://taufeeqahmed-dev.github.io/Apple-Product-recommender/)

The following checks were performed manually against the deployed production application. They are
separate from the automated Node, Playwright and Lighthouse results recorded elsewhere in this
report:

- homepage loading;
- completing the questionnaire;
- reloading partial progress and choosing Continue where you left off;
- viewing recommendation results;
- using Share results and Copy link;
- opening a shared link in a fresh browser context;
- recovering from a malformed shared link while keeping the application usable;
- reviewing the responsive layout at 390×844; and
- completing a keyboard-only navigation smoke journey.

A final manual production smoke check after PR #4 separately confirmed that:

- **Keep my saved questionnaire** appears correctly on the deployed shared-questionnaire panel; and
- at mobile width, **Close sharing** is positioned directly beneath the **Share this result** heading
  as intended.

These checks establish only the listed production journeys. They do not establish the pending
physical-device, assistive-technology, browser, Clipboard fallback or production Lighthouse results.

### Integrated browser journeys

The same 12 browser cases run in every viewport project. Together they verify:

- a fresh adaptive questionnaire, required errors, dependency clearing and no-match result;
- completed results, Share results, keyboard-only Copy link and polite success status;
- missing/rejected clipboard behavior through a labelled, focused and selected readonly fallback;
- partial save → reload → Continue → finish with restored answers → reload → Start again → no later
  resume;
- complete save → reload → current recommendation recalculation;
- confirmed Restart clearing and cancelled Restart preservation;
- partial share import and continuation at the validated adaptive step;
- complete share import, recalculation, imported-state notice, answer editing, canonical local
  persistence/share-fragment refresh and top-three comparison after the edit;
- valid URL precedence over different local progress with explicit adoption wording;
- invalid-link recovery without payload echo or local-state loss; and
- import/export at `/apple-product-recommender/` as well as the local root.

Result cards, answer review, comparison, resume/adoption/recovery panels, sharing and long-URL fallback
remain within the page at 1440×900, 768×1024 and 390×844. The automated Copy link target is at
least 44 px high; the 320×800 reflow review measured both sharing controls at 46–53 px high. The
comparison table, rather than the page, owns horizontal scrolling at tablet/mobile widths.
No console errors or uncaught page errors were recorded.

### Keyboard, focus and semantics

Automated flows verify native controls and deliberate focus for validation errors, adaptive steps,
Continue, Start again, result headings, answer editing, comparison open/close/Escape, restart
confirmation/cancellation, shared adoption/recovery, Share results, Copy link, fallback selection and
Close sharing. Named regions, headings, fieldsets/legends, labels/help, table headers and polite live
regions are asserted where applicable. No custom focus trap is introduced.

A local rendered review also inspected the imported-result share panel at the normal browser size and
at a 320×800 viewport, used as a practical 400% reflow equivalent for a 1280 px layout. The 320 px
state had no page-level horizontal overflow; the share panel remained inside the viewport and its
controls measured approximately 46–53 px high. Reduced-motion rules and visible-focus styling remain
present. This is not a substitute for browser zoom with assistive technology.

### Lighthouse

Accepted local reports ran against `http://127.0.0.1:4180/` with Lighthouse 13.4.1 and installed
Microsoft Edge 153.0.4234.8:

| Run | Performance | Accessibility | Best Practices | SEO |
| --- | ---: | ---: | ---: | ---: |
| v1.2 mobile | 93 | 100 | 100 | 100 |
| v1.2 desktop | 94 | 100 | 100 | 100 |

Both JSON reports were written outside the repository and verified to contain the requested/final
URL, timestamps, Lighthouse version, Edge user agent, category data and scores. After report
generation, the CLI returned the same Windows temporary-profile cleanup `EPERM` documented for the
earlier v1.1 audits. The cleanup warning does not change the completed audit evidence. Production
Lighthouse has not been run and remains unclaimed.

### URL-length measurements

Lengths use the production repository-subpath base URL:

| Valid state fixture | Total URL | Encoded payload | Canonical state |
| --- | ---: | ---: | ---: |
| Empty initial partial | 235 characters | 160 characters | 120 UTF-8 bytes |
| Realistic adaptive partial | 463 characters | 388 characters | 291 UTF-8 bytes |
| Typical complete | 625 characters | 550 characters | 412 UTF-8 bytes |
| Broadest current valid complete | 1,234 characters | 1,159 characters | 869 UTF-8 bytes |

The encoded bound remains 5,462 payload characters and the decoded bound remains 4,096 UTF-8 bytes.
The current valid fixtures leave substantial headroom, so Phase 5 adds no compression or transport
change.

### Privacy and hostile-input evidence

Local-state tests confirm the fixed namespaced key, canonical decision-state-only writes, no
recommendation/product/display data, unavailable/throwing storage handling and corruption cleanup.
URL tests reject malformed base64url and UTF-8, oversized payloads, unsupported versions, unknown or
stale IDs, duplicates, impossible dependencies, prototype-related keys, arbitrary HTML and injected
recommendation/product fields. Browser tests confirm rejected link content is not echoed and valid
local state remains untouched.

Visible copy and documentation state that local progress stays in the current browser/device, has no
account/cloud sync and is not secure storage. Share copy states that anyone with the link can recover
the encoded choices; encoding is not encryption. Accounts, browser metadata, recommendations,
scores, confidence and product facts are absent, and recommendations are recalculated after restore.

### Manual checks still pending

The following were not completed locally and remain explicit release gates or documented
limitations:

- Safari on a target iPhone in portrait and landscape;
- physical iPhone touch targets, Dynamic Type/system text sizing and long-URL fallback;
- VoiceOver on iPhone and macOS/Safari;
- Narrator or another representative Windows screen reader;
- a complete physical-keyboard/device journey including Shift+Tab, Escape, manual copy and
  comparison scrolling beyond the completed production keyboard smoke;
- current Chrome and Firefox smoke tests where available;
- JavaScript-disabled and module-load-failure behavior; and
- deployed Start again and Restart persistence clearing;
- deployed Clipboard manual fallback;
- editing/comparison after a deployed shared-link import;
- deployed partial shared-link import and local/shared precedence;
- preservation of a separate valid local session after malformed-link recovery;
- deployed privacy-copy and console review; and
- production Lighthouse mobile and desktop.

Automation, viewport emulation, local Edge and Lighthouse do not establish these results.

## Historical v1.1 Phase 5 report

Date: 7 August 2026

Branch: `feature/adaptive-questionnaire-v1.1`

Status: focused questionnaire-simplification review candidate; not committed, pushed, merged,
tagged or deployed; release preparation paused

## Acceptance targets

- Preserve all unit, catalogue, migration, engine and recommendation-quality coverage.
- Add repeatable browser tests without adding a production dependency or framework.
- Exercise 1440×900 desktop, 768×1024 tablet and 390×844 mobile viewports.
- Preserve keyboard operation, deliberate focus, semantic structure and responsive containment.
- Reach at least 90 Performance and 95 Accessibility, Best Practices and SEO in valid local
  Lighthouse runs.
- Keep `js/products.js`, verified Apple facts and `sources/` unchanged.
- Prove every schema-3 journey contains seven to nine steps and unsupported legacy answers cannot
  affect ranking or confidence.

Automation does not substitute for physical-device and assistive-technology testing. Those checks
remain explicit rather than being marked complete from emulation.

## Test environment

| Tool | Version/use |
| --- | --- |
| Operating system | Windows |
| Node.js | 24.14.0 |
| pnpm | 11.16.0 |
| Playwright Test | 1.62.0, development-only |
| Local browser | Microsoft Edge 151.0.4129.21 via Playwright Chromium API |
| Lighthouse | 13.4.1 using the same installed Edge executable |

GitHub Actions uses Node 24, frozen pnpm dependencies and Playwright Chromium installed in the CI
job. The production Pages artifact still contains only static site files.

## Automated verification

| Check | Result |
| --- | --- |
| Full `node --test` suite | 67 passed, 0 failed, 0 skipped, 0 cancelled |
| v1/v2 compatibility and migration tests within the suite | 5 passed, 0 failed |
| Recommendation-quality tests within the suite | 11 passed, 0 failed |
| JavaScript `node --check` scan | 30 files passed, 0 failed |
| Playwright browser suite | 9 passed, 0 failed |
| Protected product/schema paths | Unmodified |
| Read-only `sources/` directory | Unmodified |

The 67-test suite covers:

- exact product IDs, dated prices, facts, official sources, schema validation and immutability;
- independent application, questionnaire-schema and rules versions;
- declarative visibility, reconciliation, hidden-answer rejection and adaptive state;
- deliberate migration of v1 fixtures and the former schema-2 state, including dropped concepts;
- seven core steps, nine-step maximum and tailored one/two-use activity options;
- granular activity and essential-detail dependency clearing;
- strict/flexible/stretch budget boundaries and budget-limited outcomes;
- essentials-only workload, memory, weight, screen and verified-display filtering;
- removal and non-influence of legacy battery, connection and ownership answers;
- deterministic ranking, ties, classifications, confidence and explanations;
- representative exact, closest, stretch, budget-limited and genuine no-match cases; and
- right-sized university, programming, cybersecurity/virtual-machine, photo/video and demanding
  development scenarios, plus monotonic hard-requirement behavior.

## Playwright browser coverage

The Playwright configuration starts the dependency-free local static server, uses one isolated page
per test and runs the same three tests in every viewport project.

| Project | Viewport | Tests | Result |
| --- | ---: | ---: | --- |
| Desktop | 1440×900 | 3 | Passed |
| Tablet | 768×1024 | 3 | Passed |
| Mobile | 390×844 | 3 | Passed |
| **Total** | — | **9** | **9 passed, 0 failed** |

### Streamlined branching and no-match test

- Initial “Getting to know your needs” state with an associated `Step 1 of 7` accessible detail.
- Required-answer alert, `aria-invalid` behavior and focus on the first invalid radio.
- One tailored activity step with programming/cybersecurity shared options shown once.
- Back navigation and preserved multi-select activity answers.
- Removing study clears only its obsolete activity while preserving programming selections.
- Calm stage labels with exact seven-to-nine-step values retained for assistive technology.
- One contextual message after leaving Essentials without repeatedly announcing changing totals.
- A genuine conflicting weight/display path explains its blockers and renders no confidence panel.
- No console or uncaught page errors.

### Results editing test

- Completion focus on the results heading.
- Grouped primary-use editing and heading focus.
- Clearing/announcing a newly irrelevant activity selection.
- Required activity completion after an edited use invalidates the previous activity.
- Compact refreshed answer summaries without stale state.
- Storage editing and essential maximum-weight addition/removal.
- Dependent weight detail clearing when Essentials returns to “None”.
- No console or uncaught page errors.

### Results and comparison test

- High/Moderate/Low threshold documentation for eligible rankings.
- Exact, closest and stretch-budget classification explanations.
- A visually dominant first recommendation with responsive single-column reflow.
- Confidence and classification diagnostics inside a closed-by-default native disclosure.
- Per-product score and ranking detail inside native closed-by-default disclosures.
- Three semantic recommendation articles and lower-rank explanations.
- Keyboard-only Tab/Enter opening, Escape closing and close-button operation.
- Focus on dialog title when opened and comparison trigger when closed.
- Named scrollable comparison region, four column headers and correct row-group scope.
- Horizontal table scrolling at tablet/mobile widths and containment at desktop width.
- Dialog within the viewport and no page-level horizontal overflow in all projects.
- No console or uncaught page errors.

## Lighthouse

Accepted audits ran against the verified local Phase 5 candidate at
`http://127.0.0.1:4180/`. Before each accepted audit, the response was confirmed as HTTP 200 with
Northstar's title, meta description and `<main>` landmark. Reports were saved outside the repository.

| Run | Performance | Accessibility | Best Practices | SEO |
| --- | ---: | ---: | ---: | ---: |
| Local v1.1 mobile | 100 | 100 | 100 | 100 |
| Local v1.1 desktop | 100 | 100 | 100 | 100 |
| Deployed v1.1 mobile | Pending reviewed deployment |
| Deployed v1.1 desktop | Pending reviewed deployment |

Lighthouse wrote valid JSON reports, then its Windows browser launcher returned a temporary-profile
cleanup `EPERM` while trying to remove its already-used temporary directory. The same known cleanup
behavior occurred after both accepted reports and does not change their URL, timestamps, audit data
or category scores.

An earlier report on port 4174 was rejected because that port was already occupied by an unrelated
directory-listing server. It is not part of the results above.

Accepted report locations outside the repository:

- `northstar-v1.1-lighthouse-mobile.json`
- `northstar-v1.1-lighthouse-desktop.json`

Production scores are intentionally unclaimed until the reviewed branch is merged and Pages deploys.
These local Lighthouse results predate the schema-3 simplification and are retained only as prior
Phase 5 evidence. Lighthouse has not yet been rerun for this focused revision because release
preparation is paused.

## Accessibility review

Automated and rendered checks confirm:

- one main landmark, logical headings, fieldsets, legends and native controls;
- associated help/error text and polite adaptive/result status regions;
- plain-language control labels with selection rules and requirement clarifications associated through
  `aria-describedby`;
- calm visible progress stages with accurate seven-to-nine-step values exposed to assistive technology;
- native grouped checkboxes for tailored activities and Essential requirements;
- one contextual essential-detail announcement after leaving Essentials rather than repeated total-change announcements;
- deliberate focus on questions, invalid controls, results and dialog title;
- focus restoration after comparison closes;
- no positive `tabindex` values;
- keyboard-operable dialog and horizontally scrollable comparison region;
- verified facts separated from Northstar assessments;
- evaluated-evidence confidence and classifications behind a secondary disclosure for eligible results;
- no confidence panel for terminal outcomes, which explain blocking requirements instead;
- responsive containment and no page-level horizontal overflow; and
- reduced-motion and visible-focus CSS retained.

## Manual verification still required

These checks require hardware, browsers or assistive technology not genuinely represented by the
automated environment:

- Safari on the target iPhone in portrait and landscape.
- Dynamic Type/system text sizing and touch-target behavior on a physical phone.
- VoiceOver on iPhone through branching, validation, edits, comparison and restart.
- VoiceOver on macOS/Safari where available.
- Narrator or another representative Windows screen reader through the same flow.
- A complete physical-keyboard journey including Shift+Tab, Escape and horizontal comparison scroll.
- Current Chrome and Firefox smoke tests where installed.
- JavaScript-disabled and module-load-failure fallback in a user-controlled browser.
- Deployed v1.1 smoke tests, internal asset paths and production Lighthouse after approval/merge.

Record browser/device versions, date, result and any accepted limitation in
`docs/release-v1.1.md` before marking the corresponding release item complete.

## Known limitations

- Playwright viewport projects are emulations, not physical devices.
- Local Edge coverage does not establish Safari/WebKit or screen-reader behavior.
- Lighthouse audits the initial page state, while interactive accessibility is covered separately by
  Playwright and still requires representative assistive-technology checks.
- Product facts/prices remain a dated snapshot and were not re-verified in Phase 5.
- The historical v1.1 Phase 5 report predates v1.2 sharing; current coverage is recorded in the
  addenda below.

## Focused revision conclusion

All updated unit, syntax and browser checks available in this environment pass. Verified product
facts, product schema and suitability matrices remain unchanged. Questionnaire schema 3 and rules
2.1 are deliberate behavior changes described in `docs/algorithm.md`. Release preparation remains
paused, and the revision must be reviewed before any commit or push.

## v1.2 Phase 2 verification addendum

Date: 29 August 2026

Historical implementation branch: `feature/shareable-results-v1.2`

Status: historical Phase 2 evidence; subsequently merged through PR #3 and deployed in v1.2.0

| Check | Result |
| --- | --- |
| Complete `node --test` suite | 130 passed, 0 failed, 0 skipped, 0 cancelled |
| New Phase 2 unit tests | 21 passed, 0 failed |
| JavaScript syntax scan | 34 files passed, 0 failed |
| Playwright browser suite | 15 passed, 0 failed |
| New Phase 2 browser cases | 2 cases × 3 viewport projects = 6 passed |
| `git diff --check` | Passed |

The new unit coverage exercises canonical partial/complete saves, duplicate-write avoidance,
canonicalization on load, trusted restoration, recommendation recalculation, removal of transient
and protected data, most-recent-save behavior, malformed/unsupported/stale data and every
read/write/remove/unavailable-storage failure path.

The browser additions run at 1440×900, 768×1024 and 390×844. They cover an explicit resume prompt,
browser/device-only privacy wording, keyboard Continue and Start again activation, deliberate focus,
restored adaptive progress, completed-session recalculation, cancelled-restart preservation and
confirmed-restart clearing across reloads. The prior branching, editing, comparison, result and
responsive tests continue to pass in all projects.

Playwright viewport projects do not replace manual review with Safari, physical mobile devices or a
representative screen reader. Browser settings that refuse both removal and replacement of existing
site data also require manual confirmation of the displayed failure message.

## v1.2 Phase 3 verification addendum

Date: 29 August 2026

Historical implementation branch: `feature/shareable-results-v1.2`

Status: historical Phase 3 evidence; subsequently merged through PR #3 and deployed in v1.2.0

| Check | Result |
| --- | --- |
| Complete `node --test` suite | 155 passed, 0 failed, 0 skipped, 0 cancelled |
| New Phase 3 unit tests | 25 passed, 0 failed |
| JavaScript syntax scan | 37 files passed, 0 failed |
| Playwright browser suite | 30 passed, 0 failed |
| New Phase 3 browser cases | 5 cases × 3 viewport projects = 15 passed |
| `git diff --check` | Passed |

The Phase 3 unit coverage exercises partial/complete export, deterministic transport, canonical
round trips, malformed base64url and UTF-8, independent transport/state compatibility, encoded-size
bounds, hostile IDs and object fields, adaptive inconsistencies, recommendation recalculation,
URL-before-local startup precedence, deliberate canonical persistence and repository-subpath/query
preservation.

Browser coverage opens generated partial and complete links in fresh contexts, verifies explicit
adoption and current recommendation calculation, preserves different local progress until adoption,
recovers from invalid links without exposing their payload, and serves/imports the same state from
`/apple-product-recommender/`. All five cases run at desktop, tablet and mobile viewports alongside
the Phase 2 and v1.1 regression journeys.

The minimal Phase 3 adoption/recovery controls use native buttons and named regions with deliberate
focus after interaction. Manual screen-reader and physical-device testing remain outside the
completed release evidence; the listed production shared-link smoke checks are recorded above.

## v1.2 Phase 4 verification addendum

Date: 29 August 2026

Historical implementation branch: `feature/shareable-results-v1.2`

Status: historical Phase 4 evidence; subsequently merged through PR #3 and deployed in v1.2.0

| Check | Result |
| --- | --- |
| Complete `node --test` suite | 167 passed, 0 failed, 0 skipped, 0 cancelled |
| New Phase 4 unit tests | 12 passed, 0 failed |
| JavaScript syntax scan | 39 files passed, 0 failed |
| Playwright browser suite | 36 passed, 0 failed |
| New Phase 4 browser cases | 2 cases × 3 viewport projects = 6 passed |
| `git diff --check` | Passed |

The Phase 4 unit coverage verifies complete-state eligibility, rejection of partial UI export,
delegation to the canonical Phase 3 format, deterministic generation, Clipboard API success,
unavailable and rejected Clipboard behavior, fallback presentation, trusted wording and readonly
URL-field semantics.

The two browser additions cover keyboard-only opening and copying with polite success feedback, and
a rejected Clipboard API followed by a labelled, focused and selected manual-copy field. Both run at
1440×900, 768×1024 and 390×844 and assert comfortable button height and page/panel/field
containment. Existing Phase 3 browser journeys now also verify the complete imported-state notice,
partial imported-state guidance, local/shared-state explanation and friendly invalid-link recovery.

A local visual pass at the default desktop viewport and 390×844 confirmed the share panel follows
the answer review, remains secondary to the recommendation and introduces no page-level horizontal
overflow. Automation and viewport inspection do not replace VoiceOver/Narrator, 200–400% zoom,
Safari or physical-device checks, which remain unclaimed after release.
