import test from "node:test";
import assert from "node:assert/strict";
import { buildComparisonSummary } from "../js/comparison-summary-presentation.js";
import { getComparisonCandidates } from "../js/results.js";
import { recommendMacBooks } from "../js/recommendation-engine.js";
import { productCatalogue } from "../js/products.js";
import { insightAnswers } from "./fixtures/recommendation-insight-scenarios.js";
import { comparisonScenario } from "./fixtures/comparison-summary-scenarios.js";

const mutable = (id = "three") => structuredClone(comparisonScenario(id));
const build = (id) => buildComparisonSummary(comparisonScenario(id));
const read = (value, path) => path.split(".").reduce((node, key) => node?.[key], value);
const priceRow = (model) => [...model.differences, ...model.sharedFacts].find(({ code }) => code === "price");
function frozen(value) {
  if (!value || typeof value !== "object") return;
  assert.equal(Object.isFrozen(value), true);
  Object.values(value).forEach(frozen);
}

function unfrozen(value) {
  if (!value || typeof value !== "object") return;
  assert.equal(Object.isFrozen(value), false);
  Object.values(value).forEach(unfrozen);
}

function objectReferences(value, found = new Set()) {
  if (!value || !["object", "function"].includes(typeof value) || found.has(value)) return found;
  found.add(value);
  Object.values(value).forEach((child) => objectReferences(child, found));
  return found;
}

function isolatedBuild(input) {
  const before = new Map([...objectReferences(input)].map((value) =>
    [value, Object.getOwnPropertyDescriptors(value)]));
  const model = buildComparisonSummary(input);
  for (const [value, descriptors] of before) {
    assert.deepEqual(Object.getOwnPropertyDescriptors(value), descriptors);
    assert.equal(Object.isFrozen(value), false);
  }
  for (const value of objectReferences(model)) assert.equal(before.has(value), false);
  frozen(model);
  return model;
}

test("summary is deterministic, detached, deeply frozen and leaves mutable inputs unchanged/unfrozen", () => {
  const input = mutable();
  const before = structuredClone(input);
  const model = buildComparisonSummary(input);
  assert.deepEqual(model, buildComparisonSummary(input));
  frozen(model);
  assert.deepEqual(input, before);
  assert.equal(Object.isFrozen(input.output.matches[0]), false);
  assert.equal(Object.isFrozen(input.catalogue.products[0].sources[0].supportsFields), false);
  input.catalogue.products.find(({ id }) => id === model.candidates[0].productId).sources[0].supportsFields.push("test");
  assert.ok(model.sources.every(({ supportsFields }) => !supportsFields.includes("test")));
  const reordered = mutable();
  reordered.catalogue.products.reverse();
  reordered.output = Object.fromEntries(Object.entries(reordered.output).reverse());
  assert.deepEqual(buildComparisonSummary(reordered), model);
});

test("two and three candidates retain exact existing configuration/group/classification/option identities", () => {
  for (const id of ["two", "three"]) {
    const input = comparisonScenario(id);
    const model = buildComparisonSummary(input);
    assert.equal(model.candidates.length, id === "two" ? 2 : 3);
    model.candidates.forEach((candidate, index) => {
      assert.equal(candidate.productId, input.candidates[index].productId);
      assert.equal(candidate.optionLabel, `Option ${index + 1}`);
      assert.equal(candidate.resultGroup, input.candidates[index].resultGroup);
      assert.equal(candidate.matchType, input.candidates[index].matchType);
      const product = input.catalogue.products.find(({ id }) => id === candidate.productId);
      assert.equal(candidate.configurationName, product.configurationName);
    });
  }
});

test("single candidates and non-ok outcomes have no summary or fabricated comparison", () => {
  assert.equal(build("single"), null);
  for (const status of ["budget-limited", "no-match", "invalid-input", "invalid-catalog"]) {
    assert.equal(buildComparisonSummary({ output: { status }, candidates: [{}, {}] }), null);
  }
  assert.equal(buildComparisonSummary(), null);
  assert.equal(buildComparisonSummary({ output: { status: "ok" }, candidates: [] }), null);
});

