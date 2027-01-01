import { productCatalogue } from "../../js/products.js";
import { recommendMacBooks } from "../../js/recommendation-engine.js";
import { getComparisonCandidates } from "../../js/results.js";
import { insightAnswers } from "./recommendation-insight-scenarios.js";

// These answers use the unchanged catalogue/rules. Synthetic contracts in unit
// tests are explicitly labelled there and never add production product records.
export function comparisonAnswers(id) {
  const base = { two: "development", three: "everyday", close: "close-ranking", single: "hard-workload",
    mixed: "everyday", "one-primary": "development", "stretch-only": "everyday", "stretch-mode": "development" }[id];
  if (!base) throw new TypeError(`Unknown comparison scenario: ${id}`);
  const answers = insightAnswers(base);
  // With the base M5 unavailable, £3,000 admits the two M5 Pro sizes.
  if (id === "two") answers.budget.target = "up-to-3000";
  if (["mixed", "one-primary", "stretch-only"].includes(id)) {
    answers.budget = { target: "up-to-1000", mode: "flexible", absoluteMaximum: "up-to-4500" };
    if (id === "stretch-only") answers.minimumStorage = "1tb";
    if (id === "one-primary") {
      answers.budget.target = "up-to-2500";
      answers.minimumStorage = "1tb";
    }
  }
  if (id === "stretch-mode") {
    answers.budget = { target: "up-to-1500", mode: "stretch", absoluteMaximum: "up-to-4500" };
  }
  return answers;
}

export function comparisonScenario(id, catalogue = productCatalogue) {
  const output = recommendMacBooks({ catalogue, answers: comparisonAnswers(id) });
  return { output, catalogue, candidates: getComparisonCandidates(output) };
}
