const { getChromePath, startStaticServer } = require("./helpers");
const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({
    headless: 'new',
    executablePath: getChromePath(),
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  const { server, url } = await startStaticServer();
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 1332, deviceScaleFactor: 1 });
  await page.goto(`${url}/?v=cases-desktop`, {
    waitUntil: 'networkidle2',
  });

  const metrics = await page.evaluate(() => {
    const rectFor = (selector) => {
      const node = document.querySelector(selector);
      if (!node) return null;
      const rect = node.getBoundingClientRect();
      return {
        x: Math.round(rect.x),
        y: Math.round(rect.y),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      };
    };

    return {
      body: {
        width: document.documentElement.scrollWidth,
        height: document.documentElement.scrollHeight,
      },
      caseSection: rectFor('.case-section'),
      sectionHeader: rectFor('.case-section .section-header'),
      sectionTitle: rectFor('.case-section .section-title'),
      sectionLink: rectFor('.case-section .section-link'),
      casesGrid: rectFor('.cases-grid'),
      firstCard: rectFor('.cases-grid .case-card:nth-child(1)'),
      secondCard: rectFor('.cases-grid .case-card:nth-child(2)'),
      firstTags: rectFor('.cases-grid .case-card:nth-child(1) .tags'),
      secondTags: rectFor('.cases-grid .case-card:nth-child(2) .tags'),
      firstButton: rectFor('.cases-grid .case-card:nth-child(1) .case-btn'),
      secondButton: rectFor('.cases-grid .case-card:nth-child(2) .case-btn'),
    };
  });

  await page.screenshot({
    path: '__tests__/cases_desktop_fullpage.png',
    fullPage: true,
  });

  await require('fs/promises').writeFile(
    '__tests__/cases_desktop_metrics.json',
    JSON.stringify(metrics, null, 2)
  );

  await browser.close();
  server.close();
})();
