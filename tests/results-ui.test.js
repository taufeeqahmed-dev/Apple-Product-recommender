import test from "node:test";
import assert from "node:assert/strict";

import { productCatalogue } from "../js/products.js";
import { recommendMacBooks } from "../js/recommendation-engine.js";
import {
  buildAnswerReview,
  buildComparisonRows,
  createComparisonContent,
  createResultCard,
  createRecommendationRecoveryPanel,
  formatRankingExplanation,
  getComparisonCandidates,
  getConfidenceDetails,
  getMatchTypeDetails,
  renderRecommendationResults,
  restoreResultsEditFocus,
  setResultsEditing,
} from "../js/results.js";
import {
  cloneAnswers,
  everydayPortableAnswers,
} from "./fixtures/questionnaire-scenarios.js";
import { buildRecommendationInsights } from "../js/recommendation-insights.js";
import { buildRecommendationInsightPresentation } from "../js/recommendation-insight-presentation.js";
import { insightAnswers } from "./fixtures/recommendation-insight-scenarios.js";
import { buildRecommendationRecovery } from "../js/recommendation-recovery.js";
import { recoveryAnswers } from "./fixtures/recommendation-recovery-scenarios.js";
import { comparisonScenario } from "./fixtures/comparison-summary-scenarios.js";

test("answer review exposes five compact grouped summaries with targeted edit actions", () => {
  const groups = buildAnswerReview(everydayPortableAnswers);
  assert.deepEqual(
    groups.map(({ id }) => id),
    ["budget", "workload", "device", "storage", "essentials"],
  );
  assert.ok(groups[0].summary.includes("Up to £1,500"));
  assert.ok(groups[1].summary.includes("Documents, notes, email and video calls"));
  assert.equal(groups[1].editActions.length, 3);
  assert.equal(groups[3].summary, "At least 256 GB");
  assert.equal(groups[4].summary, "No additional must-haves");
});

test("result classifications and confidence labels expose their documented meaning", () => {
  assert.equal(getMatchTypeDetails("exact").label, "Exact match");
  assert.equal(getMatchTypeDetails("closest").label, "Closest match");
  assert.equal(getMatchTypeDetails("stretch").label, "Stretch-budget match");

  assert.deepEqual(
    [
      getConfidenceDetails({ label: "high", points: 84 }).range,
      getConfidenceDetails({ label: "moderate", points: 67 }).range,
      getConfidenceDetails({ label: "low", points: 30 }).range,
      getConfidenceDetails({ label: "not-applicable", points: null }).label,
    ],
    ["80–100", "55–79", "0–54", "Not applicable"],
  );
});

test("comparison candidates and rows keep verified facts separate from assessments", () => {
  const output = recommendMacBooks({
    catalogue: productCatalogue,
    answers: everydayPortableAnswers,
  });
  const candidates = getComparisonCandidates(output);
  const comparison = buildComparisonRows(candidates, productCatalogue);

  assert.equal(candidates.length, 3);
  assert.deepEqual(
    comparison.groups.map(({ id }) => id),
    ["verified-facts", "northstar-assessments"],
  );
  assert.ok(
    comparison.groups[0].rows.some(({ label }) => label === "Verified price"),
  );
  assert.ok(
    comparison.groups[1].rows.some(({ label }) => label === "Why it ranked here"),
  );
  assert.equal(comparison.columns[0].productId, output.matches[0].productId);
});

test("flexible-budget comparisons place within-target matches before stretch alternatives", () => {
  const answers = cloneAnswers();
  answers.budget.target = "up-to-1000";
  answers.budget.mode = "flexible";
  answers.budget.absoluteMaximum = "up-to-4500";
  const output = recommendMacBooks({ catalogue: productCatalogue, answers });
  const candidates = getComparisonCandidates(output);

  assert.ok(output.matches.length > 0);
  assert.ok(output.stretchMatches.length > 0);
  assert.equal(candidates[0].resultGroup, "primary");
  if (output.matches.length < 3) {
    assert.ok(candidates.some(({ resultGroup }) => resultGroup === "stretch-alternative"));
  }
});

test("lower-ranked products expose deciding factors, deficits and advantages", () => {
  const output = recommendMacBooks({
    catalogue: productCatalogue,
    answers: everydayPortableAnswers,
  });
  const explanation = formatRankingExplanation(output.matches[1]);

  assert.ok(explanation.length >= 1);
  assert.equal(explanation[0], output.matches[1].rankingExplanation.decidingFactor.message);
  if (output.matches[1].rankingExplanation.largestDeficit) {
    assert.ok(explanation.some((message) => message.includes("largest deficit")));
  }
});

