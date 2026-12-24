// Renders the Christmas 2026 email header GIF and the card's social poster.
//
//   npm run christmas:images
//
// The sky is drawn with the same renderer the card uses (src/lib/christmas-sky.ts), transpiled on the fly.
// Frames are captured with Playwright and encoded by encode-gif.py (Pillow).
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import ts from 'typescript';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const scenePath = path.join(rootDir, 'scripts/christmas-2026/header-scene.html');
const outputDir = path.join(rootDir, 'public/campaigns/christmas-2026');
const gifPath = path.join(outputDir, 'nodo-christmas-2026.gif');
const posterPath = path.join(outputDir, 'nodo-christmas-2026-og.png');

const loopSeconds = 5;
const frameMs = 60;

// The GIF opens on the finished star so clients that only show the first frame still get the full greeting.
function stateAt(time) {
  const ease = (value) => {
    const progress = Math.min(Math.max(value, 0), 1);

    return progress * progress * (3 - 2 * progress);
  };
  const toIsotype = ease((time - 1.05) / 0.75);
  const toStar = ease((time - 2.45) / 1.35);

  return { field: 1, links: 0.32, gather: 1, star: 1 - toIsotype + toStar, anchor: 0, nativity: 0, ring: 0, warmth: 0 };
}

async function loadRenderer() {
  const source = await readFile(path.join(rootDir, 'src/lib/christmas-sky.ts'), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 }
  });

  return `${outputText.replace(/^export /gm, '')}\nwindow.ChristmasSky = { createSky, drawSky };`;
}

async function preparePage(browser, renderer, viewport) {
  // Software canvas keeps headless screenshots in sync with what was drawn.
  const page = await browser.newPage({ viewport, deviceScaleFactor: 2 });

  await page.goto(pathToFileURL(scenePath).href, { waitUntil: 'networkidle' });
  await page.addScriptTag({ type: 'module', content: renderer });
  await page.waitForFunction(() => 'ChristmasSky' in window);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate((viewport) => {
    const scene = document.getElementById('scene');
    const canvas = document.getElementById('sky');
    const ctx = canvas.getContext('2d');
    const sky = window.ChristmasSky.createSky(2027, 40);
    // The scene is designed at 640 px wide; taller viewports (the 1200 x 630 poster) get a taller scene.
    const scale = viewport.width / 640;
    const width = 640;
    const height = Math.round(viewport.height / scale);
    const starY = height / 2 - 20;
    // Fixed layout for the 640 x 320 header: the star sits left, the greeting right.
    const layout = {
      width,
      height,
      unit: 66,
      anchors: [
        { x: 178, y: starY, scale: 1 },
        { x: 178, y: starY, scale: 1 },
        { x: 178, y: starY, scale: 1 }
      ],
      ringRadius: 90,
      nativity: { x: 0, y: 0, scale: 1 },
      fieldCount: 34
    };

    scene.style.height = `${height}px`;
    scene.style.transform = `scale(${scale})`;
    canvas.style.height = `${height}px`;
    canvas.height = height * 2;
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    window.renderFrame = (state) => {
      window.ChristmasSky.drawSky(ctx, sky, layout, state, 0, { motion: false, showNativity: false, steadyGlow: true });
    };
  }, viewport);

  return page;
}

async function main() {
  // `--keep-frames <dir>` keeps the captured PNG frames, which helps when tuning the encoder.
  const keepFramesIndex = process.argv.indexOf('--keep-frames');
  const keepFramesDir = keepFramesIndex > -1 ? path.resolve(process.argv[keepFramesIndex + 1]) : null;
  const renderer = await loadRenderer();
  const framesDir = keepFramesDir ?? (await mkdtemp(path.join(tmpdir(), 'nodo-christmas-frames-')));
  const browser = await chromium.launch({ args: ['--disable-accelerated-2d-canvas', '--disable-gpu'] });

  try {
    await mkdir(outputDir, { recursive: true });
    await mkdir(framesDir, { recursive: true });

    const gifPage = await preparePage(browser, renderer, { width: 640, height: 320 });
    const frameCount = Math.round((loopSeconds * 1000) / frameMs);

    for (let index = 0; index < frameCount; index += 1) {
      await gifPage.evaluate((state) => window.renderFrame(state), stateAt((index * frameMs) / 1000));
      await gifPage.screenshot({ path: path.join(framesDir, `frame-${String(index).padStart(3, '0')}.png`) });
    }

    const posterPage = await preparePage(browser, renderer, { width: 1200, height: 630 });
    await posterPage.evaluate((state) => window.renderFrame(state), stateAt(0));
    await posterPage.screenshot({ path: path.join(framesDir, 'poster.png') });
  } finally {
    await browser.close();
  }

  execFileSync(
    'python3',
    [path.join(rootDir, 'scripts/christmas-2026/encode-gif.py'), framesDir, gifPath, posterPath, String(frameMs)],
    { stdio: 'inherit' }
  );

  if (!keepFramesDir) {
    await rm(framesDir, { recursive: true, force: true });
  }

  const [gif, poster] = await Promise.all([stat(gifPath), stat(posterPath)]);
  console.log(`GIF: ${path.relative(rootDir, gifPath)} (${Math.round(gif.size / 1024)} KB)`);
  console.log(`Poster: ${path.relative(rootDir, posterPath)} (${Math.round(poster.size / 1024)} KB)`);
}

await main();
