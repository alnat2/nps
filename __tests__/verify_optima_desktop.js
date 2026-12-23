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
        await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
        
        const { server, url } = await startStaticServer();
        await page.goto(`${url}/optima.html`, { waitUntil: 'networkidle2' });
        await page.evaluate(() => document.fonts.ready);
        
        const chapters = await page.$$('.case-chapter');
        for (let i = 0; i < chapters.length; i++) {
            await chapters[i].screenshot({ path: path.resolve(__dirname, `optima_desktop_chapter_${i+1}.png`) });
        }

        const footer = await page.$('.contact-section');
        if (footer) {
            await footer.screenshot({ path: path.resolve(__dirname, 'optima_desktop_footer.png') });
        }

        console.log('Chapter screenshots complete!');
        await browser.close();
        server.close();
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
})();
