import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
});
try {
  const p = await browser.newPage({ viewport: { width: 1240, height: 900 } });
  p.setDefaultTimeout(5000);
  await p.goto("http://127.0.0.1:3000");
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await click("Create account");
  await p.fill("[name=email]", "demo" + Date.now() + "@example.org");
  await p.fill("[name=password]", "temporary-test");
  await click("Create account");
  for (const [title, description, priority, status] of [
    [
      "Improve keyboard navigation",
      "Add visible focus styles to the project menu",
      "Low",
      "Resolved",
    ],
    [
      "Update onboarding copy",
      "Explain how to invite a teammate",
      "Medium",
      "Open",
    ],
    [
      "Fix mobile navigation",
      "Menu overlaps the profile link on small screens",
      "High",
      "In progress",
    ],
    [
      "Restore missing invoices",
      "March billing history is empty after export",
      "Critical",
      "Open",
    ],
  ]) {
    await click("New issue");
    await p.fill("[name=title]", title);
    await p.fill("textarea", description);
    await p.selectOption("[name=priority]", priority);
    await p.selectOption("[name=status]", status);
    await click("Save issue");
    await p.getByText(title).waitFor();
  }
  await p.screenshot({ path: "dashboard.png" });
  await p.setViewportSize({ width: 375, height: 800 });
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await p.fill("[type=search]", "mobile");
  assert.equal(await p.locator("button.row").count(), 1);
  await p.locator("button.row").click();
  await p.selectOption("[name=status]", "Resolved");
  await click("Save issue");
  await p.locator("button.row").first().getByText("Resolved").waitFor();
  await p.locator("button.row").first().click();
  p.on("dialog", (d) => d.accept());
  await click("Delete");
  await p.waitForFunction(
    () => document.querySelectorAll("button.row").length === 3,
  );
  console.log("Browser checks passed");
} finally {
  await browser.close();
}
