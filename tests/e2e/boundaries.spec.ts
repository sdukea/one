import { expect, test } from "@playwright/test";
import { commit, newAccount, signUp } from "./helpers";

test("signed-out visitors are sent to log in, and back again after", async ({ page, browser }) => {
  const account = await signUp(page);
  await commit(page, { name: "Ada" });
  const other = await (await browser.newContext()).newPage();
  await other.goto("/ideas?q=x");
  await expect(other).toHaveURL(/\/login\?next=%2Fideas%3Fq%3Dx/);
  await other.getByLabel("Email").fill(account.email);
  await other.getByLabel("Password").fill("not the password");
  await other.getByRole("button", { name: "Log in" }).click();
  await expect(other.getByRole("alert").filter({ hasText: "don’t match" })).toBeVisible();
  await expect(other.getByLabel("Email")).toHaveValue(account.email);
  await other.getByLabel("Password").fill(account.password);
  await other.getByRole("button", { name: "Log in" }).click();
  await expect(other).toHaveURL(/\/ideas\?q=x/);
});

test("another person's shipment, card and export stay closed", async ({ page, browser, request }) => {
  await signUp(page);
  await commit(page, { name: "Ada", milestones: ["Only"] });
  await page.getByRole("button", { name: "Complete “Only”" }).click();
  await page.getByRole("link", { name: "Ship Parcel tracker" }).click();
  await page.getByLabel("What did you build?").fill("Private work");
  await page.getByRole("button", { name: "Ship it" }).click();
  await expect(page).toHaveURL(/\/shipped\/[0-9a-f-]+/);
  const path = new URL(page.url()).pathname;

  const mallory = await (await browser.newContext()).newPage();
  await signUp(mallory);
  await commit(mallory, { name: "Mallory", title: "Mischief" });
  await mallory.goto(path);
  await expect(mallory.getByText("Private work")).toHaveCount(0);
  await expect(mallory.getByRole("heading", { name: "Nothing here" })).toBeVisible();
  expect((await mallory.request.get(`${path}/card`)).status()).toBe(404);
  const exported = await (await mallory.request.get("/api/export")).text();
  expect(exported).toContain("Mischief");
  expect(exported).not.toContain("Private work");
  expect((await request.get("/api/export")).status()).toBe(401);
  expect((await request.get("/api/cron/weekly-review")).status()).toBe(401);
});

test("a second tab cannot create a second commitment", async ({ page, context }) => {
  await signUp(page);
  await page.getByLabel("What should we call you?").fill("Ada");
  await page.getByRole("button", { name: "Start with my ideas" }).click();
  await expect(page).toHaveURL(/\/today/);
  const second = await context.newPage();
  await Promise.all([page.goto("/commit"), second.goto("/commit")]);
  await commit(page, { title: "First" });
  // The second tab still shows its form; the database is what refuses it.
  await second.getByLabel("Project name").fill("Second");
  await second.getByRole("button", { name: "Continue" }).click();
  await second.getByLabel("Why do you want to finish it?").fill("x");
  await second.getByRole("button", { name: "Continue" }).click();
  await second.getByLabel("It’s done when…").fill("x");
  await second.getByRole("button", { name: "In 2 weeks" }).click();
  await second.getByRole("button", { name: "Continue" }).click();
  await second.getByLabel("Milestone 1", { exact: true }).fill("x");
  await second.getByRole("button", { name: "Make this my commitment" }).click();
  await expect(second.getByText("You already have an active project.")).toBeVisible();
  await expect(second.getByLabel("Milestone 1", { exact: true })).toHaveValue("x");
});

test("validation problems are explained and nothing typed is lost", async ({ page }) => {
  await signUp(page);
  await page.getByLabel("Project name").fill("Thing");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByLabel("What should we call you?")).toBeFocused();
  await page.getByLabel("What should we call you?").fill("Ada");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Why do you want to finish it?").fill("My reason");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("It’s done when…").fill("Done");
  await page.getByRole("button", { name: "In 1 month" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Make this my commitment" }).click();
  await expect(page.getByText("Add at least one milestone.")).toBeVisible();
  await page.getByRole("button", { name: "Back" }).click();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByLabel("Why do you want to finish it?")).toHaveValue("My reason");
});

