import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";

import { productCatalogue } from "../js/products.js";
import { recommendMacBooks } from "../js/recommendation-engine.js";
import { buildRecommendationRecovery } from "../js/recommendation-recovery.js";
import { buildRecommendationInsights } from "../js/recommendation-insights.js";
import { insightScenarios } from "./fixtures/recommendation-insight-scenarios.js";
import {
  cloneAnswers,
  demandingCodingAnswers,
  everydayPortableAnswers,
  noMatchAnswers,
} from "./fixtures/questionnaire-scenarios.js";

function recommend(answers) {
  return recommendMacBooks({ catalogue: productCatalogue, answers: cloneAnswers(answers) });
}

// The engine reads only the catalogue date and availability among the R1 changes.
const historical = structuredClone(productCatalogue);
historical.verifiedOn = "2026-07-31";
const retired = "macbook-pro-14-m5-10cpu-10gpu-16gb-1tb";
historical.products.find(p => p.id === retired).availability.status = "available";

for (const { id, answers, expected } of insightScenarios) {
  test(`historical engine digest and current insights: ${id}`, () => {
    const output = recommend(answers);
    const before = structuredClone(output);
    const original = recommendMacBooks({ catalogue: historical, answers: cloneAnswers(answers) });
    // Preserve the full pre-insights engine baseline, including exclusions and annotations.
    assert.equal(createHash("sha256").update(JSON.stringify(original)).digest("hex"), expected.engineDigest);
    // Development lost its sole runner-up. The remaining leader has no score-gap evidence.
    const confidence = id === "development" ? 90 : expected.confidencePoints;
    const factor = id === "development" ? null : expected.decidingFactor;
    const model = buildRecommendationInsights({ output, catalogue: productCatalogue });
    assert.equal(output.status, "ok");
    assert.equal(output.matches[0].productId, expected.leaderId);
    assert.equal(output.matches[0].matchType, expected.matchType);
    assert.equal(output.matches[0].score.basisPoints, expected.basisPoints);
    assert.equal(output.confidence.points, confidence);
    assert.equal(model.leadingMatch.productId, expected.leaderId);
    assert.equal(model.leadingMatch.matchType, expected.matchType);
    assert.equal(model.runnerUpComparison?.decidingFactor.code ?? null, factor);
    assert.equal(model.confidence.points, confidence);
    assert.deepEqual(output.matches.map(m => m.productId),
      original.matches.filter(m => m.productId !== retired).map(m => m.productId));
    assert.deepEqual(output, before);
    assert.deepEqual(recommend(answers), before);
  });
}

test("an everyday portable profile still favours a right-sized 13-inch MacBook Air", () => {
  const output = recommend(everydayPortableAnswers);
  assert.equal(output.status, "ok");
  assert.equal(output.matches[0].productId, "macbook-air-13-m5-10cpu-8gpu-16gb-512gb");
  assert.notEqual(output.matches[0].productId, "macbook-pro-14-m5-max-18cpu-32gpu-36gb-2tb");
});

test("the migrated demanding development profile leads with the eligible 14-inch M5 Pro", () => {
  const output = recommend(demandingCodingAnswers);
  assert.equal(output.status, "ok");
  assert.equal(output.matches[0].productId, "macbook-pro-14-m5-pro-15cpu-16gpu-24gb-1tb");
  assert.equal(output.profile.hardRequirements.memoryMinimumGb, 24);
  assert.equal(output.profile.hardRequirements.workloadCapabilityBand, 3);
});

test("a flexible-budget cybersecurity and virtual-machine path returns useful matches", () => {
  const answers = cloneAnswers(demandingCodingAnswers);
  answers.budget.mode = "flexible";
  answers.budget.absoluteMaximum = "up-to-3000";
  answers.primaryUses = ["software-development", "cybersecurity-vms"];
  answers.activities = ["docker-containers", "local-databases", "two-virtual-machines"];
  answers.devicePreferences.screenSize = "no-preference";
  const output = recommend(answers);

  assert.equal(output.status, "ok");
  assert.ok(output.matches.length > 0);
  assert.equal(output.profile.hardRequirements.memoryMinimumGb, 24);
  assert.ok(output.matches.every(({ matchType }) => ["exact", "closest"].includes(matchType)));
});