test("terminal engine confidence remains non-numeric for the results renderer to suppress", () => {
  const answers = cloneAnswers();
  answers.budget.target = "up-to-1000";
  answers.budget.mode = "strict";
  answers.minimumStorage = "2tb-plus";
  const output = recommendMacBooks({ catalogue: productCatalogue, answers });
  assert.notEqual(output.status, "ok");
  assert.equal(getConfidenceDetails(output.confidence).label, "Not applicable");
  assert.equal(getConfidenceDetails(output.confidence).points, null);
});

// This small DOM recorder tests the rendered content tree, not browser behaviour.
// Native disclosure, focus and layout are exercised in Playwright.
class RecordedElement {
  constructor(tagName = "#text", text = "") {
    this.tagName = tagName;
    this.text = text;
    this.children = [];
    this.dataset = {};
    this.attributes = {};
    this.className = "";
    this.listeners = {};
  }
  set textContent(value) { this.text = value; this.children = []; }
  get textContent() { return this.text + this.children.map((node) => node.textContent).join(""); }
  append(...nodes) { this.children.push(...nodes); }
  setAttribute(name, value) { this.attributes[name] = value; }
  removeAttribute(name) { delete this.attributes[name]; }
  addEventListener(name, callback) { this.listeners[name] = callback; }
  replaceChildren(...nodes) { this.children = nodes; this.text = ""; }
  focus() { this.focused = true; }
  querySelector(tag) { return descendants(this).slice(1).find((node) => node.tagName === tag) ?? null; }
}
const descendants = (node) => [node, ...node.children.flatMap(descendants)];
const hasClass = (node, name) => node.className.split(" ").includes(name);
function renderedCards(answers, change = () => {}) {
  const output = recommendMacBooks({ catalogue: productCatalogue, answers });
  const insights = buildRecommendationInsights({ output, catalogue: productCatalogue });
  const brief = buildRecommendationInsightPresentation({ insights, output, catalogue: productCatalogue });
  const originalDocument = globalThis.document;
  globalThis.document = {
    createElement: (tag) => new RecordedElement(tag),
    createTextNode: (text) => new RecordedElement("#text", text),
  };
  try {
    const group = insights.leadingMatch.resultGroup;
    const matches = group === "primary" ? output.matches : output.stretchMatches;
    const cards = matches.slice(0, 3).map((match, index) => createResultCard(
      { ...match, displayRank: index + 1, resultGroup: group },
      productCatalogue.products.find(({ id }) => id === match.productId),
      change({ decisionBrief: brief }),
    ));
    return { cards, output };
  } finally {
    if (originalDocument === undefined) delete globalThis.document;
    else globalThis.document = originalDocument;
  }
}

test("rendered brief belongs only to the leading card and replaces its legacy explanation blocks", () => {
  const { cards } = renderedCards(insightAnswers("everyday"), (options) => options);
  assert.equal(descendants(cards[0]).filter((node) => hasClass(node, "decision-brief")).length, 1);
  assert.equal(descendants(cards[0]).some((node) => hasClass(node, "recommendation-reasons")), false);
  assert.equal(descendants(cards[0]).some((node) => hasClass(node, "recommendation-compromises")), false);
  cards.slice(1).forEach((card) => {
    assert.equal(descendants(card).some((node) => hasClass(node, "decision-brief")), false);
    assert.ok(descendants(card).some((node) => hasClass(node, "recommendation-reasons")));
  });
});

test("brief has semantic heading, ordered placement, native closed disclosure and evidence labels", () => {
  const { cards } = renderedCards(insightAnswers("everyday"), (options) => options);
  const tree = descendants(cards[0]);
  const brief = tree.find((node) => hasClass(node, "decision-brief"));
  assert.equal(brief.children[0].tagName, "h4");
  assert.equal(brief.children[0].textContent, "Why this fits");
  assert.equal(brief.attributes["aria-labelledby"], brief.children[0].id);
  assert.ok(cards[0].children.indexOf(brief) > cards[0].children.findIndex((node) => hasClass(node, "recommendation-configuration")));
  assert.ok(cards[0].children.indexOf(brief) < cards[0].children.findIndex((node) => hasClass(node, "recommendation-facts")));
  const details = tree.find((node) => hasClass(node, "decision-brief-details"));
  assert.equal(details.tagName, "details");
  assert.equal(details.attributes.open, undefined);
  assert.equal(details.children[0].tagName, "summary");
  assert.equal(details.children[0].textContent, "Answers and evidence");
  assert.ok(tree.some((node) => node.tagName === "dl"));
  for (const label of ["Your answer", "Northstar-derived need", "Verified Apple fact"]) {
    assert.ok(tree.some((node) => node.tagName === "dt" && node.textContent === label));
  }
  assert.ok(brief.textContent.includes("Northstar assessment"));
});

