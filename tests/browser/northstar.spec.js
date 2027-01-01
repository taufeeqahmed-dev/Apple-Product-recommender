import { expect, test } from "@playwright/test";
import { QUESTIONNAIRE_STORAGE_KEY } from "../../js/questionnaire-persistence.js";

import {
  choose,
  completeBaselineJourney,
  continueQuestionnaire,
  editAnswer,
  expectNoRuntimeErrors,
  openNorthstar,
  watchForRuntimeErrors,
} from "./helpers.js";

async function createShareUrlFromStoredState(page, baseUrl = null) {
  return page.evaluate(
    async ({ key, requestedBaseUrl }) => {
      const serialized = localStorage.getItem(key);
      if (!serialized) throw new Error("No saved questionnaire state is available for export.");
      const moduleUrl = new URL("js/questionnaire-url.js", document.baseURI).href;
      const { createQuestionnaireShareUrl } = await import(moduleUrl);
      return createQuestionnaireShareUrl(
        JSON.parse(serialized),
        requestedBaseUrl ?? window.location.href,
      );
    },
    { key: QUESTIONNAIRE_STORAGE_KEY, requestedBaseUrl: baseUrl },
  );
}

async function openAbsoluteNorthstar(page, url) {
  await page.goto(url);
  await expect(page).toHaveTitle(/Northstar/);
  await expect(page.getByRole("main")).toHaveCount(1);
}

async function tabTo(page, locator, maximumTabs = 60) {
  for (let index = 0; index < maximumTabs; index += 1) {
    await page.keyboard.press("Tab");
    if (await locator.evaluate((element) => element === document.activeElement)) return;
  }
  throw new Error(`Could not reach ${await locator.getAttribute("id")} using Tab.`);
}

function budgetField(page, controlId) {
  return page.locator(`fieldset[data-control-id="${controlId}"]`);
}

async function expectBudgetCapChoices(page, limits) {
  const radios = budgetField(page, "absoluteBudget").getByRole("radio");
  expect(await radios.evaluateAll((inputs) => inputs.map((input) => input.value))).toEqual([
    ...limits.map((amount) => `up-to-${amount}`), "no-absolute-limit",
  ]);
  for (const [index, amount] of limits.entries()) {
    await expect(radios.nth(index)).toHaveAccessibleName(`Up to £${amount.toLocaleString("en-GB")}`);
  }
  await expect(radios.last()).toHaveAccessibleName("No absolute maximum");
}

function getSavedQuestionnaireBytes(page) {
  return page.evaluate((key) => localStorage.getItem(key), QUESTIONNAIRE_STORAGE_KEY);
}

async function expectWrappedHelp(page, controlId) {
  const help = page.locator(`#question-help-${controlId}`);
  const layout = await help.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return {
      wraps: range.getClientRects().length > 1,
      fits: element.scrollWidth <= element.clientWidth && document.documentElement.scrollWidth <= innerWidth,
    };
  });
  expect(layout).toEqual({ wraps: true, fits: true });
}

test("budget cap choices refresh in both directions without replacing the user's selection", async ({ page }, testInfo) => {
  if (testInfo.project.name === "mobile") await page.setViewportSize({ width: 320, height: 844 });
  const errors = watchForRuntimeErrors(page);
  await openNorthstar(page);
  const targets = budgetField(page, "budgetTarget");
  const caps = budgetField(page, "absoluteBudget");
  const chosenCap = caps.getByRole("radio", { checked: true });
  const announcements = page.locator("#questionnaire-change-summary");
  const lowTarget = targets.getByRole("radio", { name: "Up to £1,000", exact: true });
  const raisedTarget = targets.getByRole("radio", { name: "Up to £2,500", exact: true });
  await lowTarget.click();
  const flexibility = page.getByRole("group", { name: "Could you spend more for a better match?", exact: true });
  await expect(flexibility).toHaveAccessibleDescription(
    "No keeps recommendations within your target. Maybe shows eligible over-target options separately. Yes lets them appear in your main list.",
  );
  await choose(page, "radio", "Maybe — stay within it where possible");
  await expect(page.getByRole("group", { name: "What’s the most you could spend?", exact: true })).toHaveAccessibleDescription(
    "Optional. Choose a limit to exclude MacBooks above it. Leave this blank if you don't want to set a maximum.",
  );
  if (testInfo.project.name === "mobile") {
    await expectWrappedHelp(page, "budgetMode");
    await expectWrappedHelp(page, "absoluteBudget");
  }
  await expectBudgetCapChoices(page, [1500, 2000, 2500, 3000, 4500]);
  await caps.getByRole("radio", { name: "Up to £2,000", exact: true }).click();

  await announcements.evaluate((element) => {
    window.__budgetClearingAnnouncements = [];
    new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node.textContent) window.__budgetClearingAnnouncements.push(node.textContent);
        }
      }
    }).observe(element, { childList: true });
  });
  await lowTarget.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(raisedTarget).toBeFocused();
  await expect(raisedTarget).toBeChecked();
  await expectBudgetCapChoices(page, [3000, 4500]);
  await expect(chosenCap).toHaveCount(0);
  await expect(announcements).toContainText("£2,000");
  expect(await page.evaluate(() => window.__budgetClearingAnnouncements)).toEqual([
    await announcements.textContent(),
  ]);
  expect(JSON.parse(await getSavedQuestionnaireBytes(page)).answers).not.toHaveProperty("absoluteBudget");

  await caps.getByRole("radio", { name: "Up to £4,500", exact: true }).click();
  await lowTarget.click();
  await expect(lowTarget).toBeFocused();
  await expect(lowTarget).toBeChecked();
  await expectBudgetCapChoices(page, [1500, 2000, 2500, 3000, 4500]);
  await expect(chosenCap).toHaveAccessibleName("Up to £4,500");
  expect(JSON.parse(await getSavedQuestionnaireBytes(page)).answers.absoluteBudget).toBe("up-to-4500");
  expect(await page.evaluate(() => window.__budgetClearingAnnouncements)).toHaveLength(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await caps.getByRole("radio", { name: "Up to £2,000", exact: true }).click();
  await continueQuestionnaire(page);
  await expect(page.getByRole("heading", { name: "Choose your main uses", exact: true })).toBeFocused();
  expect(JSON.parse(await getSavedQuestionnaireBytes(page)).answers).toMatchObject({
    budgetTarget: "up-to-1000", budgetMode: "flexible", absoluteBudget: "up-to-2000",
  });
  await choose(page, "button", "Back");
  await expect(page.getByRole("heading", { name: "Set your budget", exact: true })).toBeFocused();
  await expect(chosenCap).toHaveAccessibleName("Up to £2,000");
  await expectNoRuntimeErrors(errors);
});

