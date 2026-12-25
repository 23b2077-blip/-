// Run in a disposable browser profile. The game itself has no Playwright dependency.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const page = await browser.newPage({ viewport:{ width:390, height:844 }, hasTouch:true, isMobile:true });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    // Drive the normal 250 ms simulation in 500 ms input intervals without waiting an hour.
    await page.addInitScript(() => {
      window.realFrame = requestAnimationFrame.bind(window);
      window.requestAnimationFrame = fn => { window.nextFrame = fn; return 1; };
    });
    const ready = async () => {
      await page.waitForFunction(()=>typeof canChoose==='boolean' && (hasSave||canChoose),null,{polling:50});
      await page.evaluate(()=>{ $('title-tap').click(); $('begin').click(); });
      await page.waitForFunction(()=>started,null,{polling:50});
      await page.waitForFunction(
        () => typeof activeGoal === 'function' && typeof nextFrame === 'function',
        null, { polling:50, timeout:5000 }
      );
    };
    // Serve a closed set of game assets in memory under a Pages-style subpath.
    await page.route('**/*', route => {
      const file = path.basename(new URL(route.request().url()).pathname);
      if (!['index.html','game.js','style.css','icon.svg','manifest.json'].includes(file)) return route.abort();
      return route.fulfill({ path:path.join(__dirname,'..',file) });
    });
    await page.goto('http://localhost/-/index.html');
    await ready();
    const result = await page.evaluate(() => {
      performance.now = () => last;
      const draw = renderMap;
      window.snapshots=[];
      let ticks=0;
      renderMap = (now,dt) => { if(++ticks%40===0) draw(now,dt); };
      const chapters = [];
      let seconds = 0, previous = 0, first = 0;
      while (powerLevel() < CHAPTERS.length && seconds < 7200) {
        nextFrame(last + 500);
        seconds += .5;
        if(seconds-previous===60) snapshots.push(JSON.stringify(state));
        if (!first && state.journey.done.length) first = seconds;
        if (state.journey.rewards?.length && !$('chapter-win').open) {
          if (!$('goal-drawer').hidden) $('goal-reward').click();
          else { $('goal-tab').click(); $('goal-reward').click(); }
        }
        if ($('chapter-win').open) {
          const options = $('relic-options').children;
          if (options.length !== 3 || !$('take-power').disabled) throw Error('Invalid reward choices');
          chapters.push({ chapter:currentChapter().title, duration:seconds-previous, elapsed:seconds });
          previous = seconds;
          options[0].click();
          $('take-power').click();
          if (state.collection.claimed.length !== chapters.length) throw Error('Missing relic');
        } else if ($('prestige-dialog').open) {
          $('prestige-confirm').click();
        } else {
          const hint = document.querySelector('button.guide');
          if (hint && !hint.disabled && hint.ariaDisabled !== 'true' && hint.getClientRects().length) hint.click();
          else if (featureLevel()===1 && !$('cook').disabled) $('cook').click();
        }
      }
      return { chapters, first, finished:$('ending').open && state.journey.done.length===allGoals.length,
        relics:Object.keys(state.collection.relics).length, tickets:state.collection.tickets };
    });
    console.table(result.chapters);
    assert.ok(result.finished && result.first <= 30 && result.first > 0);
    assert.equal(result.relics,9);
    const seconds = result.chapters.map(c => c.duration);
    assert.deepEqual(seconds,[24.5,320.5,306.5,429.5,495,546,573,498.5,537]);
    assert.ok(seconds[0] <= 180 && seconds.every(n=>n>0));

    await page.locator('#ending form button').tap();
    const samples=await page.evaluate(()=>snapshots);
    await page.waitForFunction(() => !state.journey.ending, null, { polling:50 });
    // Force only ordinary rolls. Reload between rolls to exercise the persisted guarantee.
    for (let draw=1; draw<=10; draw++) {
      await page.reload();
      await ready();
      const prize = await page.evaluate(() => {
        Math.random = () => .75;
        $('collection-open').click();
        $('roll').click();
        $('roll').click();
        return { rare:lastPrize.rare, ...state.collection };
      });
      assert.equal(prize.draws, draw);
      assert.equal(prize.tickets, result.tickets-draw);
      assert.equal(prize.rare, draw===10);
      assert.equal(prize.pity, draw%10);
      assert.equal(Object.values(prize.decorations)[0], draw===10?11:draw);
    }
    await page.reload();
    await ready();
    const restored = await page.evaluate(() => [powerLevel(), state.collection.draws, state.collection.pity, state.journey.ending]);
    assert.deepEqual(restored,[9,10,0,false]);
    if(process.env.CHECK_FPS){
      // A real tap grants audio permission after the accelerated section.
      await page.touchscreen.tap(12,12);
      await page.waitForFunction(()=>audio?.state==='running',null,{polling:50});

      for(const snapshot of samples){
        const fps=await page.evaluate(async raw=>{
          state=normalize(JSON.parse(raw));
          state.ambience=true;
          syncVolume();sound('buy');
          slow=0;last=performance.now();clearGuide();showTab('shop');
          return new Promise(resolve=>{
            let start, count=0;
            function frame(now){
              loop(now);
              if(!start) start=now; else count++;
              if(now-start<2000) realFrame(frame);
              else resolve(count*1000/(now-start));
            }
            realFrame(frame);
          });
        },snapshot);
        console.log('Chapter',JSON.parse(snapshot).journey.claimed+1, fps.toFixed(1),'fps');
      }
    }
    assert.deepEqual(errors,[]);
    console.log('First goal in '+result.first+'s. Campaign, rewards, reload and guarantee passed.');
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
