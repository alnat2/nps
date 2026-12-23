const puppeteer = require('puppeteer');
const { getLaunchOptions, startStaticServer } = require('./helpers');

const PAGES = ['index.html', 'works.html', 'cpro.html', 'optima.html', 'flores.html'];
const VIEWPORTS = [
  { name: '1440', width: 1440, height: 900 },
  { name: '1280', width: 1280, height: 800 },
  { name: '768', width: 768, height: 1024 },
  { name: '375', width: 375, height: 812 },
];

(async () => {
  const { server, url } = await startStaticServer();
  const browser = await puppeteer.launch(getLaunchOptions());
  let failed = 0;

  try {
    for (const file of PAGES) {
      for (const vp of VIEWPORTS) {
        const page = await browser.newPage();
        const errors = [];
        page.on('console', (msg) => {
          if (msg.type() === 'error') errors.push(msg.text());
        });
        page.on('pageerror', (err) => errors.push(String(err)));
        page.on('requestfailed', (req) => errors.push(`Request failed: ${req.url()}`));
        page.on('response', (res) => {
          if (res.status() >= 400) errors.push(`HTTP ${res.status()}: ${res.url()}`);
        });

        await page.setViewport({ width: vp.width, height: vp.height });
        await page.goto(`${url}/${file}`, { waitUntil: 'networkidle2' });
        const metrics = await page.evaluate(async () => {
          await document.fonts.ready;
          return {
            innerWidth: window.innerWidth,
            docScrollWidth: document.documentElement.scrollWidth,
            bodyScrollWidth: document.body.scrollWidth,
          };
        });

        const ok =
          errors.length === 0 &&
          metrics.docScrollWidth === metrics.innerWidth &&
          metrics.bodyScrollWidth === metrics.innerWidth;

        if (!ok) failed++;
        console.log(
          `${ok ? 'PASS' : 'FAIL'} ${file} @${vp.name} (doc=${metrics.docScrollWidth}, body=${metrics.bodyScrollWidth}, errs=${errors.length})`
        );
        if (errors.length > 0) console.error('  Errors:', errors);
        await page.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }

  if (failed > 0) process.exit(1);
})();