test("rendered single-candidate leader omits the runner-up section", () => {
  const { cards } = renderedCards(insightAnswers("hard-workload"), (options) => options);
  assert.equal(descendants(cards[0]).some((node) => hasClass(node, "decision-brief-runner")), false);
});

test("stretch-only eligible leader receives exactly one brief", () => {
  const answers = insightAnswers("everyday");
  answers.budget = { target: "up-to-1000", mode: "flexible", absoluteMaximum: "up-to-4500" };
  answers.minimumStorage = "1tb";
  const { cards, output } = renderedCards(answers, (options) => options);
  assert.equal(output.matches.length, 0);
  assert.equal(cards.flatMap(descendants).filter((node) => hasClass(node, "decision-brief")).length, 1);
  assert.match(cards[0].textContent, /above your preferred budget target/);
});

test("missing presentation safely retains the original leader reasons and considerations", () => {
  const { cards, output } = renderedCards(insightAnswers("portability-compromise"), () => ({ decisionBrief: null }));
  assert.equal(descendants(cards[0]).some((node) => hasClass(node, "decision-brief")), false);
  assert.ok(descendants(cards[0]).some((node) => hasClass(node, "recommendation-reasons")));
  assert.ok(descendants(cards[0]).some((node) => hasClass(node, "recommendation-compromises")));
  assert.ok(cards[0].textContent.includes(output.matches[0].compromises[0].message));
});

test("a brief reference from another result group cannot replace this card's explanations", () => {
  const { cards } = renderedCards(insightAnswers("everyday"), ({ decisionBrief }) => ({
    decisionBrief: { ...decisionBrief, leadingMatch: { ...decisionBrief.leadingMatch, resultGroup: "stretch-alternative" } },
  }));
  assert.equal(descendants(cards[0]).some((node) => hasClass(node, "decision-brief")), false);
  assert.ok(descendants(cards[0]).some((node) => hasClass(node, "recommendation-reasons")));
});

function renderedOutcome(answers, { recoveryChange = (value) => value, onEditAnswer } = {}, catalogue = productCatalogue) {
  const output = recommendMacBooks({ catalogue, answers });
  const recovery = recoveryChange(buildRecommendationRecovery({ output }));
  const originalDocument = globalThis.document;
  const surfaces = new Map(["results", "results-title", "results-stage-label", "results-summary",
    "results-announcement", "results-shared-notice", "recommendation-output", "results-restart"]
    .map((id) => [`#${id}`, new RecordedElement("div")]));
  globalThis.document = { createElement: (tag) => new RecordedElement(tag),
    createTextNode: (text) => new RecordedElement("#text", text),
    querySelector: (selector) => surfaces.get(selector) ?? null };
  try {
    assert.ok(renderRecommendationResults(output, catalogue, { recovery, onEditAnswer }));
    return { output, recovery, surfaces, tree: descendants(surfaces.get("#recommendation-output")) };
  } finally {
    if (originalDocument === undefined) delete globalThis.document;
    else globalThis.document = originalDocument;
  }
}

test("C1 explains High confidence across single, tied, close, wide and stretch-only results", () => {
  const stretch = insightAnswers("development");
  stretch.budget = { target: "up-to-2000", mode: "flexible", absoluteMaximum: "up-to-4500" };
  for (const [answers, points, lead] of [
    [insightAnswers("development"), 90, null],
    [everydayPortableAnswers, 84, 0],
    [insightAnswers("close-ranking"), 88, 3.53],
    [insightAnswers("cybersecurity"), 100, 9.42],
    [stretch, 80, 3.31],
  ]) {
    const { output, tree } = renderedOutcome(answers);
    const panel = tree.find(node => hasClass(node, "confidence-panel"));
    assert.equal(output.confidence.topLead, lead);
    assert.equal(panel.querySelector("h3").textContent, "Recommendation confidence: High");
    assert.equal(descendants(panel).find(node => hasClass(node, "confidence-score")).textContent,
      `${points} out of 100 confidence points.`);
    assert.deepEqual(descendants(panel).filter(node => node.tagName === "li").map(node => node.textContent),
      output.confidence.reasons.map(reason => reason.message));
    assert.ok(panel.children.some(node => node.textContent ===
      "Northstar considers the detail in your answers, the available options and how well the top match fits your needs and budget."), panel.textContent);
  }
});