test("ideas can be searched, archived and deleted", async ({ page }) => {
  await signUp(page);
  await page.getByLabel("What should we call you?").fill("Ada");
  await page.getByRole("button", { name: "Start with my ideas" }).click();
  await expect(page).toHaveURL(/\/today/);
  await page.goto("/ideas");
  for (const title of ["Alpha 100%", "Beta (v2), maybe"]) {
    await page.getByLabel("New idea").fill(title);
    await page.getByRole("button", { name: "Save idea" }).click();
    await expect(page.getByRole("button", { name: new RegExp(title.slice(0, 5)) })).toBeVisible();
  }
  await page.goto(`/ideas?q=${encodeURIComponent("(v2), m")}`);
  await expect(page.getByRole("button", { name: /Beta/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Alpha/ })).toHaveCount(0);
  await page.getByRole("button", { name: /Beta/ }).click();
  await expect(page.getByLabel("Idea", { exact: true })).toBeInViewport();
  await page.getByRole("button", { name: "Archive", exact: true }).click();
  await expect(page.getByText("Nothing matches.")).toBeVisible();
  await page.goto("/ideas?archived=1");
  await page.getByRole("button", { name: /Beta/ }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Delete for good" }).click();
  await expect(page.getByText("Nothing archived.")).toBeVisible();
});

test("settings, feedback, invitation and account deletion", async ({ page, browser }) => {
  const account = await signUp(page);
  await commit(page, { name: "Ada" });
  await page.getByRole("button", { name: "Send feedback" }).click();
  await page.getByRole("dialog").getByLabel("What happened?").fill("The line is lovely");
  await page.getByRole("dialog").getByRole("button", { name: "Send feedback" }).click();
  await expect(page.getByText("a person will read it")).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).last().click();

  await page.goto("/settings");
  const invite = await page.locator("code").innerText();
  await page.getByRole("button", { name: "Light" }).click();
  await expect(page.locator('[data-theme="light"]')).toBeVisible();

  const friend = await (await browser.newContext()).newPage();
  await friend.goto(invite);
  await signUp(friend);
  await commit(friend, { name: "Friend" });
  await page.reload();
  await expect(page.getByText("1 person joined from your link.")).toBeVisible();

  await page.getByRole("button", { name: "Delete my account" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Type “delete”" })).toBeVisible();
  await page.getByLabel("Type “delete” to confirm").fill("delete");
  await page.getByRole("button", { name: "Delete my account" }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/login");
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Password").fill(account.password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("don’t match")).toBeVisible();
});

test("session cookies are hidden from scripts; duplicate sign-up and open redirects are refused", async ({ page, context }) => {
  const account = await signUp(page, newAccount());
  const session = (await context.cookies()).filter((c) => c.name.startsWith("sb-"));
  expect(session.length).toBeGreaterThan(0);
  expect(session.every((c) => c.httpOnly && c.sameSite === "Lax")).toBe(true);
  await context.clearCookies();
  await page.goto("/signup");
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Password").fill(account.password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("already an account")).toBeVisible();
  await page.goto("/login?next=//evil.example");
  await expect(page.locator('input[name="next"]')).toHaveValue("/today");
});

test("repeated wrong passwords are slowed down", async ({ page }) => {
  // The limit counts in fixed 15-minute windows. Don't start just before one ends.
  test.setTimeout(60_000);
  const windowLeft = 900 - ((Date.now() / 1000) % 900);
  if (windowLeft < 20) await page.waitForTimeout(windowLeft * 1000 + 250);
  await page.goto("/login");
  await page.getByLabel("Email").fill(newAccount().email);
  await page.getByLabel("Password").fill("wrong password");
  for (let i = 0; i < 10; i++) {
    const answered = page.waitForResponse((r) => r.request().method() === "POST");
    await page.getByRole("button", { name: "Log in" }).click();
    await answered;
    await expect(page.getByText("don’t match")).toBeVisible();
  }
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("Too many attempts.")).toBeVisible();
});

test("a forgotten password can be reset from the emailed link", async ({ page, context, request }) => {
  const account = await signUp(page);
  await commit(page, { name: "Ada" });
  await context.clearCookies();
  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill(account.email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("a reset link is on its way")).toBeVisible();

  // Mailpit is the inbox that ships with local Supabase.
  const inbox = "http://127.0.0.1:54324/api/v1";
  let link = "";
  await expect(async () => {
    const { messages } = await (await request.get(`${inbox}/search?query=${encodeURIComponent(`to:${account.email}`)}`)).json();
    const mail = await (await request.get(`${inbox}/message/${messages[0].ID}`)).json();
    link = /href="([^"]+verify[^"]+)"/.exec(mail.HTML)![1]!.replaceAll("&amp;", "&");
  }).toPass({ timeout: 10_000 });

  await page.goto(link);
  await expect(page).toHaveURL(/\/reset-password/);
  await page.getByLabel("New password").fill("a brand new password");
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page).toHaveURL(/\/today/);
  await context.clearCookies();
  await page.goto(link);
  await expect(page.getByText("That link has expired")).toBeVisible();
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Password").fill("a brand new password");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/today/);
});
