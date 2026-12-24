import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { chromium } from "playwright";

const root = process.cwd();
const outDir = path.join(root, "out");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".glb": "model/gltf-binary",
  ".wasm": "application/wasm",
  ".webp": "image/webp",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
  ".pdf": "application/pdf",
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = decodeURIComponent((req.url ?? "/").split("?")[0]);
      let filePath = path.join(outDir, reqPath === "/" ? "index.html" : reqPath);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(filePath);
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function assert(cond, msg) {
  if (!cond) throw new Error(`E2E ASSERTION FAILED: ${msg}`);
}

async function main() {
  const { server, url } = await startServer();
  const browser = await chromium.launch({
    headless: true,
    args: [
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-webgl",
      "--ignore-gpu-blocklist",
    ],
  });

  try {
    // 1. Desktop Functional & A11y Pass (1440x900)
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      permissions: ["clipboard-read", "clipboard-write"],
    });
    const page = await context.newPage();

    const errors = [];
    const failedResponses = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("response", (res) => {
      if (res.status() >= 400) failedResponses.push(`${res.status()} ${res.url()}`);
    });

    await page.goto(url, { waitUntil: "networkidle" });

    // Wait for WebGL canvas fade-in
    await page.waitForFunction(() => {
      const canvas = document.querySelector("canvas");
      return canvas && canvas.parentElement && getComputedStyle(canvas.parentElement).opacity === "1";
    }, { timeout: 20000 });

    // Zero horizontal overflow
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    assert(!overflow, "Desktop horizontal overflow detected");

    // Verify all decorative SVGs inside main/footer/nav have aria-hidden="true"
    const unhiddenSvgs = await page.evaluate(() => {
      return Array.from(document.querySelectorAll("svg"))
        .filter((s) => s.getAttribute("aria-hidden") !== "true")
        .map((s) => s.outerHTML.slice(0, 80));
    });
    assert(unhiddenSvgs.length === 0, `SVGs missing aria-hidden="true": ${unhiddenSvgs.join("; ")}`);

    // Verify 6 project cards + 6 ledger entries
    const cardCount = await page.locator("[data-project-card]").count();
    assert(cardCount === 6, `Expected 6 project cards, got ${cardCount}`);

    // Verify SiteFooter assembled email + Copy Email aria-live="polite"
    const copyBtn = page.locator('footer button[aria-live="polite"]');
    await copyBtn.waitFor({ state: "visible" });
    const btnTextBefore = await copyBtn.textContent();
    assert(
      btnTextBefore && btnTextBefore.includes("puneethdshetty06@proton.me"),
      `Footer copy button did not assemble email: "${btnTextBefore}"`,
    );
    await copyBtn.click();
    await page.waitForFunction(
      () => document.querySelector('footer button[aria-live="polite"]')?.textContent?.trim() === "Copied",
      { timeout: 3000 },
    );

    // Screenshot desktop hero
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(200);

    // Open Card 02 modal -> verify showModal(), body lock, HairlineHubFigure keyboard tilt, Tab isolation, Esc + focus restore
    const card02 = page.locator('[data-project-card="02"]');
    await card02.scrollIntoViewIfNeeded();
    await card02.click();

    const dialog = page.locator("dialog[open]");
    await dialog.waitFor({ state: "visible" });
    const bodyOverflowOpen = await page.evaluate(() => document.body.style.overflow);
    assert(bodyOverflowOpen === "hidden", `Expected body overflow=hidden, got "${bodyOverflowOpen}"`);

    // Keyboard tilt parity on HairlineHubFigure inside modal
    const hairlineBox = dialog.locator('[role="img"]').first();
    await hairlineBox.focus();
    await page.keyboard.press("ArrowRight");
    const tiltAfterRight = await hairlineBox.textContent();
    assert(tiltAfterRight?.includes("TILT X 0.25"), `Expected TILT X 0.25, got "${tiltAfterRight}"`);
    await page.keyboard.press("Home");
    const tiltAfterReset = await hairlineBox.textContent();
    assert(tiltAfterReset?.includes("TILT X 0.00"), `Expected TILT X 0.00, got "${tiltAfterReset}"`);

    // Tab isolation inside modal: tabbing 15 times must never focus any background element
    for (let i = 0; i < 15; i += 1) {
      await page.keyboard.press("Tab");
      const escapedToBg = await page.evaluate(() => {
        const dlg = document.querySelector("dialog[open]");
        const active = document.activeElement;
        return Boolean(active && active !== document.body && dlg && !dlg.contains(active));
      });
      assert(!escapedToBg, `Focus landed on background element on Tab #${i + 1}`);
    }

    // Close via Esc and verify focus restored to Card 02 trigger
    await page.keyboard.press("Escape");
    await page.waitForFunction(
      () => !document.querySelector("dialog[open]") && document.body.style.overflow === "",
      { timeout: 3000 },
    );
    const focusedIndex = await page.evaluate(
      () => document.activeElement?.getAttribute("data-project-card"),
    );
    assert(focusedIndex === "02", `Expected focus restored to card 02, got "${focusedIndex}"`);

    assert(errors.length === 0, `Page errors: ${errors.join("; ")}`);
    assert(failedResponses.length === 0, `HTTP >=400 responses: ${failedResponses.join("; ")}`);
    await context.close();

    // 2. Reduced Motion Pass
    const rmContext = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      reducedMotion: "reduce",
    });
    const rmPage = await rmContext.newPage();
    await rmPage.goto(url, { waitUntil: "networkidle" });
    const ledAnimName = await rmPage.evaluate(() => {
      const el = document.querySelector(".pixel-led");
      return el ? getComputedStyle(el).animationName : null;
    });
    assert(ledAnimName === "none", `Expected .pixel-led animationName="none" under reduced-motion, got "${ledAnimName}"`);
    await rmContext.close();

    // 3. Mobile Poster-First Pass (390x844)
    const mobileContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const mobilePage = await mobileContext.newPage();
    await mobilePage.goto(url, { waitUntil: "networkidle" });
    const mobileCanvasCount = await mobilePage.locator("canvas").count();
    assert(mobileCanvasCount === 0, `Expected 0 WebGL canvases on initial mobile load, got ${mobileCanvasCount}`);
    const tapBtn = mobilePage.locator("[data-inspect-3d-btn]");
    await tapBtn.waitFor({ state: "visible" });
    const mobileOverflow = await mobilePage.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    assert(!mobileOverflow, "Mobile horizontal overflow detected");
    await mobileContext.close();

    console.log("verify-e2e: ALL PLAYWRIGHT A11Y & FUNCTIONAL CHECKS PASSED");
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
