const puppeteer = require("puppeteer-core");
const fs = require("fs");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: "new", args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 1000 });
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await page.goto("http://localhost:5173/book?id=al-manar-arabic-1", { waitUntil: "networkidle2" });
  await sleep(3000);
  await page.screenshot({ path: "/tmp/work/cmp2/local/book2.png" });
  console.log("modal?", await page.evaluate(() => ({ dialogs: document.querySelectorAll('[role=dialog]').length, bodyClass: document.body.className, overlay: !!document.querySelector('.modal-backdrop, .modal') })));
  await browser.close();
})().catch((e) => { console.error("ERR", e); process.exit(2); });
