import { expect, test } from "@playwright/test";
import { useSignedInState, useSignedOutState } from "./fixtures.js";

test("Discover tabs update the selected view and URL", async ({ page }) => {
  await page.goto("/discover");

  const tabs = page.getByRole("navigation", { name: "Discover content" });
  const opportunities = tabs.getByRole("button", { name: "Opportunities" });
  const developers = tabs.getByRole("button", { name: "Developers" });

  await expect(opportunities).toHaveAttribute("aria-pressed", "true");
  await developers.click();
  await expect(developers).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL(/tab=developers/);
});

test("Discover fits a narrow mobile viewport without horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/discover");

  await expect(
    page.getByRole("navigation", { name: "Discover content" }),
  ).toBeVisible();

  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
});

test("populated Discover cards render at desktop and mobile widths", async ({
  page,
}, testInfo) => {
  await useSignedInState(page, { populated: true });

  for (const [label, width, height] of [
    ["desktop", 1280, 800],
    ["mobile", 390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/discover");
    await expect(page.getByRole("heading", { name: "Discover" })).toBeVisible();
    await expect(page.getByText("Selamawit Bekele")).toBeVisible();
    await expect(page.getByText("Addis Ababa").first()).toBeVisible();
    await page.screenshot({
      path: testInfo.outputPath(`populated-opportunities-${label}.png`),
      fullPage: true,
    });

    await page.getByRole("button", { name: "Developers" }).click();
    await expect(page.getByRole("heading", { name: "Mekdes Alemu" })).toBeVisible();
    const cards = page.locator(".developer-grid > article");
    await expect(cards).toHaveCount(2);
    const cardPositions = await cards.evaluateAll((elements) =>
      elements.map((element) => element.getBoundingClientRect().x),
    );
    expect(Math.abs(cardPositions[1] - cardPositions[0])).toBeLessThan(1);
    await page.screenshot({
      path: testInfo.outputPath(`populated-developers-${label}.png`),
      fullPage: true,
    });
  }
});

test("sign-in screen uses the shared app palette at desktop and mobile widths", async ({
  page,
}, testInfo) => {
  await useSignedOutState(page);

  for (const [label, width, height] of [
    ["desktop", 1280, 800],
    ["mobile", 390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/discover");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Sign in to EthioDev" }),
    ).toBeVisible();
    await page.screenshot({
      path: testInfo.outputPath(`sign-in-${label}.png`),
      fullPage: true,
    });
  }
});

test("a search with no results offers a clear recovery path", async ({ page }) => {
  await useSignedInState(page, { populated: true });
  await page.goto("/discover");

  const search = page.getByRole("searchbox", {
    name: "Search opportunities",
  });
  await search.fill("nothing matches this");
  await expect(
    page.getByText("No opportunities match your search."),
  ).toBeVisible();

  await page.getByRole("button", { name: "Clear search and filters" }).click();
  await expect(search).toHaveValue("");
  await expect(page.getByText("Selamawit Bekele")).toBeVisible();
});

test("malformed opportunity responses show a retryable message", async ({
  page,
}) => {
  await useSignedInState(page, {
    populated: true,
    opportunityFailureAttempts: 4,
  });

  await page.goto("/discover");
  await expect(
    page.getByRole("alert").getByText("Could not load opportunities. Try again."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("Selamawit Bekele")).toBeVisible();
});

test("guest account actions and navigation do not cover the final opportunity", async ({
  page,
}) => {
  await useSignedOutState(page, { populated: true });
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/discover");
  await expect(page.getByText("Dawit Tadesse")).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

  const layout = await page.evaluate(() => {
    const lastCard = document.querySelector(".opportunity-feed > article:last-child");
    const accountActions = document.querySelector('[aria-label="EthioDev account actions"]');
    const navigation = document.querySelector('[aria-label="Main navigation"] .app-nav');
    return {
      cardBottom: lastCard?.getBoundingClientRect().bottom ?? 0,
      accountTop: accountActions?.getBoundingClientRect().top ?? 0,
      navigationTop: navigation?.getBoundingClientRect().top ?? 0,
    };
  });
  expect(layout.cardBottom).toBeLessThanOrEqual(layout.accountTop);
  expect(layout.accountTop).toBeLessThan(layout.navigationTop);
});
