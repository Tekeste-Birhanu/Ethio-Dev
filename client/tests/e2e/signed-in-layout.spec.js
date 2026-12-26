import { expect, test } from "@playwright/test";
import { auditOpportunities, auditUser, useSignedInState } from "./fixtures.js";

const routes = [
  { path: "/messages", text: "No conversations yet." },
  { path: "/collabspaces", heading: "Collabspaces" },
  { path: "/notifications", heading: "Notifications" },
  { path: "/profile", heading: "Tekeste Audit" },
  { path: "/settings", heading: "Settings" },
];

for (const { path, heading } of routes) {
  test(`${path} renders at desktop and mobile widths`, async ({ page }) => {
    await useSignedInState(page);

    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(path);
      if (width === 390) {
        const navigation = page.getByRole("complementary", {
          name: "Main navigation",
        });
        await expect(
          navigation.getByRole("button", { name: "Discover" }),
        ).toBeVisible();
      }
      if (path === "/messages") {
        await expect(page.getByText("No conversations yet.")).toBeVisible();
        if (width > 760) {
          await expect(
            page.getByRole("heading", { name: "Your private chats" }),
          ).toBeVisible();
          await expect(
            page.getByRole("link", { name: "Explore opportunities" }),
          ).toBeVisible();
        }
      } else {
        const pageHeading = page.getByRole("heading", { name: heading }).first();
        await expect(pageHeading).toBeVisible();
        if (path === "/settings") {
          const settingsMenu = page.getByRole("navigation", {
            name: "Settings sections",
          });
          await expect(
            settingsMenu.getByRole("button", { name: /^Account/ }),
          ).toBeVisible();
          await expect(
            settingsMenu.getByRole("button", { name: /^Password/ }),
          ).toBeVisible();
          await expect(
            settingsMenu.getByRole("button", { name: "Sign out" }),
          ).toBeVisible();
        }
      }

      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        document: document.documentElement.scrollWidth,
      }));
      expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
    }

    if (path === "/profile") {
      await page.setViewportSize({ width: 1280, height: 844 });
      await page.goto(path);
      const profileHeader = page.locator("header.profile-header");
      await expect(profileHeader.getByRole("button", { name: "Settings", exact: true })).toBeVisible();
      await page.getByRole("button", { name: "Settings", exact: true }).click();
      await expect(page).toHaveURL(/\/settings$/);
      const settingsMenu = page.getByRole("navigation", { name: "Settings sections" });
      await expect(settingsMenu.getByRole("button", { name: /^Account/ })).toBeVisible();
      await settingsMenu.getByRole("button", { name: /^Account/ }).click();
      await expect(page).toHaveURL(/\/settings#account$/);
      await expect(page.getByRole("heading", { name: "Account" })).toBeVisible();
      await expect(page.getByRole("navigation", { name: "Settings sections" })).toHaveCount(0);
      await expect(page.getByLabel("Name", { exact: true })).toHaveValue("Tekeste Audit");
      await page.getByRole("button", { name: "Back to settings" }).click();
      await expect(page).toHaveURL(/\/settings$/);
      const settingsMenuAfterAccount = page.getByRole("navigation", { name: "Settings sections" });
      await settingsMenuAfterAccount.getByRole("button", { name: /^Password/ }).click();
      await expect(page).toHaveURL(/#password$/);
      await expect(page.getByRole("textbox", { name: "New password" })).toBeVisible();
      await expect(page.getByRole("navigation", { name: "Settings sections" })).toHaveCount(0);
      await page.getByRole("button", { name: "Back to settings" }).click();
      await page.getByRole("button", { name: "Back to profile" }).click();
      await expect(page).toHaveURL(/\/profile$/);
      await page.getByRole("button", { name: "Saved" }).click();
      await expect(
        page.getByRole("button", { name: "Browse opportunities" }),
      ).toBeVisible();

      await page.getByRole("button", { name: "Requests" }).click();
      await expect(
        page.getByRole("button", { name: "Find a project" }),
      ).toBeVisible();

      await page.getByRole("button", { name: "My posts" }).click();
      await expect(
        page.getByRole("button", { name: "Post an opportunity" }),
      ).toBeVisible();
    }

    if (path === "/collabspaces") {
      const createButton = page.getByRole("button", { name: /Create/ }).last();
      await createButton.click();
      const dialog = page.getByRole("dialog", { name: "Create a Collabspace" });
      const nameField = dialog.getByRole("textbox", { name: "Name" });
      await expect(nameField).toBeFocused();
      await nameField.fill("Audit group");
      await page.keyboard.press("Tab");
      await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(dialog.getByRole("button", { name: "Create" })).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(nameField).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(createButton).toBeFocused();
    }
  });
}

