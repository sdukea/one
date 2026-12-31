import { expect, test, type Page } from "@playwright/test";
import { commit, signUp } from "./helpers";

test("the whole journey: landing page to shipping history @mobile", async ({ page, browser }) => {
  test.setTimeout(60_000);
  // 1-2. Landing page, then sign up with a project already in mind.
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your next idea can wait.");
  await page.getByLabel("The project you keep meaning to get back to").fill("Parcel tracker");
  await page.getByRole("button", { name: "Commit to it" }).click();
  await signUp(page, undefined, page.url());

  // 3-5. Onboarding, commitment and milestones.
  await expect(page.getByLabel("Project name")).toHaveValue("Parcel tracker");
  await commit(page, { name: "Ada" });
  await expect(page.getByText("Write the first migration")).toBeVisible();

  // 6. Complete a milestone; it must survive a reload.
  await page.getByRole("button", { name: "Complete “Schema”" }).click();
  await expect(page.getByText("1 of 2 milestones done")).toBeVisible();
  await expect(page.getByText("Milestone done")).toBeVisible();
  await page.reload();
  await expect(page.getByText("1 of 2 milestones done")).toBeVisible();

  // Replace the next step.
  await page.getByRole("button", { name: "Done, what’s next?" }).click();
  await page.getByLabel("What’s the next small thing?").fill("Sketch the routes");
  await page.getByRole("button", { name: "Save next step" }).click();
  await expect(page.getByText("Sketch the routes")).toBeVisible();

  // 7. Capture an idea from the keyboard without leaving the page.
  await page.keyboard.press("i");
  await expect(page.getByLabel("What’s the idea?")).toBeFocused();
  await page.keyboard.type("TODO linter");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Idea saved. It will keep.")).toBeVisible();
  await expect(page).toHaveURL(/\/today/);

  // 8. Try to switch to it, then reconsider.
  await page.goto("/ideas");
  await page.getByRole("button", { name: /TODO linter/ }).click();
  await page.getByRole("link", { name: "Start this instead of my current project" }).click();
  await expect(page.getByRole("heading", { name: "Why are you leaving what you started?" })).toBeVisible();
  await expect(page.getByLabel("I discovered a better opportunity")).toBeChecked();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("I keep losing parcels")).toBeVisible();
  await expect(page.getByText("Deployed and tracking one real parcel")).toBeVisible();
  await page.getByRole("button", { name: "Stay with Parcel tracker" }).click();
  await expect(page.getByText("Thought about leaving, and stayed")).toBeVisible();

  // 9. Finish and ship.
  await page.getByRole("button", { name: "Complete “API”" }).click();
  await page.getByRole("link", { name: "Ship Parcel tracker" }).click();
  await page.getByLabel("What did you build?").fill("A tracker for my parcels");
  await page.getByLabel("What did you learn?").fill("SECRET LESSON");
  await page.getByLabel("Where is it live?").fill("https://parcel.example.com");
  await page.getByRole("button", { name: "Ship it" }).click();
  await expect(page.getByText("You finished it.")).toBeVisible();
  const shipment = page.url();

  // The card is a real image, and nothing is public yet.
  const card = await page.request.get(new URL(`${new URL(shipment).pathname}/card`, shipment).href);
  expect(card.headers()["content-type"]).toBe("image/png");
  expect((await card.body()).byteLength).toBeGreaterThan(5000);
  await page.getByLabel("Give this project a public page").check();
  await page.getByRole("button", { name: "Save sharing" }).click();
  const publicUrl = await page.getByRole("link", { name: "Open public page" }).getAttribute("href");

  const stranger = await (await browser.newContext()).newPage();
  await stranger.goto(publicUrl!);
  await expect(stranger.getByRole("heading", { name: "Parcel tracker" })).toBeVisible();
  await expect(stranger.getByText("Ada finished this.")).toBeVisible();
  expect(await stranger.content()).not.toContain("SECRET LESSON");
  expect(await stranger.content()).not.toContain("parcel.example.com");
  await page.getByLabel("Give this project a public page").uncheck();
  await page.getByRole("button", { name: "Save sharing" }).click();
  await expect(page.getByText("This project is private.")).toBeVisible();
  expect((await stranger.goto(publicUrl!))?.status()).toBe(404);

  // 10. Shipping history, and room for one again.
  await page.goto("/shipped");
  await expect(page.getByRole("heading", { name: "1 project shipped" })).toBeVisible();
  await page.goto("/today");
  await expect(page.getByRole("heading", { name: "Ada, you have room for one." })).toBeVisible();
});

