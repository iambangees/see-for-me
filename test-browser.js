/* SeeForMe headless checks: load, modes, real detection + OCR via upload.
   Sandbox has no real camera — fake device + photo upload is the test path. */
const puppeteer = require('/home/hatch/workspace/demo-video/node_modules/puppeteer');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const results = [];
function log(name, ok, extra) {
  results.push([name, ok]);
  console.log((ok ? 'PASS' : 'FAIL') + ' — ' + name + (extra ? ' :: ' + extra : ''));
}

(async () => {
  const browser = await puppeteer.launch({
    headless: 'new', protocolTimeout: 300000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--ignore-certificate-errors',
      '--proxy-server=http://hatch-egress-proxy:3128',
      '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream',
      '--autoplay-policy=no-user-gesture-required'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 430, height: 932, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + String(e).slice(0, 200)));
  page.on('console', m => { if (m.type() === 'error' && !/XNNPACK delegate/.test(m.text())) errors.push('console: ' + m.text().slice(0, 200)); });

  await page.goto('http://127.0.0.1:8911/site/', { waitUntil: 'networkidle2', timeout: 60000 });
  await sleep(2000);
  log('page loads, helpers present', await page.evaluate(() => !!window.SeeHelpers));
  log('title', (await page.title()).includes('SeeForMe'), await page.title());
  log('scene mode default pressed', await page.evaluate(() =>
    document.getElementById('mode-scene').getAttribute('aria-pressed') === 'true'));
  log('status spoken text present', await page.evaluate(() =>
    document.getElementById('status').textContent.length > 10),
    await page.evaluate(() => document.getElementById('status').textContent.slice(0, 80)));
  await page.screenshot({ path: __dirname + '/test-screenshot-home.png' });

  /* mode switching */
  await page.click('#mode-read'); await sleep(400);
  log('read mode switches + announces', await page.evaluate(() =>
    document.getElementById('mode-read').getAttribute('aria-pressed') === 'true' &&
    document.getElementById('status').textContent.includes('Read text mode')));
  await page.screenshot({ path: __dirname + '/test-screenshot-read.png' });
  await page.click('#mode-colour'); await sleep(400);
  log('colour mode switches', await page.evaluate(() =>
    document.getElementById('status').textContent.includes('Colour mode')));
  await page.click('#mode-scene'); await sleep(400);

  /* scene detection via uploaded photo (TrendLab AI dancer = person) */
  const input = await page.$('#fileInput');
  await input.uploadFile('/tmp/bus.jpg');
  let status = '';
  for (let i = 0; i < 60; i++) {
    await sleep(2000);
    status = await page.evaluate(() => document.getElementById('status').textContent);
    if (/I see|can't identify|could not load/.test(status)) break;
  }
  const dets = await page.evaluate(() => window.__seeForMeLastDetections || null);
  log('detector ran on uploaded photo', Array.isArray(dets),
    JSON.stringify(dets && dets.slice(0, 5)));
  log('scene summary spoken', /I see|can't identify/.test(status), status);

  /* OCR via uploaded text sample */
  await page.click('#mode-read'); await sleep(300);
  await input.uploadFile(__dirname + '/site/sample-text.jpg');
  status = '';
  for (let i = 0; i < 60; i++) {
    await sleep(2000);
    status = await page.evaluate(() => document.getElementById('status').textContent);
    if (/It says|No readable|could not load/.test(status)) break;
  }
  log('OCR reads sample sign', /TEXT LENS|Snap|OPEN/i.test(status), status.slice(0, 160));

  /* colour mode on the photo */
  await page.click('#mode-colour'); await sleep(300);
  await page.click('#tapLayer'); await sleep(800);
  status = await page.evaluate(() => document.getElementById('status').textContent);
  log('colour sentence spoken', /colour in the centre is/.test(status), status);

  /* settings + help panels */
  await page.click('#settingsBtn'); await sleep(600);
  log('settings opens', await page.evaluate(() =>
    document.getElementById('settingsPanel').classList.contains('open')));
  await page.screenshot({ path: __dirname + '/test-screenshot-settings.png' });
  await page.click('#helpBtn'); await sleep(600);
  log('help opens with honest limits', await page.evaluate(() =>
    document.getElementById('helpPanel').classList.contains('open') &&
    document.getElementById('helpPanel').textContent.includes('banknote')));

  /* obstacle toggle */
  await page.click('#obstacleBtn'); await sleep(500);
  log('obstacle alert toggles on', await page.evaluate(() =>
    document.getElementById('obstacleBtn').getAttribute('aria-pressed') === 'true'));
  await page.click('#obstacleBtn'); await sleep(300);


  /* icons: zero emoji UI, large targets, TalkBack labels */
  const emojiScan = await page.evaluate(() => {
    const re = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
    const labels = [...document.querySelectorAll('[aria-label]')]
      .map(e => e.getAttribute('aria-label')).join(' ');
    return { text: re.test(document.body.innerText), labels: re.test(labels),
      svgs: document.querySelectorAll('svg.ic').length };
  });
  log('zero emoji in rendered UI text', !emojiScan.text);
  log('zero emoji in aria-labels', !emojiScan.labels);
  log('custom SVG icons rendered (>=20)', emojiScan.svgs >= 20, 'svgs=' + emojiScan.svgs);
  log('mode buttons have descriptive aria-labels', await page.evaluate(() =>
    document.getElementById('mode-scene').getAttribute('aria-label').includes('Scene mode') &&
    document.getElementById('mode-read').getAttribute('aria-label').includes('Read text mode') &&
    document.getElementById('mode-colour').getAttribute('aria-label').includes('Colour mode')));
  log('huge tap targets preserved', await page.evaluate(() => {
    const h = id => document.getElementById(id).getBoundingClientRect().height;
    return h('mode-scene') >= 90 && h('repeatBtn') >= 70 &&
      h('obstacleBtn') >= 70 && h('settingsBtn') >= 56 && h('tapLayer') >= 200;
  }));
  log('obstacle label text without emoji', await page.evaluate(() =>
    document.getElementById('obstacleLabel').textContent.includes('Obstacle alert:')));
  log('settings aria-expanded syncs', await page.evaluate(() =>
    document.getElementById('settingsBtn').getAttribute('aria-expanded') === 'false'));
  await page.setViewport({ width: 360, height: 740, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await sleep(400);
  log('no horizontal overflow at 360px', await page.evaluate(() =>
    document.documentElement.scrollWidth <= 360));
  await page.screenshot({ path: __dirname + '/test-screenshot-mobile.png' });

  log('zero console/page errors', errors.length === 0, errors.join(' | '));
  await browser.close();
  const passed = results.filter(r => r[1]).length;
  console.log('\n' + passed + '/' + results.length + ' browser tests passed');
  process.exit(passed === results.length ? 0 : 1);
})().catch(e => { console.error('HARNESS ERROR', e); process.exit(2); });
