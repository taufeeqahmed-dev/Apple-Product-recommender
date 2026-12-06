import { deepFreeze } from "./product-schema.js";

// Presentation order only: these are neither scoring dimensions nor priorities.
const FIELDS = Object.freeze([
  ["price", "Recorded price", "price.amountMinor"],
  ["memory", "Unified memory", "facts.unifiedMemoryGb"],
  ["storage", "Built-in storage", "facts.storageGb"],
  ["screen", "Marketed screen size", "facts.marketedScreenSizeInches"],
  ["weight", "Weight", "facts.weightKg"],
]);
const COMPONENTS = Object.freeze([
  "workload", "primaryUses", "multitaskingMemory", "portabilityWeight",
  "screenSize", "externalDisplays",
]);
const FACTORS = Object.freeze([
  "ranking-score", "total-score", "stretch-budget-adjustment", "tie-compromises",
  "tie-price", "tie-product-id", ...COMPONENTS.map((key) => `tie-${key}`),
]);
const read = (value, path) => path.split(".").reduce((current, key) => current?.[key], value);
const text = (value) => typeof value === "string" && value.trim().length > 0;
const finite = (value) => typeof value === "number" && Number.isFinite(value) && value >= 0;
const supports = (source, path) => {
  requireContract(source !== null && typeof source === "object" && !Array.isArray(source)
    && Array.isArray(source.supportsFields) && source.supportsFields.length > 0
    && Array.from(source.supportsFields).every(text), "inconsistent source field coverage.");
  return source.supportsFields.some((field) => path === field || path.startsWith(`${field}.`));
};

function requireContract(condition, message) {
  if (!condition) throw new TypeError(`Comparison summary: ${message}`);
}

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function officialSource(url) {
  if (typeof url !== "string") return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && (parsed.hostname === "support.apple.com"
      || (parsed.hostname === "www.apple.com" && parsed.pathname.startsWith("/uk/")));
  } catch { return false; }
}

function money(value, currency) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency }).format(value / 100);
}

function contextsFor(output, candidates, catalogue) {
  requireContract(Array.isArray(output.matches) && Array.isArray(output.stretchMatches)
    && Array.isArray(catalogue?.products), "missing calculation or catalogue.");
  for (const key of ["schemaVersion", "region", "currency", "verifiedOn"]) {
    requireContract(output.catalogue?.[key] === catalogue[key], `catalogue ${key} mismatch.`);
  }
  requireContract(candidates.length <= 3, "expected at most three existing comparison candidates.");
  const seen = new Set();
  const positions = { primary: 0, "stretch-alternative": 0 };
  let reachedStretch = false;
  return candidates.map((candidate, index) => {
    const group = candidate.resultGroup;
    requireContract(group === "primary" || group === "stretch-alternative", "unknown result group.");
    if (group === "stretch-alternative") {
      reachedStretch = true;
      requireContract(positions.primary === output.matches.length, "stretch preceded primary candidates.");
    } else requireContract(!reachedStretch, "primary candidate followed stretch alternatives.");
    const matches = group === "primary" ? output.matches : output.stretchMatches;
    const groupIndex = positions[group]++;
    const match = matches[groupIndex];
    const rankKey = group === "primary" ? "rank" : "stretchRank";
    requireContract(match && text(match.productId) && match.productId === candidate.productId
      && match[rankKey] === groupIndex + 1 && candidate[rankKey] === match[rankKey]
      && candidate.displayRank === index + 1 && candidate.matchType === match.matchType
      && ["exact", "closest", "stretch"].includes(match.matchType), "candidate identity/order mismatch.");
    requireContract(!seen.has(match.productId), "duplicate candidate identity.");
    seen.add(match.productId);
    const records = catalogue.products.filter(({ id }) => id === match.productId);
    requireContract(records.length === 1, "missing or ambiguous configuration.");
    const product = records[0];
    requireContract(text(product.displayName) && text(product.configurationName)
      && product.price?.amountMinor === match.priceMinor, "configuration identity/price mismatch.");
    return { match, matches, product, root: `${group === "primary" ? "matches" : "stretchMatches"}.${groupIndex}`,
      identity: { optionId: `option-${index + 1}`, optionLabel: `Option ${index + 1}`,
        productId: product.id, displayName: product.displayName, configurationName: product.configurationName,
        resultGroup: group, groupLabel: group === "primary" ? "Ranked recommendations" : "Stretch-budget alternatives",
        groupRank: match[rankKey], matchType: match.matchType } };
  });
}