test("leaving for an idea carries it into a new commitment", async ({ page }) => {
  await signUp(page);
  await commit(page, { name: "Grace", title: "Old thing" });
  await page.goto("/ideas");
  await page.getByLabel("New idea").fill("Better thing");
  await page.getByRole("button", { name: "Save idea" }).click();
  await page.getByRole("button", { name: /Better thing/ }).click();
  await page.getByRole("link", { name: "Start this instead of my current project" }).click();
  await page.getByLabel("The project is no longer valuable").check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("What will you take with you?").fill("The parser");
  await page.getByRole("button", { name: "Leave it for good" }).click();
  await expect(page).toHaveURL(/\/commit\?idea=/);
  await expect(page.getByLabel("Project name")).toHaveValue("Better thing");
  await commit(page, { title: "Better thing" });
  await page.goto("/ideas");
  await expect(page.getByText("No ideas waiting")).toBeVisible();
  await page.goto("/history");
  await expect(page.getByText("The project is no longer valuable")).toBeVisible();
  await expect(page.getByText("Took away: The parser")).toBeVisible();
});

test("pausing, resuming, and sleeping on it", async ({ page }) => {
  await signUp(page);
  await commit(page, { name: "Linus" });
  await page.goto("/leave");
  await page.getByLabel("External circumstances changed").check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Sleep on it for 24 hours" }).click();
  await expect(page.getByText("You were thinking about leaving")).toBeVisible();
  await page.getByRole("link", { name: "Go back to the decision" }).click();
  await page.getByLabel("External circumstances changed").check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Pause it" }).click();
  await expect(page.getByText("“Parcel tracker” is paused.")).toBeVisible();
  await page.getByRole("link", { name: "Pick it back up" }).click();
  await page.getByRole("button", { name: "Pick it back up" }).click();
  await expect(page.getByRole("heading", { name: "Parcel tracker" })).toBeVisible();
});

test("project editing: milestones, details and weekly review @mobile", async ({ page }) => {
  await signUp(page);
  await commit(page, { name: "Barbara", milestones: ["One", "Two"] });
  await page.goto("/project");
  await page.getByLabel("Add a milestone").fill("Three");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByText("0 of 3 milestones done")).toBeVisible();
  await page.getByRole("button", { name: "Move “Three” up" }).click();
  await expect(page.getByRole("list", { name: "Milestones" }).getByRole("listitem").nth(1)).toContainText("Three");
  await page.getByRole("button", { name: "Edit “Two”" }).click();
  await page.getByLabel("Milestone", { exact: true }).fill("Two, renamed");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.reload();
  await expect(page.getByRole("list", { name: "Milestones" }).getByRole("listitem")).toContainText(["One", "Three", "Two, renamed"]);

  await page.getByRole("button", { name: "Edit details" }).click();
  await page.getByLabel("It’s done when…").fill("Smaller goal");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Originally, it was done when")).toBeVisible();

  await page.goto("/review");
  await page.getByRole("radio", { name: "Some" }).check();
  await page.getByRole("radio", { name: "No", exact: true }).last().check();
  await page.getByLabel("What’s the one thing for next week?").fill("Finish One");
  await page.getByRole("button", { name: "Save review" }).click();
  await expect(page.getByText("Review saved.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("What’s the one thing for next week?")).toHaveValue("Finish One");
});

test("the sample on the front page can be finished, and started again @mobile", async ({ page }) => {
  await page.goto("/");
  for (const m of ["Retries survive a restart", "Status page for one parcel", "Deployed, tracking a real parcel"]) {
    await page.getByRole("button", { name: `Complete “${m}”` }).click();
  }
  await expect(page.getByRole("status").filter({ hasText: "You finished it." })).toBeVisible();
  await page.getByRole("button", { name: "Start the sample again" }).click();
  await expect(page.getByRole("button", { name: "Complete “Retries survive a restart”" })).toBeEnabled();
});

/** A click that works proves the page's scripts are running, so a key press afterwards means something. */
async function openToday(page: Page) {
  await page.goto("/today");
  await page.getByRole("button", { name: "Check in" }).click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByLabel("What did you work on?")).toHaveCount(0);
}

