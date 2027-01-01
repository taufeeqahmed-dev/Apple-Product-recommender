import { getQuestionControl } from "./questionnaire-definition.js";
import { getAnswerValue } from "./questionnaire-profile.js";
import { buildComparisonSummary } from "./comparison-summary-presentation.js";

const priceFormatter = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "long",
  timeZone: "UTC",
});

const MATCH_TYPE_DETAILS = Object.freeze({
  exact: Object.freeze({
    label: "Exact match",
    description: "Meets every must-have with no major preference trade-off.",
  }),
  closest: Object.freeze({
    label: "Closest match",
    description: "Meets every must-have, with one or more preference trade-offs to review.",
  }),
  stretch: Object.freeze({
    label: "Stretch-budget match",
    description: "Meets every must-have but costs more than your preferred budget.",
  }),
});

const CONFIDENCE_DETAILS = Object.freeze({
  high: Object.freeze({
    label: "High",
    range: "80–100",
    description: "Northstar considers the detail in your answers, the available options and how well the top match fits your needs and budget.",
  }),
  moderate: Object.freeze({
    label: "Moderate",
    range: "55–79",
    description: "The result is useful, but limited detail or close scores reduce certainty.",
  }),
  low: Object.freeze({
    label: "Low",
    range: "0–54",
    description: "Limited answer detail, a lower leading fit or close rankings reduce support for the result.",
  }),
  "not-applicable": Object.freeze({
    label: "Not applicable",
    range: null,
    description: "Confidence is calculated only when an eligible ranked recommendation exists.",
  }),
});

const BLOCKER_LABELS = Object.freeze({
  availability: "current availability",
  market: "UK market data",
  "incomplete-data": "complete verified comparison data",
  budget: "maximum budget",
  storage: "minimum storage",
  "external-displays": "external monitors",
  "workload-capability": "performance needed for selected activities",
  "workload-memory": "memory needed for selected activities",
  weight: "maximum weight",
  "screen-size": "exact screen size",
});

let comparisonReturnTarget = null;

function formatSnapshotDate(date) {
  const [year, month, day] = date.split("-").map(Number);
  return dateFormatter.format(new Date(Date.UTC(year, month - 1, day)));
}

function formatPrice(amountMinor) {
  return priceFormatter.format(amountMinor / 100);
}

function formatStorage(storageGb) {
  return storageGb >= 1000 ? `${storageGb / 1000}TB` : `${storageGb}GB`;
}