test("fact rows retain the fixed field order and supported equalities stay concise and specific", () => {
  const model = build("two");
  assert.deepEqual(model.differences.map(({ code }) => code), ["price", "screen", "weight"]);
  assert.deepEqual(model.sharedFacts.map(({ code }) => code), ["memory", "storage"]);
  assert.match(model.sharedFacts[1].text, /Built-in storage: 1 TB/);
  assert.doesNotMatch(JSON.stringify(model), /identical specifications|perfect|better value|faster/);
});

test("prices retain recorded snapshots and monetary differences use exact minor units", () => {
  const row = priceRow(build("two"));
  assert.equal(row.values[0].value, 249900);
  assert.equal(row.values[1].value, 299900);
  assert.equal(row.values[1].monetaryDifference.amountMinor, 50000);
  assert.match(row.values[1].monetaryDifference.text, /£500.00 more than Option 1/);
  assert.equal(row.values[0].priceContext.snapshotDate, "2026-12-12");

  // The two-size fixture now has a positive gap. The creative shortlist
  // still exercises a cheaper runner-up with the same snapshot date.
  const output = recommendMacBooks({ catalogue: productCatalogue, answers: insightAnswers("creative") });
  const creative = buildComparisonSummary({ output, catalogue: productCatalogue, candidates: getComparisonCandidates(output) });
  const cheaper = priceRow(creative).values[1].monetaryDifference;
  assert.equal(cheaper.amountMinor, -140000);
  assert.equal(cheaper.text, "£1,400.00 less than Option 1");
});

for (const [name, change] of [
  ["different snapshots", (product) => { product.price.snapshotDate = "2026-07-30"; product.sources.forEach((source) => { source.verifiedOn = "2026-07-30"; }); }],
  ["different currencies", (product) => { product.currency = "USD"; }],
  ["different markets", (product) => { product.region = "US"; }],
  ["source date inconsistent with snapshot", (product) => { product.sources.forEach((source) => { source.verifiedOn = "2026-07-30"; }); }],
]) {
  test(`price context: ${name} retains recorded prices without a derived monetary comparison`, () => {
    const input = mutable("two");
    change(input.catalogue.products.find(({ id }) => id === input.candidates[1].productId));
    const row = priceRow(buildComparisonSummary(input));
    assert.equal(row.values[1].value, 299900);
    assert.equal(row.values[1].monetaryDifference, null);
    assert.match(row.notice, /unavailable/);
    assert.ok(row.values[1].sourceIndexes.length > 0);
  });
}

test("each supported fact resolves exact source coverage, dates and original values", () => {
  const input = comparisonScenario("three");
  const model = buildComparisonSummary(input);
  for (const row of [...model.differences, ...model.sharedFacts]) {
    for (const value of row.values) {
      const product = input.catalogue.products.find(({ id }) => id === value.productId);
      assert.equal(value.value, read(product, row.path));
      for (const index of value.sourceIndexes) {
        const source = product.sources[index];
        assert.ok(source.supportsFields.some((field) => row.path === field || row.path.startsWith(`${field}.`)));
        const reference = model.sources.find((item) => item.productId === product.id && item.sourceIndex === index);
        assert.equal(reference.url, source.url);
        assert.equal(reference.recordedDate, source.verifiedOn);
        assert.deepEqual(reference.supportsFields, source.supportsFields);
      }
    }
  }
});

