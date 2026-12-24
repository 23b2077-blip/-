// Run against a local static server with a disposable Chromium profile.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const p = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(8000);
    await p.goto(process.env.GAME_URL||'http://127.0.0.1:4299/?debug=1');
    await p.waitForFunction(()=>typeof canChoose==='boolean');
    assert.ok(await p.evaluate(()=>!canChoose&&!started&&!localStorage.getItem(KEY)));
    await p.tap('#title-tap');
    assert.ok(!await p.isVisible('#restart'));
    await p.tap('#begin');
    await p.waitForFunction(()=>audio?.state==='running');
    await p.tap('#settings-open');
    await p.tap('#ambience');
    await p.evaluate(()=>{
      for(const [id,v] of [['volume',36],['street-volume',19]]){
        const slider=$(id);
        slider.value=v;
        for(const name of ['input','change'])slider.dispatchEvent(new Event(name));
      }
    });
    await p.tap('#sound');
    await p.waitForFunction(()=>state.mute&&masterGain.gain.value<.001&&Math.abs(streetGain.gain.value-.19)<.01);
    await p.tap('#sound');
    await p.tap('#settings .dialog-close');
    // Simulate a background tab without relying on the headless window manager.
    await p.evaluate(()=>{
      Object.defineProperty(document,'hidden',{configurable:true,value:true});
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await p.waitForFunction(()=>audio.state==='suspended'&&!street&&!running,null,{polling:50});
    await p.evaluate(()=>{
      delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await p.waitForFunction(()=>audio.state==='running'&&street&&running);
    await p.evaluate(()=>{state.money=777;state.pending={money:92,time:80,orders:4,dish:0};save();});
    const skip=async()=>{
      await p.reload();
      await p.waitForFunction(()=>typeof hasSave==='boolean'&&hasSave);
      await p.touchscreen.tap(180,230);
      await p.waitForSelector('#choices');
    };
    await skip();
    await p.tap('#restart');
    await p.tap('#restart-dialog .soft');
    await p.tap('#begin');
    await p.waitForSelector('#welcome[open]');
    assert.ok(await p.evaluate(()=>state.money===777&&state.volume===.36&&state.streetVolume===.19));
    await p.tap('#claim');
    assert.ok(await p.evaluate(()=>state.money===869&&!state.pending.money));
    await skip();
    await p.tap('#restart');
    await p.tap('#new-game');
    assert.ok(await p.evaluate(()=>started&&state.money===0&&state.volume===.36));
    assert.deepEqual(errors,[]);
    console.log('Title, reset, pending sales, visibility and independent audio controls passed.');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
