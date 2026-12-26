import { expect, test } from "@playwright/test";
import { auditUser, useSignedInState } from "./fixtures.js";

const routes = [
  ["/discover", "Discover"],
  ["/discover?tab=developers", "Discover"],
  ["/profile", "Tekeste Audit"],
  ["/profile/audit-other", "Other Audit"],
  ["/messages", null],
  ["/collabspaces", null],
  ["/collabspaces/audit-space", "Audit Collabspace"],
  ["/settings", "Settings"],
  ["/settings#account", "Account"],
  ["/settings#password", "Password"],
  ["/notifications", "Notifications"],
];

for (const width of [1440, 390]) {
  for (const [path, heading] of routes) {
    test(`${width}px ${path}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await useSignedInState(page, { populated: true, collabspaceId: "audit-space" });
      await page.route("**/api/profiles/u/audit-other", (route) => route.fulfill({
        json: { profile: { ...auditUser, id: "other", name: "Other Audit", username: "audit-other" } },
      }));
      await page.route("**/api/opportunities/user/audit-other", (route) => route.fulfill({ json: { opportunities: [] } }));
      await page.goto(path);
      await expect(page.locator("#app-main-content")).toBeVisible();
      if (heading) await expect(page.getByRole("heading", { name: heading, exact: true }).first()).toBeAttached();
      if (path.startsWith("/discover")) {
        await page.getByRole("button", { name: /Filters/ }).click();
        await expect(page.getByPlaceholder("Filter by skill")).toBeVisible();
      }
      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        document: document.documentElement.scrollWidth,
      }));
      expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
    });
  }

  test(`${width}px group chat sends and acknowledges a message`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await useSignedInState(page, { collabspaceId: "audit-space" });
    await page.route("**/api/collabspaces/audit-space/messages*", (route) => route.fulfill({
      json: { conversationId: "group-conversation", canWrite: true, messages: [] },
    }));
    let sent;
    let connected = false;
    await page.routeWebSocket("**/api/chat/socket", (socket) => {
      connected = true;
      socket.onMessage((raw) => {
        const event = JSON.parse(String(raw));
        if (event.type !== "message.send") return;
        sent = event;
        socket.send(JSON.stringify({
          type: "group.message.ack",
          clientMessageId: event.clientMessageId,
          message: { ...event, id: "message-1", senderId: auditUser.id, sender: auditUser },
        }));
      });
    });
    await page.goto("/collabspaces/audit-space");
    await expect(page.getByText("Send the first message to start the group conversation.")).toBeVisible();
    await expect.poll(() => connected).toBe(true);
    const input = page.getByLabel("Group chat message");
    await input.fill("Hello team");
    await page.getByRole("button", { name: "Send message" }).click();
    await expect.poll(() => sent?.content).toBe("Hello team");
    await expect(page.getByText("Hello team", { exact: true }).first()).toBeVisible();
  });
}