test("missing facts or neighbouring source coverage do not invent zeroes or equalities", () => {
  for (const change of [
    (product) => { product.facts.weightKg = null; },
    (product) => { product.sources.forEach((source) => { source.supportsFields = source.supportsFields.filter((path) => path !== "facts.weightKg"); source.supportsFields.push("facts.weight"); }); },
  ]) {
    const input = mutable("three");
    change(input.catalogue.products.find(({ id }) => id === input.candidates[0].productId));
    const model = buildComparisonSummary(input);
    const row = model.differences.find(({ code }) => code === "weight");
    assert.equal(row.values[0].value, null);
    assert.equal(row.values[0].sourceIndexes.length, 0);
    assert.ok(!model.sharedFacts.some(({ code }) => code === "weight"));
    assert.match(model.notices[0], /no values or equalities have been inferred/);
  }
});

test("all-equal summarized fields describe only those fields, including recorded prices", () => {
  const input = mutable("three");
  const reference = input.catalogue.products.find(({ id }) => id === input.candidates[0].productId);
  for (const candidate of input.candidates) {
    const product = input.catalogue.products.find(({ id }) => id === candidate.productId);
    product.price.amountMinor = reference.price.amountMinor;
    for (const key of ["unifiedMemoryGb", "storageGb", "marketedScreenSizeInches", "weightKg"]) product.facts[key] = reference.facts[key];
    input.output.matches.find(({ productId }) => productId === product.id).priceMinor = reference.price.amountMinor;
  }
  const model = buildComparisonSummary(input);
  assert.deepEqual(model.differences, []);
  assert.equal(model.sharedFacts.length, 5);
  assert.doesNotMatch(JSON.stringify(model), /identical|same chip/);
});

test("candidate three resolves its original group-leader deciding factor, never candidate two", () => {
  const input = comparisonScenario("three");
  const model = buildComparisonSummary(input);
  const comparison = model.assessments[1].comparison;
  assert.equal(comparison.referenceProductId, input.output.matches[0].productId);
  assert.equal(comparison.evidencePath, "matches.2.rankingExplanation.decidingFactor");
  assert.equal(comparison.message, read(input.output, comparison.evidencePath).message);
});

test("mixed groups keep separate leaders and never invent cross-group ranking explanations", () => {
  for (const id of ["mixed", "one-primary"]) {
    const input = comparisonScenario(id);
    const model = buildComparisonSummary(input);
    assert.ok(model.candidates.some(({ resultGroup }) => resultGroup === "stretch-alternative"));
    for (const item of model.assessments) {
      const current = model.candidates.find(({ optionId }) => optionId === item.optionId);
      if (current.groupRank === 1) assert.equal(item.comparison, null);
      if (item.comparison) {
        const reference = model.candidates.find(({ optionId }) => optionId === item.comparison.referenceOptionId);
        assert.equal(reference.resultGroup, current.resultGroup);
      }
    }
  }
});

test("stretch-only and stretch-classified primary candidates preserve their actual groups", () => {
  const stretch = build("stretch-only");
  assert.ok(stretch.candidates.every(({ resultGroup }) => resultGroup === "stretch-alternative"));
  assert.match(stretch.assessments[0].comparison.evidencePath, /^stretchMatches\.1\./);
  const primary = build("stretch-mode");
  assert.ok(primary.candidates.every(({ resultGroup }) => resultGroup === "primary"));
  assert.equal(primary.candidates[0].matchType, "stretch");
  assert.ok(primary.candidates.every(({ groupLabel }) => !/within.target/i.test(groupLabel)));
});

test("close-ranking message is retained only for the original leading pair, even at high confidence", () => {
  const input = comparisonScenario("close");
  assert.equal(input.output.confidence.label, "high");
  const model = buildComparisonSummary(input);
  assert.equal(model.assessments[0].comparison.closeRankingMessage,
    input.output.confidence.reasons.find(({ code }) => code === "close-ranking").message);
  assert.equal(model.assessments[1].comparison.closeRankingMessage, null);
  const mixed = build("one-primary");
  assert.ok(mixed.assessments.every(({ comparison }) => !comparison?.closeRankingMessage));
});