test("Settings opens the requested section from a direct URL", async ({ page }) => {
  await useSignedInState(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/settings#password");

  await expect(page.getByRole("heading", { name: "Password" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "New password" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Settings sections" })).toHaveCount(0);
  await page.getByRole("button", { name: "Back to settings" }).click();
  await expect(page).toHaveURL(/\/settings$/);
  const settingsMenu = page.getByRole("navigation", { name: "Settings sections" });
  await settingsMenu.getByRole("button", { name: /^Account/ }).click();
  await expect(page).toHaveURL(/\/settings#account$/);
  await expect(page.getByLabel("Name", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Back to settings" }).click();
  const openMenu = page.getByRole("navigation", { name: "Settings sections" });
  const signOut = openMenu.getByRole("button", { name: "Sign out" });
  const password = openMenu.getByRole("button", { name: /^Password/ });
  await expect(signOut).toBeVisible();
  const signOutBox = await signOut.boundingBox();
  const passwordBox = await password.boundingBox();
  expect(signOutBox.y).toBeGreaterThan(passwordBox.y + passwordBox.height);
});

test("a failed session check offers a retry without showing the guest app", async ({ page }) => {
  await useSignedInState(page, {
    sourceFailureAttempts: { "/api/auth/me": 4 },
  });

  await page.goto("/discover");
  await expect(page.getByRole("alert").getByText(
    "Could not check your sign-in. Check your connection and try again.",
  )).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign in", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { name: "Discover" })).toBeVisible();
});

test("a failed Collabspaces list load can be retried", async ({ page }) => {
  await useSignedInState(page, {
    sourceFailureAttempts: { "/api/collabspaces": 2 },
  });

  await page.goto("/collabspaces");
  await expect(page.getByRole("alert").getByText("Temporary request failure."))
    .toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("No collabspaces yet"))
    .toBeVisible();
});

test("Collabspace task tabs support keyboard navigation on mobile", async ({
  page,
}) => {
  const collabspaceId = "audit-space";
  await useSignedInState(page, { collabspaceId });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/collabspaces/${collabspaceId}`);

  const chatTab = page.getByRole("tab", { name: "Chat" });
  const tasksTab = page.getByRole("tab", { name: "Tasks" });
  await expect(chatTab).toHaveAttribute("aria-selected", "true");
  await chatTab.focus();
  await page.keyboard.press("ArrowRight");
  await expect(tasksTab).toBeFocused();
  await expect(tasksTab).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel", { name: "Tasks" })).toBeVisible();
  await expect(page.getByText("No milestones yet.")).toBeVisible();

  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(hasHorizontalOverflow).toBe(false);
});

test("Messages navigation works from the keyboard on mobile", async ({
  page,
}) => {
  await useSignedInState(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/discover");

  const messagesNavigation = page.getByRole("button", {
    name: "Messages",
    exact: true,
  });
  await messagesNavigation.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/messages$/);
  await expect(page.getByText("No conversations yet.")).toBeVisible();
});

test("leaving Settings does not leave a stale Settings menu in browser history", async ({ page }) => {
  await useSignedInState(page);
  await page.setViewportSize({ width: 1280, height: 844 });
  await page.goto("/discover");

  await page.getByRole("button", { name: "Profile", exact: true }).click();
  await expect(page).toHaveURL(/\/profile$/);
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await expect(page).toHaveURL(/\/settings$/);

  await page.getByRole("navigation", { name: "Settings sections" }).getByRole("button", { name: /^Account/ }).click();
  await expect(page).toHaveURL(/\/settings#account$/);
  await expect(page.getByRole("navigation", { name: "Settings sections" })).toHaveCount(0);
  await page.getByRole("button", { name: "Back to settings" }).click();
  await expect(page).toHaveURL(/\/settings$/);
  await page.getByRole("button", { name: "Back to profile" }).click();
  await expect(page).toHaveURL(/\/profile$/);

  await page.goBack();
  await expect(page).not.toHaveURL(/\/settings(?:#|$)/);
});

test("Google-only member can submit the password setup form", async ({ page }) => {
  await useSignedInState(page);
  let submittedBody;
  await page.route("**/api/profiles/me/password", async (route) => {
    submittedBody = route.request().postDataJSON();
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ message: "Password added. Google sign-in remains available." }),
    });
  });

  await page.goto("/settings#password");
  await page.getByRole("textbox", { name: "New password" }).fill("long-enough-password");
  await page.getByRole("textbox", { name: "Confirm password" }).fill("long-enough-password");
  await page.getByRole("button", { name: "Add password" }).click();

  await expect(page.getByRole("status")).toHaveText("Password added. Google sign-in remains available.");
  expect(submittedBody).toEqual({
    currentPassword: "",
    newPassword: "long-enough-password",
    confirmPassword: "long-enough-password",
  });
});

test("Notifications preserves other sources when one source fails", async ({
  page,
}) => {
  await useSignedInState(page, {
    sourceFailureAttempts: {
      "/api/opportunities/requests/incoming": 2,
    },
  });
  await page.goto("/notifications");

  const requestError = page.getByRole("alert").getByText(
    "Temporary request failure.",
  );
  await expect(requestError).toBeVisible();
  await expect(page.getByText("You’re all caught up.")).toHaveCount(0);
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(requestError).toHaveCount(0);
  await expect(page.getByText("You’re all caught up.")).toBeVisible();
});

test("sidebar account area opens Settings and Sign out actions", async ({
  page,
}) => {
  await useSignedInState(page);
  await page.setViewportSize({ width: 1280, height: 844 });
  await page.goto("/notifications");

  const accountMenu = page.getByRole("button", {
    name: "Account menu for Tekeste Audit",
  });
  await expect(accountMenu).toBeVisible();
  await accountMenu.click();
  await expect(page.getByRole("button", { name: "Settings", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign out", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Account" })).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Settings sections" }).getByRole("button", { name: "Sign out" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Back to profile" }).click();
  await expect(page).toHaveURL(/\/profile$/);
  await page.getByRole("button", { name: "Profile", exact: true }).click();
  await expect(page).toHaveURL(/\/profile$/);

  await page.setViewportSize({ width: 900, height: 844 });
  await page.goto("/notifications");
  const tabletAccountMenu = page.getByRole("button", {
    name: "Account menu for Tekeste Audit",
  });
  await expect(tabletAccountMenu).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Profile", exact: true }),
  ).toHaveCount(1);
  await tabletAccountMenu.click();
  await expect(page.getByRole("button", { name: "Settings", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign out", exact: true })).toBeVisible();
});

test("Collabspace details open and close on mobile", async ({ page }) => {
  await useSignedInState(page, { collabspaceId: "audit-space" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/collabspaces/audit-space");
  await page.getByRole("tab", { name: "Tasks" }).click();
  const toggle = page.getByRole("button", { name: "Collabspace details" });
  await toggle.click();
  const dialog = page.getByRole("dialog", { name: /details/ });
  await expect(dialog).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await dialog.getByRole("button", { name: "Close Collabspace drawer" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(toggle).toBeFocused();
  await toggle.click();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test("Opportunity actions use a sheet on mobile and a popover on desktop", async ({ page }) => {
  await useSignedInState(page, { populated: true });
  await page.route("**/api/opportunities*", async (route) => {
    if (new URL(route.request().url()).pathname !== "/api/opportunities") return route.fallback();
    await route.fulfill({ json: {
      opportunities: [{ ...auditOpportunities[0], owner: auditUser }],
      hasMore: false, nextCursor: null,
    } });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/discover");
  const trigger = page.getByLabel("Opportunity actions");
  await trigger.click();
  const sheet = page.getByRole("dialog", { name: "Opportunity actions" });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Edit" })).toBeVisible();
  await expect(sheet.getByRole("heading")).toHaveCount(0);
  await expect(sheet.getByRole("button", { name: "Close actions" })).toHaveCount(0);
  await expect(sheet).toHaveAttribute("data-visible", "true");
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
  await page.setViewportSize({ width: 1440, height: 900 });
  await trigger.click();
  await expect(sheet).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Edit", exact: true })).toBeVisible();
});
