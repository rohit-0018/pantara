const { chromium } = require('playwright');
const OUT = '/private/tmp/claude-501/-Users-kirillpovarenkin-pantara-live/42097f6a-8bc5-4247-9c08-9510a7bbbcc2/scratchpad/shots';
const B = 'http://localhost:3300';
const routes = [
  ['market', '/market'],
  ['market-d-PR', '/market?d=PR'],
  ['lens-for-you', '/market/for-you'],
  ['lens-open', '/market/open'],
  ['lens-cut', '/market/cut'],
  ['lens-quiet', '/market/quiet'],
  ['lens-soon', '/market/soon'],
  ['lens-barter', '/market/barter'],
  ['lens-returned', '/market/returned'],
  ['lens-rooms', '/market/rooms'],
  ['lens-fields', '/market/fields'],
];
(async () => {
  const browser = await chromium.launch();
  for (const w of [1440, 390]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w === 1440 ? 900 : 844 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errs = [];
    page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0,300)); });
    page.on('pageerror', e => errs.push('PAGEERROR ' + e.message.slice(0,300)));
    for (const [name, url] of routes) {
      await page.goto(B + url, { waitUntil: 'networkidle', timeout: 60000 }).catch(e => errs.push(name + ' NAV ' + e.message.slice(0,120)));
      await page.waitForTimeout(600);
      const dims = await page.evaluate(() => ({
        scrollH: document.documentElement.scrollHeight,
        scrollW: document.documentElement.scrollWidth,
        clientW: document.documentElement.clientWidth,
        overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      }));
      console.log(JSON.stringify({ w, name, ...dims }));
      await page.screenshot({ path: `${OUT}/${name}-${w}.png`, fullPage: false });
      await page.screenshot({ path: `${OUT}/${name}-${w}-full.png`, fullPage: true });
    }
    if (errs.length) console.log(JSON.stringify({ w, errs: [...new Set(errs)] }, null, 1));
    await ctx.close();
  }
  await browser.close();
})();