test("first compromise and assessed advantage retain original evidence without becoming Apple claims", () => {
  const input = comparisonScenario("close");
  const model = buildComparisonSummary(input);
  for (const item of model.assessments) {
    assert.equal(item.consideration.message, read(input.output, item.consideration.evidencePath).message);
    assert.equal(item.advantage.component, read(input.output, item.advantage.evidencePath).component);
    assert.match(item.advantage.message, /Northstar records an advantage/);
    assert.doesNotMatch(item.advantage.message, /lighter|faster|caused/);
  }
  assert.ok(!Object.hasOwn(model, "reasons"));
  assert.ok(!Object.hasOwn(model, "confidence"));
});

test("supported rare annotation contracts preserve meaning without calculating tie-breaks", () => {
  // Synthetic annotation contracts exercise presentation, not production rules.
  const codes = ["ranking-score", "total-score", "stretch-budget-adjustment", "tie-compromises", "tie-price",
    ...["workload", "primaryUses", "multitaskingMemory", "portabilityWeight", "screenSize", "externalDisplays"].map((key) => `tie-${key}`)];
  for (const code of codes) {
    const input = mutable("two");
    const factor = { code, message: `Recorded annotation for ${code}.`, difference: 1, differenceMinor: 100, adjustment: 5 };
    input.output.matches[1].rankingExplanation.decidingFactor = factor;
    assert.equal(buildComparisonSummary(input).assessments[0].comparison.message, factor.message);
  }
});

test("real engine stable-ID ties are neutral, rather than implying a stronger fit", () => {
  const catalogue = structuredClone(productCatalogue);
  const product = structuredClone(catalogue.products.find(({ id }) => id === comparisonScenario("three").output.matches[0].productId));
  product.id = `${product.id}-tie-fixture`;
  catalogue.products.push(product);
  const output = recommendMacBooks({ catalogue, answers: insightAnswers("everyday") });
  assert.equal(output.matches[1].rankingExplanation.decidingFactor.code, "tie-product-id");
  const model = buildComparisonSummary({ output, catalogue, candidates: getComparisonCandidates(output) });
  assert.match(model.assessments[0].comparison.message, /order does not indicate a stronger fit/);
  assert.doesNotMatch(model.assessments[0].comparison.message, /better/);
});

test("unknown, cross-group or wrong-reference annotations omit ordering rather than substitute causes", () => {
  for (const change of [
    (match) => { match.rankingExplanation.decidingFactor.code = "future-factor"; },
    (match) => { match.rankingExplanation.comparedWithProductId = "another-group-leader"; },
    (match) => { match.rankingExplanation.decidingFactor.difference = NaN; },
  ]) {
    const input = mutable("two");
    change(input.output.matches[1]);
    const item = buildComparisonSummary(input).assessments[0];
    assert.equal(item.comparison, null);
    assert.equal(item.advantage, null);
    assert.ok(item.consideration);
  }
});

test("core candidate/catalogue identity and invalid supporting sources fail conservatively", () => {
  for (const change of [
    (input) => input.candidates.reverse(),
    (input) => { input.candidates[0].resultGroup = "stretch-alternative"; },
    (input) => { input.catalogue.verifiedOn = "2026-08-01"; },
    (input) => { input.catalogue.products.find(({ id }) => id === input.candidates[0].productId).price.amountMinor += 1; },
    (input) => { input.catalogue.products.find(({ id }) => id === input.candidates[0].productId).sources[1].url = "https://example.com/"; },
  ]) {
    const input = mutable("two");
    change(input);
    assert.throws(() => buildComparisonSummary(input), /Comparison summary:/);
  }
});

