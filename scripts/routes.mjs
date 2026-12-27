// Run against the exact Pages artifact or an anonymous production session.
import { chromium, firefox, webkit, devices } from 'playwright';
import { writeFileSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const base = new URL(process.argv[2] || 'http://127.0.0.1:4370/matsh/');
const sha = process.argv[3] || process.env.GITHUB_SHA;
const rows = JSON.parse(readFileSync('dist/search-index.json', 'utf8'));
const experiments = rows.filter(r => r.kind === 'experiment');
const chapters = rows.filter(r => r.kind === 'chapter');
assert(experiments.length >= 37 && chapters.length === 78);
const report = { base, sha, pages: [], interactions: [], errors: [] };
const langs = ['zh-CN','en','bilingual'];
const engines = [['chromium', chromium], ['firefox',firefox], ['webkit',webkit], ['mobile',chromium]];
if(process.env.VC_CHROME==='1') engines.push(['chrome',chromium]);
const output = process.env.VC_REPORT || 'routes.json';
async function verify(name, engine) {
  const browser = await engine.launch(name==='chrome'?{channel:'chrome'}:{});
  try {
    const page = await browser.newPage(name === 'mobile' ? devices['Pixel 7'] : {});
    const rev = await (await page.request.get(new URL('revision.json',base).href)).json();
    if (sha) assert.equal(rev.sha,sha,'Unexpected deployment');
    report.revision = rev;
    // Firefox may omit Playwright's networkidle event after an initial 301.
    // Track every request through completion, including the redirect itself.
    const pending = new Set();
    let changed = performance.now();
    page.on('request', request => {pending.add(request);changed=performance.now();});
    function settled(request) {
      pending.delete(request);
      changed=performance.now();
    }
    page.on('requestfinished',settled);
    page.on('requestfailed',settled);
    async function waitForQuietNetwork() {
      const start=performance.now();
      await page.waitForLoadState('load');
      await page.evaluate(()=>document.fonts.ready.then(()=>true));
      const loaded=performance.now();
      while (pending.size || performance.now()-Math.max(changed,loaded)<500) {
        if (performance.now()-start>30000) {
          throw new Error('Network remained active: '+[...pending].map(req=>req.url()).join(', '));
        }
        await new Promise(resolve=>setTimeout(resolve,40));
      }
      assert.equal(await page.evaluate(()=>document.readyState),'complete');
      assert.equal(pending.size,0);
      assert.deepEqual(failures,[]);
    }
    const failures = report.errors;
    page.on('response', r => {
      if ((r.status() >= 400 && !r.url().includes('/vc-missing-page/')) || !r.url().startsWith(base.href.slice(0,-1))) failures.push([r.status(),r.url()]);
    });
    page.on('requestfailed', r => failures.push([r.url(),r.failure()]));
    page.on('pageerror', e => failures.push(String(e)));
    const visit = async (path,lang,kind,id) => {
      const url = new URL(path,base);
      const start = performance.now();
      const response = await page.goto(url.href);
      if(name==='firefox' || name==='chrome') await waitForQuietNetwork();
      const real = new URL(page.url());
      assert.equal(real.origin,base.origin);
      assert.equal(real.pathname.replace(/\/$/,''),url.pathname.replace(/\/$/, ''));
      assert.equal(real.search + real.hash, url.search + url.hash);
      assert.equal(response.status(), kind==='missing' ? 404 : 200, real.href);
      if (lang) assert.equal(await page.locator('html').getAttribute('data-lang'),lang);
      const title = await page.locator('main h1').innerText({timeout:4000});
      assert(title.trim() && (kind==='missing' ? title==='404' : !title.includes('404')));
      if (kind==='home' || kind==='experiment') {
        const root = page.locator(id ? '[data-exp="'+id+'"]' : '[data-exp]').first();
        await page.waitForFunction(el=>el.querySelector('svg,canvas') || el.textContent.includes('WebGL unavailable'), await root.elementHandle({timeout:5000}), {timeout:12000});
        if (id) assert(await page.locator('.vc-prose').count());
      }
      if (kind === 'chapters') {
        const ids = await page.locator('.vc-chlist li[id]').evaluateAll(els => els.map(e=>e.id));
        assert.deepEqual(ids,chapters.map(c=>c.href.split('#')[1]));
        for (const c of chapters) {
          const hash = c.href.split('#')[1];
          assert(await page.evaluate(h => { location.replace('#'+h); return document.querySelector(':target')?.id===h; },hash), hash);
        }
      }
      if (kind==='index') assert.equal(await page.locator('[data-fav-id]').count(), experiments.length);
      await page.evaluate(()=>document.fonts.ready.then(()=>true));
      assert(await page.evaluate(()=>[...document.links].every(a=>a.origin!==location.origin || a.pathname.startsWith('/matsh/'))));
      report.pages.push({name,path,final:real.href,status:response.status(),title,ms:Math.round(performance.now()-start)});
      assert.deepEqual(failures,[]);
    };
    for (const path of [base.pathname.slice(0,-1)+'?ref=anonymous#main','?ref=direct#main']) await visit(path,langs[0],'home');
    for (const lang of langs) {
      await visit(lang+'/',lang,'home');
      await visit(lang+'/lab/?expression=abs(x)&at=0',lang,'lab');
      await page.locator('#graph path').first().waitFor();
      assert.match(await page.locator('#live').innerText(),/不可导|Not differentiable/);
      await page.locator('#nearby > summary').click();
      await page.locator('#rows tr').first().waitFor();
      assert.equal(await page.locator('#rows tr').count(),5);
      assert.equal(await page.locator('#rows tr').nth(2).locator('td').last().innerText(),'—');
      await page.locator('#engineering > summary').click();
      await page.locator('#model').selectOption('pipe');
      await page.waitForFunction(()=>document.querySelector('#rows [aria-current]')?.textContent==='2');
      assert.match(await page.locator('#application').innerText(),/0\.25 m\/s/);
      assert.equal(new URL(page.url()).searchParams.get('expression'),'1/x^2');
      report.interactions.push({name,lang,table:await page.locator('#rows').getAttribute('data-engine'),pipe:await page.locator('#application').innerText()});
      await visit(lang+'/library/',lang,'library');
      assert.equal(await page.locator('[data-study]').count(),6);
      await visit(lang+'/practice/',lang,'practice');
      assert.equal(await page.locator('#original .numbers a').count(),650);
      await visit(lang+'/learn/',lang,'learn');
      await page.locator('[data-lesson]:visible .question').waitFor();
      assert.equal(await page.locator('[data-lesson]:visible').count(),1);
      await visit(lang+'/chapters/',lang,'chapters');
      await visit(lang+'/read/limits-limits/#math-1',lang,'reader');
      await page.locator('#math-1 math').waitFor();
      const reader=await page.evaluate(()=>({
        width:innerWidth,overflow:document.documentElement.scrollWidth-innerWidth,
        formulas:document.querySelectorAll('article math').length,
        code:document.querySelectorAll('article pre.julia').length,
        first:document.querySelector('article pre.output')?.textContent
      }));
      assert(reader.formulas>400 && reader.code>80 && reader.overflow<=1);
      assert.equal(reader.first,'2.7181459268249255');
      report.interactions.push({name,lang,reader});
      await visit(lang+'/experiments/',lang,'index');
      for (const row of name==='chromium' ? experiments : experiments.slice(0,1)) {
        await visit(lang+'/'+row.href+'/',lang,'experiment',row.href.split('/')[1]);
      }
    }
    await visit('zh-CN/experiments/riemann-sums/?ref=read&ref=book&p=%7B%22n%22%3A21%7D#main','zh-CN','experiment','riemann-sums');
    const slider=page.locator('.vc-plot__sliders input').first();
    assert.equal(await slider.inputValue(),'21');
    await slider.press('ArrowRight');
    const initial=page.url();
    await page.locator('.vc-lang a').nth(1).click();
    await page.waitForURL(/\/en\/experiments\/riemann-sums/);
    await waitForQuietNetwork();
    const translated=new URL(page.url());
    assert.equal(translated.hash,'#main');
    assert.deepEqual(translated.searchParams.getAll('ref'),['read','book']);
    assert.equal(JSON.parse(translated.searchParams.get('p')).n,22);
    await page.goBack();
    await waitForQuietNetwork();
    assert.equal(page.url(),initial);
    await page.goForward();
    await waitForQuietNetwork();
    assert.equal(page.url(),translated.href);
    await page.reload();
    await waitForQuietNetwork();
    assert.equal(await slider.inputValue(),'22');
    report.interactions.push({name,initial,translated:translated.href,historyAndReload:true});
    await visit('vc-missing-page/',null,'missing');
    const nojs = await browser.newPage({javaScriptEnabled:false});
    await nojs.goto(base.href);
    assert.equal(await nojs.locator('main h1').innerText(), '可视化微积分');
    await nojs.goto(new URL('en/experiments/secant-to-tangent/',base).href);
    assert(await nojs.locator('.katex').first().isVisible());
    await nojs.goto(new URL('bilingual/chapters/',base).href);
    assert.equal(await nojs.locator('li[id]').count(),78);
    report.interactions.push({name,noScript:['home','secant-to-tangent','chapters']});
    assert.deepEqual(failures,[]);
    console.log(name,report.pages.length,'cumulative documents,',chapters.length*langs.length,'chapter anchors');
  } finally {await browser.close();}
}
try {
  const subset = process.argv[4];
  if (subset) assert(engines.some(([n])=>n===subset), 'Unknown browser');
  for (const [name,engine] of engines) if (!subset || name===subset) await verify(name,engine);
} catch (e) {
  report.errors.push(String(e));
  throw e;
} finally { writeFileSync(output,JSON.stringify(report,null,2)); }
