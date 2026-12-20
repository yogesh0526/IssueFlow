import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const windowsBrowsers = [
  join(
    process.env.ProgramFiles || "C:\\Program Files",
    "Microsoft",
    "Edge",
    "Application",
    "msedge.exe",
  ),
  join(
    process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)",
    "Microsoft",
    "Edge",
    "Application",
    "msedge.exe",
  ),
  join(
    process.env.ProgramFiles || "C:\\Program Files",
    "Google",
    "Chrome",
    "Application",
    "chrome.exe",
  ),
  join(
    process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)",
    "Google",
    "Chrome",
    "Application",
    "chrome.exe",
  ),
  join(
    process.env.LOCALAPPDATA || "",
    "Microsoft",
    "Edge",
    "Application",
    "msedge.exe",
  ),
  join(
    process.env.LOCALAPPDATA || "",
    "Google",
    "Chrome",
    "Application",
    "chrome.exe",
  ),
];
const executablePath =
  process.env.CHROME_PATH ||
  (process.platform === "win32"
    ? windowsBrowsers.find(existsSync)
    : "/usr/bin/chromium");
if (!executablePath) {
  throw new Error(
    "Set CHROME_PATH or install Microsoft Edge or Chrome to run browser checks",
  );
}
const browser = await chromium.launch({
  executablePath,
});
try {
  const p = await browser.newPage({ viewport: { width: 1240, height: 900 } });
  p.setDefaultTimeout(5000);
  await p.goto("http://127.0.0.1:3000");
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const issueTitles = () =>
    p.locator("button.row").evaluateAll((rows) =>
      rows.map((row) => row.querySelector("span").firstChild.textContent.trim()),
    );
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
  await p.screenshot({
    path: join(tmpdir(), `issueflow-dashboard-${process.pid}.png`),
  });
  await p.setViewportSize({ width: 375, height: 800 });
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await p.setViewportSize({ width: 1240, height: 900 });
  await p.fill("[type=search]", "Update onboarding copy");
  assert.deepEqual(await issueTitles(), ["Update onboarding copy"]);
  await p.fill("[type=search]", "");
  await p.getByLabel("Filter priority").selectOption("High");
  assert.deepEqual(await issueTitles(), ["Fix mobile navigation"]);
  await p.getByLabel("Filter priority").selectOption("All priorities");
  await p.getByLabel("Sort").selectOption("Priority");
  assert.deepEqual(await issueTitles(), [
    "Restore missing invoices",
    "Fix mobile navigation",
    "Update onboarding copy",
    "Improve keyboard navigation",
  ]);
  await p.getByRole("button", { name: /^Open/ }).click();
  assert.deepEqual(await issueTitles(), [
    "Restore missing invoices",
    "Update onboarding copy",
  ]);
  await p.getByLabel("Filter priority").selectOption("Medium");
  await p.fill("[type=search]", "no issue matches this query");
  await p.getByText("No matching issues").waitFor();
  await click("Clear filters");
  assert.deepEqual(await issueTitles(), [
    "Restore missing invoices",
    "Fix mobile navigation",
    "Update onboarding copy",
    "Improve keyboard navigation",
  ]);
  await p.fill("[type=search]", "nonexistent issue title");
  await p.getByText("No matching issues").waitFor();
  assert.equal(await p.locator("button.row").count(), 0);
  await p.fill("[type=search]", "");
  await p.getByLabel("Sort").selectOption("Latest update");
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