test("real budget adjustment retains its annotation despite the leader's negative raw-fit gap", () => {
  const answers = insightAnswers("everyday");
  answers.budget.mode = "stretch";
  answers.budget.absoluteMaximum = "up-to-4500";
  answers.devicePreferences = { portabilityPerformance: "lean-performance", screenSize: "16-inch" };
  const output = recommendMacBooks({ catalogue: productCatalogue, answers });
  assert.ok(output.matches[0].score.basisPoints < output.matches[1].score.basisPoints);
  const model = buildComparisonSummary({ output, catalogue: productCatalogue, candidates: getComparisonCandidates(output) });
  assert.equal(model.assessments[0].comparison.code, "stretch-budget-adjustment");
  assert.equal(model.assessments[0].comparison.message, output.matches[1].rankingExplanation.decidingFactor.message);
  assert.doesNotMatch(model.assessments[0].comparison.message, /higher fit score/);
});

test("real equal-fit compromise/price tie-breaks stay distinct from complete stable-ID ties", () => {
  for (const [id, code] of [["everyday", "tie-compromises"], ["uncertain", "tie-price"]]) {
    const output = recommendMacBooks({ catalogue: productCatalogue, answers: insightAnswers(id) });
    assert.equal(output.matches[0].score.basisPoints, output.matches[1].score.basisPoints);
    const model = buildComparisonSummary({ output, catalogue: productCatalogue, candidates: getComparisonCandidates(output) });
    assert.equal(model.assessments[0].comparison.code, code);
    assert.equal(model.assessments[0].comparison.message, output.matches[1].rankingExplanation.decidingFactor.message);
    assert.doesNotMatch(model.assessments[0].comparison.message, /order does not indicate/);
  }
});

test("absent price evidence retains other supported facts without arithmetic on missing values", () => {
  const input = mutable("two");
  const product = input.catalogue.products.find(({ id }) => id === input.candidates[0].productId);
  product.sources.forEach((source) => { source.supportsFields = source.supportsFields.filter((field) => field !== "price.amountMinor"); });
  const row = priceRow(buildComparisonSummary(input));
  assert.equal(row.values[0].value, null);
  assert.equal(row.values[1].value, 299900);
  assert.ok(row.values.every(({ monetaryDifference }) => monetaryDifference === null));
});

test("matching product currencies cannot override a contradictory calculation currency context", () => {
  const input = mutable("two");
  for (const candidate of input.candidates) {
    input.catalogue.products.find(({ id }) => id === candidate.productId).currency = "USD";
  }
  const row = priceRow(buildComparisonSummary(input));
  assert.ok(row.values.every(({ value }) => value !== null));
  assert.ok(row.values.every(({ monetaryDifference }) => monetaryDifference === null));
});

for (const mixed of [false, true]) {
  test(`${mixed ? "mixed string/object" : "object-only"} source coverage is rejected without freezing caller-owned objects`, () => {
    const input = mutable("two");
    const product = input.catalogue.products.find(({ id }) => id === input.candidates[0].productId);
    const source = product.sources[1];
    const owned = { fields: ["caller-owned"] };
    source.supportsFields = mixed ? [...source.supportsFields, owned] : [owned];
    const before = structuredClone(input);
    let model;
    assert.throws(() => { model = buildComparisonSummary(input); }, /Comparison summary:/);
    assert.equal(model, undefined);
    assert.equal(source.supportsFields.at(-1), owned);
    assert.deepEqual(input, before);
    unfrozen(input);
    owned.fields.push("still mutable");
    assert.deepEqual(owned.fields, ["caller-owned", "still mutable"]);
  });
}

test("source coverage rejects missing, empty, sparse and non-string entries rather than coercing them", () => {
  for (const invalid of [undefined, null, [], [""], [" "], [null], [42],
    [new String("facts.weightKg")], ["facts.weightKg", ["facts.storageGb"]],
    ["facts.weightKg", ,]]) {
    const input = mutable("two");
    const product = input.catalogue.products.find(({ id }) => id === input.candidates[0].productId);
    product.sources[2].supportsFields = invalid;
    const before = structuredClone(input);
    assert.throws(() => buildComparisonSummary(input), /Comparison summary:/);
    assert.deepEqual(input, before);
    unfrozen(input);
  }
});

