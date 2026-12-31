import { randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";

export const newAccount = () => ({ email: `e2e-${randomUUID()}@example.test`, password: `pw-${randomUUID()}` });

export async function signUp(page: Page, account = newAccount(), path = "/signup") {
  await page.goto(path);
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Password").fill(account.password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/welcome/);
  return account;
}

export async function commit(page: Page, { name, title = "Parcel tracker", milestones = ["Schema", "API"], nextStep = "Write the first migration" }: { name?: string; title?: string; milestones?: string[]; nextStep?: string } = {}) {
  if (name) await page.getByLabel("What should we call you?").fill(name);
  await page.getByLabel("Project name").fill(title);
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Why do you want to finish it?").fill("I keep losing parcels");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("It’s done when…").fill("Deployed and tracking one real parcel");
  await page.getByRole("button", { name: "In 1 month" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  for (const [i, m] of milestones.entries()) await page.getByLabel(`Milestone ${i + 1}`, { exact: true }).fill(m);
  await page.getByLabel("What’s the very next thing you’ll do?").fill(nextStep);
  await page.getByRole("button", { name: "Make this my commitment" }).click();
  await expect(page).toHaveURL(/\/today/);
}
