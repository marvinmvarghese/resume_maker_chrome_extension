import { posting } from "../src/posting.ts";
import { chromium } from "playwright";
import { resolve } from "node:path";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
mkdirSync("tmp/pdfs", { recursive: true });
const path = resolve("dist");
const ctx = await chromium.launchPersistentContext("", {
  channel: "chromium",
  headless: true,
  args: ["--disable-extensions-except=" + path, "--load-extension=" + path],
  viewport: { width: 380, height: 810 },
});
try {
  ctx.setDefaultTimeout(6000);
  const worker =
    ctx.serviceWorkers()[0] || (await ctx.waitForEvent("serviceworker"));
  const url = new URL("/index.html", worker.url()).href;
  const fixture = await ctx.newPage();
  const description =
    "Build dashboards in Python and SQL. Experience with Git and Docker preferred.";
  await fixture.setContent(
    '<main>Unrelated job listing<div id="job-details">' +
      description +
      "</div></main>",
  );
  assert.equal(await fixture.evaluate(posting), description);
  await fixture.evaluate(() =>
    window
      .getSelection()
      .selectAllChildren(document.querySelector("#job-details")),
  );
  assert.equal(await fixture.evaluate(posting), description);
  await fixture.close();
  const page = await ctx.newPage();
  page.on("pageerror", console.error);
  page.on("console", (m) => console.log(m.text().slice(0, 150)));
  await page.goto(url);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const area = page.locator("textarea");
  await area.waitFor();
  await page.screenshot({ path: "tmp/start.png" });
  const resume =
    "Sam Patel\nsam@example.com | Bengaluru\nSkills\nExcel, SQL, Python, Git\nExperience\nAnalyst Intern | May 2025 – July 2025\n• Created weekly reports.\n• Was responsible for building dashboards with Python and SQL.\nEducation\nBachelor of Science, 2026";
  await area.fill(resume);
  await click("Save & continue");
  await page
    .getByPlaceholder("Paste the responsibilities", { exact: false })
    .fill(
      "Required: Python, SQL and Git.\nPreferred: Docker\nResponsibilities\nBuild dashboards.",
    );
  await click("Analyze match");
  await page.screenshot({ path: "tmp/match.png", fullPage: true });
  await click("Tailor my resume");
  await page
    .getByRole("checkbox", { name: "Highlight matching experience" })
    .uncheck();
  assert.doesNotMatch(await area.inputValue(), /Professional Summary/);
  await page
    .getByRole("checkbox", { name: "Highlight matching experience" })
    .check();
  assert.match(await area.inputValue(), /Python, SQL|SQL, Python/);
  assert.match(await area.inputValue(), /Built dashboards/);
  assert.doesNotMatch(await area.inputValue(), /Docker/);
  await page.screenshot({ path: "tmp/draft.png", fullPage: true });
  // Exercise both Prompt API calls even when Chrome has no local model.
  await page.addInitScript(() => {
    window.aiCalls = [];
    Object.defineProperty(window, "LanguageModel", {
      value: {
        async availability(opts) {
          window.aiCalls.push(opts);
          return "available";
        },
        async create(opts) {
          window.aiCalls.push(opts);
          return {
            prompt: async () => "Built dashboards with Python and SQL.",
            destroy() {},
          };
        },
      },
    });
  });
  await page.reload();
  await page.getByText("Optional on-device rewrite").click();
  await page.locator("button.line").first().click();
  await click("Reject");
  const calls = await page.evaluate(() => window.aiCalls);
  assert.equal(calls.length, 2);
  for (const opts of calls) {
    assert.deepEqual(opts.expectedOutputs, [
      { type: "text", languages: ["en"] },
    ]);
    assert.deepEqual(opts.expectedInputs, opts.expectedOutputs);
  }
  await area.waitFor();
  assert.match(await area.inputValue(), /Built dashboards/);
  await page.getByRole("checkbox", { name: "Docker" }).check();
  await page.getByRole("button", { name: /Add confirmed skills/ }).click();
  assert.match(await area.inputValue(), /Additional skills: Docker/);
  const preview = ctx.waitForEvent("page");
  await click("Preview & save PDF");
  const pdf = await preview;
  await pdf.locator("article").waitFor();
  await pdf.pdf({ path: "tmp/pdfs/sample.pdf", preferCSSPageSize: true });
  await page.getByText("Recheck saved PDF", { exact: true }).click();
  await page
    .getByLabel("Recheck saved PDF", { exact: true })
    .setInputFiles("tmp/pdfs/sample.pdf");
  await page.getByText(/PDF score 100\/100/).waitFor();
  await pdf.goto("file://" + resolve("tmp/pdfs/sample.pdf"));
  await pdf.waitForTimeout(900);
  await pdf.screenshot({ path: "tmp/pdf.png" });
  page.on("dialog", (d) => d.accept());
  await click("New job");
  await click("Back");
  await click("Edit or replace resume");
  assert.equal(await area.inputValue(), resume);
  await page.locator("input[type=file]").setInputFiles("tmp/pdfs/sample.pdf");
  await page
    .getByText(/Check the reading order/)
    .waitFor()
    .catch(async (e) => {
      console.log(await page.locator("body").innerText());
      throw e;
    });
  console.log(await area.inputValue());
  assert.match(await area.inputValue(), /Built dashboards/);
  assert.match(
    await area.inputValue(),
    /EXPERIENCE[\s\S]+• Built dashboards[\s\S]+• Created weekly reports[\s\S]+EDUCATION/,
  );
  console.log("Browser checks passed");
} finally {
  await ctx.close();
}
