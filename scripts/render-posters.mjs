import { execFileSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { chromium } from "playwright";

const root = process.cwd();
const outDir = path.join(root, "out");
const postersDir = path.join(root, "public", "posters");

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
};

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = decodeURIComponent((req.url ?? "/").split("?")[0]);
      let filePath = path.join(outDir, reqPath === "/" ? "index.html" : reqPath);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(outDir, "index.html");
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

async function captureViewportPoster(browser, url, { width, height, mobile, outWebp }) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    hasTouch: mobile,
    isMobile: mobile,
  });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: "networkidle" });

  if (mobile) {
    const btn = page.locator("[data-inspect-3d-btn]");
    await btn.waitFor({ state: "visible", timeout: 10000 });
    await btn.click();
  }

  // Wait until WebGL canvas exists and has rendered first frame (opacity === "1")
  await page.waitForFunction(() => {
    const canvas = document.querySelector("canvas");
    if (!canvas) return false;
    const host = canvas.parentElement;
    return host && getComputedStyle(host).opacity === "1";
  }, { timeout: 20000 });

  // Let OrbitControls + lighting settle one extra frame
  await page.waitForTimeout(350);

  // Hide overlays so the poster contains pure 3D geometry + grid + datum planes
  await page.addStyleTag({
    content: `
      [data-hero-overlay],
      [data-telemetry-hud],
      [data-cad-triad],
      [data-inspect-3d-btn] {
        display: none !important;
      }
    `,
  });

  const stage = page.locator('section[aria-label="Flagship 3D showcase"] > div').first();
  const pngBuf = await stage.screenshot();
  await context.close();

  execFileSync(
    "uv",
    [
      "run",
      "--with",
      "pillow",
      "python3",
      "-c",
      "from PIL import Image; import sys, io; Image.open(io.BytesIO(sys.stdin.buffer.read())).convert('RGB').save(sys.argv[1], 'WEBP', quality=90, method=6)",
      outWebp,
    ],
    { input: pngBuf },
  );
  console.log(`render-posters: saved ${path.relative(root, outWebp)}`);
}

async function main() {
  fs.mkdirSync(postersDir, { recursive: true });

  const { server, url } = await startStaticServer();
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
    await captureViewportPoster(browser, url, {
      width: 1440,
      height: 900,
      mobile: false,
      outWebp: path.join(postersDir, "dead-spindle-hub-landscape.webp"),
    });
    await captureViewportPoster(browser, url, {
      width: 390,
      height: 844,
      mobile: true,
      outWebp: path.join(postersDir, "dead-spindle-hub-portrait.webp"),
    });
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error("render-posters FAILED:", err);
  process.exit(1);
});
