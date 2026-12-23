const { getChromePath, startStaticServer } = require("./helpers");
const puppeteer = require('puppeteer');
const path = require('path');

(async () => {
    try {
        const browser = await puppeteer.launch({
            executablePath: getChromePath(),
            headless: true,
            args: ['--allow-file-access-from-files', '--no-sandbox', '--disable-setuid-sandbox']
        });
        const page = await browser.newPage();
        await page.setViewport({ width: 800, height: 1200, deviceScaleFactor: 1 });
        
        const { server, url } = await startStaticServer();
        await page.goto(`${url}/optima.html`, { waitUntil: 'networkidle2' });
        await page.evaluate(() => document.fonts.ready);
        
        const hero = await page.$('.scase-hero-section');
        if (hero) {
            await hero.screenshot({ path: path.resolve(__dirname, 'optima_tablet_hero.png') });
        }

        const highlighters = await page.$('.optima-highlighters');
        if (highlighters) {
            await highlighters.screenshot({ path: path.resolve(__dirname, 'optima_tablet_highlighters.png') });
        }

        const kpi = await page.$('.kpi-section');
        if (kpi) {
            await kpi.screenshot({ path: path.resolve(__dirname, 'optima_tablet_kpi.png') });
        }

        const chapters = await page.$$('.case-chapter');
        for (let i = 0; i < chapters.length; i++) {
            await chapters[i].screenshot({ path: path.resolve(__dirname, `optima_tablet_chapter_${i+1}.png`) });
        }

        const footer = await page.$('.contact-section');
        if (footer) {
            await footer.screenshot({ path: path.resolve(__dirname, 'optima_tablet_footer.png') });
        }

        console.log('Tablet screenshots complete!');
        await browser.close();
        server.close();
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
})();