test("the commitment document follows the form, and shortcuts can be turned off", async ({ page }) => {
  await signUp(page);
  const sheet = page.getByRole("complementary", { name: "Your commitment so far" });
  await page.getByLabel("What should we call you?").fill("Ada");
  await page.getByLabel("Project name").fill("Parcel tracker");
  await expect(sheet).toContainText("I’m going to finish Parcel tracker.");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Why do you want to finish it?").fill("Lost parcels");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("It’s done when…").fill("One parcel tracked");
  await page.getByRole("button", { name: "In 1 month" }).click();
  await expect(sheet).toContainText(/By\d+ \w+ \d{4}/);
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Milestone 1", { exact: true }).fill("Schema");
  await page.getByRole("button", { name: "Make this my commitment" }).click();
  await expect(page).toHaveURL(/\/today/);

  // The commitment stays in sight on other pages.
  await page.goto("/ideas");
  await expect(page.getByRole("banner").getByRole("link", { name: /Parcel tracker/ })).toBeVisible();

  await openToday(page);
  await page.keyboard.press("c");
  await expect(page.getByLabel("What did you work on?")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Check in" })).toBeVisible();

  await page.goto("/settings");
  await page.getByLabel("Use keyboard shortcuts").uncheck();
  await openToday(page);
  await page.keyboard.press("c");
  await page.keyboard.press("i");
  await expect(page.getByLabel("What did you work on?")).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("without a next step, Today follows the milestones", async ({ page }) => {
  await signUp(page);
  await commit(page, { name: "Ada", nextStep: "" });
  const next = page.getByRole("region", { name: "Do this next" });
  await expect(next).toContainText("Schema");
  await page.getByRole("button", { name: "Complete “Schema”" }).click();
  await expect(page.getByText("1 of 2 milestones done")).toBeVisible();
  await expect(next).toContainText("API");
  await expect(next).not.toContainText("Schema");
});

test("scenery moves, comes into focus with the scroll, and stops when asked @mobile", async ({ page }) => {
  await page.goto("/");
  const footer = page.getByRole("contentinfo").locator("canvas");
  const picture = () => footer.evaluate((c: HTMLCanvasElement) => c.toDataURL());
  const rows = () => footer.evaluate((c: HTMLCanvasElement) => c.height);
  await footer.evaluate((c) => window.scrollTo(0, c.getBoundingClientRect().top + scrollY - innerHeight + 120));
  await expect.poll(rows).toBeLessThan(40);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect.poll(rows).toBeGreaterThan(80);
  const before = await picture();
  await expect.poll(picture).not.toBe(before);

  await page.getByRole("button", { name: "Pause motion" }).click();
  await expect(page.getByRole("button", { name: "Play motion" })).toBeVisible();
  const still = await picture();
  await page.waitForTimeout(500);
  expect(await picture()).toBe(still);
  await page.reload();
  await expect(page.getByRole("button", { name: "Play motion" })).toBeVisible();
});

test("scenery stays still for people whose system asks for less motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.waitForTimeout(400);
  const hero = page.getByRole("region", { name: "Introduction" }).locator("canvas").first();
  const still = await hero.evaluate((c: HTMLCanvasElement) => c.toDataURL());
  await page.waitForTimeout(500);
  expect(await hero.evaluate((c: HTMLCanvasElement) => c.toDataURL())).toBe(still);
  await expect(page.getByRole("button", { name: "Pause motion" })).toHaveCount(0);
});