test("budget cap choices at the highest target keep omission and no absolute maximum distinct", async ({ page }) => {
  const errors = watchForRuntimeErrors(page);
  await openNorthstar(page);
  const targets = budgetField(page, "budgetTarget");
  const caps = budgetField(page, "absoluteBudget");
  const highestTarget = targets.getByRole("radio", { name: "Up to £4,500", exact: true });
  await targets.getByRole("radio", { name: "Up to £2,500", exact: true }).click();
  await choose(page, "radio", "Yes — consider a stronger match above it");
  await expectBudgetCapChoices(page, [3000, 4500]);
  await caps.getByRole("radio", { name: "Up to £4,500", exact: true }).click();
  await highestTarget.click();
  await expect(highestTarget).toBeFocused();
  await expectBudgetCapChoices(page, []);
  await expect(caps.getByRole("radio", { checked: true })).toHaveCount(0);
  await continueQuestionnaire(page);
  await expect(page.getByRole("heading", { name: "Choose your main uses", exact: true })).toBeFocused();
  expect(JSON.parse(await getSavedQuestionnaireBytes(page)).answers).toEqual({
    budgetTarget: "up-to-4500", budgetMode: "stretch",
  });

  await choose(page, "button", "Back");
  await expectBudgetCapChoices(page, []);
  await expect(caps.getByRole("radio", { checked: true })).toHaveCount(0);
  await caps.getByRole("radio", { name: "No absolute maximum", exact: true }).click();
  await continueQuestionnaire(page);
  await expect(page.getByRole("heading", { name: "Choose your main uses", exact: true })).toBeFocused();
  expect(JSON.parse(await getSavedQuestionnaireBytes(page)).answers).toEqual({
    budgetTarget: "up-to-4500", budgetMode: "stretch", absoluteBudget: "no-absolute-limit",
  });

  await choose(page, "button", "Back");
  await expect(caps.getByRole("radio", { name: "No absolute maximum", exact: true })).toBeChecked();
  await choose(page, "radio", "No — do not go over my budget");
  await expect(caps).toHaveCount(0);
  expect(JSON.parse(await getSavedQuestionnaireBytes(page)).answers).toEqual({
    budgetTarget: "up-to-4500", budgetMode: "strict",
  });
  await expectNoRuntimeErrors(errors);
});

test("budget cap choices refresh during a shared results edit before Cancel or Save", async ({ page }) => {
  const errors = watchForRuntimeErrors(page);
  await openNorthstar(page);
  await completeBaselineJourney(page);
  // Heavy multitasking brings the available £2,499 Pro into the top three.
  await editAnswer(page, "Edit multitasking");
  await choose(page, "radio", "Heavy — demanding apps, development tools or one virtual machine");
  await choose(page, "button", "Save changes");
  await editAnswer(page, "Edit budget");
  const targets = budgetField(page, "budgetTarget");
  const caps = budgetField(page, "absoluteBudget");
  await targets.getByRole("radio", { name: "Up to £2,500", exact: true }).click();
  await choose(page, "radio", "Yes — consider a stronger match above it");
  const originalCap = caps.getByRole("radio", { name: "Up to £3,000", exact: true });
  await originalCap.click();
  await choose(page, "button", "Save changes");
  await expect(page.locator("#results-title")).toBeFocused();

  const shareBefore = await createShareUrlFromStoredState(page);
  await page.goto("about:blank");
  await openAbsoluteNorthstar(page, shareBefore);
  await choose(page, "button", "Continue with shared answers");
  await expect(page.locator("#results-title")).toBeFocused();
  const bytesBefore = await getSavedQuestionnaireBytes(page);
  const prices = page.locator(".recommendation-card .recommendation-price");
  await expect(prices.filter({ hasText: "£2,499" })).toHaveCount(1);
  const pricesBefore = await prices.allTextContents();
  const editControl = await editAnswer(page, "Edit budget");
  await expectBudgetCapChoices(page, [3000, 4500]);
  await expect(originalCap).toBeChecked();

  const lowerTarget = targets.getByRole("radio", { name: "Up to £1,000", exact: true });
  await lowerTarget.click();
  await expect(lowerTarget).toBeFocused();
  await expectBudgetCapChoices(page, [1500, 2000, 2500, 3000, 4500]);
  await expect(originalCap).toBeChecked();
  const newCap = caps.getByRole("radio", { name: "Up to £1,500", exact: true });
  await newCap.click();
  await expect(newCap).toBeChecked();
  expect(await getSavedQuestionnaireBytes(page)).toBe(bytesBefore);
  expect(page.url()).toBe(shareBefore);
  await choose(page, "button", "Cancel edit");
  await expect(editControl).toBeFocused();
  expect(await getSavedQuestionnaireBytes(page)).toBe(bytesBefore);
  expect(page.url()).toBe(shareBefore);
  expect(await createShareUrlFromStoredState(page)).toBe(shareBefore);
  expect(await prices.allTextContents()).toEqual(pricesBefore);

  await editControl.click();
  await expect(originalCap).toBeChecked();
  await lowerTarget.click();
  await newCap.click();
  await choose(page, "button", "Save changes");
  await expect(page.locator("#results-title")).toBeFocused();
  await expect(page.locator("#results")).toHaveAttribute("data-state", "ok");
  await expect(page.locator(".decision-brief")).toBeVisible();
  await expect(prices.filter({ hasText: "£2,499" })).toHaveCount(0);
  await expect(prices.filter({ hasText: "£1,499" })).toHaveCount(1);
  expect(JSON.parse(await getSavedQuestionnaireBytes(page)).answers).toMatchObject({
    budgetTarget: "up-to-1000", budgetMode: "stretch", absoluteBudget: "up-to-1500",
  });
  expect(page.url()).toBe(await createShareUrlFromStoredState(page));
  expect(page.url()).not.toBe(shareBefore);
  await expectNoRuntimeErrors(errors);
});

