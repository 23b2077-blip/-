const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:4299/');
  await page.waitForFunction(()=>typeof canChoose==='boolean');
  await page.tap('#title-tap');await page.tap('#begin');
  await page.waitForFunction(()=>started);
  const visible=()=>page.evaluate(()=>({level:featureLevel(),tabs:[...document.querySelectorAll('.tabs button:not([hidden])')].map(x=>x.dataset.tab),panels:[...document.querySelectorAll('.panel:not([hidden])')].map(x=>x.id),early:document.body.classList.contains('early-game'),money:$('money').textContent}));
  const first=await visible();
  assert.equal(first.level,0);assert.deepEqual(first.tabs,['shop']);assert.deepEqual(first.panels,['shop']);assert.equal(first.early,true);
  assert.equal(await page.locator('#cook').innerText().then(x=>x.includes('つくる')),true);
  for(const level of [1,2,3,4,6,7]){
    await page.evaluate(n=>{state.journey.claimed=n;state.journey.done=Array.from({length:n?1:0},()=>allGoals[0][0]);dirty=true;renderUI()},level);
    const v=await visible();
    const expect=level<1?['shop']:level===1?['shop','staff','equipment']:level===2?['shop','staff','equipment','menu']:level===3?['shop','staff','equipment','menu','city']:level===4?['shop','staff','equipment','menu','city']:level===6?['shop','staff','equipment','menu','city','records']:['shop','staff','equipment','menu','city','records'];
    assert.deepEqual(v.tabs,expect,`level ${level}`);
  }
  await page.evaluate(()=>{state.journey.claimed=2;dirty=true;renderUI()});
  await page.tap('[data-tab=equipment]');await page.waitForSelector('#equipment:not([hidden])');
  assert.equal(await page.evaluate(()=>getComputedStyle($('equipment')).position),'fixed');
  await page.tap('[data-tab=equipment]');await page.waitForSelector('#shop:not([hidden])');
  assert.deepEqual(await page.evaluate(()=>['staff','equipment','menu','city','records'].map(id=>[id,document.querySelector(`[data-tab="${id}"]`).hidden])),[['staff',false],['equipment',false],['menu',false],['city',true],['records',true]]);
  assert.deepEqual(errors,[]);console.log('feature gates and sheet passed');
  await browser.close();
})().catch(e=>{console.error(e);process.exitCode=1});
