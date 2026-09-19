import { chromium } from "playwright";
const b = await chromium.launch();
const p = await b.newPage({viewport:{width:1440,height:900}});
await p.goto("http://localhost:3300"+(process.argv[2]||"/make"),{waitUntil:"networkidle"}); await p.waitForTimeout(1800);
console.log(await p.evaluate(()=>{
  const out={}; let n=0;
  for (const el of document.querySelectorAll("body *")) {
    if (!el.checkVisibility?.()) continue;
    const r=el.getBoundingClientRect(); if(r.width<8||r.height<8) continue;
    const cs=getComputedStyle(el);
    const small=r.width<=340&&r.height<=220;
    const hasBorder=["Top","Right","Bottom","Left"].some(s=>parseFloat(cs["border"+s+"Width"])>0&&cs["border"+s+"Style"]!=="none");
    const pcs=el.parentElement?getComputedStyle(el.parentElement):null;
    const hasGround=cs.backgroundColor!=="rgba(0, 0, 0, 0)"&&cs.backgroundColor!==pcs?.backgroundColor;
    const hasText=/\S/.test(el.textContent||"");
    const short=Math.min(r.width,r.height);
    if(small&&(hasBorder||hasGround)&&hasText&&short>=24){ n++;
      const k=(typeof el.className==="string"&&el.className?el.className.split(" ")[0]:el.tagName)+(hasBorder?"|b":"")+(hasGround?"|g":"");
      out[k]=(out[k]||0)+1; }
  }
  return {n, top:Object.entries(out).sort((a,z)=>z[1]-a[1]).slice(0,10)};
}));
await b.close();