test("mutable URL objects are rejected and remain caller-owned and mutable", () => {
  const input = mutable("two");
  const product = input.catalogue.products.find(({ id }) => id === input.candidates[0].productId);
  const url = new URL(product.sources[2].url);
  product.sources[2].url = url;
  let model;
  const beforeCandidates = structuredClone(input.candidates);
  assert.throws(() => { model = buildComparisonSummary(input); }, /Comparison summary:/);
  assert.equal(model, undefined);
  assert.equal(product.sources[2].url, url);
  assert.deepEqual(input.candidates, beforeCandidates);
  unfrozen(input);
  url.pathname = "/uk/caller-owned-change/";
  assert.equal(product.sources[2].url.pathname, "/uk/caller-owned-change/");
});

test("consumed source URLs, dates and types reject missing or non-primitive values", () => {
  for (const field of ["url", "verifiedOn", "type"]) {
    for (const invalid of [undefined, null, "", {}, [], 42, new String("boxed")]) {
      const input = mutable("two");
      const product = input.catalogue.products.find(({ id }) => id === input.candidates[0].productId);
      product.sources[2][field] = invalid;
      const before = structuredClone(input);
      assert.throws(() => buildComparisonSummary(input), /Comparison summary:/);
      assert.deepEqual(input, before);
      unfrozen(input);
    }
  }
});

test("absent optional source lists omit evidence without inventing sources or freezing inputs", () => {
  for (const absent of [undefined, null, []]) {
    const input = mutable("two");
    const product = input.catalogue.products.find(({ id }) => id === input.candidates[0].productId);
    product.sources = absent;
    const before = structuredClone(input);
    const model = buildComparisonSummary(input);
    assert.ok(model.sources.every(({ productId }) => productId !== product.id));
    for (const row of [...model.differences, ...model.sharedFacts]) {
      assert.equal(row.values[0].value, null);
      assert.deepEqual(row.values[0].sourceIndexes, []);
    }
    assert.deepEqual(input, before);
    unfrozen(input);
    frozen(model);
  }
});

test("valid provenance references remain ordered, detached and immutable after input mutation", () => {
  const input = mutable("three");
  const owned = { notes: ["not presentation data"] };
  input.catalogue.products.find(({ id }) => id === input.candidates[0].productId).sources[1].localNote = owned;
  const before = structuredClone(input);
  const model = buildComparisonSummary(input);
  assert.deepEqual(model, buildComparisonSummary(input));
  assert.deepEqual(input, before);
  unfrozen(input);
  frozen(model);
  const expectedReferences = input.candidates.flatMap(({ productId }) => {
    const product = input.catalogue.products.find(({ id }) => id === productId);
    return product.sources.flatMap((source, sourceIndex) =>
      source.supportsFields.some((path) => ["price.amountMinor", "facts.unifiedMemoryGb", "facts.storageGb",
        "facts.marketedScreenSizeInches", "facts.weightKg"].includes(path))
        ? [{ productId, sourceIndex, url: source.url, recordedDate: source.verifiedOn }] : []);
  });
  assert.deepEqual(model.sources.map(({ productId, sourceIndex, url, recordedDate }) =>
    ({ productId, sourceIndex, url, recordedDate })), expectedReferences);
  for (const reference of model.sources) {
    const product = input.catalogue.products.find(({ id }) => id === reference.productId);
    const source = product.sources[reference.sourceIndex];
    assert.notEqual(reference, source);
    assert.notEqual(reference.supportsFields, source.supportsFields);
    assert.deepEqual(reference.supportsFields, source.supportsFields);
  }
  const snapshot = structuredClone(model);
  const product = input.catalogue.products.find(({ id }) => id === input.candidates[0].productId);
  product.sources[1].url = "https://www.apple.com/uk/changed/";
  product.sources[1].verifiedOn = "2000-01-01";
  product.sources[1].type = "support";
  product.sources[1].supportsFields.splice(0, 1, "caller.changed");
  product.sources.push({ callerOwned: true });
  owned.notes.push("still mutable");
  input.candidates[0].productId = "caller-changed";
  assert.deepEqual(model, snapshot);
  assert.throws(() => model.sources[0].supportsFields.push("model.changed"), TypeError);
  assert.throws(() => { model.sources[0].url = "https://www.apple.com/uk/model-change/"; }, TypeError);
});

