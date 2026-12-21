// Production Next.js test fixture. No account, external catalog, or installed VLC required.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { webkit, devices } from "playwright";
import { films } from "../lib/model.ts";
import seed from "../lib/start.json" with { type: "json" };
const port = Number(process.env.TEST_PORT || 3366);
const base = "http://127.0.0.1:" + port;
const server = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "start",
    "-H",
    "127.0.0.1",
    "-p",
    String(port),
  ],
  { stdio: "inherit" },
);
const sample = {
  url: "http://media.example/[01]%20x.mkv?a=a%2Bb&b=2",
  quality: "720 زیرنویس",
  type: "mkv",
  id: 1,
};
const feature = {
  ...seed.editor[0],
  sources: [
    { url: "https://media.example/t.mp4", quality: "تیزر", type: "mp4", id: 2 },
    sample,
  ],
};
const movie = { ...seed.movies[0], sources: [sample] };
let browser;
try {
  let ready = false;
  for (let n = 0; n < 100; n++) {
    if (server.exitCode !== null) throw Error("Next exited");
    try {
      if ((await fetch(base + "/manifest.webmanifest")).ok) {
        ready = true;
        break;
      }
    } catch {}
    await delay(120);
  }
  assert.ok(ready, "Next did not start");
  browser = await webkit.launch({ executablePath: webkit.executablePath() });
  const page = await browser.newPage({
    ...devices["iPhone 15 Pro"],
    deviceScaleFactor: 1,
    serviceWorkers: "block",
    locale: "en-US",
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(13000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (r.resourceType() === "media") errors.push("unexpected media request");
  });
  await page.route("**/api/catalog?*", async (route) => {
    const params = new URL(route.request().url()).searchParams;
    const view = params.get("view");
    const data = { films: [], tags: [], seasons: [], more: false };
    if (view === "movies") data.films = films([movie]);
    if (view === "series") data.films = films(seed.series.slice(0, 2));
    if (view === "search") data.films = films([feature]);
    if (view === "seasons")
      data.seasons = [
        {
          title: "فصل ۱",
          episodes: [
            { id: 1, title: "قسمت ۱", duration: "", sources: [sample] },
          ],
        },
      ];
    await route.fulfill({ json: data });
  });
  await page.route("**/api/art?*", (route) =>
    route.fulfill({ path: "public/icon-192.png" }),
  );
  const first = (selector) => page.locator(selector).first();
  const tap = (label) =>
    page.getByRole("button", { name: label, exact: true }).first().tap();
  const close = async () => {
    await tap("بستن");
    await page.locator("dialog").waitFor({ state: "hidden" });
  };
  await page.goto(base, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(
    () => document.querySelector(".rail")?.children.length === 1,
  );
  assert.equal(await first("html").getAttribute("dir"), "rtl");
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [430, 932],
    [844, 390],
    [768, 1024],
    [1024, 768],
    [1440, 940],
    [393, 852],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => document.fonts.ready);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "content too wide at " + width,
    );
    assert.ok(
      await page.evaluate(() => {
        const hero = document.querySelector(".hero").getBoundingClientRect();
        const save = document
          .querySelector(".hero .heart")
          .getBoundingClientRect();
        const primary = document
          .querySelector(".hero .primary")
          .getBoundingClientRect();
        return save.left >= hero.left && primary.right <= hero.right;
      }),
      "clipped actions at " + width,
    );
  }
  await tap("پیشنهاد بعدی");
  assert.match(await first("h1").innerText(), /بتمن/);
  await tap("پیشنهاد قبلی");
  await first(".hero .heart").tap();
  await page.waitForSelector(".hero .liked");
  await tap("پخش در VLC");
  const href = new URL(await first("dialog .srcTitle").getAttribute("href"));
  assert.equal(href.protocol, "vlc-x-callback:");
  assert.equal(href.pathname, "/stream");
  assert.equal(
    href.searchParams.get("url"),
    "http://media.example/%5B01%5D%20x.mkv?a=a%2Bb&b=2",
  );
  assert.equal(await page.locator("dialog .srcTitle").count(), 2);
  assert.match(
    await first('dialog a[aria-label="دانلود در VLC"]').getAttribute("href"),
    /\/download\?url=/,
  );
  await close();
  await tap("جزئیات");
  await tap("مشاهدهٔ تصویر");
  await close();
  await tap("بازگشت");
  await page.waitForSelector(".hero .liked");
  await tap("پخش لینک مستقیم");
  await first("#address").fill("javascript:alert(1)");
  assert.equal(await page.locator("dialog .srcTitle").count(), 0);
  await close();
  await tap("سریال‌ها");
  await first(".grid .tile").tap();
  await first(".episode").tap();
  await first("dialog .srcTitle").waitFor();
  await close();
  await tap("بازگشت");
  await tap("فهرست من");
  await first(".grid .tile").waitFor();
  assert.equal(await page.locator("video,audio,iframe").count(), 0);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector(".hero .heart.liked");
  assert.deepEqual(errors, []);
  console.log(
    "WebKit • RTL, widths, details, poster, saved items, series, VLC routing passed",
  );
} finally {
  await browser?.close();
  server.kill("SIGTERM");
}
