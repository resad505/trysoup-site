import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium, firefox, webkit } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

const FORBIDDEN_RE = /soup|meplay|trysoup/i;
const NULL_WORD_RE = /\b(null|undefined)\b/i;

const MAX_DIST_BYTES = 15 * 1024 * 1024;
const MAX_HOME_BYTES = 1500 * 1024;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
};

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function runSyncCommand(cmd, args, label) {
  const fullCmd = args.length > 0 ? `${cmd} ${args.join(' ')}` : cmd;
  const res =
    process.platform === 'win32' && cmd === 'npm'
      ? spawnSync(fullCmd, { cwd: rootDir, stdio: 'inherit', shell: true })
      : spawnSync(cmd, args, { cwd: rootDir, stdio: 'inherit' });
  if (res.error) {
    throw new Error(`${label} failed to start: ${res.error.message}`);
  }
  if (res.status !== 0) {
    throw new Error(`${label} exited with code ${res.status}`);
  }
}

function walkFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full));
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

function verifyDistAndScan() {
  const requiredFiles = ['index.html', 'site.json', 'favicon.svg'];
  const requiredDirs = ['images', 'assets'];

  for (const f of requiredFiles) {
    const p = path.join(distDir, f);
    assert(fs.existsSync(p) && fs.statSync(p).isFile(), `Missing required dist file: dist/${f}`);
  }
  for (const d of requiredDirs) {
    const p = path.join(distDir, d);
    assert(fs.existsSync(p) && fs.statSync(p).isDirectory(), `Missing required dist directory: dist/${d}/`);
  }

  const allFiles = walkFiles(distDir);
  let totalBytes = 0;
  for (const file of allFiles) {
    totalBytes += fs.statSync(file).size;
    const rel = path.relative(distDir, file).replace(/\\/g, '/');
    if (rel === 'site.json' || rel.startsWith('images/')) {
      continue;
    }
    const content = fs.readFileSync(file, 'utf8');
    const match = content.match(FORBIDDEN_RE);
    assert(!match, `Forbidden term "${match?.[0]}" found in dist/${rel}`);
  }

  assert(
    totalBytes <= MAX_DIST_BYTES,
    `dist/ size ${totalBytes} bytes exceeds limit ${MAX_DIST_BYTES} bytes`,
  );

  return totalBytes;
}