function factValue(context, code, path, catalogue) {
  const { product, identity } = context;
  const value = read(product, path);
  const result = { optionId: identity.optionId, productId: product.id, value: null,
    text: "Not available with supporting catalogue evidence", sourceIndexes: [], priceContext: null,
    monetaryDifference: null };
  if (!finite(value) || (["price", "memory", "storage"].includes(code) && !Number.isSafeInteger(value))) return result;
  const indexes = [];
  (product.sources ?? []).forEach((source, index) => {
    if (!supports(source, path)) return;
    requireContract(officialSource(source.url) && validDate(source.verifiedOn) && text(source.type),
      "inconsistent supporting source.");
    indexes.push(index);
  });
  if (indexes.length === 0) return result;
  if (code === "price") {
    if (!text(product.currency) || !/^[A-Z]{3}$/.test(product.currency) || !text(product.region)
      || !validDate(product.price.snapshotDate)
      || !indexes.some((index) => product.sources[index].url === product.price.sourceUrl)) return result;
    result.priceContext = { currency: product.currency, region: product.region,
      snapshotDate: product.price.snapshotDate,
      matchesCatalogueContext: product.currency === catalogue.currency && product.region === catalogue.region,
      sourceMatchesSnapshot: indexes.some((index) => product.sources[index].url === product.price.sourceUrl
        && product.sources[index].verifiedOn === product.price.snapshotDate) };
  }
  result.value = value;
  result.sourceIndexes = indexes;
  result.text = code === "price" ? money(value, product.currency)
    : code === "storage" ? (value >= 1000 ? `${value / 1000} TB` : `${value} GB`)
      : code === "memory" ? `${value} GB`
        : code === "screen" ? `${value}-inch marketed size` : `${value} kg`;
  return result;
}

function comparablePrices(left, right) {
  const a = left.priceContext;
  const b = right.priceContext;
  return a && b && a.sourceMatchesSnapshot && b.sourceMatchesSnapshot
    && a.matchesCatalogueContext && b.matchesCatalogueContext
    && a.currency === b.currency && a.region === b.region && a.snapshotDate === b.snapshotDate;
}

function assessmentFor(context, contexts, output) {
  const { identity, match, matches, root } = context;
  const explanation = match.rankingExplanation;
  const leader = contexts.find(({ identity: reference }) => reference.resultGroup === identity.resultGroup
    && reference.productId === matches[0]?.productId && reference.groupRank === 1);
  const factor = explanation?.decidingFactor;
  let comparison = null;
  if (identity.groupRank > 1 && leader && explanation?.comparedWithProductId === leader.identity.productId
    && FACTORS.includes(factor?.code) && text(factor.message)
    && (factor.code === "tie-product-id" || finite(factor.code === "tie-price" ? factor.differenceMinor
      : factor.code === "stretch-budget-adjustment" ? factor.adjustment : factor.difference))) {
    const leadingGroup = output.matches.length ? "primary" : "stretch-alternative";
    const close = identity.resultGroup === leadingGroup && identity.groupRank === 2
      ? output.confidence?.reasons?.find(({ code, message }) => code === "close-ranking" && text(message)) : null;
    comparison = { referenceProductId: leader.identity.productId, referenceOptionId: leader.identity.optionId,
      code: factor.code, evidencePath: `${root}.rankingExplanation.decidingFactor`,
      message: factor.code === "tie-product-id"
        ? "These options remain tied in Northstar’s assessment; their order does not indicate a stronger fit."
        : factor.message, closeRankingMessage: close?.message ?? null };
  }
  const first = match.compromises?.[0];
  const consideration = text(first?.message) ? { evidencePath: `${root}.compromises.0`, message: first.message }
    : Array.isArray(match.compromises) && match.compromises.length === 0
      ? { evidencePath: null, message: "Northstar identified no significant compromise for these answers." } : null;
  const original = explanation?.advantage;
  const advantage = comparison && COMPONENTS.includes(original?.component) && text(original.label)
    && finite(original.difference) && original.difference > 0
    ? { evidencePath: `${root}.rankingExplanation.advantage`, component: original.component,
      label: original.label, difference: original.difference,
      message: `Northstar records an advantage in ${original.label} (${original.difference} component points) against ${leader.identity.optionLabel}.` } : null;
  return { optionId: identity.optionId, productId: identity.productId, resultGroup: identity.resultGroup,
    comparison, consideration, advantage };
}

