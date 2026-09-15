async (page0) => {
  const page = await page0.context().newPage();
  await page.setViewportSize({width:1440,height:900});
  const ALL = [];
  try {
  for (const ROUTE of __ROUTES__) {
  const errs = [];
  const onC = m => { if (m.type()==='error') errs.push('CONSOLE:'+m.text().slice(0,180)); };
  const onE = e => errs.push('PAGEERR:'+String(e).slice(0,180));
  page.on('console', onC); page.on('pageerror', onE);

  const goto = async () => {
    const resp = await page.goto(ROUTE, {waitUntil:'load', timeout:30000});
    await page.waitForTimeout(700);
    await page.evaluate(() => {
      document.querySelectorAll('[data-probe]').forEach(e=>e.removeAttribute('data-probe'));
      [...document.querySelectorAll('button,[role="button"],summary,input[type=checkbox],select')].forEach((el,i)=>el.setAttribute('data-probe', String(i)));
    });
    return resp ? resp.status() : 0;
  };
  const sig = async () => { for (let a=0;a<3;a++){ try { return await page.evaluate(() => {
    const h = document.body.innerHTML; let x=0;
    for (let k=0;k<h.length;k++) x = (x*31 + h.charCodeAt(k))|0;
    return {u: location.pathname+location.search, len:h.length, hash:x,
      tl: document.body.innerText.length,
      dlg: document.querySelectorAll('[role=dialog],dialog[open],[aria-modal=true]').length,
      exp: [...document.querySelectorAll('[aria-expanded]')].map(e=>e.getAttribute('aria-expanded')).join(''),
      sel: [...document.querySelectorAll('[aria-selected],[aria-pressed],[aria-checked]')].map(e=>e.getAttribute('aria-selected')||e.getAttribute('aria-pressed')||e.getAttribute('aria-checked')).join('')};
  }); } catch(e) { await page.waitForTimeout(600); } } return {u:'ERR',len:-1,hash:-1,tl:-1,dlg:-1,exp:'',sel:''}; };

  const status = await goto();

  let ctrls = [];
  for (let a=0;a<3;a++){ try { ctrls = await page.evaluate(() => {
    return [...document.querySelectorAll('[data-probe]')].map(el => {
      const r = el.getBoundingClientRect();
      return {i:+el.getAttribute('data-probe'), tag:el.tagName,
        txt:(el.innerText||el.value||'').replace(/\s+/g,' ').trim().slice(0,46),
        al:el.getAttribute('aria-label')||'', dis:!!el.disabled,
        rail: (r.left < 95) || !!el.closest('[class*="rail"]'),
        vis: r.width>0 && r.height>0};
    });
  }); break; } catch(e) { await page.waitForTimeout(800); await goto(); } }

  // pick targets: visible, not in rail, max 2 per distinct label
  const seen = {}; const targets = [];
  for (const c of ctrls) {
    if (!c.vis || c.rail) continue;
    const key = (c.txt||c.al||'(blank)');
    seen[key] = (seen[key]||0)+1;
    if (seen[key] <= 1) targets.push({...c, key, total:0});
  }
  const counts = {}; for (const c of ctrls) { if(!c.vis||c.rail) continue; const k=(c.txt||c.al||'(blank)'); counts[k]=(counts[k]||0)+1; }
  targets.forEach(t => t.total = counts[t.key]);

  const results = [];
  for (const t of targets) {
    let before, after, err = '';
    try { before = await sig(); } catch(e) { await goto(); before = await sig(); }
    try {
      await page.locator('[data-probe="'+t.i+'"]').first().click({timeout:2500});
    } catch(e) {
      err = 'RETRIED';
      await goto();
      before = await sig();
      try { await page.locator('[data-probe="'+t.i+'"]').first().click({timeout:4000}); err=''; }
      catch(e2) { err = 'CLICKFAIL:'+String(e2.message||e2).slice(0,50); }
    }
    await page.waitForTimeout(450);
    try { after = await sig(); } catch(e) { err += ' SIGFAIL'; after = {u:'?',len:-1,hash:-1,tl:-1,dlg:-1,exp:'',sel:''}; }
    const changed = before.u!==after.u || before.hash!==after.hash || before.dlg!==after.dlg || before.exp!==after.exp || before.sel!==after.sel;
    let what = 'NO EFFECT';
    if (changed) {
      const bits = [];
      if (before.u!==after.u) bits.push('nav->'+after.u);
      if (before.dlg!==after.dlg) bits.push('dialog '+before.dlg+'->'+after.dlg);
      if (before.exp!==after.exp) bits.push('aria-expanded changed');
      if (before.sel!==after.sel) bits.push('aria-pressed/selected changed');
      if (before.hash!==after.hash) bits.push('dom dHTML='+(after.len-before.len)+' dText='+(after.tl-before.tl));
      what = bits.join('; ');
      if (bits.length===1 && before.u===after.u && Math.abs(after.len-before.len)<=14 && after.tl===before.tl) what = 'NO VISIBLE EFFECT (dHTML='+(after.len-before.len)+')';
    }
    results.push({label:t.key, tag:t.tag, n:t.total, effect:what, err});
    if (changed) await goto();
  }

  // overflow / overlap scan
  const layout = await page.evaluate(() => {
    const out = [];
    const bodyW = document.documentElement.clientWidth;
    document.querySelectorAll('body *').forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.width===0||r.height===0) return;
      if (r.right > bodyW + 2 || r.left < -2) {
        const cs = getComputedStyle(el);
        if (cs.position==='fixed'||cs.position==='absolute') return;
        out.push('OFFSCREEN '+el.tagName+'.'+String(el.className).slice(0,28)+' L'+Math.round(r.left)+' R'+Math.round(r.right)+' :: '+(el.innerText||'').replace(/\s+/g,' ').trim().slice(0,45));
      }
      if (el.scrollWidth > el.clientWidth + 3 && el.children.length===0) {
        const cs = getComputedStyle(el);
        if (cs.overflowX==='auto'||cs.overflowX==='scroll') return;
        if (cs.textOverflow==='ellipsis') return;
        out.push('CLIPPED '+el.tagName+'.'+String(el.className).slice(0,28)+' sw'+el.scrollWidth+'>cw'+el.clientWidth+' :: '+(el.innerText||'').replace(/\s+/g,' ').trim().slice(0,45));
      }
    });
    return [...new Set(out)].slice(0,25);
  });

  const claims = await page.evaluate(() => {
    const t = document.body.innerText;
    const hits = [];
    [/not built/gi,/coming soon/gi,/todo/gi,/placeholder/gi,/lorem/gi,/undefined/g,/\bNaN\b/g,/\[object Object\]/g,/TBD/g,/not yet/gi,/no data/gi].forEach(re=>{
      const m = t.match(re); if (m) hits.push(m[0]+' x'+m.length);
    });
    // headings with no following content
    const empty = [];
    document.querySelectorAll('h1,h2,h3,h4').forEach(h=>{
      const sec = h.parentElement;
      if (sec && sec.innerText.replace(/\s+/g,' ').trim() === h.innerText.replace(/\s+/g,' ').trim()) {
        const nx = h.nextElementSibling;
        if (!nx || !(nx.innerText||'').trim()) empty.push(h.innerText.trim().slice(0,50));
      }
    });
    return {hits, empty: [...new Set(empty)].slice(0,10), hscroll: document.documentElement.scrollWidth > document.documentElement.clientWidth};
  });

  const pageText = await page.evaluate(()=>document.body.innerText.replace(/\n{2,}/g,'\n').slice(0,4200));
  page.off('console', onC); page.off('pageerror', onE);
  ALL.push({pageText, ROUTE, status, nControls: ctrls.length, results: results.filter(r=>/NO EFFECT|NO VISIBLE|CLICKFAIL/.test(r.effect+r.err)), allResults: results.length, layout, claims, errs:[...new Set(errs)].slice(0,5)});
  }
  return ALL;
  } finally { await page.close().catch(()=>{}); }
}