test("must-have help stays accessible and None preserves existing budget and storage limits", async ({ page }, testInfo) => {
  if (testInfo.project.name === "mobile") await page.setViewportSize({ width: 320, height: 844 });
  const errors = watchForRuntimeErrors(page);
  await openNorthstar(page);
  await completeBaselineJourney(page);
  await editAnswer(page, "Edit budget");
  await choose(page, "radio", "Up to £1,000");
  await choose(page, "radio", "Maybe — stay within it where possible");
  await budgetField(page, "absoluteBudget").getByRole("radio", { name: "Up to £2,000", exact: true }).click();
  await choose(page, "button", "Save changes");

  const editMustHaves = await editAnswer(page, "Edit must-haves");
  await expect(page.getByRole("heading", { name: "Choose your must-haves", exact: true })).toBeFocused();
  const mustHaves = page.getByRole("group", { name: "Which of these are absolute must-haves?", exact: true });
  await expect(mustHaves).toHaveAccessibleDescription(
    "Choose only requirements a MacBook must meet. For workload, Northstar estimates the processing power and memory your answers call for. Choose ‘None’ on its own to keep just your existing budget and storage limits, if set.",
  );
  if (testInfo.project.name === "mobile") await expectWrappedHelp(page, "essentialRequirements");
  const workload = mustHaves.getByRole("checkbox", { name: "Comfortably handle all the activities I selected", exact: true });
  const none = mustHaves.getByRole("checkbox", { name: "None — find the best overall balance", exact: true });
  await expect(none).toBeChecked();
  await tabTo(page, workload);
  await page.keyboard.press("Space");
  await expect(workload).toBeChecked();
  await expect(none).not.toBeChecked();
  const cancel = page.getByRole("button", { name: "Cancel edit", exact: true });
  await tabTo(page, cancel);
  await page.keyboard.press("Enter");
  await expect(editMustHaves).toBeFocused();

  await editMustHaves.click();
  await expect(none).toBeChecked();
  await choose(page, "checkbox", "Comfortably handle all the activities I selected");
  await tabTo(page, none);
  await page.keyboard.press("Space");
  await expect(none).toBeChecked();
  await expect(workload).not.toBeChecked();
  const save = page.getByRole("button", { name: "Save changes", exact: true });
  await tabTo(page, save);
  await page.keyboard.press("Enter");
  await expect(page.locator("#results-title")).toBeFocused();
  expect(JSON.parse(await getSavedQuestionnaireBytes(page)).answers).toMatchObject({
    budgetTarget: "up-to-1000", budgetMode: "flexible", absoluteBudget: "up-to-2000",
    minimumStorage: "512gb", essentialRequirements: ["none"],
  });
  await expectNoRuntimeErrors(errors);
});

for (const session of ["saved", "shared"]) {
  test(`cancelling a completed budget edit preserves ${session} state, results, focus and sharing`, async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: { async writeText(value) { window.__cancelEditCopiedUrl = value; } },
      });
    });
    const errors = watchForRuntimeErrors(page);
    await openNorthstar(page);
    await completeBaselineJourney(page);
    if (session === "shared") {
      const sharedUrl = await createShareUrlFromStoredState(page);
      await page.goto("about:blank");
      await openAbsoluteNorthstar(page, sharedUrl);
      await choose(page, "button", "Continue with shared answers");
    } else {
      await page.reload();
      await page.getByRole("region", { name: "Continue where you left off?", exact: true })
        .getByRole("button", { name: "Continue", exact: true }).click();
    }
    await expect(page.locator("#results-title")).toBeFocused();
    const brief = page.getByRole("region", { name: "Why this fits", exact: true });
    await brief.locator("summary").click();
    const cardsBefore = await page.locator(".recommendation-card").allTextContents();
    const resultsAnnouncementBefore = await page.locator("#results-announcement").textContent();
    const urlBefore = page.url();
    const shareUrlBefore = await createShareUrlFromStoredState(page);
    const storedBefore = await page.evaluate((key) => {
      const serialized = localStorage.getItem(key);
      window.__cancelEditStorageWrites = [];
      const originalSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function (storageKey, value) {
        if (this === localStorage && storageKey === key) window.__cancelEditStorageWrites.push(value);
        return Reflect.apply(originalSetItem, this, [storageKey, value]);
      };
      return serialized;
    }, QUESTIONNAIRE_STORAGE_KEY);

    const editControl = await editAnswer(page, "Edit budget");
    await choose(page, "radio", "Up to £1,500");
    await choose(page, "radio", "No — do not go over my budget");
    expect(await page.evaluate((key) => localStorage.getItem(key), QUESTIONNAIRE_STORAGE_KEY)).toBe(storedBefore);
    expect(page.url()).toBe(urlBefore);
    await page.getByRole("button", { name: "Cancel edit", exact: true }).focus();
    await page.keyboard.press("Enter");

    await expect(editControl).toBeFocused();
    await expect(page.locator("#questionnaire-form")).toBeHidden();
    await expect(page.locator("#results")).toHaveAttribute("data-state", "ok");
    expect(await page.locator(".recommendation-card").allTextContents()).toEqual(cardsBefore);
    await expect(brief.locator("details")).toHaveJSProperty("open", true);
    expect(await page.locator("#results-announcement").textContent()).toBe(resultsAnnouncementBefore);
    expect(await page.evaluate((key) => localStorage.getItem(key), QUESTIONNAIRE_STORAGE_KEY)).toBe(storedBefore);
    expect(await page.evaluate(() => window.__cancelEditStorageWrites)).toEqual([]);
    expect(page.url()).toBe(urlBefore);

    await choose(page, "button", "Share results");
    await expect(page.getByRole("region", { name: "Share this result", exact: true })).toBeVisible();
    await choose(page, "button", "Copy link");
    await expect(page.locator("#results-share-status")).toHaveText("Recommendation link copied.");
    expect(await page.evaluate(() => window.__cancelEditCopiedUrl)).toBe(shareUrlBefore);

    await page.reload();
    if (session === "shared") {
      await choose(page, "button", "Continue with shared answers");
    } else {
      await page.getByRole("region", { name: "Continue where you left off?", exact: true })
        .getByRole("button", { name: "Continue", exact: true }).click();
    }
    await expect(page.locator("#results-title")).toBeFocused();
    expect(await page.locator(".recommendation-card").allTextContents()).toEqual(cardsBefore);
    await expect(page.getByRole("button", { name: "Share results", exact: true })).toBeVisible();
    expect(await page.evaluate((key) => localStorage.getItem(key), QUESTIONNAIRE_STORAGE_KEY)).toBe(storedBefore);
    expect(page.url()).toBe(urlBefore);
    await expectNoRuntimeErrors(errors);
  });
}