for (const nested of [false, true]) {
  test(`boxed currency${nested ? " with nested caller data" : ""} omits unsafe price evidence without retaining or freezing inputs`, () => {
    const input = mutable("two");
    const product = input.catalogue.products.find(({ id }) => id === input.candidates[0].productId);
    const currency = new String("GBP");
    if (nested) currency.callerOwned = { notes: ["original"] };
    product.currency = currency;
    const model = isolatedBuild(input);
    const row = priceRow(model);
    assert.equal(product.currency, currency);
    assert.equal(row.values[0].value, null);
    assert.equal(row.values[0].priceContext, null);
    assert.deepEqual(row.values[0].sourceIndexes, []);
    assert.equal(row.values[1].value, 299900);
    assert.ok(row.values.every(({ monetaryDifference }) => monetaryDifference === null));
    assert.ok(model.differences.some(({ code }) => code === "screen"));
    assert.equal(objectReferences(model).has(currency), false);
    const snapshot = structuredClone(model);
    if (nested) {
      assert.equal(Object.isFrozen(currency.callerOwned), false);
      assert.equal(Object.isFrozen(currency.callerOwned.notes), false);
      assert.equal(objectReferences(model).has(currency.callerOwned), false);
      currency.callerOwned.notes.push("still mutable");
    }
    currency.extra = "still caller-owned";
    assert.deepEqual(model, snapshot);
  });
}

test("currency objects are neither coerced nor retained by price presentation", () => {
  const input = mutable("two");
  const product = input.catalogue.products.find(({ id }) => id === input.candidates[0].productId);
  let conversions = 0;
  const currency = { notes: [], toString() { conversions += 1; return "GBP"; } };
  product.currency = currency;
  const model = isolatedBuild(input);
  assert.equal(conversions, 0);
  assert.equal(priceRow(model).values[0].priceContext, null);
  assert.equal(objectReferences(model).has(currency), false);
  const snapshot = structuredClone(model);
  currency.notes.push("caller mutation");
  assert.deepEqual(model, snapshot);
});

test("non-string currency types omit price evidence without coercion or exceptions", () => {
  const callable = () => "GBP";
  let conversions = 0;
  callable.toString = () => { conversions += 1; return "GBP"; };
  for (const currency of [undefined, null, true, false, 123, NaN, 1n, Symbol("GBP"), [], ["GBP"],
    callable, new Number(123), new Boolean(true), {}]) {
    const input = mutable("two");
    const product = input.catalogue.products.find(({ id }) => id === input.candidates[0].productId);
    product.currency = currency;
    const model = isolatedBuild(input);
    assert.equal(priceRow(model).values[0].value, null);
    assert.equal(priceRow(model).values[0].priceContext, null);
    assert.equal(conversions, 0);
  }
});

test("primitive GBP preserves exact recorded price presentation and immutable deterministic output", () => {
  const input = mutable("two");
  const model = isolatedBuild(input);
  assert.deepEqual(model, isolatedBuild(input));
  const row = priceRow(model);
  assert.deepEqual(row.values.map(({ priceContext }) => priceContext.currency), ["GBP", "GBP"]);
  assert.deepEqual(row.values.map(({ text }) => text), ["£2,499.00", "£2,999.00"]);
  assert.equal(row.values[1].monetaryDifference.amountMinor, 50000);
  assert.equal(row.values[1].monetaryDifference.text, "£500.00 more than Option 1");
});