test("C2 reports unavailable and unknown catalogue entries without adding an edit action", () => {
  const strict = insightAnswers("development");
  strict.budget.target = "up-to-2000";
  const unknown = structuredClone(productCatalogue);
  unknown.products.find(product => product.availability.status === "unavailable").availability.status = "unknown";
  for (const catalogue of [productCatalogue, unknown]) {
    for (const [answers, status, destinations] of [
      [strict, "budget-limited", ["budget"]],
      [recoveryAnswers("multiple"), "no-match",
        ["budget", "minimumStorage", "essentialRequirements", "maximumWeight", "devicePreferences", "externalDisplayCount"]],
    ]) {
      const before = structuredClone(answers);
      const { output, tree } = renderedOutcome(answers, {}, catalogue);
      assert.equal(output.status, status);
      assert.deepEqual(answers, before);
      assert.ok(!tree.some(node => hasClass(node, "confidence-panel")));
      const panel = tree.find(node => hasClass(node, "recommendation-recovery"));
      const items = descendants(panel);
      assert.deepEqual(items.filter(node => node.tagName === "button").map(node => node.dataset.editQuestionId),
        destinations);
      assert.deepEqual(items.filter(node => hasClass(node, "recovery-notice")).map(node => node.textContent),
        ["Some configurations were excluded because they could not be confirmed as available in the verified catalogue."]);
    }
  }
});

test("supported terminal results render recovery before answer review with semantic headings and no duplicate blocker list", () => {
  for (const scenario of ["budget", "multiple"]) {
    const { tree, surfaces } = renderedOutcome(recoveryAnswers(scenario));
    const panel = tree.find((node) => hasClass(node, "recommendation-recovery"));
    assert.equal(panel.tagName, "section");
    assert.equal(panel.attributes["aria-labelledby"], panel.children[0].id);
    assert.equal(panel.children[0].tagName, "h3");
    assert.ok(descendants(panel).some((node) => node.tagName === "h4"));
    assert.ok(!tree.some((node) => hasClass(node, "results-blockers")));
    const children = surfaces.get("#recommendation-output").children;
    assert.ok(children.indexOf(panel) < children.findIndex((node) => hasClass(node, "answer-review")));
    assert.equal(surfaces.get("#results-title").focused, true);
    assert.ok(!descendants(panel).some((node) => node.attributes["aria-live"]));
  }
});

test("each recovery action invokes the existing editor with the exact question and originating button", () => {
  const called = [];
  const { tree, recovery } = renderedOutcome(recoveryAnswers("multiple"), {
    onEditAnswer: (...args) => called.push(args),
  });
  const panel = tree.find((node) => hasClass(node, "recommendation-recovery"));
  const buttons = descendants(panel).filter((node) => node.tagName === "button");
  assert.deepEqual(buttons.map(({ textContent }) => textContent), recovery.actions.map(({ label }) => label));
  buttons.forEach((button, index) => {
    assert.equal(button.type, "button");
    button.listeners.click();
    assert.deepEqual(called[index], [recovery.actions[index].questionId, button]);
  });
});

test("grouped Essentials remain directly available while individual editors use native closed details", () => {
  const { tree } = renderedOutcome(recoveryAnswers("multiple"));
  const panel = tree.find((node) => hasClass(node, "recommendation-recovery"));
  const disclosure = descendants(panel).find((node) => node.tagName === "details");
  assert.equal(disclosure.children[0].tagName, "summary");
  assert.equal(disclosure.attributes.open, undefined);
  assert.ok(!descendants(disclosure).some((node) => node.dataset.editQuestionId === "essentialRequirements"));
  assert.deepEqual(descendants(disclosure).filter((node) => node.tagName === "button")
    .map(({ dataset }) => dataset.editQuestionId), ["maximumWeight", "devicePreferences", "externalDisplayCount"]);
});

