const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
const {JSDOM} = require('jsdom');
const assets = 'app/src/main/assets/';
const en = JSON.parse(fs.readFileSync(assets + 'translations-en.json', 'utf8'));
const zh = JSON.parse(fs.readFileSync(assets + 'translations-zh-CN.json', 'utf8'));
const placeholders = text => [...text.matchAll(/\{[a-zA-Z]+\}/g)].map(m => m[0]).sort();

test('Chinese catalog covers every English key and preserves placeholders and line breaks', () => {
  assert.deepEqual(Object.keys(zh).sort(), Object.keys(en).sort());
  for (const key of Object.keys(en)) {
    assert.equal(typeof zh[key], 'string', key);
    assert.ok(zh[key].trim(), key);
    assert.ok(!/[가-힣]/.test(zh[key]), key);
    assert.deepEqual(placeholders(zh[key]), placeholders(en[key]), key);
    assert.equal(zh[key].split('\n').length, en[key].split('\n').length, key);
  }
  assert.ok(fs.readFileSync('app/src/main/java/dev/mobilecodex/app/MainActivity.java','utf8').includes('path.equals("/translations-zh-CN.js")'));
  const scope = {window:{}};
  vm.runInNewContext(fs.readFileSync(assets + 'web/translations-zh-CN.js', 'utf8'), scope);
  assert.deepEqual(JSON.parse(JSON.stringify(scope.window.MobileCodexChinese)), zh);
});

test('packaged static labels and explicit native/web translations have Chinese entries', () => {
  const dom = new JSDOM(fs.readFileSync(assets + 'web/index.html', 'utf8'));
  try {
    const doc = dom.window.document;
    const walker = doc.createTreeWalker(doc.body, dom.window.NodeFilter.SHOW_TEXT);
    const keys = [];
    while (walker.nextNode()) keys.push(walker.currentNode.textContent.trim());
    for (const node of doc.querySelectorAll('*')) {
      for (const attr of ['title','aria-label','placeholder','data-prompt']) keys.push(node.getAttribute(attr) || '');
    }
    for (const key of keys.filter(k => /[가-힣]/.test(k) && k !== '한국어')) assert.ok(zh[key], key);
    function files(dir) {
      return fs.readdirSync(dir, {withFileTypes:true}).flatMap(e => e.isDirectory() ? files(path.join(dir,e.name)) : [path.join(dir,e.name)]);
    }
    for (const file of [...files('app/src/main/java'), ...files(assets+'web')].filter(f=>/\.(js|java)$/.test(f) && !f.includes('translations'))) {
      for (const [,literal] of fs.readFileSync(file,'utf8').matchAll(/\bt\(\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')\s*(?=[,)])/g)) {
        let key;
        try { key = vm.runInNewContext(literal); } catch { continue; }
        if (/[가-힣]/.test(key)) assert.ok(zh[key], file+': '+key);
      }
    }
  } finally { dom.window.close(); }
});

test('Chinese device locales, explicit choice and fallback resolve without modifying user text', () => {
  for (const tag of ['zh','zh-CN','zh-SG','zh-Hans-CN','zh-TW']) {
    const dom = new JSDOM('<body><button>설정</button><textarea>设置 Settings 설정</textarea></body>', {url:'https://app.test',runScripts:'outside-only'});
    try {
      const w = dom.window;
      w.Native={locale:()=>JSON.stringify({choice:'system',systemLanguage:tag})};
      for (const name of ['translations.js','translations-zh-CN.js','locale.js']) w.eval(fs.readFileSync(assets+'web/'+name,'utf8'));
      assert.equal(w.document.documentElement.lang,'zh-CN');
      assert.equal(w.document.querySelector('button').textContent,'设置');
      const text = w.document.querySelector('textarea');
      assert.equal(text.value,'设置 Settings 설정');
      w.MobileCodexLocale.set('en'); assert.equal(w.document.querySelector('button').textContent,'Settings');
      w.MobileCodexLocale.set('zh-CN'); assert.equal(w.document.querySelector('button').textContent,'设置');
      assert.equal(text.value,'设置 Settings 설정');
      assert.equal(w.MobileCodexLocale.t('완료 {done}/{total}', {done:2,total:3}), '已完成 2/3');
    } finally { dom.window.close(); }
  }
});
