import { expect, test } from "@playwright/test";
import { productCatalogue } from "../../js/products.js";
import { createQuestionnaireState } from "../../js/questionnaire-serialization.js";
import { createQuestionnaireShareUrl } from "../../js/questionnaire-url.js";
import { QUESTIONNAIRE_STORAGE_KEY } from "../../js/questionnaire-persistence.js";
import { buildComparisonRows } from "../../js/results.js";
import { comparisonAnswers, comparisonScenario } from "../fixtures/comparison-summary-scenarios.js";
import { choose, editAnswer, expectNoRuntimeErrors, openNorthstar, watchForRuntimeErrors } from "./helpers.js";

const dialogFor = (page) => page.getByRole("dialog", { name: "Compare recommendations", exact: true });
const summaryFor = (page) => dialogFor(page).getByRole("region", { name: "Key differences", exact: true });

async function restore(page, id) {
  const state = createQuestionnaireState({ status: "complete", currentQuestionId: "essentialRequirements", answers: comparisonAnswers(id) });
  await page.addInitScript(({ key, value }) => localStorage.setItem(key, value),
    { key: QUESTIONNAIRE_STORAGE_KEY, value: JSON.stringify(state) });
  await openNorthstar(page);
  await page.getByRole("region", { name: "Continue where you left off?", exact: true })
    .getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.locator("#results-title")).toBeFocused();
  return state;
}

async function openComparison(page, count = 3) {
  const opener = page.getByRole("button", { name: `Compare top ${count}`, exact: true });
  await opener.click();
  await expect(page.locator("#comparison-title")).toBeFocused();
  await expect(summaryFor(page)).toBeVisible();
  return opener;
}

async function closeComparison(page, opener) {
  await dialogFor(page).getByRole("button", { name: "Close comparison", exact: true }).click();
  await expect(dialogFor(page)).toBeHidden();
  await expect(opener).toBeFocused();
}

async function assertLayout(page) {
  const layout = await page.evaluate(() => {
    const summary = document.querySelector(".comparison-summary");
    const dialog = document.querySelector("#comparison-dialog");
    const table = document.querySelector(".comparison-table-wrap");
    const box = dialog.getBoundingClientRect();
    return { pageOverflow: document.documentElement.scrollWidth > innerWidth,
      summaryOverflow: summary.scrollWidth > summary.clientWidth,
      dialogOverflow: dialog.scrollWidth > dialog.clientWidth,
      withinViewport: box.left >= 0 && box.right <= innerWidth && box.top >= 0 && box.bottom <= innerHeight,
      tableScrollable: table.scrollWidth > table.clientWidth };
  });
  expect(layout.pageOverflow).toBe(false);
  expect(layout.summaryOverflow).toBe(false);
  expect(layout.dialogOverflow).toBe(false);
  expect(layout.withinViewport).toBe(true);
  return layout;
}