test("a creative photo-and-video path returns recommendations without unsupported constraints", () => {
  const answers = cloneAnswers(demandingCodingAnswers);
  answers.budget.target = "up-to-4500";
  answers.budget.mode = "strict";
  answers.primaryUses = ["photo-editing", "video-editing"];
  answers.activities = ["regular-raw-editing", "4k-single-stream"];
  answers.devicePreferences.screenSize = "16-inch";
  answers.essentialRequirements = ["workload"];
  answers.essentialDetails.externalDisplayCount = null;
  const output = recommend(answers);

  assert.equal(output.status, "ok");
  assert.ok(output.matches.length > 0);
  assert.equal(output.diagnostics.appliedFilterCodes.includes("external-displays"), false);
});

test("primary reasons describe scored preferences as Northstar assessments", () => {
  const output = recommend(everydayPortableAnswers);
  const assessmentReasons = output.matches[0].reasons.filter(
    ({ kind }) => kind === "northstar-assessment",
  );
  assert.ok(assessmentReasons.length > 0);
  assert.ok(assessmentReasons.some(({ code }) => code.startsWith("strong-")));
});

test("raising a strict budget cannot remove a previously eligible product", () => {
  const budgetOrder = ["up-to-1000", "up-to-1500", "up-to-2000", "up-to-2500", "up-to-3000", "up-to-4500"];
  let previousEligible = new Set();

  budgetOrder.forEach((target) => {
    const answers = cloneAnswers(everydayPortableAnswers);
    answers.budget.target = target;
    answers.budget.mode = "strict";
    const eligible = new Set(recommend(answers).matches.map(({ productId }) => productId));
    previousEligible.forEach((productId) => assert.ok(eligible.has(productId)));
    previousEligible = eligible;
  });
});

test("harder mandatory storage and display requirements cannot expand eligibility", () => {
  const answers = cloneAnswers(demandingCodingAnswers);
  answers.budget.target = "no-fixed-target";
  answers.budget.mode = null;

  const eligibleFor = (minimumStorage, displayCount) => {
    const scenario = cloneAnswers(answers);
    scenario.minimumStorage = minimumStorage;
    scenario.essentialDetails.externalDisplayCount = displayCount;
    return new Set(recommend(scenario).matches.map(({ productId }) => productId));
  };

  const broad = eligibleFor("512gb", "one");
  const narrowStorage = eligibleFor("1tb", "one");
  const narrowStorageAndDisplays = eligibleFor("1tb", "three");
  narrowStorage.forEach((productId) => assert.ok(broad.has(productId)));
  narrowStorageAndDisplays.forEach((productId) => assert.ok(narrowStorage.has(productId)));
});

test("preference-only constraints create closest matches rather than unnecessary no-match results", () => {
  const answers = cloneAnswers(everydayPortableAnswers);
  answers.budget.target = "no-fixed-target";
  answers.budget.mode = null;
  answers.devicePreferences.portabilityPerformance = "portability-first";
  answers.devicePreferences.screenSize = "16-inch";
  answers.essentialRequirements = ["none"];

  const output = recommend(answers);
  assert.equal(output.status, "ok");
  assert.ok(output.matches.length > 0);
  assert.ok(output.matches.some(({ matchType }) => matchType === "closest"));
});

test("representative impossible requirements remain a genuine no-match", () => {
  const output = recommend(noMatchAnswers);
  assert.equal(output.status, "no-match");
  assert.deepEqual(output.matches, []);
  assert.ok(output.diagnostics.blockerCounts.budget > 0);
  assert.ok(output.diagnostics.blockerCounts["workload-capability"] > 0);
});

test("confidence improves with complete detail and a well-separated exact leader", () => {
  const detailed = recommend(everydayPortableAnswers);
  const sparseAnswers = cloneAnswers(everydayPortableAnswers);
  sparseAnswers.activities = ["unsure"];
  sparseAnswers.multitasking = "varies-unsure";
  const sparse = recommend(sparseAnswers);

  assert.ok(detailed.confidence.detailCoverage > sparse.confidence.detailCoverage);
  assert.ok(detailed.confidence.points >= sparse.confidence.points);
});

