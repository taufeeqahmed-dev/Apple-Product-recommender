import test from "node:test";
import assert from "node:assert/strict";

import { productCatalogue, products } from "../js/products.js";
import { validateProductCatalogue } from "../js/product-schema.js";

const VERIFIED = "2026-12-12";
const HISTORICAL = "2026-07-31";
const RETIRED = "macbook-pro-14-m5-10cpu-10gpu-16gb-1tb";

const EXPECTED_CONFIGURATIONS = Object.freeze([
  ["macbook-neo-13-a18-pro-8gb-256gb", 69900, "a18-pro", 6, 5, 8, 256],
  ["macbook-neo-13-a18-pro-8gb-512gb", 79900, "a18-pro", 6, 5, 8, 512],
  ["macbook-air-13-m5-10cpu-8gpu-16gb-512gb", 129900, "m5", 10, 8, 16, 512],
  ["macbook-air-13-m5-10cpu-10gpu-16gb-512gb", 139900, "m5", 10, 10, 16, 512],
  ["macbook-air-15-m5-10cpu-10gpu-16gb-512gb", 149900, "m5", 10, 10, 16, 512],
  ["macbook-pro-14-m5-10cpu-10gpu-16gb-1tb", 199900, "m5", 10, 10, 16, 1000],
  ["macbook-pro-14-m5-pro-15cpu-16gpu-24gb-1tb", 249900, "m5-pro", 15, 16, 24, 1000],
  ["macbook-pro-14-m5-max-18cpu-32gpu-36gb-2tb", 409900, "m5-max", 18, 32, 36, 2000],
  ["macbook-pro-16-m5-pro-18cpu-20gpu-24gb-1tb", 299900, "m5-pro", 18, 20, 24, 1000],
  ["macbook-pro-16-m5-max-18cpu-32gpu-36gb-2tb", 439900, "m5-max", 18, 32, 36, 2000],
]);

test("the verified Apple UK catalogue passes schema validation", () => {
  assert.deepEqual(validateProductCatalogue(productCatalogue), { valid: true, errors: [] });
  assert.equal(products.length, 10);
  assert.equal(new Set(products.map(({ id }) => id)).size, 10);
  assert.equal(products.filter(p => p.availability.status === "available").length, 9);
  assert.deepEqual(products.filter(p => p.availability.status === "unavailable").map(p => p.id), [RETIRED]);
  assert.equal(productCatalogue.region, "GB");
  assert.equal(productCatalogue.currency, "GBP");
  assert.equal(productCatalogue.verifiedOn, VERIFIED);
});

test("every exact configuration has the verified price and core facts", () => {
  const actual = products.map((product) => [
    product.id,
    product.price.amountMinor,
    product.facts.chip.id,
    product.facts.chip.cpuCoreCount,
    product.facts.chip.gpuCoreCount,
    product.facts.unifiedMemoryGb,
    product.facts.storageGb,
  ]);
  assert.deepEqual(actual, EXPECTED_CONFIGURATIONS);
});