function str(v) {
  if (typeof v !== 'string') return undefined;
  const trimmed = v.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function isPlainObject(v) {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function normalizeForCheck(raw, baseUrl) {
  assert(isPlainObject(raw) && Array.isArray(raw.projects), 'Dataset missing projects array');
  const rawCompany = isPlainObject(raw.company) ? raw.company : {};
  const companyName = str(rawCompany.name) ?? '';

  const projects = [];
  const seenIds = new Set();
  const sameOriginDataImages = new Set();

  for (const entry of raw.projects) {
    if (!isPlainObject(entry)) continue;
    const id = str(entry.id);
    if (!id || seenIds.has(id)) continue;
    seenIds.add(id);

    const name = str(entry.name) ?? id;
    const summary = str(entry.summary);

    let image;
    const rawImg = str(entry.image);
    if (rawImg) {
      try {
        const resolved = new URL(rawImg, new URL('./site.json', baseUrl));
        if (resolved.protocol === 'http:' || resolved.protocol === 'https:') {
          const sameOrigin = resolved.origin === new URL(baseUrl).origin;
          image = { url: resolved.href, sameOrigin };
          if (sameOrigin) {
            sameOriginDataImages.add(resolved.href);
          }
        }
      } catch {
        // invalid URL ignored
      }
    }

    projects.push({ id, name, summary, image });
  }

  return { companyName, projects, sameOriginDataImages };
}

function startStaticServer(serveDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        const urlPath = new URL(req.url || '/', 'http://127.0.0.1').pathname;
        let rel = decodeURIComponent(urlPath);
        if (rel === '/') rel = '/index.html';
        const safePath = path.resolve(serveDir, '.' + rel);

        if (!safePath.startsWith(path.resolve(serveDir))) {
          res.statusCode = 403;
          res.end('Forbidden');
          return;
        }

        if (!fs.existsSync(safePath) || !fs.statSync(safePath).isFile()) {
          res.statusCode = 404;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end('Not Found');
          return;
        }

        const ext = path.extname(safePath).toLowerCase();
        res.statusCode = 200;
        res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
        res.setHeader('Cache-Control', 'no-store');
        fs.createReadStream(safePath).pipe(res);
      } catch {
        res.statusCode = 500;
        res.end('Internal Server Error');
      }
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${addr.port}`,
      });
    });
  });
}

async function withDatasetServer(datasetRelPath, fn) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'soup-check-'));
  let server;
  try {
    fs.cpSync(distDir, tmpDir, { recursive: true });
    const datasetAbs = path.join(rootDir, datasetRelPath);
    fs.copyFileSync(datasetAbs, path.join(tmpDir, 'site.json'));
    const rawDataset = JSON.parse(fs.readFileSync(datasetAbs, 'utf8'));

    const started = await startStaticServer(tmpDir);
    server = started.server;
    return await fn({ baseUrl: started.baseUrl, rawDataset });
  } finally {
    if (server) {
      await new Promise((res) => server.close(() => res()));
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function assertCommonPageInvariants(page, { datasetRel, browserName, viewport, routeLabel, isStress, checkAcmeHtmlDetail = false }) {
  const tag = `[${browserName} | ${datasetRel} | ${viewport.width}x${viewport.height} | ${routeLabel}]`;

  const state = await page.evaluate(() => {
    const title = document.title;
    const bodyText = document.body ? document.body.innerText : '';
    const scrollWidth = document.documentElement.scrollWidth;
    const innerWidth = window.innerWidth;

    const appRoot = document.querySelector('#app') || document.querySelector('main') || document.body;
    const badTags = appRoot ? appRoot.querySelectorAll('b, i, script, img[src="x"]').length : 0;

    const jsLinks = Array.from(document.querySelectorAll('a[href]')).filter((a) => {
      const href = a.getAttribute('href') || '';
      return href.trim().toLowerCase().startsWith('javascript:');
    }).length;

    const emptyDataFields = Array.from(document.querySelectorAll('.data-field')).filter(
      (el) => (el.textContent || '').trim().length === 0,
    ).length;

    const appTextContent = appRoot ? (appRoot.textContent || '') : '';

    return {
      title,
      bodyText,
      scrollWidth,
      innerWidth,
      badTags,
      jsLinks,
      emptyDataFields,
      appTextContent,
    };
  });

  // Check 5: XSS invariants
  assert(state.title !== 'XSS', `${tag} Check 5 failed: document.title === 'XSS'`);
  assert(state.badTags === 0, `${tag} Check 5 failed: found ${state.badTags} forbidden tags (b/i/script/img[src="x"]) inside #app`);
  assert(state.jsLinks === 0, `${tag} Check 5 failed: found ${state.jsLinks} a[href^="javascript:"] links`);

  if (isStress && checkAcmeHtmlDetail) {
    const requiredLiterals = [
      '<b>Not bold</b> & <i>not italic</i>',
      "<script>document.title='XSS'</script>",
      '<img src=x onerror="document.title=\'XSS\'">',
      'javascript link',
    ];
    for (const lit of requiredLiterals) {
      assert(
        state.appTextContent.includes(lit),
        `${tag} Check 5 failed: acme-html literal string missing in textContent: ${lit}`,
      );
    }
  }

  // Check 6: Zero horizontal scroll
  assert(
    state.scrollWidth <= state.innerWidth,
    `${tag} Check 6 failed: horizontal overflow scrollWidth=${state.scrollWidth} > innerWidth=${state.innerWidth}`,
  );

  // Check 7: No null/undefined words, no empty .data-field
  const nullMatch = state.bodyText.match(NULL_WORD_RE);
  assert(!nullMatch, `${tag} Check 7 failed: body.innerText contains "${nullMatch?.[0]}"`);
  assert(state.emptyDataFields === 0, `${tag} Check 7 failed: found ${state.emptyDataFields} empty .data-field elements`);

  // Check 8: Stress sets contain no forbidden words
  if (isStress) {
    const forbiddenMatch = state.bodyText.match(FORBIDDEN_RE);
    assert(!forbiddenMatch, `${tag} Check 8 failed: body.innerText contains forbidden term "${forbiddenMatch?.[0]}"`);
  }

  return state;
}

async function runChromiumCell(browser, datasetRel, viewport) {
  const isStress = datasetRel !== 'frontend-kit/site.json';
  const cellTag = `[chromium | ${datasetRel} | ${viewport.width}x${viewport.height}]`;

  return await withDatasetServer(datasetRel, async ({ baseUrl, rawDataset }) => {
    const { companyName, projects, sameOriginDataImages } = normalizeForCheck(rawDataset, baseUrl);
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();

    const pageErrors = [];
    const consoleErrors = [];
    const badHttpResponses = [];
    const externalHosts = [];
    const failedDataImageUrls = new Set();
    let homeTransferredBytes = 0;
    let capturingHomeBytes = true;

    page.on('pageerror', (err) => {
      pageErrors.push(err.message || String(err));
    });

    page.on('request', (req) => {
      try {
        const u = new URL(req.url());
        if (u.protocol === 'http:' || u.protocol === 'https:') {
          if (u.hostname !== '127.0.0.1') {
            externalHosts.push(req.url());
          }
        }
      } catch {
        // non-URL schemes ignored
      }
    });

    page.on('response', async (res) => {
      const url = res.url();
      const status = res.status();
      const isDataImage = sameOriginDataImages.has(url);

      if (status >= 400) {
        if (status === 404 && isDataImage) {
          failedDataImageUrls.add(url);
        } else {
          badHttpResponses.push(`${status} ${url}`);
        }
      }

      if (capturingHomeBytes && !isDataImage) {
        try {
          const body = await res.body();
          homeTransferredBytes += body.length;
        } catch {
          // ignore redirects/empty
        }
      }
    });

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const locUrl = msg.location()?.url || '';
        const text = msg.text() || '';
        const isAllowedDataImage404 =
          locUrl &&
          sameOriginDataImages.has(locUrl) &&
          /404/.test(text);
        if (!isAllowedDataImage404) {
          consoleErrors.push(`${text}${locUrl ? ` (${locUrl})` : ''}`);
        }
      }
    });

    try {
      // Load Home
      await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
      await page.waitForFunction(() => {
        const h1 = document.querySelector('main#main h1');
        return Boolean(h1 && document.title !== 'Loading…');
      });

      // Give lazy/in-view images a brief moment to settle
      await page.waitForTimeout(100);
      capturingHomeBytes = false;

      // Check 9: Home transferred bytes
      assert(
        homeTransferredBytes <= MAX_HOME_BYTES,
        `${cellTag} Check 9 failed: home transferred bytes ${homeTransferredBytes} > ${MAX_HOME_BYTES}`,
      );

      // Check 1: Home company.name & every project name visible in DOM
      const homeState = await assertCommonPageInvariants(page, {
        datasetRel,
        browserName: 'chromium',
        viewport,
        routeLabel: '/',
        isStress,
      });

      if (companyName) {
        assert(
          homeState.bodyText.includes(companyName),
          `${cellTag} Check 1 failed: company.name "${companyName}" not visible on home`,
        );
      }

      for (const p of projects) {
        assert(
          homeState.bodyText.includes(p.name),
          `${cellTag} Check 1 failed: project "${p.id}" name "${p.name}" not visible on home`,
        );
      }

      // Check visible project card count & check no failed data image remains in DOM
      const homeDomChecks = await page.evaluate((failedUrls) => {
        const cards = Array.from(document.querySelectorAll('.project-card'));
        const hiddenCards = cards.filter((c) => {
          const rect = c.getBoundingClientRect();
          const style = getComputedStyle(c);
          return style.display === 'none' || style.visibility === 'hidden' || rect.width === 0 || rect.height === 0;
        }).length;

        const failedSet = new Set(failedUrls);
        const lingeringBrokenImgs = Array.from(document.querySelectorAll('img')).filter((img) => {
          const src = img.src || '';
          return failedSet.has(src) || (img.complete && img.naturalWidth === 0);
        }).length;

        const emptyFigures = Array.from(document.querySelectorAll('figure')).filter(
          (fig) => fig.querySelectorAll('img').length === 0,
        ).length;

        return { cardCount: cards.length, hiddenCards, lingeringBrokenImgs, emptyFigures };
      }, Array.from(failedDataImageUrls));

      assert(
        homeDomChecks.cardCount === projects.length,
        `${cellTag} Check 1 failed: expected ${projects.length} project cards, found ${homeDomChecks.cardCount}`,
      );
      assert(
        homeDomChecks.hiddenCards === 0,
        `${cellTag} Check 1 failed: ${homeDomChecks.hiddenCards} project cards are hidden`,
      );
      assert(
        homeDomChecks.lingeringBrokenImgs === 0 && homeDomChecks.emptyFigures === 0,
        `${cellTag} Check 3 failed on home: lingering broken img (${homeDomChecks.lingeringBrokenImgs}) or empty figure (${homeDomChecks.emptyFigures})`,
      );

      // Check 5 on Home for acme-html strings
      if (isStress) {
        const acmeHtmlCardLiterals = [
          '<b>Not bold</b> & <i>not italic</i>',
          "<script>document.title='XSS'</script>",
          '<img src=x onerror="document.title=\'XSS\'">',
        ];
        for (const lit of acmeHtmlCardLiterals) {
          assert(
            homeState.appTextContent.includes(lit),
            `${cellTag} Check 5 failed on home: acme-html literal missing: ${lit}`,
          );
        }
      }

      // Check 2: Every normalized project route
      for (const p of projects) {
        const routeHash = `#/projects/${encodeURIComponent(p.id)}`;
        await page.goto(`${baseUrl}/${routeHash}`, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(
          (expectedName) => {
            const h1 = document.querySelector('main#main h1');
            return Boolean(h1 && (h1.textContent || '').trim() === expectedName);
          },
          p.name,
        );

        // If this project has a same-origin image, wait for image load/error to settle
        if (p.image && p.image.sameOrigin) {
          await page.waitForLoadState('networkidle');
          await page.waitForFunction(() => {
            const imgs = Array.from(document.querySelectorAll('img'));
            return imgs.every((img) => img.complete);
          });
          await page.waitForTimeout(50);
        }

        const routeState = await assertCommonPageInvariants(page, {
          datasetRel,
          browserName: 'chromium',
          viewport,
          routeLabel: routeHash,
          isStress,
          checkAcmeHtmlDetail: p.id === 'acme-html',
        });

        assert(
          routeState.bodyText.includes(p.name),
          `${cellTag} Check 2 failed on ${routeHash}: project name missing in body`,
        );

        if (p.summary) {
          assert(
            routeState.bodyText.includes(p.summary),
            `${cellTag} Check 2 failed on ${routeHash}: project summary missing in body`,
          );
        }

        // Check 3: data image load vs broken data image removal on project page
        if (p.image && p.image.sameOrigin) {
          const imgCheck = await page.evaluate(() => {
            const imgs = Array.from(document.querySelectorAll('img'));
            const figs = Array.from(document.querySelectorAll('figure'));
            const brokenImgs = imgs.filter(
              (img) => !img.complete || img.naturalWidth === 0,
            );
            const emptyFigs = figs.filter((f) => f.querySelectorAll('img').length === 0);
            return {
              imgsCount: imgs.length,
              brokenCount: brokenImgs.length,
              emptyFigCount: emptyFigs.length,
            };
          });

          if (failedDataImageUrls.has(p.image.url)) {
            assert(
              imgCheck.imgsCount === 0 && imgCheck.emptyFigCount === 0,
              `${cellTag} Check 3 failed on ${routeHash}: broken data image was not removed from DOM`,
            );
          } else {
            assert(
              imgCheck.imgsCount === 1 && imgCheck.brokenCount === 0,
              `${cellTag} Check 3 failed on ${routeHash}: expected valid image to load (imgs=${imgCheck.imgsCount}, broken=${imgCheck.brokenCount})`,
            );
          }
        }
      }

      // Check 3 & 4 summaries
      assert(pageErrors.length === 0, `${cellTag} Check 3 failed: pageerror(s): ${pageErrors.join(' | ')}`);
      assert(consoleErrors.length === 0, `${cellTag} Check 3 failed: console.error(s): ${consoleErrors.join(' | ')}`);
      assert(badHttpResponses.length === 0, `${cellTag} Check 3 failed: HTTP >=400 response(s): ${badHttpResponses.join(' | ')}`);
      assert(externalHosts.length === 0, `${cellTag} Check 4 failed: external request(s): ${externalHosts.join(' | ')}`);

      return {
        dataset: datasetRel,
        viewport: `${viewport.width}x${viewport.height}`,
        projectCount: projects.length,
        homeTransferredBytes,
      };
    } finally {
      await context.close();
    }
  });
}

