const { chromium } = require('playwright');
const B = 'http://localhost:3300';
(async () => {
  const browser = await chromium.launch();
  const out = {};
  // 1440
  let ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  let page = await ctx.newPage();
  await page.goto(B + '/market', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  out.m1440 = await page.evaluate(() => {
    const q = s => document.querySelector(s);
    const r = e => e ? (({x,y,width,height}) => ({x:Math.round(x),y:Math.round(y),w:Math.round(width),h:Math.round(height)}))(e.getBoundingClientRect()) : null;
    const firstCard = document.querySelector('.bw-cell');
    const doorway = document.querySelector('[class*="door"], section, div');
    return {
      firstJobTop: firstCard ? Math.round(firstCard.getBoundingClientRect().top + window.scrollY) : null,
      tape: r(document.querySelector('.fb')?.parentElement?.previousElementSibling),
      fb: r(document.querySelector('.fb')),
      bwCells: document.querySelectorAll('.bw-cell').length,
      leads: document.querySelectorAll('.bw-lead').length,
      briefs: document.querySelectorAll('.bw-brief').length,
      takes: document.querySelectorAll('.bw-take').length,
      links: document.querySelectorAll('a[href]').length,
      // radius audit
      radii: [...new Set([...document.querySelectorAll('*')].map(e => getComputedStyle(e).borderRadius).filter(v => v && v !== '0px'))].sort(),
      shadows: [...document.querySelectorAll('*')].filter(e => { const s = getComputedStyle(e).boxShadow; return s && s !== 'none'; }).map(e => e.className + '|' + getComputedStyle(e).boxShadow).slice(0,10),
    };
  });
  // sticky check: scroll and see whether filter bar stays
  await page.evaluate(() => window.scrollTo(0, 3000));
  await page.waitForTimeout(400);
  out.stickyAfterScroll = await page.evaluate(() => {
    const fb = document.querySelector('.fb');
    const cr = document.querySelector('[data-credits], .credits');
    return { fbTop: fb ? Math.round(fb.getBoundingClientRect().top) : null, fbVisible: fb ? fb.getBoundingClientRect().top >= 0 && fb.getBoundingClientRect().top < 200 : null };
  });
  await page.screenshot({ path: '/private/tmp/claude-501/-Users-kirillpovarenkin-pantara-live/42097f6a-8bc5-4247-9c08-9510a7bbbcc2/scratchpad/shots/market-scrolled-1440.png' });
  // open a popover
  await page.evaluate(() => window.scrollTo(0,0));
  await page.waitForTimeout(300);
  const btns = await page.$$('.fb button');
  out.fbButtons = btns.length;
  if (btns.length) { await btns[0].click(); await page.waitForTimeout(300);
    await page.screenshot({ path: '/private/tmp/claude-501/-Users-kirillpovarenkin-pantara-live/42097f6a-8bc5-4247-9c08-9510a7bbbcc2/scratchpad/shots/market-popover-1440.png' }); }
  // hover a card
  await page.keyboard.press('Escape');
  await page.evaluate(() => window.scrollTo(0, 3200));
  await page.waitForTimeout(300);
  const cell = await page.$('.bw-cell');
  await ctx.close();

  // 390
  ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  page = await ctx.newPage();
  await page.goto(B + '/market', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  out.m390 = await page.evaluate(() => {
    const firstCard = document.querySelector('.bw-cell');
    const fb = document.querySelector('.fb');
    return {
      firstJobTop: firstCard ? Math.round(firstCard.getBoundingClientRect().top + window.scrollY) : null,
      fbTop: fb ? Math.round(fb.getBoundingClientRect().top + window.scrollY) : null,
      fbH: fb ? Math.round(fb.getBoundingClientRect().height) : null,
      docH: document.documentElement.scrollHeight,
      bwCols: getComputedStyle(document.querySelector('.bw')).gridTemplateColumns,
      autoRows: getComputedStyle(document.querySelector('.bw')).gridAutoRows,
      overflowEls: [...document.querySelectorAll('*')].filter(e => e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0).map(e => (e.className||e.tagName) + ' ' + e.scrollWidth + '>' + e.clientWidth).slice(0,14),
    };
  });
  await page.goto(B + '/market/returned', { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  out.returned390 = await page.evaluate(() => ({
    overflowEls: [...document.querySelectorAll('*')].filter(e => e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0).map(e => (e.className||e.tagName) + ' ' + e.scrollWidth + '>' + e.clientWidth).slice(0,10),
    docW: document.documentElement.scrollWidth,
  }));
  await page.screenshot({ path: '/private/tmp/claude-501/-Users-kirillpovarenkin-pantara-live/42097f6a-8bc5-4247-9c08-9510a7bbbcc2/scratchpad/shots/returned-390.png' });
  await page.goto(B + '/market/soon', { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  await page.screenshot({ path: '/private/tmp/claude-501/-Users-kirillpovarenkin-pantara-live/42097f6a-8bc5-4247-9c08-9510a7bbbcc2/scratchpad/shots/soon-390.png' });
  await ctx.close();
  await browser.close();
  console.log(JSON.stringify(out, null, 1));
})();