test("OK and invalid outcomes ignore recovery content and retain their original result presentation", () => {
  for (const [answers, catalogue] of [[everydayPortableAnswers, productCatalogue], [{}, productCatalogue], [everydayPortableAnswers, {}]]) {
    const { tree } = renderedOutcome(answers, { recoveryChange: () => ({ status: "no-match" }) }, catalogue);
    assert.ok(!tree.some((node) => hasClass(node, "recommendation-recovery")));
  }
  assert.equal(createRecommendationRecoveryPanel({ status: "invalid-input" }), null);
});

test("missing or malformed optional recovery preserves the existing terminal explanation and answer editors", () => {
  for (const recoveryChange of [() => null, () => ({ status: "no-match" })]) {
    const { tree, surfaces } = renderedOutcome(recoveryAnswers("multiple"), { recoveryChange });
    assert.ok(!tree.some((node) => hasClass(node, "recommendation-recovery")));
    assert.ok(tree.some((node) => hasClass(node, "results-blockers")));
    assert.ok(tree.some((node) => hasClass(node, "answer-review")));
    assert.equal(surfaces.get("#results").dataset.state, "no-match");
  }
});

test("no actionable blocker renders explanatory copy and catalogue notices without invented buttons", () => {
  const { tree } = renderedOutcome(recoveryAnswers("multiple"), { recoveryChange: (model) => ({ ...model,
    blockers: [], actions: [], notices: [{ code: "availability", message: "Availability was not verified." }],
  }) });
  const panel = tree.find((node) => hasClass(node, "recommendation-recovery"));
  assert.equal(descendants(panel).filter((node) => node.tagName === "button").length, 0);
  assert.match(panel.textContent, /Availability was not verified/);
  assert.match(panel.textContent, /keep them as they are/);
});

function withRecordedDocument(document, run) {
  const original = globalThis.document;
  globalThis.document = document;
  try { run(); } finally {
    if (original === undefined) delete globalThis.document;
    else globalThis.document = original;
  }
}

test("an active edit disables both recovery and general answer editors without another live region", () => {
  const { tree } = renderedOutcome(recoveryAnswers("multiple"));
  const buttons = tree.filter((node) => node.dataset.editQuestionId);
  const status = tree.find((node) => hasClass(node, "recovery-edit-status"));
  assert.equal(status.hidden, true);
  assert.ok(buttons.some((node) => hasClass(node, "recovery-edit-button")));
  assert.ok(buttons.some((node) => hasClass(node, "answer-edit-button")));
  withRecordedDocument({ querySelectorAll: () => buttons, querySelector: () => status }, () => {
    setResultsEditing(true);
    assert.ok(buttons.every((button) => button.disabled));
    assert.equal(status.hidden, false);
    assert.match(status.textContent, /Save changes or Cancel edit/);
    assert.equal(status.attributes["aria-live"], undefined);
    setResultsEditing(false);
    assert.ok(buttons.every((button) => !button.disabled));
    assert.equal(status.hidden, true);
  });
});

test("edit return focus uses the visible origin, closed summary or current heading after replacement", () => {
  const document = { activeElement: null };
  const focusable = () => ({ isConnected: true, disabled: false, getClientRects: () => [{}],
    focus() { document.activeElement = this; } });
  const origin = focusable();
  const summary = focusable();
  const heading = focusable();
  let closed = false;
  origin.closest = () => closed ? { querySelector: () => summary } : null;
  document.querySelector = () => heading;
  withRecordedDocument(document, () => {
    restoreResultsEditFocus(origin);
    assert.equal(document.activeElement, origin);
    closed = true;
    restoreResultsEditFocus(origin);
    assert.equal(document.activeElement, summary);
    assert.equal(closed, true, "Focus return does not reopen the disclosure");
    closed = false;
    restoreResultsEditFocus(origin);
    assert.equal(document.activeElement, origin);
    origin.isConnected = false;
    restoreResultsEditFocus(origin);
    assert.equal(document.activeElement, heading);
    origin.isConnected = true;
    origin.getClientRects = () => [];
    restoreResultsEditFocus(origin);
    assert.equal(document.activeElement, heading, "A hidden origin is never the focus destination");
  });
});