test("the seven-step branch preserves answers and clears only obsolete activities", async ({ page }) => {
  const errors = watchForRuntimeErrors(page);
  await openNorthstar(page);

  await expect(page.locator("#questionnaire-progress-text")).toHaveText(
    "Getting to know your needs",
  );
  await expect(page.locator("#questionnaire-progress-detail")).toHaveText("Step 1 of 7");
  await expect(page.locator("#questionnaire-progress")).toHaveAttribute(
    "aria-valuetext",
    "Step 1 of 7",
  );
  await expect(page.locator("#questionnaire-progress-text")).not.toHaveAttribute("aria-live");
  const budgetFieldset = page.locator('fieldset[data-control-id="budgetTarget"]');
  await expect(budgetFieldset).toHaveAttribute(
    "aria-describedby",
    /question-help-budgetTarget/,
  );
  await expect(page.locator("#question-help-budgetTarget")).toHaveText(
    "Choose the most you’d ideally like to spend.",
  );
  await expect(page.locator("#question-heading-budget")).toHaveAttribute(
    "aria-describedby",
    "questionnaire-progress-text questionnaire-progress-detail",
  );
  await choose(page, "button", "Continue");
  await expect(page.getByRole("alert")).toHaveText("Choose an answer before continuing.");
  await expect(page.getByRole("radio", { name: "Up to £1,000", exact: true })).toBeFocused();

  await choose(page, "radio", "I’m not sure yet");
  await continueQuestionnaire(page);
  await expect(page.getByRole("heading", { name: "Choose your main uses", exact: true })).toBeFocused();

  await choose(page, "checkbox", "University, studying and general productivity");
  await continueQuestionnaire(page);
  await expect(page.locator("#questionnaire-progress-text")).toHaveText(
    "A few details left",
  );
  await expect(page.locator("#questionnaire-progress-detail")).toHaveText("Step 3 of 7");
  await choose(page, "checkbox", "Research, large spreadsheets and many browser tabs");
  await continueQuestionnaire(page);
  await choose(page, "button", "Back");
  await expect(
    page.getByRole("checkbox", {
      name: "Research, large spreadsheets and many browser tabs",
      exact: true,
    }),
  ).toBeChecked();
  await choose(page, "button", "Back");
  await choose(page, "checkbox", "Programming and software development");
  await choose(page, "checkbox", "University, studying and general productivity");
  await expect(page.locator("#questionnaire-change-summary")).toContainText(
    "Research, large spreadsheets and many browser tabs",
  );
  await expect(page.locator("#questionnaire-progress-text")).toHaveText(
    "Getting to know your needs",
  );

  await continueQuestionnaire(page);
  await expect(page.getByRole("heading", { name: "Tell us what you’ll do", exact: true })).toBeFocused();
  await expect(page.getByRole("checkbox", { name: "Docker or containers", exact: true })).toBeVisible();
  await expect(
    page.getByRole("checkbox", {
      name: "Research, large spreadsheets and many browser tabs",
      exact: true,
    }),
  ).toHaveCount(0);

  await choose(page, "checkbox", "Docker or containers");
  await continueQuestionnaire(page);
  await choose(page, "radio", "Heavy — demanding apps, development tools or one virtual machine");
  await continueQuestionnaire(page);
  await choose(page, "radio", "A balance of both");
  await choose(page, "radio", "14-inch");
  await continueQuestionnaire(page);
  await choose(page, "radio", "512 GB");
  await continueQuestionnaire(page);
  await choose(page, "checkbox", "Stay within a strict weight limit");
  await choose(
    page,
    "checkbox",
    "Support the number of external monitors I need",
  );
  await expect(page.locator("#questionnaire-change-summary")).not.toContainText(
    "essential-detail question was added",
  );
  await continueQuestionnaire(page);
  await expect(page.locator("#questionnaire-progress-text")).toHaveText(
    "Almost ready",
  );
  await expect(page.locator("#questionnaire-progress-detail")).toHaveText("Step 8 of 9");
  await expect(page.locator("#questionnaire-change-summary")).toContainText(
    "2 essential-detail questions follow so Northstar can apply your must-haves.",
  );
  await expect(page.locator("#questionnaire-change-summary")).not.toContainText(
    "questions based on your answers",
  );

  await choose(page, "radio", "1.25 kg");
  await continueQuestionnaire(page);
  const monitorFieldset = page.locator('fieldset[data-control-id="externalDisplayCount"]');
  await expect(monitorFieldset).toHaveAttribute(
    "aria-describedby",
    /question-help-externalDisplayCount/,
  );
  await expect(page.locator("#question-help-externalDisplayCount")).toHaveText(
    "This means external monitors used at the same time as the MacBook’s built-in screen.",
  );
  await choose(page, "radio", "Four or more");
  await choose(page, "button", "See recommendations");
  await expect(page.locator("#results-title")).toBeFocused();
  await expect(page.getByRole("heading", { name: "Why no exact match was found" })).toBeVisible();
  await expect(page.locator(".decision-brief")).toHaveCount(0);
  await expect(page.getByRole("region", { name: /Recommendation confidence:/ })).toHaveCount(0);
  const recovery = page.getByRole("region", { name: "Review blocking requirements", exact: true });
  await expect(recovery).toContainText("mandatory maximum weight is 1.25 kg");
  await expect(recovery).toContainText("at least 4 external monitors");
  await expectNoRuntimeErrors(errors);
});

test("grouped results editing refreshes recommendations without stale state", async ({ page }) => {
  const errors = watchForRuntimeErrors(page);
  await openNorthstar(page);
  await completeBaselineJourney(page);
  await expect(page.locator("#results-title")).toBeFocused();

  await editAnswer(page, "Edit uses");
  await expect(page.getByRole("heading", { name: "Choose your main uses", exact: true })).toBeFocused();
  await choose(page, "checkbox", "Programming and software development");
  await choose(page, "checkbox", "University, studying and general productivity");
  await expect(page.locator("#questionnaire-change-summary")).toContainText(
    "Research, large spreadsheets and many browser tabs",
  );
  await choose(page, "button", "Save changes");

  await expect(page.getByRole("heading", { name: "Tell us what you’ll do", exact: true })).toBeFocused();
  await choose(page, "checkbox", "Docker or containers");
  await choose(page, "button", "Save changes");
  await expect(page.locator("#results-title")).toBeFocused();
  await expect(page.locator("#results-stage-label")).toHaveText("Recommendations refreshed");
  await expect(page.locator(".decision-brief")).toHaveCount(1);

  const review = page.getByRole("region", { name: "Review your answers", exact: true });
  await expect(review).toContainText("Programming and software development");
  await expect(review).toContainText("Docker or containers");
  await expect(review).not.toContainText("Research, large spreadsheets and many browser tabs");

  await editAnswer(page, "Edit storage");
  await choose(page, "radio", "1 TB");
  await choose(page, "button", "Save changes");
  await expect(page.locator("#results-title")).toBeFocused();
  await expect(review).toContainText("At least 1 TB");

  await editAnswer(page, "Edit must-haves");
  await choose(page, "checkbox", "Stay within a strict weight limit");
  await choose(page, "button", "Save changes");
  await expect(page.getByRole("heading", { name: "Set your weight limit", exact: true })).toBeFocused();
  await choose(page, "radio", "1.55 kg");
  await choose(page, "button", "Save changes");
  await expect(page.locator("#results-title")).toBeFocused();
  await expect(review).toContainText("Weight limit: 1.55 kg");

  await editAnswer(page, "Edit must-haves");
  await choose(page, "checkbox", "None — find the best overall balance");
  await expect(page.locator("#questionnaire-change-summary")).toContainText("1.55 kg");
  await choose(page, "button", "Save changes");
  await expect(page.locator("#results-title")).toBeFocused();
  await expect(review).toContainText("No additional must-haves");
  await expect(review).not.toContainText("Weight limit: 1.55 kg");
  await expectNoRuntimeErrors(errors);
});