async function runSmokeBrowser(browserType, browserName) {
  const browser = await browserType.launch();
  const datasetRel = 'frontend-kit/site.stress.json';
  const viewports = [
    { width: 360, height: 800 },
    { width: 1440, height: 900 },
  ];
  const results = [];

  try {
    for (const viewport of viewports) {
      const tag = `[${browserName} smoke | ${datasetRel} | ${viewport.width}x${viewport.height}]`;
      await withDatasetServer(datasetRel, async ({ baseUrl, rawDataset }) => {
        const { projects } = normalizeForCheck(rawDataset, baseUrl);
        const context = await browser.newContext({ viewport });
        const page = await context.newPage();
        const pageErrors = [];
        page.on('pageerror', (err) => pageErrors.push(err.message || String(err)));

        try {
          await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
          await page.waitForFunction(() => {
            const h1 = document.querySelector('main#main h1');
            return Boolean(h1 && document.title !== 'Loading…');
          });

          const homeState = await assertCommonPageInvariants(page, {
            datasetRel,
            browserName,
            viewport,
            routeLabel: '/',
            isStress: true,
          });

          for (const p of projects) {
            assert(
              homeState.bodyText.includes(p.name),
              `${tag} home missing project name "${p.name}"`,
            );
          }

          const target = projects.find((p) => p.id === 'acme-long');
          assert(target, `${tag} acme-long not found`);

          await page.goto(`${baseUrl}/#/projects/acme-long`, { waitUntil: 'domcontentloaded' });
          await page.waitForFunction(
            (expectedName) => {
              const h1 = document.querySelector('main#main h1');
              return Boolean(h1 && (h1.textContent || '').trim() === expectedName);
            },
            target.name,
          );

          const detailState = await assertCommonPageInvariants(page, {
            datasetRel,
            browserName,
            viewport,
            routeLabel: '/#/projects/acme-long',
            isStress: true,
          });

          assert(detailState.bodyText.includes(target.name), `${tag} detail missing name`);
          if (target.summary) {
            assert(detailState.bodyText.includes(target.summary), `${tag} detail missing summary`);
          }

          assert(pageErrors.length === 0, `${tag} pageerror(s): ${pageErrors.join(' | ')}`);
          results.push(`${browserName} ${viewport.width}x${viewport.height}: PASS`);
        } finally {
          await context.close();
        }
      });
    }
  } finally {
    await browser.close();
  }

  return results;
}