test("rejected recovery evidence preserves the original terminal context and general answer review", () => {
  const answers = recoveryAnswers("budget");
  const inconsistent = structuredClone(recommendMacBooks({ catalogue: productCatalogue, answers }));
  inconsistent.budgetLimitedAlternatives[0].amountOverLimitMinor = -1;
  const { tree, surfaces } = renderedOutcome(answers, {
    recoveryChange: () => buildRecommendationRecovery({ output: inconsistent }),
  });
  assert.equal(surfaces.get("#results").dataset.state, "budget-limited");
  assert.ok(tree.some((node) => node.textContent === "No MacBook fits your maximum budget"));
  assert.ok(tree.some((node) => hasClass(node, "answer-edit-button") && node.textContent === "Edit budget"));
  assert.ok(!tree.some((node) => hasClass(node, "recovery-edit-button")));
  assert.ok(!tree.some((node) => hasClass(node, "recovery-requirement")));
  assert.equal(surfaces.get("#results-title").focused, true);
});

function recordedComparison(id = "three", change = () => {}) {
  const input = structuredClone(comparisonScenario(id));
  change(input);
  let content;
  withRecordedDocument({ createElement: (tag) => new RecordedElement(tag),
    createTextNode: (text) => new RecordedElement("#text", text) }, () => {
    content = createComparisonContent(input.output, input.candidates, input.catalogue);
  });
  return { ...input, content, tree: content.flatMap(descendants) };
}

test("comparison summary precedes the unchanged table with semantic headings and separate facts/assessments", () => {
  const { content, tree } = recordedComparison();
  assert.equal(content.length, 2);
  assert.equal(content[0].tagName, "section");
  assert.equal(content[0].attributes["aria-labelledby"], content[0].children[0].id);
  assert.equal(content[0].children[0].tagName, "h3");
  assert.equal(content[0].children[0].textContent, "Key differences");
  for (const heading of ["Compared configurations", "Verified catalogue differences", "Shared recorded facts", "Northstar assessments", "Sources and recorded dates"]) {
    assert.ok(tree.some((node) => node.tagName === "h4" && node.textContent === heading));
  }
  assert.ok(hasClass(content[1], "comparison-table-wrap"));
  assert.ok(!tree.some((node) => node.attributes["aria-live"]));
  const ids = tree.filter(({ id }) => id).map(({ id }) => id);
  assert.equal(new Set(ids).size, ids.length);
});

test("summary configurations agree with table columns and existing group/classification labels", () => {
  const { content, candidates, catalogue } = recordedComparison("mixed");
  for (const [index, candidate] of candidates.entries()) {
    const product = catalogue.products.find(({ id }) => id === candidate.productId);
    const summaryItem = descendants(content[0]).find((node) => node.tagName === "li" && node.dataset.optionId === `option-${index + 1}`);
    assert.ok(summaryItem.textContent.includes(product.displayName));
    assert.ok(summaryItem.textContent.includes(product.configurationName));
    assert.ok(summaryItem.textContent.includes(getMatchTypeDetails(candidate.matchType).label));
    assert.ok(summaryItem.textContent.includes(candidate.resultGroup === "primary" ? "Ranked recommendations" : "Stretch-budget alternatives"));
    const header = descendants(content[1]).filter((node) => node.tagName === "th" && node.scope === "col")[index + 1];
    assert.ok(header.textContent.includes(product.displayName));
    assert.ok(header.textContent.includes(product.configurationName));
    assert.equal(header.children[0].textContent, `Recommendation ${index + 1}`);
  }
  assert.match(content[0].textContent, /not a combined ranking/);
});

test("all existing comparison rows, column headers, caption and scoped scroll region remain intact", () => {
  const { content, candidates, catalogue } = recordedComparison();
  const wrapper = content[1];
  const tree = descendants(wrapper);
  const existing = buildComparisonRows(candidates, catalogue);
  assert.equal(wrapper.tabIndex, 0);
  assert.equal(wrapper.attributes.role, "region");
  assert.equal(wrapper.attributes["aria-label"], "Scrollable recommendation comparison");
  assert.equal(tree.find((node) => node.tagName === "caption").textContent, "Top 3 recommendation comparison");
  assert.deepEqual(tree.filter((node) => node.tagName === "td").map(({ textContent }) => textContent),
    existing.groups.flatMap(({ rows }) => rows.flatMap(({ values }) => values)));
  assert.deepEqual(tree.filter((node) => node.tagName === "th" && node.scope === "row").map(({ textContent }) => textContent),
    existing.groups.flatMap(({ rows }) => rows.map(({ label }) => label)));
});

