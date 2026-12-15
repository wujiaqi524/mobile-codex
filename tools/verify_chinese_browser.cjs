/* Real Chromium with an isolated mock bridge. No Android account, storage or external service access. */
const {chromium} = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const web = path.resolve(__dirname,'../app/src/main/assets/web');
const out = path.resolve(__dirname,'../artifacts/zh-CN/browser');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser = await chromium.launch({headless:true,executablePath:process.env.MOBILE_CODEX_BROWSER_EXECUTABLE || undefined});
 const results=[];
 try {
  for (const width of [320,393]) for (const theme of ['light','dark']) {
   const context=await browser.newContext({viewport:{width,height:852},colorScheme:theme,locale:'zh-CN'});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin!=='https://appassets.androidplatform.net')return route.abort();
    const file=require('./icon_asset.cjs').iconAsset(web,url.pathname);
    return file.startsWith(web+path.sep)&&fs.existsSync(file)?route.fulfill({path:file}):route.fulfill({status:404,body:''});
   });
   await page.addInitScript(({theme})=>{
    localStorage.setItem('theme',theme);localStorage.setItem('chat-icons','off');
    window.testCalls=[];
    window.testState={ready:true,busy:false,permissions:'workspace-write',status:'연결됨',
     models:[{id:'fixture-model',model:'fixture-model',displayName:'Fixture model',isDefault:true,supportedReasoningEfforts:[{reasoningEffort:'high'}],defaultReasoningEffort:'high'}],
     account:{type:'chatgpt'},workspace:{selected:true,name:'中文项目',key:'fixture'},cwd:'/fixture',threadId:'fixture-thread',projects:[],sessions:[],
     messages:[{id:'unchanged',role:'assistant',text:'Settings 설정 设置\n```js\nconst name = "设置.txt";\n```'}]};
    window.Native={locale:()=>JSON.stringify({choice:'system',systemLanguage:'zh-Hans-CN'}),postMessage(raw){
     const m=JSON.parse(raw);window.testCalls.push(m);
     let result=m.action==='ui.textSize'?{percent:m.args.percent}:m.action==='state'?window.testState:m.action==='rpc'?{data:[],marketplaces:[]}:m.action==='updates.state'?{officialUpdates:false,status:'idle',versionName:'0.5.2+zhCN.1',versionCode:86}:{};
     setTimeout(()=>window.mobileCodexEvent('response',{id:m.id,result}),0);
    }};
   },{theme});
   await page.goto('https://appassets.androidplatform.net/index.html');
   await page.waitForFunction(()=>document.getElementById('effort').value==='high');
   assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
   await page.locator('#prompt').fill('尚未发送的中文草稿');
   await page.evaluate(()=>{
    const prompt=document.getElementById('prompt');
    prompt.dispatchEvent(new CompositionEvent('compositionstart',{data:'中',bubbles:true}));
    prompt.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',ctrlKey:true,isComposing:true,bubbles:true,cancelable:true}));
    prompt.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',ctrlKey:true,keyCode:229,bubbles:true,cancelable:true}));
    prompt.dispatchEvent(new CompositionEvent('compositionend',{data:'中文',bubbles:true}));
   });
   assert.equal(await page.evaluate(()=>testCalls.some(m=>m.action==='chat.send')),false);
   assert.equal(await page.locator('#prompt').inputValue(),'尚未发送的中文草稿');
   await page.screenshot({path:path.join(out,`${width}-${theme}-chat.png`)});
   // Open settings through the app handler; mobile sidebar visibility is independent of language.
   await page.locator('#settings').evaluate(e=>e.click());
   await page.waitForFunction(()=>document.getElementById('settings-dialog').open);
   for(const language of ['en','ko','zh-CN']) {
    await page.locator('#language').selectOption(language);
    await page.waitForFunction(lang=>document.documentElement.lang===lang,language);
    assert.equal(await page.locator('#prompt').inputValue(),'尚未发送的中文草稿');
    assert.match(await page.locator('#messages').textContent(),/Settings 설정 设置/);
    assert.match(await page.locator('#messages').textContent(),/const name = "设置.txt";/);
   }
   assert.equal(await page.locator('#effort option:checked').textContent(),'高');
   for (const textSize of ['100','150']) {
    await page.locator('#text-size').selectOption(textSize);
    await page.waitForFunction(size=>document.documentElement.dataset.textSize===size,textSize);
    for(const panel of ['general','personal','ai','account','tools','advanced','updates']) {
     await page.locator(`[data-settings-tab="${panel}"]`).click();
     await page.locator(`[data-settings-panel="${panel}"]`).waitFor({state:'visible'});
     const metrics=await page.locator('#settings-dialog').evaluate(e=>{
      const r=e.getBoundingClientRect();
      return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,client:e.clientWidth,scroll:e.scrollWidth,doc:document.documentElement.scrollWidth,width:innerWidth,height:innerHeight};
     });
     assert.ok(metrics.left>=-1&&metrics.right<=width+1&&metrics.top>=-1&&metrics.bottom<=853,JSON.stringify(metrics));
     assert.ok(metrics.scroll<=metrics.client+1&&metrics.doc<=width+1,`${panel}: ${JSON.stringify(metrics)}`);
     await page.screenshot({path:path.join(out,`${width}-${theme}-${textSize}-${panel}.png`)});
     results.push({width,theme,textSize,panel,...metrics});
    }
    await page.locator('[data-settings-tab="general"]').click();
   }
   assert.equal(await page.evaluate(()=>testCalls.some(m=>['runtime.stop','runtime.start','chat.send'].includes(m.action))),false);
   assert.deepEqual(errors,[]);
   await context.close();
  }
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({checks:results.length,results},null,2)+'\n');
  console.log(`PASS: ${results.length} Chinese settings layouts; 320/393 px, light/dark, 100/150% text. Language switching and simulated IME preserve draft and content.`);
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