async function main() {
  console.log('1) Running npm run build...');
  runSyncCommand('npm', ['run', 'build'], 'npm run build');

  console.log('2) Generating stress40.json...');
  runSyncCommand(process.execPath, [path.join(rootDir, 'scripts', 'make-stress40.mjs')], 'make-stress40');

  console.log('3) Verifying dist/ structure, size, and forbidden-word scan...');
  const distBytes = verifyDistAndScan();
  console.log(`   dist/ verified: ${(distBytes / 1024).toFixed(1)} KB (limit ${(MAX_DIST_BYTES / 1024).toFixed(0)} KB), 0 forbidden matches.`);

  const datasets = [
    'frontend-kit/site.json',
    'frontend-kit/site.stress.json',
    'stress40.json',
  ];
  const viewports = [
    { width: 360, height: 800 },
    { width: 768, height: 1024 },
    { width: 1440, height: 900 },
  ];

  console.log('4) Running full Chromium matrix (3 datasets x 3 viewports)...');
  const chromiumBrowser = await chromium.launch();
  const matrixResults = [];
  try {
    for (const dataset of datasets) {
      for (const viewport of viewports) {
        const res = await runChromiumCell(chromiumBrowser, dataset, viewport);
        matrixResults.push(res);
        console.log(
          `   PASS ${res.dataset} @ ${res.viewport} (${res.projectCount} projects, home ${(res.homeTransferredBytes / 1024).toFixed(1)} KB)`,
        );
      }
    }
  } finally {
    await chromiumBrowser.close();
  }

  console.log('5) Running Firefox & WebKit smoke checks...');
  const ffResults = await runSmokeBrowser(firefox, 'firefox');
  const wkResults = await runSmokeBrowser(webkit, 'webkit');
  for (const r of [...ffResults, ...wkResults]) {
    console.log(`   PASS ${r}`);
  }

  console.log('All gate checks passed.');
}

main().catch((err) => {
  console.error('GATE CHECK FAILED:', err && err.stack ? err.stack : err);
  process.exit(1);
});