test("matching caller-owned product ID objects cannot bypass primitive identity validation", () => {
  for (const makeId of [(id) => new String(id), (id) => ({ toString: () => id }), (id) => [id]]) {
    const input = mutable("two");
    const product = input.catalogue.products.find(({ id }) => id === input.candidates[0].productId);
    const id = makeId(product.id);
    id.callerOwned = { notes: ["original"] };
    product.id = id;
    input.candidates[0].productId = id;
    input.output.matches[0].productId = id;
    assert.throws(() => buildComparisonSummary(input), /Comparison summary: candidate identity\/order mismatch/);
    assert.equal(product.id, id);
    assert.equal(input.candidates[0].productId, id);
    assert.equal(input.output.matches[0].productId, id);
    unfrozen(input);
    id.callerOwned.notes.push("still mutable");
    assert.equal(id.callerOwned.notes.length, 2);
  }
});

test("boxed market, dates, amounts and optional facts cannot become presentation values", () => {
  for (const [path, value] of [["region", new String("GB")],
    ["price.snapshotDate", new String("2026-12-12")], ["price.sourceUrl", new String("https://www.apple.com/uk/")],
    ["price.amountMinor", new Number(249900)], ["facts.unifiedMemoryGb", new Number(24)],
    ["facts.storageGb", new Number(1000)], ["facts.marketedScreenSizeInches", new Number(14)],
    ["facts.weightKg", new Number(1.6)]]) {
    const input = mutable("two");
    const product = input.catalogue.products.find(({ id }) => id === input.candidates[0].productId);
    const keys = path.split(".");
    const container = keys.length === 1 ? product : product[keys[0]];
    container[keys.at(-1)] = value;
    if (path === "price.amountMinor") input.output.matches[0].priceMinor = value;
    const model = isolatedBuild(input);
    const row = [...model.differences, ...model.sharedFacts].find((row) =>
      row.path === (path.startsWith("facts.") ? path : "price.amountMinor"));
    assert.equal(row.values[0].value, null);
    assert.equal(objectReferences(model).has(value), false);
  }
});

test("boxed configuration names, classifications, groups and positions are not accepted as identities", () => {
  for (const change of [
    ({ product }) => { product.displayName = new String(product.displayName); },
    ({ product }) => { product.configurationName = new String(product.configurationName); },
    ({ candidate }) => { candidate.resultGroup = new String(candidate.resultGroup); },
    ({ candidate }) => { candidate.displayRank = new Number(candidate.displayRank); },
    ({ candidate, match }) => { candidate.rank = match.rank = new Number(1); },
    ({ candidate, match }) => { candidate.matchType = match.matchType = new String(match.matchType); },
  ]) {
    const input = mutable("two");
    const candidate = input.candidates[0];
    change({ candidate, match: input.output.matches[0],
      product: input.catalogue.products.find(({ id }) => id === candidate.productId) });
    assert.throws(() => buildComparisonSummary(input), /Comparison summary:/);
    unfrozen(input);
  }
});

test("boxed ranking text and numbers are omitted rather than retained or reformatted", () => {
  for (const area of ["message", "difference", "compromise", "advantage", "close"]) {
    const input = mutable("close");
    const match = input.output.matches[1];
    if (area === "message") match.rankingExplanation.decidingFactor.message = new String("unsafe text");
    if (area === "difference") match.rankingExplanation.decidingFactor =
      { code: "ranking-score", message: "Recorded annotation", difference: new Number(1) };
    if (area === "compromise") match.compromises[0].message = new String("unsafe compromise");
    if (area === "advantage") match.rankingExplanation.advantage.label = new String("unsafe label");
    if (area === "close") input.output.confidence.reasons.find(({ code }) => code === "close-ranking").message = new String("unsafe qualification");
    const model = isolatedBuild(input);
    const assessment = model.assessments[0];
    if (["message", "difference"].includes(area)) assert.equal(assessment.comparison, null);
    if (area === "compromise") assert.equal(assessment.consideration, null);
    if (area === "advantage") assert.equal(assessment.advantage, null);
    if (area === "close") assert.equal(assessment.comparison.closeRankingMessage, null);
  }
});
