import { expect, test } from "@playwright/test";
import { useSignedInState, useSignedOutState } from "./fixtures.js";

test("Discover tabs update the selected view and URL", async ({ page }) => {
  await useSignedOutState(page);
  await page.goto("/discover");

  const tabs = page.getByRole("tablist", { name: "Discover content" });
  const opportunities = tabs.getByRole("tab", { name: "Opportunities" });
  const developers = tabs.getByRole("tab", { name: "Developers" });

  await expect(opportunities).toHaveAttribute("aria-selected", "true");
  await developers.click();
  await expect(developers).toHaveAttribute("aria-selected", "true");
  await expect(page).toHaveURL(/tab=developers/);
});

test("Discover fits a narrow mobile viewport without horizontal overflow", async ({ page }) => {
  await useSignedOutState(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/discover");

  await expect(
    page.getByRole("tablist", { name: "Discover content" }),
  ).toBeVisible();

  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
});

test("Discover provides page context and keeps fixed actions clear of the final post", async ({ page }) => {
  await useSignedOutState(page, { populated: true });

  for (const [width, height] of [
    [1280, 800],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/discover");

    await expect(page).toHaveTitle("Discover | EthioDev");
    await expect(page.getByRole("heading", { name: "Discover" })).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(() => getComputedStyle(document.documentElement).scrollbarWidth),
      )
      .not.toBe("none");

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const layout = await page.evaluate(() => {
      const isMobile = window.innerWidth <= 760;
      const fixedActions = isMobile
        ? document.querySelector(".app-nav")
        : document.querySelector(".signed-out-account-banner");
      return {
        lastCardBottom: document.querySelector(".opportunity-feed > article:last-child")?.getBoundingClientRect().bottom ?? 0,
        fixedActionsTop: fixedActions?.getBoundingClientRect().top ?? 0,
      };
    });

    expect(layout.lastCardBottom).toBeLessThanOrEqual(layout.fixedActionsTop);
  }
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
    await expect(page.getByText("Frontend developer", { exact: true })).toBeVisible();
    await expect(page.getByText("Community builder", { exact: true })).toBeVisible();
    await expect(page.getByText("Addis Ababa").first()).toBeVisible();
    await page.screenshot({
      path: testInfo.outputPath(`populated-opportunities-${label}.png`),
      fullPage: true,
    });

    await page.getByRole("tab", { name: "Developers" }).click();
    await expect(page.getByRole("heading", { name: "Mekdes Alemu" })).toBeVisible();
    const cards = page.locator(".developer-grid > .developer-card");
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
    if (label === "mobile") {
      const dialog = page.getByRole("dialog", { name: "Sign in to EthioDev" });
      const trigger = page.getByRole("button", { name: "Sign in", exact: true });
      await expect(dialog).toHaveAttribute("aria-modal", "true");
      await expect(
        dialog.getByRole("button", { name: "Close and return to Discover" }),
      ).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
    }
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

test("shared opportunity links can recover from a failed load", async ({
  page,
}) => {
  const sharedOpportunityId = "opportunity-offline-language";
  await useSignedInState(page, {
    sharedOpportunityId,
    sourceFailureAttempts: {
      [`/api/opportunities/${sharedOpportunityId}`]: 2,
    },
  });

  await page.goto(`/opportunities/${sharedOpportunityId}`);
  await expect(page.getByRole("alert").getByText("Temporary request failure."))
    .toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("Selamawit Bekele")).toBeVisible();
});

test("guest navigation does not cover the final opportunity on a narrow screen", async ({
  page,
}) => {
  await useSignedOutState(page, { populated: true });
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/discover");
  await expect(page.getByText("Dawit Tadesse")).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

  const layout = await page.evaluate(() => {
    const lastCard = document.querySelector(".opportunity-feed > article:last-child");
    const navigation = document.querySelector('[aria-label="Main navigation"] .app-nav');
    return {
      cardBottom: lastCard?.getBoundingClientRect().bottom ?? 0,
      navigationTop: navigation?.getBoundingClientRect().top ?? 0,
    };
  });
  expect(layout.cardBottom).toBeLessThanOrEqual(layout.navigationTop);
});