for (const [id, count] of [["two", 2], ["three", 3]]) {
  test(`${count}-option summary retains full configuration identities and every existing table value`, async ({ page }, testInfo) => {
    const errors = watchForRuntimeErrors(page);
    await restore(page, id);
    const briefBefore = await page.locator(".decision-brief").textContent();
    const opener = await openComparison(page, count);
    const summary = summaryFor(page);
    const expected = comparisonScenario(id);
    const table = buildComparisonRows(expected.candidates, expected.catalogue);
    const identities = summary.locator(".comparison-summary-configurations > li");
    await expect(identities).toHaveCount(count);
    for (const [index, column] of table.columns.entries()) {
      await expect(identities.nth(index)).toContainText(column.displayName);
      await expect(identities.nth(index)).toContainText(column.configurationName);
      await expect(dialogFor(page).getByRole("columnheader").nth(index + 1)).toContainText(column.configurationName);
    }
    expect(await dialogFor(page).locator("td").allTextContents()).toEqual(table.groups.flatMap(({ rows }) => rows.flatMap(({ values }) => values)));
    await expect(summary.getByRole("heading", { name: "Verified catalogue differences", level: 4 })).toBeVisible();
    await expect(summary.getByRole("heading", { name: "Northstar assessments", level: 4 })).toBeVisible();
    await expect(summary).not.toContainText("Why this fits");
    await expect(summary).not.toContainText("Answers and evidence");
    expect(await summary.evaluate((node) => Boolean(node.compareDocumentPosition(document.querySelector(".comparison-table-wrap")) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
    const layout = await assertLayout(page);
    expect(layout.tableScrollable).toBe(testInfo.project.name !== "desktop");
    await closeComparison(page, opener);
    expect(await page.locator(".decision-brief").textContent()).toBe(briefBefore);
    await expectNoRuntimeErrors(errors);
  });
}

for (const id of ["mixed", "one-primary"]) {
  test(`${id} keeps primary/stretch group identities and references the actual same-group leader`, async ({ page }) => {
    const errors = watchForRuntimeErrors(page);
    await restore(page, id);
    await openComparison(page);
    const summary = summaryFor(page);
    await expect(summary).toContainText("not a combined ranking");
    await expect(summary).toContainText("Stretch-budget alternatives");
    const orders = summary.locator(".comparison-summary-order");
    await expect(orders).toHaveCount(1);
    await expect(orders).toContainText(id === "mixed" ? "relative to Option 1 in the same group" : "relative to Option 2 in the same group");
    const newGroupLeader = summary.locator(`.comparison-summary-assessment[data-option-id="${id === "mixed" ? "option-3" : "option-2"}"]`);
    await expect(newGroupLeader.locator(".comparison-summary-order")).toHaveCount(0);
    await expectNoRuntimeErrors(errors);
  });
}

for (const id of ["stretch-only", "stretch-mode"]) {
  test(`${id} preserves stretch classification and its own existing ranking annotations`, async ({ page }) => {
    const errors = watchForRuntimeErrors(page);
    await restore(page, id);
    await openComparison(page);
    const summary = summaryFor(page);
    await expect(summary.locator(".comparison-summary-configurations > li").first()).toContainText("Stretch-budget match");
    await expect(summary.locator(".comparison-summary-configurations > li").first()).toContainText(
      id === "stretch-only" ? "Stretch-budget alternatives" : "Ranked recommendations");
    const expected = comparisonScenario(id).output;
    const group = expected.matches.length ? expected.matches : expected.stretchMatches;
    await expect(summary).toContainText(group[1].compromises[0].message);
    await expect(summary.locator(".comparison-summary-order").first()).toContainText("relative to Option 1 in the same group");
    await expect(page.locator(".recommendation-recovery")).toHaveCount(0);
    await expectNoRuntimeErrors(errors);
  });
}

test("close rankings preserve the original qualification without implying lower confidence", async ({ page }) => {
  const errors = watchForRuntimeErrors(page);
  await restore(page, "close");
  await openComparison(page);
  const summary = summaryFor(page);
  await expect(summary.getByText("The leading recommendations have similar fit scores.", { exact: true })).toHaveCount(1);
  await expect(summary).not.toContainText("Low confidence");
  await expect(summary).not.toContainText("Moderate confidence");
  await expect(summary.locator(".comparison-summary-order").nth(1)).toContainText("relative to Option 1 in the same group");
  await expectNoRuntimeErrors(errors);
});

test("single eligible product retains its Decision Brief without a comparison control", async ({ page }) => {
  const errors = watchForRuntimeErrors(page);
  await restore(page, "single");
  await expect(page.locator(".recommendation-card")).toHaveCount(1);
  await expect(page.locator(".decision-brief")).toBeVisible();
  await expect(page.getByRole("button", { name: /Compare top/ })).toHaveCount(0);
  await expect(dialogFor(page)).toBeHidden();
  await expect(page.locator(".comparison-summary")).toHaveCount(0);
  await expectNoRuntimeErrors(errors);
});

test("320px keyboard journey skips closed source links, reopens them and restores dialog focus", async ({ page }) => {
  const errors = watchForRuntimeErrors(page);
  await page.setViewportSize({ width: 320, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await restore(page, "three");
  const opener = page.getByRole("button", { name: "Compare top 3", exact: true });
  await opener.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#comparison-title")).toBeFocused();
  await page.keyboard.press("Tab");
  const close = dialogFor(page).getByRole("button", { name: "Close comparison", exact: true });
  await expect(close).toBeFocused();
  await page.keyboard.press("Tab");
  const disclosure = summaryFor(page).locator("details");
  const control = disclosure.locator("summary");
  const links = disclosure.getByRole("link");
  await expect(control).toBeFocused();
  await expect(links.first()).toBeHidden();
  await page.keyboard.press("Enter");
  await expect(disclosure).toHaveAttribute("open", "");
  await page.keyboard.press("Tab");
  await expect(links.first()).toBeFocused();
  await expect(links.first()).toHaveAccessibleName(/Apple buying source for Option 1:.*opens in a new tab/);
  await page.keyboard.press("Shift+Tab");
  await expect(control).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(disclosure).not.toHaveAttribute("open", "");
  await expect(control).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(dialogFor(page).getByRole("region", { name: "Scrollable recommendation comparison", exact: true })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(control).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(links.first()).toBeFocused();
  const targets = await summaryFor(page).locator("summary, a").evaluateAll((nodes) => nodes.map((node) => {
    const rect = node.getBoundingClientRect();
    return { width: rect.width, height: rect.height };
  }));
  targets.forEach(({ width, height }) => { expect(width).toBeGreaterThanOrEqual(44); expect(height).toBeGreaterThanOrEqual(44); });
  expect(await links.first().evaluate((node) => getComputedStyle(node).outlineStyle)).toBe("solid");
  const ids = await page.locator("[id]").evaluateAll((nodes) => nodes.map(({ id }) => id));
  expect(new Set(ids).size).toBe(ids.length);
  await assertLayout(page);
  expect(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches)).toBe(true);
  await page.keyboard.press("Escape");
  await expect(opener).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(disclosure).not.toHaveAttribute("open", "");
  await closeComparison(page, opener);
  await expectNoRuntimeErrors(errors);
});

test("cancel retains the prior comparison and saved edits rebuild it from the new result", async ({ page }) => {
  const errors = watchForRuntimeErrors(page);
  await restore(page, "three");
  let opener = await openComparison(page);
  const before = await summaryFor(page).textContent();
  const oldSummary = await summaryFor(page).elementHandle();
  await closeComparison(page, opener);
  await editAnswer(page, "Edit device preferences");
  await choose(page, "radio", "16-inch");
  await choose(page, "button", "Cancel edit");
  await expect(page.getByRole("button", { name: "Edit device preferences", exact: true })).toBeFocused();
  opener = await openComparison(page);
  expect(await summaryFor(page).textContent()).toBe(before);
  await closeComparison(page, opener);
  await editAnswer(page, "Edit device preferences");
  await choose(page, "radio", "16-inch");
  await choose(page, "button", "Save changes");
  await expect(page.locator("#results-title")).toBeFocused();
  await expect(dialogFor(page)).toBeHidden();
  await openComparison(page);
  expect(await summaryFor(page).textContent()).not.toBe(before);
  await expect(summaryFor(page).locator(".comparison-summary-configurations > li").first()).toContainText("MacBook Air 15-inch");
  expect(await oldSummary.evaluate((node) => node.isConnected)).toBe(false);
  await expectNoRuntimeErrors(errors);
});

test("local restoration reconstructs the summary and opening comparison writes no questionnaire state", async ({ page }) => {
  const errors = watchForRuntimeErrors(page);
  const state = await restore(page, "two");
  const bytes = await page.evaluate((key) => localStorage.getItem(key), QUESTIONNAIRE_STORAGE_KEY);
  const url = page.url();
  const opener = await openComparison(page, 2);
  const expected = await summaryFor(page).textContent();
  await summaryFor(page).locator("summary").click();
  await closeComparison(page, opener);
  expect(await page.evaluate((key) => localStorage.getItem(key), QUESTIONNAIRE_STORAGE_KEY)).toBe(bytes);
  expect(page.url()).toBe(url);
  expect(JSON.parse(bytes)).toEqual(state);
  await page.reload();
  await page.getByRole("region", { name: "Continue where you left off?", exact: true }).getByRole("button", { name: "Continue", exact: true }).click();
  await openComparison(page, 2);
  expect(await summaryFor(page).textContent()).toBe(expected);
  await expect(summaryFor(page).locator("details")).not.toHaveAttribute("open", "");
  await expectNoRuntimeErrors(errors);
});

test("shared adoption reconstructs comparison without adding recovery/summary data to storage or URL", async ({ page, browser }) => {
  const errors = watchForRuntimeErrors(page);
  const state = await restore(page, "mixed");
  await openComparison(page);
  const expected = await summaryFor(page).textContent();
  const context = await browser.newContext({ viewport: page.viewportSize() });
  const shared = await context.newPage();
  const sharedErrors = watchForRuntimeErrors(shared);
  const url = createQuestionnaireShareUrl(state, page.url());
  await shared.goto(url);
  await shared.getByRole("button", { name: "Continue with shared answers", exact: true }).click();
  await expect(shared.locator("#results-title")).toBeFocused();
  const before = await shared.evaluate((key) => localStorage.getItem(key), QUESTIONNAIRE_STORAGE_KEY);
  const opener = await openComparison(shared);
  expect(await summaryFor(shared).textContent()).toBe(expected);
  await summaryFor(shared).locator("summary").click();
  await closeComparison(shared, opener);
  expect(await shared.evaluate((key) => localStorage.getItem(key), QUESTIONNAIRE_STORAGE_KEY)).toBe(before);
  expect(JSON.parse(before)).toEqual(state);
  expect(new URL(shared.url()).hash).toBe(new URL(url).hash);
  await expectNoRuntimeErrors(errors);
  await expectNoRuntimeErrors(sharedErrors);
  await context.close();
});

test("optional helper failure preserves table, valid recommendations and Decision Brief", async ({ page }) => {
  const errors = watchForRuntimeErrors(page);
  await page.route("**/js/comparison-summary-presentation.js", (route) => route.fulfill({
    contentType: "application/javascript", body: "export function buildComparisonSummary() { throw new TypeError('Synthetic optional summary failure'); }",
  }));
  await restore(page, "two");
  const brief = await page.locator(".decision-brief").textContent();
  await page.getByRole("button", { name: "Compare top 2", exact: true }).click();
  await expect(page.locator("#comparison-title")).toBeFocused();
  await expect(dialogFor(page).getByRole("table", { name: "Top 2 recommendation comparison" })).toBeVisible();
  await expect(summaryFor(page)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Compare top 2", exact: true })).toBeFocused();
  expect(await page.locator(".decision-brief").textContent()).toBe(brief);
  await expect(page.locator("#results")).toHaveAttribute("data-state", "ok");
  await expectNoRuntimeErrors(errors);
});

async function serveSyntheticCatalogue(page, catalogue) {
  // Browser-only fixtures; production catalogue records are never modified.
  await page.route("**/js/products.js", (route) => route.fulfill({ contentType: "application/javascript",
    body: `export const productCatalogue = ${JSON.stringify(catalogue)}; export const products = productCatalogue.products;` }));
}

test("missing optional source coverage omits unsupported weight instead of fabricating a value", async ({ page }) => {
  const errors = watchForRuntimeErrors(page);
  const catalogue = structuredClone(productCatalogue);
  catalogue.products.forEach((product) => product.sources.forEach((source) => {
    source.supportsFields = source.supportsFields.filter((path) => path !== "facts.weightKg");
  }));
  await serveSyntheticCatalogue(page, catalogue);
  await restore(page, "two");
  await openComparison(page, 2);
  await expect(summaryFor(page).locator('[data-fact-code="weight"]')).toHaveCount(0);
  await expect(summaryFor(page)).toContainText("Some catalogue facts lack supporting evidence");
  await expect(dialogFor(page).getByRole("rowheader", { name: "Weight", exact: true })).toBeVisible();
  await expectNoRuntimeErrors(errors);
});

test("complete engine tie uses neutral order wording and names only the equal summarized facts", async ({ page }) => {
  const errors = watchForRuntimeErrors(page);
  const catalogue = structuredClone(productCatalogue);
  const original = catalogue.products.find(({ id }) => id === comparisonScenario("three").output.matches[0].productId);
  catalogue.products = ["comparison-tie-a", "comparison-tie-b"].map((id) => ({ ...structuredClone(original), id }));
  await serveSyntheticCatalogue(page, catalogue);
  await restore(page, "three");
  await openComparison(page, 2);
  await expect(summaryFor(page)).toContainText("order does not indicate a stronger fit");
  await expect(summaryFor(page)).toContainText("No supported differences were identified in the summarized fields.");
  await expect(summaryFor(page)).not.toContainText("identical specifications");
  await expectNoRuntimeErrors(errors);
});

test("long configuration and source labels wrap in a single-column summary at 320px", async ({ page }) => {
  const errors = watchForRuntimeErrors(page);
  const catalogue = structuredClone(productCatalogue);
  catalogue.products.forEach((product) => {
    product.configurationName += " — Synthetic long configuration label for wrapping".repeat(3);
  });
  await serveSyntheticCatalogue(page, catalogue);
  await page.setViewportSize({ width: 320, height: 844 });
  await restore(page, "two");
  await openComparison(page, 2);
  await summaryFor(page).locator("summary").click();
  await assertLayout(page);
  const boxes = await summaryFor(page).locator(".comparison-summary-configurations > li, .comparison-summary-source")
    .evaluateAll((nodes) => nodes.map((node) => ({ client: node.clientWidth, scroll: node.scrollWidth })));
  boxes.forEach(({ client, scroll }) => expect(scroll).toBeLessThanOrEqual(client));
  await expectNoRuntimeErrors(errors);
});

// Canonical development session and share fragment captured at 949dd8c, when
// the base M5 was the runner-up. Both must recalculate against today's catalogue.
const savedDevelopment = '{"stateSchemaVersion":1,"questionnaireSchemaVersion":3,"status":"complete","currentQuestionId":"essentialRequirements","answers":{"budgetTarget":"up-to-2500","budgetMode":"strict","primaryUses":["software-development"],"activities":["local-databases","docker-containers"],"multitasking":"heavy","portabilityPerformance":"lean-performance","screenSize":"14-inch","minimumStorage":"1tb","essentialRequirements":["none"]}}';
const sharedDevelopment = "northstar=v1.eyJzdGF0ZVNjaGVtYVZlcnNpb24iOjEsInF1ZXN0aW9ubmFpcmVTY2hlbWFWZXJzaW9uIjozLCJzdGF0dXMiOiJjb21wbGV0ZSIsImN1cnJlbnRRdWVzdGlvbklkIjoiZXNzZW50aWFsUmVxdWlyZW1lbnRzIiwiYW5zd2VycyI6eyJidWRnZXRUYXJnZXQiOiJ1cC10by0yNTAwIiwiYnVkZ2V0TW9kZSI6InN0cmljdCIsInByaW1hcnlVc2VzIjpbInNvZnR3YXJlLWRldmVsb3BtZW50Il0sImFjdGl2aXRpZXMiOlsibG9jYWwtZGF0YWJhc2VzIiwiZG9ja2VyLWNvbnRhaW5lcnMiXSwibXVsdGl0YXNraW5nIjoiaGVhdnkiLCJwb3J0YWJpbGl0eVBlcmZvcm1hbmNlIjoibGVhbi1wZXJmb3JtYW5jZSIsInNjcmVlblNpemUiOiIxNC1pbmNoIiwibWluaW11bVN0b3JhZ2UiOiIxdGIiLCJlc3NlbnRpYWxSZXF1aXJlbWVudHMiOlsibm9uZSJdfX0";

for (const session of ["saved", "shared"]) {
  test(`pre-R1 ${session} development answers now yield one M5 Pro and no comparison`, async ({ page }) => {
    const errors = watchForRuntimeErrors(page);
    const url = "http://127.0.0.1:4173/#" + sharedDevelopment;
    if (session === "saved") {
      await page.addInitScript(({ key, value }) => localStorage.setItem(key, value),
        { key: QUESTIONNAIRE_STORAGE_KEY, value: savedDevelopment });
      await openNorthstar(page);
      await page.getByRole("region", { name: "Continue where you left off?", exact: true })
        .getByRole("button", { name: "Continue", exact: true }).click();
    } else {
      await page.goto(url);
      await choose(page, "button", "Continue with shared answers");
      expect(page.url()).toBe(url);
    }
    await expect(page.locator(".recommendation-card")).toHaveCount(1);
    await expect(page.locator(".recommendation-card")).toContainText("£2,499");
    await expect(page.locator(".decision-brief")).toBeVisible();
    await expect(page.locator(".decision-brief-runner")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Compare top/ })).toHaveCount(0);
    const saved = await page.evaluate(key => localStorage.getItem(key), QUESTIONNAIRE_STORAGE_KEY);
    expect(saved).toBe(savedDevelopment);
    expect(createQuestionnaireShareUrl(JSON.parse(saved), page.url())).toBe(url);
    await expectNoRuntimeErrors(errors);
  });
}

test("a £2,000 target and 1 TB minimum show only stretch options or budget recovery", async ({ page }) => {
  const errors = watchForRuntimeErrors(page);
  const state = JSON.parse(savedDevelopment);
  state.answers.budgetTarget = "up-to-2000";
  state.answers.budgetMode = "flexible";
  state.answers.absoluteBudget = "up-to-4500";
  await page.goto(createQuestionnaireShareUrl(state, "http://127.0.0.1:4173/"));
  await choose(page, "button", "Continue with shared answers");
  await expect(page.locator(".primary-results")).toHaveCount(0);
  await expect(page.locator(".stretch-results .recommendation-card")).toHaveCount(3);
  await expect(page.locator(".decision-brief")).toBeVisible();
  const opener = await openComparison(page);
  await expect(summaryFor(page)).not.toContainText("£1,999");
  await closeComparison(page, opener);
  await editAnswer(page, "Edit budget");
  await choose(page, "radio", "No — do not go over my budget");
  await choose(page, "button", "Save changes");
  await expect(page.locator("#results")).toHaveAttribute("data-state", "budget-limited");
  await expect(page.locator(".budget-alternative-list li").first()).toContainText("£499");
  await expect(page.locator(".budget-alternative-list")).not.toContainText("£1,999");
  await expect(page.locator(".recommendation-card, .decision-brief")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Review budget", exact: true })).toBeVisible();
  await expectNoRuntimeErrors(errors);
});