test("classifications, confidence and comparison remain accessible and responsive", async ({
  page,
}, testInfo) => {
  const errors = watchForRuntimeErrors(page);
  await openNorthstar(page);
  await completeBaselineJourney(page);

  const confidence = page.getByRole("region", { name: /Recommendation confidence:/ });
  const methodDetails = page.locator(".results-method-details");
  await expect(methodDetails).not.toHaveAttribute("open", "");
  await expect(confidence).toBeHidden();
  await page.getByText("How Northstar reached this result", { exact: true }).click();
  await expect(confidence).toBeVisible();
  await expect(confidence).toContainText("Documented labels: High 80–100; Moderate 55–79; Low 0–54.");
  const classifications = page.getByRole("region", { name: "How to read these results", exact: true });
  await expect(classifications).toContainText("Exact match:");
  await expect(classifications).toContainText("Closest match:");
  await expect(classifications).toContainText("Stretch-budget match:");
  await expect(page.getByRole("article")).toHaveCount(3);
  const rankingDetails = page.getByText("Score and ranking details", { exact: true });
  await expect(rankingDetails).toHaveCount(3);
  await expect(page.getByText(/Northstar fit score:/).first()).toBeHidden();
  await page.getByText("How Northstar reached this result", { exact: true }).click();

  const cardWidths = await page.locator(".primary-results .recommendation-card").evaluateAll(
    (cards) => cards.map((card) => card.getBoundingClientRect().width),
  );
  expect(cardWidths).toHaveLength(3);
  if (testInfo.project.name === "desktop") {
    expect(cardWidths[0]).toBeGreaterThan(cardWidths[1]);
  } else {
    expect(Math.abs(cardWidths[0] - cardWidths[1])).toBeLessThan(2);
  }

  const methodSummary = page.getByText("How Northstar reached this result", { exact: true });
  await expect(methodSummary).toBeFocused();
  const compareButton = page.getByRole("button", { name: "Compare top 3", exact: true });
  for (let index = 0; index < 5; index += 1) {
    await page.keyboard.press("Shift+Tab");
    if (await compareButton.evaluate((button) => button === document.activeElement)) break;
  }
  await expect(compareButton).toBeFocused();
  await page.keyboard.press("Enter");

  const dialog = page.getByRole("dialog", { name: "Compare recommendations", exact: true });
  await expect(dialog).toBeVisible();
  await expect(page.locator("#comparison-title")).toBeFocused();
  await expect(dialog.getByRole("table", { name: "Top 3 recommendation comparison" })).toBeVisible();
  await expect(dialog.getByRole("columnheader")).toHaveCount(4);
  const scrollRegion = dialog.getByRole("region", {
    name: "Scrollable recommendation comparison",
    exact: true,
  });

  const layout = await page.evaluate(() => {
    const dialogRect = document.querySelector("#comparison-dialog").getBoundingClientRect();
    const scroll = document.querySelector(".comparison-table-wrap");
    return {
      pageOverflow: document.documentElement.scrollWidth > window.innerWidth,
      dialogWithinViewport:
        dialogRect.left >= 0 && dialogRect.right <= window.innerWidth &&
        dialogRect.top >= 0 && dialogRect.bottom <= window.innerHeight,
      tableOverflow: scroll.scrollWidth > scroll.clientWidth,
    };
  });
  expect(layout.pageOverflow).toBe(false);
  expect(layout.dialogWithinViewport).toBe(true);
  expect(layout.tableOverflow).toBe(testInfo.project.name !== "desktop");

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(compareButton).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Close comparison", exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  const catalogueSummary = dialog.locator(".comparison-summary-sources > summary");
  await expect(catalogueSummary).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(scrollRegion).toBeFocused();
  if (testInfo.project.name !== "desktop") {
    const before = await scrollRegion.evaluate((element) => element.scrollLeft);
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => scrollRegion.evaluate((element) => element.scrollLeft)).toBeGreaterThan(before);
  }
  await page.keyboard.press("Shift+Tab");
  await expect(catalogueSummary).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Enter");
  await expect(dialog).toBeHidden();
  await expect(compareButton).toBeFocused();
  await expectNoRuntimeErrors(errors);
});

test("completed results can be shared and copied with accessible keyboard feedback", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        async writeText(value) {
          window.__northstarCopiedUrl = value;
        },
      },
    });
  });
  const errors = watchForRuntimeErrors(page);
  await openNorthstar(page);
  await completeBaselineJourney(page);

  const shareTrigger = page.getByRole("button", { name: "Share results", exact: true });
  await expect(shareTrigger).toBeVisible();
  await tabTo(page, shareTrigger);
  await expect(shareTrigger).toBeFocused();
  await page.keyboard.press("Enter");

  const sharePanel = page.getByRole("region", { name: "Share this result", exact: true });
  await expect(sharePanel).toBeVisible();
  await expect(page.locator("#results-share-title")).toBeFocused();
  await expect(sharePanel).toContainText(
    "Anyone with this link can view the questionnaire choices included in it.",
  );
  await expect(sharePanel).toContainText("no account or saved browser metadata");
  await expect(sharePanel).toContainText("recalculates recommendations");

  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Close sharing", exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  const copyButton = page.getByRole("button", { name: "Copy link", exact: true });
  await expect(copyButton).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#results-share-status")).toHaveText("Recommendation link copied.");
  await expect(page.locator("#results-share-fallback")).toBeHidden();

  const copiedUrl = await page.evaluate(() => window.__northstarCopiedUrl);
  expect(new URL(copiedUrl).hash).toMatch(/^#northstar=v1\./);
  expect(copiedUrl).not.toContain("MacBook");
  await page.getByRole("button", { name: "Close sharing", exact: true }).click();
  await expect(shareTrigger).toBeFocused();
  await expect(page.locator("#results-share-status")).toBeHidden();
  await expect(page.locator("#results-share-url")).toHaveValue("");
  await expectNoRuntimeErrors(errors);
});

