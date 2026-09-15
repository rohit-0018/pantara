async (page0) => {
  const page = await page0.context().newPage();
  await page.setViewportSize({width:1440,height:900});
  const out = {};
  const snap = () => page.evaluate(()=>({h:document.body.innerHTML.length,t:document.body.innerText,u:location.pathname+location.search}));
  const probe = async (label, opts) => {
    const b = await snap();
    await page.getByRole('button',{name:label, exact:true}).first().click({timeout:3000}).catch(e=>{out['ERR_'+label]=String(e.message).slice(0,45);});
    await page.waitForTimeout(700);
    const a = await snap();
    return {textSame: a.t===b.t, dH: a.h-b.h, dT: a.t.length-b.t.length, navd: a.u!==b.u ? a.u : false};
  };
  try {
    // 1. assurance composer
    await page.goto('http://localhost:3300/society/assurance',{waitUntil:'load'}); await page.waitForTimeout(800);
    out.assuranceInput = await page.evaluate(()=>[...document.querySelectorAll('textarea,input,[contenteditable]')].map(e=>e.tagName+'|type='+(e.type||'')+'|ph='+(e.placeholder||'')+'|vis='+(e.getBoundingClientRect().width>0)).join(' ;; '));
    const inp = page.locator('input,textarea').first();
    if (await inp.count()) await inp.fill('AUDITMSG1').catch(()=>{});
    out.assurance_Send = await probe('Send');
    out.assurance_CutAJob = await probe('Cut a job');

    // 2. record/ines tick group
    await page.goto('http://localhost:3300/record/ines',{waitUntil:'load'}); await page.waitForTimeout(800);
    out.tickGroupContext = await page.evaluate(()=>{
      const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim()==='None');
      if(!b) return 'none-not-found';
      let p=b; for(let i=0;i<4;i++) p=p.parentElement;
      return {siblings:[...b.parentElement.querySelectorAll('button')].map(x=>x.innerText.trim()).join('|'), ctx:p.innerText.replace(/\s+/g,' ').slice(0,260), checked: document.querySelectorAll('[aria-checked=true],[aria-pressed=true]').length};
    });
    out.ines_All = await probe('All');
    await page.goto('http://localhost:3300/record/ines',{waitUntil:'load'}); await page.waitForTimeout(700);
    out.ines_None = await probe('None');
    await page.goto('http://localhost:3300/record/ines',{waitUntil:'load'}); await page.waitForTimeout(700);
    out.ines_Issue = await probe('Issue');

    // 3. wire misc
    await page.goto('http://localhost:3300/wire',{waitUntil:'load'}); await page.waitForTimeout(900);
    out.wireItems = await page.evaluate(()=>{
      const bs=[...document.querySelectorAll('button')].filter(b=>/^Item \d$/.test(b.innerText.trim())||b.innerText.trim()==='Ostium Core');
      return bs.map(b=>{const r=b.getBoundingClientRect(); return b.innerText.trim()+' @'+Math.round(r.x)+','+Math.round(r.y)+' '+Math.round(r.width)+'x'+Math.round(r.height)+' al='+(b.getAttribute('aria-label')||'')+' parent='+b.parentElement.innerText.replace(/\s+/g,' ').slice(0,80);});
    });
    out.wire_Item1 = await probe('Item 1');
    await page.goto('http://localhost:3300/wire',{waitUntil:'load'}); await page.waitForTimeout(800);
    out.wire_OstiumCore = await probe('Ostium Core');
    out.wirePostLabel = await page.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>/Say something/.test(x.innerText)); return b?b.innerText.replace(/\s+/g,' '):null;});

    // 4. workroom
    await page.goto('http://localhost:3300/workroom',{waitUntil:'load'}); await page.waitForTimeout(800);
    out.wr_Confirm = await probe('Confirm and ask them');
    await page.goto('http://localhost:3300/workroom',{waitUntil:'load'}); await page.waitForTimeout(700);
    out.wr_Edit = await probe('Edit');
    await page.goto('http://localhost:3300/workroom',{waitUntil:'load'}); await page.waitForTimeout(700);
    out.wr_Google = await probe('Google');
    await page.goto('http://localhost:3300/workroom',{waitUntil:'load'}); await page.waitForTimeout(700);
    out.wr_requested = await probe('requested');
    out.wr_waitingSection = await page.evaluate(()=>{
      const m=document.body.innerText.match(/Waiting on an answer[\s\S]{0,300}/); return m?m[0].replace(/\n/g,' | '):null;
    });
    out.wr_recording = await page.evaluate(()=>{const m=document.body.innerText.match(/Recording, and who agreed to it[\s\S]{0,160}/); return m?m[0].replace(/\n/g,' | '):null;});
    out.wr_comingUp = await page.evaluate(()=>{const t=document.body.innerText; return {header:(t.match(/(\d+)\s*\ncoming up/)||[])[1], tab:(t.match(/Coming up\n(\d+)/)||[])[1], diaryRows: document.body.innerText.split('Deadline ·').length-1};});
    return out;
  } finally { await page.close().catch(()=>{}); }
}
