const { getChromePath, startStaticServer } = require("./helpers");
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');

async function main() {
  const browser = await puppeteer.launch({
    executablePath: getChromePath(),
    args: ['--allow-file-access-from-files', '--no-sandbox'],
  });

  const page = await browser.newPage();
  const { server, url } = await startStaticServer();
  const filePath = `${url}/works.html`;

  // 1. Desktop 1440
  await page.setViewport({ width: 1440, height: 1800, deviceScaleFactor: 1 });
  await page.goto(filePath, { waitUntil: 'networkidle0' });
  await page.evaluate(() => document.fonts.ready);

  const desktopSection = await page.$('.works-cases-section');
  await desktopSection.screenshot({ path: path.resolve(__dirname, 'works_cases_desktop.png') });

  const desktopMetrics = await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('.works-cases-grid .case-card'));
    return {
      cardCount: cards.length,
      cards: cards.map(c => {
        const r = c.getBoundingClientRect();
        const title = c.querySelector('h2, h3') ? c.querySelector('h2, h3').innerText.trim() : '';
        const desc = c.querySelector('p') ? c.querySelector('p').innerText.trim() : '';
        const tags = Array.from(c.querySelectorAll('.tag')).map(t => t.innerText.trim());
        const link = c.querySelector('.case-btn') ? c.querySelector('.case-btn').getAttribute('href') : '';
        const bgImg = c.querySelector('.case-bg img');
        return {
          rect: { width: r.width, height: r.height, x: r.x, y: r.y },
          title,
          desc,
          tags,
          link,
          img: bgImg ? {
            src: (bgImg.currentSrc || bgImg.src).split('/').pop(),
            naturalWidth: bgImg.naturalWidth,
            naturalHeight: bgImg.naturalHeight
          } : null
        };
      })
    };
  });

  // 2. Tablet 800
  await page.setViewport({ width: 800, height: 2000, deviceScaleFactor: 1 });
  await page.goto(filePath, { waitUntil: 'networkidle0' });
  await page.evaluate(() => document.fonts.ready);

  const tabletSection = await page.$('.works-cases-section');
  await tabletSection.screenshot({ path: path.resolve(__dirname, 'works_cases_tablet.png') });

  const tabletMetrics = await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('.works-cases-grid .case-card'));
    return {
      cards: cards.map(c => {
        const r = c.getBoundingClientRect();
        const bgImg = c.querySelector('.case-bg img');
        return {
          rect: { width: r.width, height: r.height },
          imgSrc: bgImg ? (bgImg.currentSrc || bgImg.src).split('/').pop() : '',
          naturalWidth: bgImg ? bgImg.naturalWidth : 0,
          naturalHeight: bgImg ? bgImg.naturalHeight : 0
        };
      })
    };
  });

  // 3. Mobile 360
  await page.setViewport({ width: 360, height: 2600, deviceScaleFactor: 1 });
  await page.goto(filePath, { waitUntil: 'networkidle0' });
  await page.evaluate(() => document.fonts.ready);

  const mobileSection = await page.$('.works-cases-section');
  await mobileSection.screenshot({ path: path.resolve(__dirname, 'works_cases_mobile.png') });

  const mobileMetrics = await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('.works-cases-grid .case-card'));
    return {
      cards: cards.map(c => {
        const r = c.getBoundingClientRect();
        const bgImg = c.querySelector('.case-bg img');
        return {
          rect: { width: r.width, height: r.height },
          imgSrc: bgImg ? (bgImg.currentSrc || bgImg.src).split('/').pop() : '',
          naturalWidth: bgImg ? bgImg.naturalWidth : 0,
          naturalHeight: bgImg ? bgImg.naturalHeight : 0
        };
      })
    };
  });

  await browser.close();
  server.close();

  console.log(JSON.stringify({ desktopMetrics, tabletMetrics, mobileMetrics }, null, 2));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