function element(tagName, className = "", text = undefined) {
  const node = document.createElement(tagName);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function productById(catalogue, productId) {
  return catalogue.products.find((product) => product.id === productId);
}

function answerLabel(controlId, value) {
  const control = getQuestionControl(controlId);
  const labels = new Map(control.options.map((option) => [option.id, option.label]));
  if (Array.isArray(value)) {
    return value.length > 0
      ? value.map((answerId) => labels.get(answerId) ?? answerId).join(", ")
      : "Not answered";
  }
  if (value === null || value === "" || value === undefined) {
    return control.required ? "Not answered" : "No absolute maximum";
  }
  return labels.get(value) ?? String(value);
}

export function buildAnswerReview(answers) {
  const value = (controlId) => {
    const control = getQuestionControl(controlId);
    return answerLabel(controlId, getAnswerValue(answers, control.answerPath));
  };
  const budgetParts = [value("budgetTarget")];
  if (answers.budget.mode) budgetParts.push(value("budgetMode"));
  if (answers.budget.absoluteMaximum) budgetParts.push(`Absolute maximum: ${value("absoluteBudget")}`);

  const workloadParts = [value("primaryUses"), value("activities"), value("multitasking")];
  const deviceParts = [value("portabilityPerformance"), value("screenSize")];
  const essentials = answers.essentialRequirements.includes("none")
    ? ["No additional must-haves"]
    : [value("essentialRequirements")];
  if (answers.essentialDetails.maximumWeight) {
    essentials.push(`Weight limit: ${value("maximumWeight")}`);
  }
  if (answers.essentialDetails.externalDisplayCount) {
    essentials.push(`External monitors: ${value("externalDisplayCount")}`);
  }

  return [
    {
      id: "budget",
      title: "Budget",
      summary: budgetParts.join(" · "),
      editActions: [{ questionId: "budget", label: "Edit budget" }],
    },
    {
      id: "workload",
      title: "Uses and activities",
      summary: workloadParts.join(" · "),
      editActions: [
        { questionId: "primaryUses", label: "Edit uses" },
        { questionId: "activities", label: "Edit activities" },
        { questionId: "multitasking", label: "Edit multitasking" },
      ],
    },
    {
      id: "device",
      title: "Preferences",
      summary: deviceParts.join(" · "),
      editActions: [{ questionId: "devicePreferences", label: "Edit device preferences" }],
    },
    {
      id: "storage",
      title: "Storage",
      summary:
        answers.minimumStorage === "unsure"
          ? value("minimumStorage")
          : `At least ${value("minimumStorage")}`,
      editActions: [{ questionId: "minimumStorage", label: "Edit storage" }],
    },
    {
      id: "essentials",
      title: "Must-haves",
      summary: essentials.join(" · "),
      editActions: [{ questionId: "essentialRequirements", label: "Edit must-haves" }],
    },
  ];
}

export function getMatchTypeDetails(matchType) {
  return MATCH_TYPE_DETAILS[matchType] ?? MATCH_TYPE_DETAILS.closest;
}

export function getConfidenceDetails(confidence) {
  const detail = CONFIDENCE_DETAILS[confidence?.label] ?? CONFIDENCE_DETAILS.low;
  return {
    ...detail,
    points: confidence?.points ?? null,
    detailCoverage: confidence?.detailCoverage ?? 0,
    topScore: confidence?.topScore ?? null,
    topLead: confidence?.topLead ?? null,
    cap: confidence?.cap ?? null,
    reasons: confidence?.reasons ?? [],
  };
}

function normaliseMatch(match, displayRank, group) {
  return {
    ...match,
    displayRank,
    resultGroup: group,
  };
}

export function getComparisonCandidates(output, limit = 3) {
  const candidates = [];
  output.matches.forEach((match) => {
    candidates.push(normaliseMatch(match, candidates.length + 1, "primary"));
  });
  output.stretchMatches.forEach((match) => {
    if (!candidates.some(({ productId }) => productId === match.productId)) {
      candidates.push(normaliseMatch(match, candidates.length + 1, "stretch-alternative"));
    }
  });
  return candidates.slice(0, limit);
}

export function formatRankingExplanation(match) {
  const explanation = match.rankingExplanation;
  if (!explanation) return [];
  const leadingStretchAlternative =
    match.resultGroup === "stretch-alternative" &&
    explanation.decidingFactor.code === "highest-ranked";
  const messages = [
    leadingStretchAlternative
      ? "This is the highest-ranked stretch-budget alternative."
      : explanation.decidingFactor.message,
  ];
  if (explanation.largestDeficit) {
    messages.push(
      `Its largest deficit against the leading match is ${explanation.largestDeficit.label.toLowerCase()} (${explanation.largestDeficit.difference} points).`,
    );
  }
  if (explanation.advantage) {
    messages.push(
      `It has an advantage in ${explanation.advantage.label.toLowerCase()} (${explanation.advantage.difference} points).`,
    );
  }
  return messages;
}

export function buildComparisonRows(matches, catalogue) {
  const columns = matches.map((match) => {
    const product = productById(catalogue, match.productId);
    return {
      productId: match.productId,
      displayName: product.displayName,
      configurationName: product.configurationName,
    };
  });
  const values = (callback) =>
    matches.map((match) => callback(match, productById(catalogue, match.productId)));

  return {
    columns,
    groups: [
      {
        id: "verified-facts",
        title: "Verified Apple facts",
        rows: [
          {
            label: "Verified price",
            values: values((match, product) =>
              `${formatPrice(product.price.amountMinor)} on ${formatSnapshotDate(product.price.snapshotDate)}`,
            ),
          },
          {
            label: "Built-in display",
            values: values(
              (match, product) =>
                `${product.facts.marketedScreenSizeInches}-inch marketed size; ${product.facts.displayDiagonalInches}-inch diagonal`,
            ),
          },
          {
            label: "Weight",
            values: values((match, product) => `${product.facts.weightKg}kg`),
          },
          {
            label: "Chip",
            values: values((match, product) => product.facts.chip.displayName),
          },
          {
            label: "Unified memory",
            values: values((match, product) => `${product.facts.unifiedMemoryGb}GB`),
          },
          {
            label: "Built-in storage",
            values: values((match, product) => formatStorage(product.facts.storageGb)),
          },
          {
            label: "External displays",
            values: values(
              (match, product) => product.facts.externalDisplaySupport.summary,
            ),
          },
        ],
      },
      {
        id: "northstar-assessments",
        title: "Northstar assessments",
        rows: [
          {
            label: "Result classification",
            values: values((match) => getMatchTypeDetails(match.matchType).label),
          },
          {
            label: "Fit score",
            values: values((match) => `${match.score.percent.toFixed(2)} out of 100`),
          },
          {
            label: "Strongest reason",
            values: values((match) => match.reasons[0]?.message ?? "No reason available."),
          },
          {
            label: "Main compromise",
            values: values(
              (match) =>
                match.compromises[0]?.message ?? "No significant compromise identified.",
            ),
          },
          {
            label: "Why it ranked here",
            values: values((match) => formatRankingExplanation(match).join(" ")),
          },
        ],
      },
    ],
  };
}

function createAssessmentList(items, className) {
  const list = element("ul", className);
  items.forEach((item) => {
    const listItem = element("li");
    const kind = element(
      "span",
      `evidence-label evidence-label-${item.kind}`,
      item.kind === "verified-fact" ? "Verified fact" : "Northstar assessment",
    );
    listItem.append(kind, document.createTextNode(` ${item.message}`));
    list.append(listItem);
  });
  return list;
}

function createClassificationBadge(matchType) {
  const details = getMatchTypeDetails(matchType);
  const wrapper = element("div", `match-classification match-classification-${matchType}`);
  wrapper.append(
    element("strong", "", details.label),
    element("span", "", details.description),
  );
  return wrapper;
}

function createRankingExplanation(match) {
  const panel = element("details", "ranking-explanation");
  panel.append(element("summary", "", "Score and ranking details"));
  const content = element("div", "ranking-explanation-content");
  const messages = formatRankingExplanation(match);
  if (messages.length === 0) {
    content.append(element("p", "", "No ranking explanation is available."));
    panel.append(content);
    return panel;
  }
  const list = element("ul");
  list.append(
    element("li", "", `Northstar fit score: ${match.score.percent.toFixed(2)} out of 100.`),
  );
  messages.forEach((message) => list.append(element("li", "", message)));
  content.append(list);
  panel.append(content);
  return panel;
}

function createDecisionBrief(model, stableId) {
  const section = element("section", "decision-brief");
  const title = element("h4", "", model.heading);
  title.id = `decision-brief-title-${stableId}`;
  section.setAttribute("aria-labelledby", title.id);
  section.append(title, element("p", "decision-brief-label", "Northstar assessment"));
  const reasons = element("ul", "decision-brief-reasons");
  model.reasons.forEach(({ message }) => reasons.append(element("li", "", message)));
  section.append(reasons);
  const consideration = element("p", "decision-brief-consideration");
  consideration.append(element("strong", "", "Main consideration: "),
    document.createTextNode(model.consideration.message));
  section.append(consideration);
  if (model.runnerUp) {
    const runner = element("div", "decision-brief-runner");
    runner.append(element("strong", "", "How the first two were ordered"),
      element("p", "", `Next in the same result group: ${model.runnerUp.productLabel}.`),
      element("p", "", model.runnerUp.message));
    if (model.runnerUp.closeRankingMessage) {
      runner.append(element("p", "", model.runnerUp.closeRankingMessage));
    }
    section.append(runner);
  }
  if (model.confidenceQualifier) {
    section.append(element("p", "decision-brief-confidence", model.confidenceQualifier));
  }
  const disclosure = element("details", "decision-brief-details");
  disclosure.append(element("summary", "", "Answers and evidence"));
  const content = element("div", "decision-brief-evidence");
  const { remainingReasons, remainingConsiderations, evidence } = model.details;
  if (remainingReasons.length || remainingConsiderations.length) {
    section.append(element("p", "decision-brief-more-count",
      `${remainingReasons.length} further reason${remainingReasons.length === 1 ? "" : "s"} and ${remainingConsiderations.length} further consideration${remainingConsiderations.length === 1 ? "" : "s"}.`));
  }
  const appendRemaining = (items, heading) => {
    if (items.length === 0) return;
    content.append(element("h5", "", heading));
    const list = element("ul", "decision-brief-remaining");
    items.forEach(({ message }) => list.append(element("li", "", message)));
    content.append(list);
  };
  appendRemaining(remainingReasons, "Further Northstar reasons");
  appendRemaining(remainingConsiderations, "Further Northstar considerations");
  content.append(element("h5", "", "Supporting answers and facts"),
    element("p", "decision-brief-context",
      "These inputs support the assessments above. They do not show that one answer alone caused the ranking. Apple facts are recorded catalogue snapshots."));
  const list = element("dl", "decision-brief-evidence-list");
  evidence.forEach((item) => {
    const row = element("div", `decision-brief-evidence-row evidence-${item.kind}`);
    const value = element("dd", "", item.text);
    if (item.signals.length > 0) {
      const signals = element("ul", "decision-brief-signals");
      item.signals.forEach((signal) => signals.append(element("li", "",
        `${signal.answer} — ${signal.text}${signal.attainsTarget ? "; matches this target" : "; contributes to this assessment"}.`)));
      value.append(signals);
    }
    item.sources.forEach((source) => {
      const link = element("a", "decision-brief-source", source.label);
      link.href = source.url;
      link.target = "_blank";
      link.rel = "noreferrer";
      link.setAttribute("aria-label", `${source.label} (opens in a new tab)`);
      value.append(element("p", "decision-brief-source-date", `Recorded verification: ${source.recordedDate}.`), link);
    });
    row.append(element("dt", "", item.label), value);
    list.append(row);
  });
  content.append(list);
  disclosure.append(content);
  section.append(disclosure);
  return section;
}

export function createResultCard(match, product, { labelPrefix = "Recommendation", decisionBrief = null } = {}) {
  const card = element("article", "recommendation-card");
  card.dataset.matchType = match.matchType;
  const brief = decisionBrief?.leadingMatch.productId === product.id
    && decisionBrief.leadingMatch.resultGroup === match.resultGroup ? decisionBrief : null;
  const stableId = product.id.replace(/[^a-z0-9-]/g, "-");

  const header = element("div", "recommendation-card-header");
  const rank = element("p", "recommendation-rank", `${labelPrefix} ${match.displayRank}`);
  rank.id = `recommendation-rank-${stableId}`;
  const title = element("h3", "", product.displayName);
  title.id = `recommendation-title-${stableId}`;
  const price = element(
    "p",
    "recommendation-price",
    `${formatPrice(product.price.amountMinor)} verified on ${formatSnapshotDate(product.price.snapshotDate)}`,
  );
  header.append(rank, title, price, createClassificationBadge(match.matchType));

  const configuration = element("p", "recommendation-configuration", product.configurationName);
  configuration.id = `recommendation-configuration-${stableId}`;
  card.setAttribute("aria-labelledby", `${rank.id} ${title.id} ${configuration.id}`);

  const factsHeading = element("h4", "", "Verified Apple facts");
  const facts = element("ul", "recommendation-facts");
  [
    `${product.facts.displayDiagonalInches}-inch diagonal display`,
    `${product.facts.weightKg}kg`,
    `${product.facts.chip.displayName}`,
    `${product.facts.unifiedMemoryGb}GB unified memory`,
    `${formatStorage(product.facts.storageGb)} storage`,
    product.facts.externalDisplaySupport.summary,
  ].forEach((fact) => facts.append(element("li", "", fact)));

  const reasonsHeading = element("h4", "", "Why it matches");
  const reasons = createAssessmentList(match.reasons, "recommendation-reasons");
  const compromisesHeading = element("h4", "", "What to consider");
  const compromises =
    match.compromises.length > 0
      ? createAssessmentList(match.compromises, "recommendation-compromises")
      : element(
          "p",
          "recommendation-no-compromises",
          "No significant trade-off was identified for your answers.",
        );

  const source = element(
    "a",
    "recommendation-source",
    "View this MacBook option on Apple UK",
  );
  source.href = product.price.sourceUrl;
  source.target = "_blank";
  source.rel = "noreferrer";
  source.setAttribute(
    "aria-label",
    `View ${product.displayName}, ${product.configurationName}, on Apple UK (opens in a new tab)`,
  );

  card.append(header, configuration);
  if (brief) card.append(createDecisionBrief(brief, stableId));
  card.append(factsHeading, facts);
  if (!brief) card.append(reasonsHeading, reasons, compromisesHeading, compromises);
  card.append(createRankingExplanation(match), source);
  return card;
}

function createConfidencePanel(confidence) {
  const details = getConfidenceDetails(confidence);
  const panel = element("section", `confidence-panel confidence-${confidence.label}`);
  panel.setAttribute("aria-labelledby", "confidence-title");
  panel.append(
    element("p", "stage-label", "Northstar assessment"),
    element("h3", "", `Recommendation confidence: ${details.label}`),
  );
  panel.querySelector("h3").id = "confidence-title";
  if (details.points === null) {
    panel.append(element("p", "", details.description));
  } else {
    panel.append(
      element("p", "confidence-score", `${details.points} out of 100 confidence points.`),
      element("p", "", details.description),
      element(
        "p",
        "confidence-thresholds",
        "Documented labels: High 80–100; Moderate 55–79; Low 0–54.",
      ),
    );
  }
  if (details.reasons.length > 0) {
    const list = element("ul", "confidence-reasons");
    details.reasons.forEach(({ message }) => list.append(element("li", "", message)));
    panel.append(list);
  }
  return panel;
}

function createAnswerReview(answers, onEditAnswer) {
  const section = element("section", "answer-review");
  section.id = "answer-review";
  section.setAttribute("aria-labelledby", "answer-review-title");
  const title = element("h3", "", "Review your answers");
  title.id = "answer-review-title";
  section.append(
    title,
    element(
      "p",
      "answer-review-intro",
      "Edit any group below. Answers that no longer apply will be cleared automatically.",
    ),
  );

  buildAnswerReview(answers).forEach((group) => {
    const groupSection = element("section", "answer-review-group");
    const groupTitle = element("h4", "", group.title);
    groupTitle.id = `answer-group-${group.id}`;
    groupSection.setAttribute("aria-labelledby", groupTitle.id);
    const summary = element("p", "answer-review-value", group.summary);
    const actions = element("div", "answer-review-actions");
    group.editActions.forEach((action) => {
      const button = element("button", "button button-secondary answer-edit-button", action.label);
      button.type = "button";
      button.dataset.editQuestionId = action.questionId;
      button.addEventListener("click", () => onEditAnswer?.(action.questionId, button));
      actions.append(button);
    });
    groupSection.append(groupTitle, summary, actions);
    section.append(groupSection);
  });
  return section;
}

function createClassificationSummary(output) {
  const panel = element("section", "classification-summary");
  panel.setAttribute("aria-labelledby", "classification-summary-title");
  const title = element("h3", "", "How to read these results");
  title.id = "classification-summary-title";
  const types = ["exact", "closest", "stretch"];
  const list = element("ul", "classification-list");
  types.forEach((type) => {
    const details = getMatchTypeDetails(type);
    const count = output.diagnostics.categoryCounts[type] ?? 0;
    const item = element("li", `classification-item classification-item-${type}`);
    item.append(
      element("strong", "", `${details.label}: ${count}`),
      element("span", "", details.description),
    );
    list.append(item);
  });
  panel.append(title, list);
  return panel;
}

function createMethodDisclosure(output) {
  const disclosure = element("details", "results-method-details");
  const summary = element("summary", "results-method-summary", "How Northstar reached this result");
  const content = element("div", "results-method-content");
  content.append(createConfidencePanel(output.confidence), createClassificationSummary(output));
  disclosure.append(summary, content);
  return disclosure;
}

export function setResultsEditing(editing) {
  document.querySelectorAll("#recommendation-output button[data-edit-question-id]").forEach((button) => {
    button.disabled = editing;
  });
  const status = document.querySelector("#recommendation-output .recovery-edit-status");
  if (status) status.hidden = !editing;
}

export function restoreResultsEditFocus(origin) {
  if (origin?.isConnected) {
    // Respect a disclosure the user closed while editing; do not reopen or focus hidden content.
    const closedDisclosure = origin.closest("details:not([open])");
    const target = closedDisclosure?.querySelector("summary") ?? origin;
    if (!target.disabled && target.getClientRects().length > 0) {
      target.focus();
      if (document.activeElement === target) return;
    }
  }
  // A refresh may have replaced the old control. Use the current results heading, not stale DOM.
  document.querySelector("#results-title")?.focus();
}

export function createRecommendationRecoveryPanel(recovery, { onEditAnswer = null } = {}) {
  if (!recovery || !["budget-limited", "no-match"].includes(recovery.status)) return null;
  const panel = element("section", "recommendation-recovery");
  panel.setAttribute("aria-labelledby", "recommendation-recovery-title");
  const title = element("h3", "", "Review blocking requirements");
  title.id = "recommendation-recovery-title";
  panel.append(title, element("p", "", recovery.explanation));
  const list = element("ul", "recovery-requirements");
  recovery.blockers.forEach((blocker) => {
    const item = element("li", "recovery-requirement");
    item.append(element("h4", "", blocker.label), element("p", "", blocker.summary));
    list.append(item);
  });
  if (recovery.blockers.length > 0) panel.append(list);
  recovery.notices.forEach(({ message }) => panel.append(element("p", "recovery-notice", message)));
  panel.append(element("p", "recovery-guidance", "You can review these requirements or keep them as they are. Editing an answer does not guarantee a match."));
  const editStatus = element("p", "recovery-edit-status", "Finish your current edit using Save changes or Cancel edit before reviewing another requirement.");
  editStatus.hidden = true;
  panel.append(editStatus);
  const actions = element("div", "recovery-actions");
  const specificActions = element("div", "recovery-actions");
  recovery.actions.forEach((action) => {
    const button = element("button", "button button-secondary recovery-edit-button", action.label);
    button.type = "button";
    button.dataset.editQuestionId = action.questionId;
    button.addEventListener("click", () => onEditAnswer?.(action.questionId, button));
    const isSpecific = recovery.actions.length > 3 &&
      !["budget", "minimumStorage", "essentialRequirements"].includes(action.questionId);
    (isSpecific ? specificActions : actions).append(button);
  });
  if (actions.children.length > 0) panel.append(actions);
  if (specificActions.children.length > 0) {
    const disclosure = element("details", "recovery-detail-actions");
    disclosure.append(element("summary", "", "Review individual requirements"), specificActions);
    panel.append(disclosure);
  }
  return panel;
}

function createNoMatch(output, { showBlockers = true } = {}) {
  const panel = element("div", "results-message results-message-warning");
  panel.append(
    element("h3", "", "Why no exact match was found"),
    element(
      "p",
      "",
      "No MacBook in Northstar’s verified list meets all of your must-have requirements. Nothing was relaxed automatically.",
    ),
  );
  const blockers = Object.entries(output.diagnostics.blockerCounts);
  if (showBlockers && blockers.length > 0) {
    panel.append(element("h4", "", "Requirements that blocked matches"));
    const list = element("ul", "results-blockers");
    blockers.forEach(([code, count]) => {
      const label = BLOCKER_LABELS[code] ?? code;
      list.append(
        element("li", "", `${label}: ${count} MacBook option${count === 1 ? "" : "s"}`),
      );
    });
    panel.append(list);
  }
  return panel;
}

function createBudgetLimited(output, catalogue) {
  const panel = element("div", "results-message results-message-warning");
  panel.append(
    element("h3", "", "No MacBook fits your maximum budget"),
    element(
      "p",
      "",
      "These MacBooks meet your other must-haves but cost more than your maximum budget. They are shown for context, not as recommendations.",
    ),
  );
  if (output.budgetLimitedAlternatives.length > 0) {
    const list = element("ul", "budget-alternative-list");
    output.budgetLimitedAlternatives.slice(0, 3).forEach((alternative) => {
      const product = productById(catalogue, alternative.productId);
      if (!product) return;
      list.append(
        element(
          "li",
          "",
          `${product.displayName}, ${product.configurationName}: ${formatPrice(product.price.amountMinor)}, ${formatPrice(alternative.amountOverLimitMinor)} above the limit.`,
        ),
      );
    });
    panel.append(list);
  }
  return panel;
}

function createDataError(output) {
  const panel = element("div", "results-message results-message-warning");
  const isInputError = output.status === "invalid-input";
  panel.append(
    element("h3", "", isInputError ? "Questionnaire answers could not be used" : "Product data could not be used"),
    element(
      "p",
      "",
      isInputError
        ? "One or more answer IDs were invalid or incomplete. Restart the questionnaire and try again."
        : "The verified product information did not pass validation, so no recommendations were calculated.",
    ),
  );
  return panel;
}

function createComparisonSummaryPanel(model) {
  const section = element("section", "comparison-summary");
  const title = element("h3", "", "Key differences");
  title.id = "comparison-summary-title";
  section.setAttribute("aria-labelledby", title.id);
  section.append(title, element("p", "comparison-summary-note", model.groupNote),
    element("h4", "", "Compared configurations"));
  const identities = element("ul", "comparison-summary-configurations");
  model.candidates.forEach((candidate) => {
    const item = element("li");
    item.dataset.optionId = candidate.optionId;
    item.append(element("strong", "", `${candidate.optionLabel}: ${candidate.displayName}`),
      element("p", "", candidate.configurationName),
      element("p", "comparison-summary-note",
        `${candidate.groupLabel} · position ${candidate.groupRank} in this group · ${getMatchTypeDetails(candidate.matchType).label}`));
    identities.append(item);
  });
  section.append(identities, element("h4", "", "Verified catalogue differences"));
  if (model.differences.length) {
    const facts = element("dl", "comparison-summary-facts");
    model.differences.forEach((row) => {
      const wrapper = element("div");
      wrapper.dataset.factCode = row.code;
      const value = element("dd");
      const list = element("ul");
      row.values.forEach((fact) => {
        const candidate = model.candidates.find(({ optionId }) => optionId === fact.optionId);
        const snapshot = fact.priceContext ? ` (snapshot ${formatSnapshotDate(fact.priceContext.snapshotDate)})` : "";
        const difference = fact.monetaryDifference ? ` — ${fact.monetaryDifference.text}` : "";
        list.append(element("li", "", `${candidate.optionLabel}: ${fact.text}${snapshot}${difference}`));
      });
      value.append(list);
      if (row.notice) value.append(element("p", "comparison-summary-note", row.notice));
      wrapper.append(element("dt", "", row.label), value);
      facts.append(wrapper);
    });
    section.append(facts);
  } else {
    section.append(element("p", "", "No supported differences were identified in the summarized fields."));
  }
  if (model.sharedFacts.length) {
    section.append(element("h4", "", "Shared recorded facts"));
    const shared = element("ul", "comparison-summary-shared");
    model.sharedFacts.forEach((row) => {
      const date = row.code === "price" ? ` Price snapshot: ${formatSnapshotDate(row.values[0].priceContext.snapshotDate)}.` : "";
      shared.append(element("li", "", row.text + date));
    });
    section.append(shared);
  }
  model.notices.forEach((notice) => section.append(element("p", "comparison-summary-note", notice)));
  section.append(element("h4", "", "Northstar assessments"));
  model.assessments.forEach((assessment) => {
    const candidate = model.candidates.find(({ optionId }) => optionId === assessment.optionId);
    const block = element("div", "comparison-summary-assessment");
    block.dataset.optionId = assessment.optionId;
    block.append(element("h5", "", `${candidate.optionLabel} · ${candidate.groupLabel}`));
    if (assessment.comparison) {
      const reference = model.candidates.find(({ optionId }) => optionId === assessment.comparison.referenceOptionId);
      block.append(element("p", "comparison-summary-order",
        `Order relative to ${reference.optionLabel} in the same group: ${assessment.comparison.message}`));
      if (assessment.comparison.closeRankingMessage) {
        block.append(element("p", "", assessment.comparison.closeRankingMessage));
      }
    }
    if (assessment.consideration) {
      const consideration = element("p");
      consideration.append(element("strong", "", "Main consideration: "),
        document.createTextNode(assessment.consideration.message));
      block.append(consideration);
    }
    if (assessment.advantage) block.append(element("p", "", assessment.advantage.message));
    section.append(block);
  });
  section.append(element("h4", "", "Sources and recorded dates"),
    element("p", "comparison-summary-note", model.provenanceNote));
  if (model.sources.length) {
    const disclosure = element("details", "comparison-summary-sources");
    disclosure.append(element("summary", "", "Catalogue sources and dates"));
    const sources = element("ul");
    model.sources.forEach((source) => {
      const item = element("li");
      const link = element("a", "comparison-summary-source", source.label);
      link.href = source.url;
      link.target = "_blank";
      link.rel = "noreferrer";
      link.setAttribute("aria-label", `${source.label} (opens in a new tab)`);
      item.append(element("p", "", `Recorded verification: ${formatSnapshotDate(source.recordedDate)}.`), link);
      sources.append(item);
    });
    disclosure.append(sources);
    section.append(disclosure);
  }
  return section;
}

function createComparisonTable(matches, catalogue) {
  const model = buildComparisonRows(matches, catalogue);
  const wrapper = element("div", "comparison-table-wrap");
  wrapper.tabIndex = 0;
  wrapper.setAttribute("role", "region");
  wrapper.setAttribute("aria-label", "Scrollable recommendation comparison");
  const table = element("table", "comparison-table");
  table.append(element("caption", "", `Top ${matches.length} recommendation comparison`));

  const head = document.createElement("thead");
  const headingRow = document.createElement("tr");
  const measureHeading = element("th", "", "Comparison measure");
  measureHeading.scope = "col";
  headingRow.append(measureHeading);
  model.columns.forEach((column, index) => {
    const heading = document.createElement("th");
    heading.scope = "col";
    heading.append(
      element("span", "comparison-rank", `Recommendation ${index + 1}`),
      element("strong", "", column.displayName),
      element("span", "", column.configurationName),
    );
    headingRow.append(heading);
  });
  head.append(headingRow);
  table.append(head);

  model.groups.forEach((group) => {
    const body = document.createElement("tbody");
    const groupRow = document.createElement("tr");
    groupRow.className = "comparison-group-row";
    const groupHeading = element("th", "", group.title);
    groupHeading.colSpan = matches.length + 1;
    groupHeading.scope = "rowgroup";
    groupRow.append(groupHeading);
    body.append(groupRow);
    group.rows.forEach((row) => {
      const tableRow = document.createElement("tr");
      const rowHeading = element("th", "", row.label);
      rowHeading.scope = "row";
      tableRow.append(rowHeading);
      row.values.forEach((value) => tableRow.append(element("td", "", value)));
      body.append(tableRow);
    });
    table.append(body);
  });
  wrapper.append(table);
  return wrapper;
}

export function createComparisonContent(output, matches, catalogue) {
  // Build the established table outside the optional-summary boundary. A summary
  // failure must not hide it or invalidate a valid recommendation calculation.
  const table = createComparisonTable(matches, catalogue);
  try {
    const model = buildComparisonSummary({ output, candidates: matches, catalogue });
    if (model) return [createComparisonSummaryPanel(model), table];
  } catch {
    // Existing detailed comparison remains available without invented evidence.
  }
  return [table];
}

function closeComparison({ restoreFocus = false } = {}) {
  const dialog = document.querySelector("#comparison-dialog");
  if (dialog?.open) dialog.close();
  comparisonReturnTarget?.setAttribute("aria-expanded", "false");
  if (restoreFocus && comparisonReturnTarget?.isConnected) comparisonReturnTarget.focus();
  if (!restoreFocus) comparisonReturnTarget = null;
}

function createComparisonButton(matches, catalogue, output) {
  if (matches.length < 2) return null;
  const dialog = document.querySelector("#comparison-dialog");
  const content = document.querySelector("#comparison-content");
  const title = document.querySelector("#comparison-title");
  const closeButton = document.querySelector("#comparison-close");
  if (!dialog || !content || !title || !closeButton) return null;

  const button = element(
    "button",
    "button button-primary comparison-open-button",
    `Compare top ${matches.length}`,
  );
  button.type = "button";
  button.setAttribute("aria-controls", "comparison-dialog");
  button.setAttribute("aria-expanded", "false");
  button.addEventListener("click", () => {
    comparisonReturnTarget = button;
    content.replaceChildren(...createComparisonContent(output, matches, catalogue));
    button.setAttribute("aria-expanded", "true");
    dialog.showModal();
    title.focus();
  });
  closeButton.onclick = () => closeComparison({ restoreFocus: true });
  dialog.oncancel = (event) => {
    event.preventDefault();
    closeComparison({ restoreFocus: true });
  };
  return button;
}

function createRecommendationGroup(matches, catalogue, { stretch = false, decisionBrief = null } = {}) {
  const section = element("section", stretch ? "stretch-results" : "primary-results");
  const title = element(
    "h3",
    "results-group-title",
    stretch ? "Stretch-budget alternatives" : "Ranked recommendations",
  );
  section.append(title);
  if (stretch) {
    section.append(
      element(
        "p",
        "results-group-intro",
        "These options are above your preferred target but remain within any absolute maximum you supplied.",
      ),
    );
  }
  const cards = element("div", "recommendation-list");
  matches.forEach((match) => {
    const product = productById(catalogue, match.productId);
    if (product) {
      cards.append(
        createResultCard(match, product, {
          labelPrefix: stretch ? "Stretch alternative" : "Recommendation",
          decisionBrief,
        }),
      );
    }
  });
  section.append(cards);
  return section;
}

export function renderRecommendationResults(
  output,
  catalogue,
  { onEditAnswer = null, isRefresh = false, isShared = false, decisionBrief = null, recovery = null } = {},
) {
  const section = document.querySelector("#results");
  const title = document.querySelector("#results-title");
  const stageLabel = document.querySelector("#results-stage-label");
  const summary = document.querySelector("#results-summary");
  const announcement = document.querySelector("#results-announcement");
  const sharedNotice = document.querySelector("#results-shared-notice");
  const container = document.querySelector("#recommendation-output");
  const restartButton = document.querySelector("#results-restart");
  if (
    !section || !title || !stageLabel || !summary || !announcement || !sharedNotice || !container
  ) return false;

  closeComparison();
  container.replaceChildren();
  restartButton?.removeAttribute("hidden");
  sharedNotice.hidden = !isShared;
  sharedNotice.textContent = isShared
    ? "Shared recommendation loaded. These answers came from a shared link, and Northstar recalculated the result using its current verified catalogue."
    : "";
  const sharedAnnouncement = isShared ? "Shared recommendation loaded. " : "";
  let recoveryPanel = null;
  if (["budget-limited", "no-match"].includes(output.status) && recovery?.status === output.status) {
    try {
      recoveryPanel = createRecommendationRecoveryPanel(recovery, { onEditAnswer });
    } catch {
      // Retain the existing terminal explanation and answer editors if optional rendering fails.
    }
  }

  if (output.status === "ok") {
    const primaryMatches = output.matches.slice(0, 3).map((match, index) =>
      normaliseMatch(match, index + 1, "primary"),
    );
    const stretchMatches = output.stretchMatches.slice(0, 3).map((match, index) =>
      normaliseMatch(match, index + 1, "stretch-alternative"),
    );
    const mainMatches = primaryMatches.length > 0 ? primaryMatches : stretchMatches;
    stageLabel.textContent = isRefresh ? "Recommendations refreshed" : "Your recommendations";
    summary.textContent = `${mainMatches.length} recommended MacBook option${
      mainMatches.length === 1 ? "" : "s"
    } shown with clear reasons and trade-offs.`;
    const comparisonCandidates = getComparisonCandidates(output);
    const comparisonButton = createComparisonButton(comparisonCandidates, catalogue, output);
    container.append(
      createRecommendationGroup(mainMatches, catalogue, {
        stretch: primaryMatches.length === 0,
        decisionBrief,
      }),
    );
    if (comparisonButton) container.append(comparisonButton);
    if (primaryMatches.length > 0 && stretchMatches.length > 0) {
      container.append(createRecommendationGroup(stretchMatches, catalogue, { stretch: true }));
    }
    container.append(createMethodDisclosure(output));
    announcement.textContent = sharedAnnouncement + (isRefresh
      ? `${mainMatches.length} recommendation${mainMatches.length === 1 ? " was" : "s were"} refreshed after your edit. Focus moved to the results heading.`
      : `${mainMatches.length} recommendation${mainMatches.length === 1 ? " is" : "s are"} ready. Focus moved to the results heading.`);
  } else if (output.status === "no-match") {
    stageLabel.textContent = isRefresh ? "Edited answers produced no exact match" : "No exact match";
    summary.textContent = "No MacBook in Northstar’s verified list meets all of your must-haves.";
    container.append(createNoMatch(output, { showBlockers: !recoveryPanel }));
    announcement.textContent = sharedAnnouncement + (isRefresh
      ? "Recommendations were refreshed after your edit, but no exact match was found. Focus moved to the results heading."
      : "No exact match was found. Focus moved to the results heading.");
  } else if (output.status === "budget-limited") {
    stageLabel.textContent = "No match within budget";
    summary.textContent = "MacBooks that meet your other must-haves cost more than your maximum budget.";
    container.append(createBudgetLimited(output, catalogue));
    announcement.textContent = sharedAnnouncement + (isRefresh
      ? "Recommendations were refreshed after your edit, but no MacBook fit the maximum budget. Focus moved to the results heading."
      : "No MacBook fit the maximum budget. Focus moved to the results heading.");
  } else {
    stageLabel.textContent = "Recommendation unavailable";
    summary.textContent = "Northstar stopped safely instead of calculating from invalid information.";
    container.append(createDataError(output));
    announcement.textContent = `${sharedAnnouncement}Recommendations could not be calculated. Focus moved to the results heading.`;
  }

  if (recoveryPanel) container.append(recoveryPanel);
  if (output.profile && output.input.answers) {
    container.append(createAnswerReview(output.input.answers, onEditAnswer));
  }
  section.dataset.state = output.status;
  title.focus();
  return true;
}

export function clearRecommendationResults() {
  const section = document.querySelector("#results");
  const stageLabel = document.querySelector("#results-stage-label");
  const summary = document.querySelector("#results-summary");
  const announcement = document.querySelector("#results-announcement");
  const sharedNotice = document.querySelector("#results-shared-notice");
  const container = document.querySelector("#recommendation-output");
  const restartButton = document.querySelector("#results-restart");
  if (!section || !stageLabel || !summary || !announcement || !container) return;

  closeComparison();
  section.dataset.state = "empty";
  stageLabel.textContent = "Complete the questionnaire first";
  summary.textContent =
    "Your top verified matches will appear here after the adaptive questionnaire is complete.";
  announcement.textContent = "";
  if (sharedNotice) {
    sharedNotice.hidden = true;
    sharedNotice.textContent = "";
  }
  container.replaceChildren();
  restartButton?.setAttribute("hidden", "");
}
