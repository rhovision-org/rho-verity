/** Browser test for the evidence docket. Node >=22 and a local Chromium. */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { accessSync, constants } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { createPreviewServer } from '../src/serve.mjs';

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function waitFor(fn, description, ms = 20000) {
  const end = Date.now() + ms;
  let last;
  while (Date.now() < end) {
    try { if (await fn()) return; } catch (error) { last = error; }
    await pause(75);
  }
  throw Error(description + (last ? ': ' + last.message : ''));
}
function chromiumPath() {
  for (const candidate of [process.env.CHROMIUM, 'chromium', 'chromium-browser', 'google-chrome'].filter(Boolean)) {
    try { accessSync(candidate, constants.X_OK); return candidate; } catch { /* next */ }
  }
  throw Error('No Chromium executable found');
}

const server = createPreviewServer();
await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
const home = `http://127.0.0.1:${server.address().port}/rho-verity/`;
const base = home + 'evidence.html';
const executable = chromiumPath();
const profileBase = executable.startsWith('/snap/') ? join(homedir(), 'snap/chromium/common') : tmpdir();
const profile = await mkdtemp(join(profileBase, 'rho-verity-docket-'));
const browser = spawn(executable, [
  '--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--no-first-run',
  '--disable-background-networking', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1',
  '--user-data-dir=' + profile, 'about:blank'
], { stdio: 'ignore' });

let ws;
try {
  let devPort;
  await waitFor(async () => {
    devPort = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0];
    return !!devPort;
  }, 'Chromium startup');
  const pages = await (await fetch(`http://127.0.0.1:${devPort}/json/list`)).json();
  const page = pages.find((p) => p.type === 'page');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  const pending = new Map();
  const errors = [];
  let serial = 0;
  const cdp = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++serial;
    const timer = setTimeout(() => { pending.delete(id); reject(Error('CDP timeout ' + method)); }, 15000);
    pending.set(id, {
      resolve: (result) => { clearTimeout(timer); resolve(result); },
      reject: (error) => { clearTimeout(timer); reject(error); }
    });
    ws.send(JSON.stringify({ id, method, params }));
  });
  ws.addEventListener('message', ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) {
      const p = pending.get(m.id);
      pending.delete(m.id);
      if (p) m.error ? p.reject(Error(m.error.message)) : p.resolve(m.result);
    } else if (m.method === 'Runtime.exceptionThrown') {
      errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    }
  });
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  await cdp('Page.enable');
  await cdp('Runtime.enable');
  const run = async (expression) => {
    const r = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  const load = async (hash = '') => {
    await cdp('Page.navigate', { url: base + hash });
    await waitFor(() => run('document.querySelectorAll(".index-claim").length === 5'), 'docket loaded');
  };

  for (const width of [320, 768, 1440]) {
    errors.length = 0;
    await cdp('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await load();
    assert.ok(await run('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), 'horizontal overflow at ' + width);
    assert.equal(await run('document.querySelectorAll(".index-claim[aria-current=true]").length'), 1);
    assert.match(await run('document.querySelector(".claim-standing").textContent'), /Established/);
    assert.match(await run('document.querySelector(".observation-rule").textContent'), /Machine-checked/);
    assert.match(await run('document.querySelector(".observation-rule").textContent'), /Confirms the condition/);
    assert.equal(await run('document.querySelector(".agent-guide summary").textContent'), 'Expert operating notes');
    assert.ok(await run('!document.querySelector(".agent-guide").open'));
    assert.equal(await run('document.querySelector(".route-nav a").href'), home + 'index.html');
    assert.match(await run('document.querySelector(".project-credit").textContent'), /Aria Fani/);
    assert.equal(await run('document.querySelector(".related-evidence a").href'), home + 'index.html#experiment');
    await run('document.querySelector(".agent-link").click(); true');
    assert.ok(await run('document.querySelector(".agent-guide").open'));
    assert.equal(await run('document.querySelectorAll(".agent-note").length'), 4);
    assert.match(await run('document.querySelector(".agent-guide-kicker").textContent'), /not evidence/i);
    assert.equal(await run('document.querySelector(".agent-link").getAttribute("href")'), '#for-agents');
    assert.equal(errors.length, 0, 'no page errors at ' + width);
  }

  await load('#captured-receive');
  assert.match(await run('document.querySelector(".claim-statement").textContent'), /captured equality/i);
  assert.match(await run('document.querySelector(".claim-standing").textContent'), /Open/);
  assert.match(await run('document.querySelector(".obligation-state").textContent'), /Unsettled/);
  assert.match(await run('document.querySelector(".observation-rule").textContent'), /Historical digest-only/i);
  assert.match(await run('document.querySelector(".observation-rule").textContent'), /Does not settle/);
  assert.equal(await run('document.querySelectorAll(".class-historical-digest-only").length'), 5);
  assert.equal(await run('document.querySelector(".class-historical-digest-only .class-code").textContent'), 'D');
  assert.equal(await run('document.querySelector(".related-evidence a").href'), home + 'index.html#guards');

  await load('#formal-track-coverage');
  assert.match(await run('document.querySelector(".no-evidence").textContent'), /None recorded/);

  await load();
  await run('document.querySelector("#matcher-pattern").value = \'@{"a": v1, "b": v1}\'; true');
  await run('document.querySelector("#matcher-target").value = \'{"a": 1, "b": 2}\'; true');
  await run('document.querySelector(".workbench-form").requestSubmit(); true');
  assert.match(await run('document.querySelector(".temporary-result").textContent'), /Refused/);
  assert.match(await run('document.querySelector(".temporary-result").textContent'), /not evidence/i);

  await run('const p=document.querySelector("#matcher-pattern");p.value=\'@{"a": v1, "b": v2}\';p.dispatchEvent(new Event("input",{bubbles:true}));true');
  assert.equal(await run('document.querySelector(".temporary-result").textContent'), '', 'changing an input removes the previous result');
  await run('document.querySelector(".workbench-form").requestSubmit(); true');
  assert.match(await run('document.querySelector(".temporary-result").textContent'), /Holds/);

  await run('document.querySelector("#matcher-pattern").value = \'@someUnsupported()\'; document.querySelector(".workbench-form").requestSubmit(); true');
  assert.match(await run('document.querySelector(".temporary-result").textContent'), /Not evaluated/);
  // Regressions for precision and order independence through the actual workbench.
  for (const [pattern, value, expected] of [
    ['9007199254740992', '9007199254740993', 'does-not-hold'],
    ['Set(_,1)', 'Set(1,2)', 'holds'],
    ['Set(_,1)', 'Set(2,1)', 'holds']
  ]) {
    await run(`document.querySelector('#matcher-pattern').value = ${JSON.stringify(pattern)}; document.querySelector('#matcher-target').value = ${JSON.stringify(value)}; document.querySelector('.workbench-form').requestSubmit(); true`);
    assert.equal(await run('document.querySelector(".temporary-result").dataset.state'), expected);
    assert.match(await run('document.querySelector(".temporary-result").textContent'), /not evidence/i);
  }
  assert.equal(errors.length, 0);
  console.log('docket browser checks passed');
} finally {
  try { ws?.close(); } catch { /* closed */ }
  browser.kill('SIGTERM');
  server.close();
  await pause(300);
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}