test("clipboard failure exposes a selected manual-copy field without mobile overflow", async ({
  page,
}, testInfo) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        async writeText() {
          throw new DOMException("Clipboard permission denied", "NotAllowedError");
        },
      },
    });
  });
  const errors = watchForRuntimeErrors(page);
  await openNorthstar(page);
  await completeBaselineJourney(page);
  await page.getByRole("button", { name: "Share results", exact: true }).click();
  await page.getByRole("button", { name: "Copy link", exact: true }).click();

  await expect(page.locator("#results-share-status")).toHaveText("Copy this link manually.");
  const fallback = page.locator("#results-share-fallback");
  const urlField = page.getByRole("textbox", { name: "Recommendation link", exact: true });
  await expect(fallback).toBeVisible();
  await expect(urlField).toBeFocused();
  await expect(urlField).toHaveAttribute("readonly", "");
  await expect(urlField).toHaveValue(/^http:\/\/127\.0\.0\.1:4173\/#northstar=v1\./);
  expect(
    await urlField.evaluate((field) =>
      field.selectionStart === 0 && field.selectionEnd === field.value.length,
    ),
  ).toBe(true);

  const layout = await page.evaluate(() => {
    const panel = document.querySelector("#results-share-panel").getBoundingClientRect();
    const field = document.querySelector("#results-share-url").getBoundingClientRect();
    const copy = document.querySelector("#results-share-copy").getBoundingClientRect();
    const title = document.querySelector("#results-share-title").getBoundingClientRect();
    const close = document.querySelector("#results-share-close").getBoundingClientRect();
    return {
      pageOverflow: document.documentElement.scrollWidth > window.innerWidth,
      panelWithinPage: panel.left >= 0 && panel.right <= window.innerWidth,
      fieldWithinPanel: field.left >= panel.left && field.right <= panel.right,
      copyHeight: copy.height,
      titleLeft: title.left,
      titleRight: title.right,
      titleBottom: title.bottom,
      closeLeft: close.left,
      closeTop: close.top,
      closeHeight: close.height,
    };
  });
  expect(layout.pageOverflow).toBe(false);
  expect(layout.panelWithinPage).toBe(true);
  expect(layout.fieldWithinPanel).toBe(true);
  expect(layout.copyHeight).toBeGreaterThanOrEqual(44);
  expect(layout.closeHeight).toBeGreaterThanOrEqual(44);
  if (testInfo.project.name === "mobile") {
    expect(layout.closeTop).toBeGreaterThanOrEqual(layout.titleBottom);
    expect(Math.abs(layout.closeLeft - layout.titleLeft)).toBeLessThanOrEqual(1);

    await page.setViewportSize({ width: 320, height: 844 });
    const narrowLayout = await page.evaluate(() => {
      const panel = document.querySelector("#results-share-panel").getBoundingClientRect();
      const field = document.querySelector("#results-share-url").getBoundingClientRect();
      const title = document.querySelector("#results-share-title").getBoundingClientRect();
      const close = document.querySelector("#results-share-close").getBoundingClientRect();
      return {
        pageOverflow: document.documentElement.scrollWidth > window.innerWidth,
        panelWithinPage: panel.left >= 0 && panel.right <= window.innerWidth,
        fieldWithinPanel: field.left >= panel.left && field.right <= panel.right,
        titleLeft: title.left,
        titleBottom: title.bottom,
        closeLeft: close.left,
        closeTop: close.top,
        closeHeight: close.height,
      };
    });
    expect(narrowLayout.pageOverflow).toBe(false);
    expect(narrowLayout.panelWithinPage).toBe(true);
    expect(narrowLayout.fieldWithinPanel).toBe(true);
    expect(narrowLayout.closeTop).toBeGreaterThanOrEqual(narrowLayout.titleBottom);
    expect(Math.abs(narrowLayout.closeLeft - narrowLayout.titleLeft)).toBeLessThanOrEqual(1);
    expect(narrowLayout.closeHeight).toBeGreaterThanOrEqual(44);
  } else {
    expect(layout.closeLeft).toBeGreaterThan(layout.titleRight);
  }

  await page.keyboard.press("Shift+Tab");
  await expect(page.getByRole("button", { name: "Copy link", exact: true })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(page.getByRole("button", { name: "Close sharing", exact: true })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Share results", exact: true })).toBeFocused();
  await expectNoRuntimeErrors(errors);
});

test("saved partial progress is offered explicitly and can be continued or discarded", async ({
  page,
}) => {
  const errors = watchForRuntimeErrors(page);
  await openNorthstar(page);
  await choose(page, "radio", "I’m not sure yet");
  await continueQuestionnaire(page);
  await choose(page, "checkbox", "University, studying and general productivity");

  await expect.poll(() => page.evaluate((key) => localStorage.getItem(key), QUESTIONNAIRE_STORAGE_KEY))
    .not.toBeNull();
  await page.reload();

  const resume = page.getByRole("region", { name: "Continue where you left off?", exact: true });
  const continueSaved = resume.getByRole("button", { name: "Continue", exact: true });
  await expect(resume).toBeVisible();
  await expect(resume).toContainText("saved only in this browser on this device");
  await expect(resume).toContainText("not uploaded to Northstar");
  await expect(page.locator("#questionnaire-form")).toBeHidden();

  for (let index = 0; index < 20; index += 1) {
    await page.keyboard.press("Tab");
    if (await continueSaved.evaluate((button) => button === document.activeElement)) break;
  }
  await expect(continueSaved).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(page.getByRole("heading", { name: "Choose your main uses", exact: true })).toBeFocused();
  await expect(
    page.getByRole("checkbox", {
      name: "University, studying and general productivity",
      exact: true,
    }),
  ).toBeChecked();
  await expect(page.locator("#questionnaire-change-summary")).toContainText(
    "Saved progress restored",
  );

  await continueQuestionnaire(page);
  await choose(page, "checkbox", "Research, large spreadsheets and many browser tabs");
  await continueQuestionnaire(page);
  await choose(page, "radio", "Moderate — several apps and lots of tabs");
  await continueQuestionnaire(page);
  await choose(page, "radio", "A balance of both");
  await choose(page, "radio", "No preference");
  await continueQuestionnaire(page);
  await choose(page, "radio", "512 GB");
  await continueQuestionnaire(page);
  await choose(page, "checkbox", "None — find the best overall balance");
  await choose(page, "button", "See recommendations");
  await expect(page.locator("#results-title")).toBeFocused();
  await expect(page.getByRole("article")).toHaveCount(3);

  await page.reload();
  await expect(resume).toBeVisible();
  const startAgain = resume.getByRole("button", { name: "Start again", exact: true });
  await startAgain.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Set your budget", exact: true })).toBeFocused();
  await expect(page.locator('input[type="radio"]:checked')).toHaveCount(0);
  await expect(page.locator("#questionnaire-change-summary")).toContainText("Saved progress cleared");
  expect(await page.evaluate((key) => localStorage.getItem(key), QUESTIONNAIRE_STORAGE_KEY)).toBeNull();

  await page.reload();
  await expect(resume).toBeHidden();
  await expect(page.locator("#questionnaire-form")).toBeVisible();
  await expectNoRuntimeErrors(errors);
});

test("completed progress is recalculated on restore and confirmed restart prevents another resume", async ({
  page,
}) => {
  const errors = watchForRuntimeErrors(page);
  await openNorthstar(page);
  await completeBaselineJourney(page);
  const firstResultBeforeReload = await page.locator(".recommendation-card h3").first().textContent();
  const storedBeforeReload = await page.evaluate(
    (key) => localStorage.getItem(key),
    QUESTIONNAIRE_STORAGE_KEY,
  );
  expect(storedBeforeReload).not.toBeNull();
  expect(storedBeforeReload).not.toContain("MacBook");
  expect(storedBeforeReload).not.toContain("recommendation");
  expect(storedBeforeReload).not.toContain("confidence");

  await page.reload();
  const resume = page.getByRole("region", { name: "Continue where you left off?", exact: true });
  await expect(resume).toBeVisible();
  await resume.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.locator("#results-title")).toBeFocused();
  await expect(page.getByRole("article")).toHaveCount(3);
  await expect(page.locator(".recommendation-card h3").first()).toHaveText(firstResultBeforeReload);
  await expect(page.locator(".decision-brief")).toHaveCount(1);

  await page.getByRole("button", { name: "Restart questionnaire", exact: true }).last().click();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  expect(await page.evaluate((key) => localStorage.getItem(key), QUESTIONNAIRE_STORAGE_KEY))
    .toBe(storedBeforeReload);

  await page.getByRole("button", { name: "Restart questionnaire", exact: true }).last().click();
  await page.getByRole("button", { name: "Yes, restart", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Set your budget", exact: true })).toBeFocused();
  expect(await page.evaluate((key) => localStorage.getItem(key), QUESTIONNAIRE_STORAGE_KEY)).toBeNull();

  await page.reload();
  await expect(resume).toBeHidden();
  await expect(page.locator("#questionnaire-form")).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(0);
  await expect(page.locator(".decision-brief")).toHaveCount(0);
  await expectNoRuntimeErrors(errors);
});

test("a partial share URL restores an adaptive journey in a fresh browser context", async ({
  page,
  browser,
}) => {
  const sourceErrors = watchForRuntimeErrors(page);
  await openNorthstar(page);
  await choose(page, "radio", "I’m not sure yet");
  await continueQuestionnaire(page);
  await choose(page, "checkbox", "University, studying and general productivity");
  await continueQuestionnaire(page);
  await choose(page, "checkbox", "Research, large spreadsheets and many browser tabs");
  const shareUrl = await createShareUrlFromStoredState(page);

  const freshContext = await browser.newContext({ viewport: page.viewportSize() ?? undefined });
  const sharedPage = await freshContext.newPage();
  const sharedErrors = watchForRuntimeErrors(sharedPage);
  await openAbsoluteNorthstar(sharedPage, shareUrl);
  const importedUrl = sharedPage.url();

  const importRegion = sharedPage.getByRole("region", {
    name: "Open shared questionnaire?",
    exact: true,
  });
  await expect(importRegion).toBeVisible();
  await expect(importRegion).toContainText("Anyone with the link can recover its questionnaire choices");
  const adoptButton = importRegion.getByRole("button", {
    name: "Continue with shared answers",
    exact: true,
  });
  await adoptButton.focus();
  await sharedPage.keyboard.press("Enter");

  await expect(sharedPage.getByRole("heading", { name: "Tell us what you’ll do", exact: true })).toBeFocused();
  await expect(
    sharedPage.getByRole("checkbox", {
      name: "Research, large spreadsheets and many browser tabs",
      exact: true,
    }),
  ).toBeChecked();
  await expect(sharedPage.locator("#questionnaire-change-summary")).toContainText(
    "These answers came from a shared link",
  );
  await continueQuestionnaire(sharedPage);
  await expect(sharedPage.getByRole("heading", { name: "Tell us about multitasking", exact: true })).toBeFocused();
  expect(sharedPage.url()).not.toBe(importedUrl);
  expect(new URL(sharedPage.url()).hash).toMatch(/^#northstar=v1\./);
  const adoptedStorage = await sharedPage.evaluate(
    (key) => localStorage.getItem(key),
    QUESTIONNAIRE_STORAGE_KEY,
  );
  expect(adoptedStorage).toMatch(/^\{/);
  expect(adoptedStorage).not.toContain("northstar=v1");
  await expectNoRuntimeErrors(sourceErrors);
  await expectNoRuntimeErrors(sharedErrors);
  await freshContext.close();
});

test("a complete share URL recalculates recommendations in a fresh browser context", async ({
  page,
  browser,
}) => {
  const sourceErrors = watchForRuntimeErrors(page);
  await openNorthstar(page);
  await completeBaselineJourney(page);
  const expectedFirstResult = await page.locator(".recommendation-card h3").first().textContent();
  const shareUrl = await createShareUrlFromStoredState(page);

  const freshContext = await browser.newContext({ viewport: page.viewportSize() ?? undefined });
  const sharedPage = await freshContext.newPage();
  const sharedErrors = watchForRuntimeErrors(sharedPage);
  await openAbsoluteNorthstar(sharedPage, shareUrl);
  await sharedPage.getByRole("button", { name: "Continue with shared answers", exact: true }).click();

  await expect(sharedPage.locator("#results-title")).toBeFocused();
  await expect(sharedPage.locator("#results-shared-notice")).toContainText(
    "Shared recommendation loaded",
  );
  await expect(sharedPage.locator("#results-shared-notice")).toContainText(
    "recalculated the result using its current verified catalogue",
  );
  await expect(sharedPage.locator("#results-announcement")).toContainText(
    "Shared recommendation loaded",
  );
  await expect(sharedPage.getByRole("article")).toHaveCount(3);
  await expect(sharedPage.locator(".recommendation-card h3").first()).toHaveText(expectedFirstResult);
  await expect(sharedPage.locator(".decision-brief")).toHaveCount(1);
  const stored = await sharedPage.evaluate(
    (key) => localStorage.getItem(key),
    QUESTIONNAIRE_STORAGE_KEY,
  );
  expect(stored).not.toContain("MacBook");
  expect(stored).not.toContain("recommendation");
  expect(stored).not.toContain("confidence");

  const importedHash = new URL(sharedPage.url()).hash;
  await editAnswer(sharedPage, "Edit storage");
  await choose(sharedPage, "radio", "1 TB");
  await choose(sharedPage, "button", "Save changes");
  await expect(sharedPage.locator("#results-title")).toBeFocused();
  await expect(sharedPage.locator("#results-stage-label")).toHaveText("Recommendations refreshed");
  await expect(sharedPage.locator("#results-shared-notice")).toBeHidden();
  await expect(sharedPage.getByRole("region", { name: "Review your answers", exact: true }))
    .toContainText("At least 1 TB");
  expect(new URL(sharedPage.url()).hash).not.toBe(importedHash);
  expect(
    await sharedPage.evaluate((key) => localStorage.getItem(key), QUESTIONNAIRE_STORAGE_KEY),
  ).toContain('"minimumStorage":"1tb"');

  const compareButton = sharedPage.getByRole("button", { name: "Compare top 3", exact: true });
  await compareButton.click();
  const comparison = sharedPage.getByRole("dialog", {
    name: "Compare recommendations",
    exact: true,
  });
  await expect(comparison).toBeVisible();
  await expect(sharedPage.locator("#comparison-title")).toBeFocused();
  await expect(comparison.getByRole("table", { name: "Top 3 recommendation comparison" }))
    .toBeVisible();
  await comparison.getByRole("button", { name: "Close comparison", exact: true }).click();
  await expect(comparison).toBeHidden();
  await expect(compareButton).toBeFocused();
  await expectNoRuntimeErrors(sourceErrors);
  await expectNoRuntimeErrors(sharedErrors);
  await freshContext.close();
});

test("valid shared state takes precedence without touching different local progress", async ({
  page,
  browser,
}) => {
  await openNorthstar(page);
  await choose(page, "radio", "I’m not sure yet");
  await continueQuestionnaire(page);
  await choose(page, "checkbox", "University, studying and general productivity");
  await continueQuestionnaire(page);
  const shareUrl = await createShareUrlFromStoredState(page);

  const localContext = await browser.newContext({ viewport: page.viewportSize() ?? undefined });
  const localPage = await localContext.newPage();
  const localErrors = watchForRuntimeErrors(localPage);
  await openAbsoluteNorthstar(localPage, "http://127.0.0.1:4173/");
  await choose(localPage, "radio", "I’m not sure yet");
  await continueQuestionnaire(localPage);
  await choose(localPage, "checkbox", "Programming and software development");
  const localBeforeShare = await localPage.evaluate(
    (key) => localStorage.getItem(key),
    QUESTIONNAIRE_STORAGE_KEY,
  );

  await localPage.goto("about:blank");
  await openAbsoluteNorthstar(localPage, shareUrl);
  await expect(localPage.getByRole("region", { name: "Open shared questionnaire?", exact: true })).toBeVisible();
  await expect(localPage.locator("#questionnaire-shared")).toContainText(
    "saved in this browser stays untouched",
  );
  await expect(
    localPage.getByRole("button", { name: "Keep my saved questionnaire", exact: true }),
  ).toBeVisible();
  expect(await localPage.evaluate((key) => localStorage.getItem(key), QUESTIONNAIRE_STORAGE_KEY))
    .toBe(localBeforeShare);
  await localPage.getByRole("button", { name: "Continue with shared answers", exact: true }).click();
  const localAfterAdoption = await localPage.evaluate(
    (key) => localStorage.getItem(key),
    QUESTIONNAIRE_STORAGE_KEY,
  );
  expect(localAfterAdoption).not.toBe(localBeforeShare);
  expect(localAfterAdoption).toContain("study-productivity");
  expect(localAfterAdoption).not.toContain("software-development");
  await expect(localPage.getByRole("heading", { name: "Tell us what you’ll do", exact: true })).toBeFocused();
  await expectNoRuntimeErrors(localErrors);
  await localContext.close();
});

test("an invalid share link shows accessible recovery and preserves local progress", async ({ page }) => {
  const errors = watchForRuntimeErrors(page);
  await openNorthstar(page);
  await choose(page, "radio", "I’m not sure yet");
  await continueQuestionnaire(page);
  await choose(page, "checkbox", "University, studying and general productivity");
  const localBeforeInvalidLink = await page.evaluate(
    (key) => localStorage.getItem(key),
    QUESTIONNAIRE_STORAGE_KEY,
  );

  await page.goto("about:blank");
  await page.goto("/#northstar=v1.!!!!");
  const recovery = page.getByRole("region", {
    name: "This shared link couldn’t be used",
    exact: true,
  });
  await expect(recovery).toBeVisible();
  await expect(recovery).toContainText("No progress saved in this browser was changed");
  await expect(recovery).not.toContainText("!!!!");
  expect(new URL(page.url()).hash).toBe("");
  expect(await page.evaluate((key) => localStorage.getItem(key), QUESTIONNAIRE_STORAGE_KEY))
    .toBe(localBeforeInvalidLink);

  const continueButton = recovery.getByRole("button", {
    name: "Continue without shared link",
    exact: true,
  });
  await continueButton.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("region", { name: "Continue where you left off?", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Choose your main uses", exact: true })).toBeFocused();
  await expectNoRuntimeErrors(errors);
});

test("share URLs import correctly from the GitHub Pages repository subpath", async ({
  page,
  browser,
}) => {
  const errors = watchForRuntimeErrors(page);
  await openAbsoluteNorthstar(page, "http://127.0.0.1:4173/apple-product-recommender/");
  await choose(page, "radio", "I’m not sure yet");
  await continueQuestionnaire(page);
  await choose(page, "checkbox", "University, studying and general productivity");
  const shareUrl = await createShareUrlFromStoredState(page);
  expect(new URL(shareUrl).pathname).toBe("/apple-product-recommender/");

  const freshContext = await browser.newContext({ viewport: page.viewportSize() ?? undefined });
  const sharedPage = await freshContext.newPage();
  const sharedErrors = watchForRuntimeErrors(sharedPage);
  await openAbsoluteNorthstar(sharedPage, shareUrl);
  await expect(sharedPage.getByRole("region", { name: "Open shared questionnaire?", exact: true })).toBeVisible();
  await sharedPage.getByRole("button", { name: "Continue with shared answers", exact: true }).click();
  await expect(sharedPage.getByRole("heading", { name: "Choose your main uses", exact: true })).toBeFocused();
  await expect(
    sharedPage.getByRole("checkbox", {
      name: "University, studying and general productivity",
      exact: true,
    }),
  ).toBeChecked();
  await expectNoRuntimeErrors(errors);
  await expectNoRuntimeErrors(sharedErrors);
  await freshContext.close();
});