test("representative exact and no-match scenarios receive documented confidence labels", () => {
  assert.equal(recommend(everydayPortableAnswers).confidence.label, "high");
  assert.equal(recommend(noMatchAnswers).confidence.label, "not-applicable");
  assert.equal(recommend(noMatchAnswers).confidence.points, null);
});

test("R1 excludes the retired M5 from all groups and preserves surviving scores and filters", () => {
  const flexible = cloneAnswers(insightScenarios.find(s => s.id === "development").answers);
  flexible.budget = { target: "up-to-2000", mode: "flexible", absoluteMaximum: "up-to-4500" };
  const strict = cloneAnswers(flexible);
  strict.budget = { target: "up-to-2000", mode: "strict", absoluteMaximum: null };
  const compare = answers => {
    const before = recommendMacBooks({ catalogue: historical, answers });
    const after = recommend(answers);
    assert.deepEqual(after.profile, before.profile);
    for (const group of ["matches", "stretchMatches", "budgetLimitedAlternatives", "exclusions"]) {
      assert.deepEqual(after[group].map(m => m.productId).filter(id => id !== retired),
        before[group].map(m => m.productId).filter(id => id !== retired));
      if (group !== "exclusions") assert.ok(after[group].every(m => m.productId !== retired));
    }
    const excluded = after.exclusions.find(m => m.productId === retired);
    assert.ok(excluded.failedFilters.some(f => f.code === "availability"));
    assert.deepEqual(after.exclusions.filter(m => m.productId !== retired),
      before.exclusions.filter(m => m.productId !== retired));
    for (const m of [...after.matches, ...after.stretchMatches]) {
      const prior = [...before.matches, ...before.stretchMatches].find(x => x.productId === m.productId);
      assert.deepEqual(m.score, prior.score);
      assert.equal(m.rankingBasisPoints, prior.rankingBasisPoints);
      assert.equal(m.rankingAdjustmentBasisPoints, prior.rankingAdjustmentBasisPoints);
      assert.equal(m.matchType, prior.matchType);
      assert.deepEqual(m.passedFilters, prior.passedFilters);
    }
    return { before, after };
  };
  const a = compare(strict);
  assert.deepEqual(a.before.matches.map(m => m.productId), [retired]);
  assert.equal(a.before.status, "ok");
  assert.equal(a.after.status, "budget-limited");
  assert.equal(a.after.diagnostics.counts.eligible, 0);
  assert.equal(a.after.confidence.label, "not-applicable");
  assert.deepEqual(a.after.budgetLimitedAlternatives[0], {
    productId: "macbook-pro-14-m5-pro-15cpu-16gpu-24gb-1tb", priceMinor: 249900, amountOverLimitMinor: 49900,
  });
  const b = compare(flexible);
  assert.deepEqual(b.before.matches.map(m => m.productId), [retired]);
  assert.equal(b.before.stretchMatches.length, 4);
  assert.equal(b.before.confidence.points, 68);
  assert.equal(b.after.status, "ok");
  assert.equal(b.after.matches.length, 0);
  assert.equal(b.after.stretchMatches.length, 4);
  assert.equal(b.after.confidence.label, "high");
  assert.equal(b.after.confidence.points, 80);
  const c = compare(insightScenarios.find(s => s.id === "development").answers);
  assert.equal(c.before.matches.length, 2);
  assert.equal(c.after.matches.length, 1);
  assert.equal(c.after.matches[0].priceMinor, 249900);
  const d = compare(everydayPortableAnswers);
  assert.ok(d.before.budgetLimitedAlternatives.some(m => m.productId === retired));
  assert.deepEqual(d.after.matches.slice(0, 3), d.before.matches.slice(0, 3));
  const e = compare(noMatchAnswers);
  assert.equal(e.before.status, "no-match");
  assert.equal(e.after.status, "no-match");
  const recovery = buildRecommendationRecovery({ output: e.after });
  assert.ok(recovery.notices.some(n => n.code === "availability"));
  assert.ok(recovery.actions.every(action => !action.blockerCodes.includes("availability")));
  for (const { answers } of insightScenarios) compare(answers);
});
