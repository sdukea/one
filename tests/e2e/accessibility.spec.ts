import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { commit, signUp } from "./helpers";

async function audit(page: Page, path: string) {
  await page.goto(path);
  await page.waitForTimeout(300);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect.soft(violations.map((v) => `${path}: ${v.id} ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`)).toEqual([]);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect.soft(overflow, `${path} scrolls sideways`).toBeLessThanOrEqual(0);
}

test("public pages have no detectable accessibility problems @mobile", async ({ page }) => {
  for (const path of ["/", "/privacy", "/signup", "/login", "/forgot-password"]) await audit(page, path);
});

test("app pages have none either, in both themes @mobile", async ({ page }) => {
  test.setTimeout(60_000);
  await signUp(page);
  await audit(page, "/welcome");
  await commit(page, { name: "Ada", milestones: ["AVeryLongUnbrokenMilestoneNameThatCouldPushTheLayoutSideways".repeat(2), "Two"] });
  await page.goto("/ideas");
  await page.getByLabel("New idea").fill("An idea");
  await page.getByRole("button", { name: "Save idea" }).click();
  await expect(page.getByRole("button", { name: /An idea/ })).toBeVisible();
  for (const theme of ["Light", "Dark"]) {
    await page.goto("/settings");
    await page.getByRole("button", { name: theme }).click();
    await expect(page.locator(`[data-theme="${theme.toLowerCase()}"]`)).toBeVisible();
    for (const path of ["/today", "/project", "/ideas", "/leave", "/shipped", "/history", "/review", "/settings"]) await audit(page, path);
  }
});