/**
 * Optional view over the existing comparison shortlist, never a recommender.
 * Returns null for non-ok results or fewer than two candidates. Inconsistent core
 * identities/catalogue sources throw TypeError at the optional rendering boundary.
 * Missing facts/unsupported annotations are omitted. All returned data is detached
 * and deeply frozen; input objects are neither mutated nor frozen.
 * See docs/comparison-summary.md for required/nullable fields and ordering.
 */
export function buildComparisonSummary({ output, candidates, catalogue } = {}) {
  if (output?.status !== "ok" || !Array.isArray(candidates) || candidates.length < 2) return null;
  const contexts = contextsFor(output, candidates, catalogue);
  const differences = [];
  const sharedFacts = [];
  const notices = [];
  for (const [code, label, path] of FIELDS) {
    const values = contexts.map((context) => factValue(context, code, path, catalogue));
    if (values.some(({ value }) => value === null) && notices.length === 0) {
      notices.push("Some catalogue facts lack supporting evidence; no values or equalities have been inferred.");
    }
    if (values.every(({ value }) => value === null)) continue;
    const complete = values.every(({ value }) => value !== null);
    const priceComparable = code !== "price" || values.every((value) => comparablePrices(values[0], value));
    const shared = complete && priceComparable && values.every(({ value }) => value === values[0].value);
    if (code === "price") {
      values.slice(1).forEach((value) => {
        if (!comparablePrices(values[0], value)) return;
        const amountMinor = value.value - values[0].value;
        value.monetaryDifference = { referenceOptionId: values[0].optionId, amountMinor,
          text: amountMinor === 0 ? "Same recorded price as Option 1"
            : `${money(Math.abs(amountMinor), value.priceContext.currency)} ${amountMinor > 0 ? "more" : "less"} than Option 1` };
      });
    }
    const row = { code, label, path, values,
      text: shared ? `${label}: ${values[0].text} in all compared configurations.` : null,
      notice: code === "price" && !priceComparable
        ? "A monetary difference is unavailable where currency, market or recorded snapshot dates do not align." : null };
    (shared ? sharedFacts : differences).push(row);
  }
  const rows = [...differences, ...sharedFacts];
  const sources = contexts.flatMap(({ product, identity }) => {
    const used = new Set(rows.flatMap(({ values }) => values
      .filter(({ productId }) => productId === product.id).flatMap(({ sourceIndexes }) => sourceIndexes)));
    return (product.sources ?? []).flatMap((source, index) => used.has(index)
      ? [{ optionId: identity.optionId, productId: product.id, sourceIndex: index, url: source.url,
        type: source.type, recordedDate: source.verifiedOn, supportsFields: [...source.supportsFields],
        label: `Apple ${source.type.replaceAll("-", " ")} source for ${identity.optionLabel}: ${product.displayName} — ${product.configurationName}` }] : []);
  });
  return deepFreeze({ candidates: contexts.map(({ identity }) => identity), differences, sharedFacts,
    assessments: contexts.slice(1).map((context) => assessmentFor(context, contexts, output)), sources, notices,
    groupNote: "Option numbers identify the compared configurations, not a combined ranking. Ranking explanations apply within each result group.",
    provenanceNote: "Apple facts and prices are recorded catalogue snapshots, not live checks. Specification differences do not independently explain Northstar’s ranking." });
}