test("every record has dated official Apple UK sources and remains immutable", () => {
  products.forEach((product) => {
    assert.equal(product.region, "GB");
    assert.equal(product.currency, "GBP");
    assert.equal(product.verifiedOn, VERIFIED);
    assert.equal(product.price.snapshotDate, product.id === RETIRED ? HISTORICAL : VERIFIED);
    assert.equal(product.availability.verifiedOn, VERIFIED);
    assert.equal(product.price.taxTreatment, null);
    assert.match(product.price.sourceUrl, /^https:\/\/www\.apple\.com\/uk\//);
    assert.ok(product.sources.some((source) => source.type === "buying"));
    assert.ok(product.sources.some((source) => source.type === "technical-specifications"));
    const [family, offer, specs] = product.sources;
    assert.equal(family.verifiedOn, VERIFIED);
    assert.deepEqual(family.supportsFields, ["displayName"]);
    assert.equal(offer.type, "buying");
    assert.equal(offer.url, product.price.sourceUrl);
    assert.equal(offer.verifiedOn, product.price.snapshotDate);
    assert.deepEqual(offer.supportsFields, [
      "configurationName", "price.amountMinor", "facts.chip", "facts.unifiedMemoryGb", "facts.storageGb",
      ...(product.familyId === "macbook-pro" ? ["facts.displayFinishId"] : []),
      ...(product.id === RETIRED ? [] : ["availability.status"]),
    ]);
    assert.equal(specs.type, "technical-specifications");
    assert.equal(specs.verifiedOn, VERIFIED);
    assert.deepEqual(specs.supportsFields, [
      "facts.marketedScreenSizeInches", "facts.displayDiagonalInches", "facts.weightKg",
      "facts.chip", "facts.unifiedMemoryGb", "facts.storageGb", "facts.keyboardFeatureId",
      "facts.externalDisplaySupport",
    ]);
    const monitorSource = product.sources.find(source => source.url === product.facts.externalDisplaySupport.sourceUrl);
    assert.ok(monitorSource.supportsFields.includes("facts.externalDisplaySupport"));
    assert.equal(monitorSource.verifiedOn, VERIFIED);
    const availability = product.sources.filter(source => source.supportsFields.includes("availability.status"));
    assert.equal(availability.length, 1);
    assert.equal(availability[0].url, product.availability.sourceUrl);
    assert.equal(availability[0].verifiedOn, VERIFIED);
    if (product.id !== RETIRED) {
      assert.equal(availability[0], offer);
      const { chip, storageGb, unifiedMemoryGb, marketedScreenSizeInches } = product.facts;
      const storage = storageGb >= 1000 ? `${storageGb / 1000}tb` : `${storageGb}gb`;
      const prefix = `https://www.apple.com/uk/shop/buy-mac/${product.familyId}/`;
      const processor = `${chip.id}-chip-${chip.cpuCoreCount}-core-cpu-${chip.gpuCoreCount}-core-gpu`;
      const finish = product.familyId === "macbook-pro" ? "standard-display-apple-" : "";
      const selection = product.familyId === "macbook-neo" ? `silver-${storage}`
        : `${marketedScreenSizeInches}-inch-silver-${finish}${processor}-${unifiedMemoryGb}gb-memory-${storage}-storage`;
      assert.equal(offer.url, prefix + selection);
    }
    for (const source of product.sources) {
      assert.ok(Object.isFrozen(source.supportsFields));
      assert.ok(source.supportsFields.every(field => typeof field === "string" && field.length));
      assert.ok(Object.isFrozen(source));
    }
    assert.ok(Object.isFrozen(product));
  });
  assert.ok(Object.isFrozen(productCatalogue));
  assert.ok(Object.isFrozen(products));
});

test("display-finish IDs are recorded only when Apple labels the exact configuration", () => {
  products.forEach((product) => {
    if (product.familyId === "macbook-pro") {
      assert.equal(product.facts.displayFinishId, "standard");
    } else {
      assert.equal(product.facts.displayFinishId, null);
    }
  });
});

test("the retired M5 keeps its exact July offer and a separate UK availability check", () => {
  const product = products.find(p => p.id === RETIRED);
  assert.equal(product.price.sourceUrl,
    "https://www.apple.com/uk/shop/buy-mac/macbook-pro/14-inch-silver-standard-display-apple-m5-chip-10-core-cpu-10-core-gpu-16gb-memory-1tb-storage");
  assert.equal(product.availability.sourceUrl, "https://www.apple.com/uk/shop/buy-mac/macbook-pro/14-inch");
  assert.deepEqual(product.sources[4].supportsFields, ["availability.status"]);
  assert.equal(product.sources[4].type, "buying");
});

test("Pro specifications resolve by model and display counts by chip", () => {
  const support = "https://support.apple.com/en-gb/";
  const displays = { m5: "149463", "m5-pro": "149461", "m5-max": "149458" };
  for (const product of products.filter(p => p.familyId === "macbook-pro")) {
    const [, , specs, monitors] = product.sources;
    const specId = product.id === RETIRED ? "125405" : product.facts.marketedScreenSizeInches === 14
      ? "126318" : "126319";
    assert.equal(specs.url, support + specId);
    assert.equal(monitors.url, support + displays[product.facts.chip.id]);
    assert.equal(monitors.url, product.facts.externalDisplaySupport.sourceUrl);
    assert.equal(monitors.verifiedOn, VERIFIED);
    assert.deepEqual(monitors.supportsFields, ["facts.externalDisplaySupport"]);
  }
});