test("comparison sources use native closed details, descriptive links and recorded dates", () => {
  const { content } = recordedComparison("two");
  const tree = descendants(content[0]);
  const details = tree.find((node) => node.tagName === "details");
  assert.equal(details.children[0].tagName, "summary");
  assert.equal(details.children[0].textContent, "Catalogue sources and dates");
  assert.equal(details.attributes.open, undefined);
  for (const link of tree.filter((node) => node.tagName === "a")) {
    assert.match(link.textContent, /^Apple .* source for Option [12]: MacBook/);
    assert.match(link.href, /^https:\/\/(www\.apple\.com|support\.apple\.com)\//);
    assert.match(link.attributes["aria-label"], /opens in a new tab/);
  }
  assert.match(content[0].textContent, /Recorded verification: 12 December 2026/);
  assert.match(content[0].textContent, /recorded catalogue snapshots, not live checks/);
});

test("summary avoids a second Decision Brief and unsupported facts remain unavailable", () => {
  const { content } = recordedComparison("three", ({ catalogue, candidates }) => {
    const product = catalogue.products.find(({ id }) => id === candidates[0].productId);
    product.sources.forEach((source) => { source.supportsFields = source.supportsFields.filter((path) => path !== "facts.weightKg"); });
  });
  const summary = content[0];
  assert.doesNotMatch(summary.textContent, /Why this fits|Answers and evidence|Northstar confidence:/);
  const weight = descendants(summary).find((node) => node.dataset.factCode === "weight");
  assert.match(weight.textContent, /Option 1: Not available with supporting catalogue evidence/);
  assert.doesNotMatch(weight.textContent, /Option 1: 0|null|undefined/);
});

test("summary construction failure preserves the existing full comparison table", () => {
  for (const change of [
    ({ output }) => { output.catalogue.verifiedOn = "2000-01-01"; },
    ({ catalogue, candidates }) => { catalogue.products.find(({ id }) => id === candidates[0].productId).sources[1].url = "https://example.com/"; },
    ({ catalogue, candidates }) => { catalogue.products.find(({ id }) => id === candidates[0].productId).sources[1].supportsFields.push({ callerOwned: true }); },
    ({ catalogue, candidates }) => {
      const source = catalogue.products.find(({ id }) => id === candidates[0].productId).sources[2];
      source.url = new URL(source.url);
    },
  ]) {
    const { content, tree } = recordedComparison("two", change);
    assert.equal(content.length, 1);
    assert.ok(hasClass(content[0], "comparison-table-wrap"));
    assert.ok(tree.some((node) => node.tagName === "table"));
    assert.ok(!tree.some((node) => hasClass(node, "comparison-summary")));
  }
});

test("unsafe currency or identity evidence preserves the original complete comparison table", () => {
  const baseline = comparisonScenario("two");
  const expected = buildComparisonRows(baseline.candidates, baseline.catalogue).groups
    .flatMap(({ rows }) => rows.flatMap(({ values }) => values));
  for (const field of ["currency", "id"]) {
    const { content } = recordedComparison("two", ({ catalogue, candidates, output }) => {
      const product = catalogue.products.find(({ id }) => id === candidates[0].productId);
      product[field] = new String(product[field]);
      if (field === "id") candidates[0].productId = output.matches[0].productId = product.id;
    });
    const table = content.find((node) => hasClass(node, "comparison-table-wrap"));
    assert.ok(table);
    assert.deepEqual(descendants(table).filter(({ tagName }) => tagName === "td")
      .map(({ textContent }) => textContent), expected);
    if (field === "currency") {
      assert.ok(hasClass(content[0], "comparison-summary"));
      const price = descendants(content[0]).find((node) => node.dataset.factCode === "price");
      assert.match(price.textContent, /Option 1: Not available with supporting catalogue evidence/);
      assert.match(price.textContent, /Option 2: £2,999\.00/);
      assert.doesNotMatch(price.textContent, /£2,499|£500|more than|less than/);
    } else assert.equal(content.length, 1);
  }
});

test("optional summary rendering failure leaves the completed table available", () => {
  const input = comparisonScenario("two");
  withRecordedDocument({ createElement: (tag) => {
    if (tag === "section") throw new TypeError("Synthetic summary rendering failure");
    return new RecordedElement(tag);
  } }, () => {
    const content = createComparisonContent(input.output, input.candidates, input.catalogue);
    assert.equal(content.length, 1);
    assert.ok(descendants(content[0]).some((node) => node.tagName === "table"));
  });
});
