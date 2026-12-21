import { expect, test } from "@playwright/test";
import { useSignedInState } from "./fixtures.js";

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
          navigation.getByRole("button", { name: "Notifications" }),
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
          await expect(page.getByRole("heading", { name: "Account" })).toBeVisible();
          await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
        }
        if (path === "/collabspaces") {
          await expect(pageHeading).not.toHaveClass(/sr-only/);
        }
      }

      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        document: document.documentElement.scrollWidth,
      }));
      expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
    }

    if (path === "/profile") {
      const profileName = await page.getByRole("heading", { name: "Tekeste Audit" }).boundingBox();
      const profileUsername = await page.locator("article[aria-labelledby='profile-name']").getByText("@tekeste_audit", { exact: true }).boundingBox();
      const profileSettings = await page.getByRole("button", { name: "Settings", exact: true }).boundingBox();
      expect(profileSettings.y).toBeGreaterThanOrEqual(profileName.y + profileName.height);
      expect(
        Math.abs(
          profileSettings.y + profileSettings.height / 2 -
            (profileUsername.y + profileUsername.height / 2),
        ),
      ).toBeLessThan(12);
      await page.getByRole("button", { name: "Settings", exact: true }).click();
      await expect(
        page.getByRole("heading", { name: "Settings" }),
      ).toBeVisible();
      await expect(page.getByRole("heading", { name: "Account" })).toBeVisible();
      await expect(page.getByLabel("Name", { exact: true })).toHaveValue("Tekeste Audit");
      await page.getByRole("button", { name: "Menu", exact: true }).click();
      const settingsMenu = page.getByRole("dialog", { name: "Settings" });
      await expect(settingsMenu).toBeVisible();
      await settingsMenu.getByRole("button", { name: "Password", exact: true }).click();
      await expect(page).toHaveURL(/#password$/);
      await expect(page.getByRole("textbox", { name: "New password" })).toBeVisible();

      await page.getByRole("button", { name: "Menu", exact: true }).click();
      await page.getByRole("dialog", { name: "Settings" }).getByRole("button", { name: "Account", exact: true }).click();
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
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  const settingsMenu = page.getByRole("dialog", { name: "Settings" });
  await settingsMenu.getByRole("button", { name: "Account", exact: true }).click();
  await expect(page).toHaveURL(/\/settings#account$/);
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  const openMenu = page.getByRole("dialog", { name: "Settings" });
  const signOut = openMenu.getByRole("button", { name: "Sign out" });
  const password = openMenu.getByRole("button", { name: "Password", exact: true });
  await expect(signOut).toBeVisible();
  const signOutBox = await signOut.boundingBox();
  const passwordBox = await password.boundingBox();
  const drawerBox = await openMenu.boundingBox();
  expect(signOutBox.y).toBeGreaterThan(passwordBox.y + passwordBox.height);
  expect(signOutBox.y + signOutBox.height).toBeLessThan(drawerBox.y + drawerBox.height - 100);
  await page.keyboard.press("Escape");
  await expect(openMenu).toBeHidden();
  await expect(page.getByRole("button", { name: "Menu", exact: true })).toBeFocused();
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
  await page.getByRole("textbox", { name: "Confirm new password" }).fill("long-enough-password");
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
    "Could not load incoming requests. Try again.",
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
