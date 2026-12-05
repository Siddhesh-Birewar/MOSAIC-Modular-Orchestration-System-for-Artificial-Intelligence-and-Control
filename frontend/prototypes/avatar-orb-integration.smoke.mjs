// Browser smoke for the standalone integration. Requires installed Google Chrome and Node 22+.
// Run a localhost server for frontend/prototypes on port 5176 before this script.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const profile = await mkdtemp(join(tmpdir(), 'mosaic-avatar-orb-'));
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new', '--no-first-run', '--no-default-browser-check',
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
  ...(process.env.MOSAIC_DISABLE_WEBGL ? ['--disable-webgl'] : []),
  '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=900,700',
  'about:blank',
], { stdio: 'ignore', detached: true });
let socket;
try {
  let port;
  for (let attempt = 0; attempt < 100; attempt++) {
    try { port = Number((await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]); break; }
    catch { await sleep(100); }
  }
  assert.ok(port, 'Chrome debugging port');
  const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  socket = new WebSocket(tabs.find(tab => tab.type === 'page').webSocketDebuggerUrl);
  await new Promise(resolve => { socket.onopen = resolve; });
  let requestId = 0;
  const pending = new Map();
  const errors = [];
  socket.onmessage = event => {
    const message = JSON.parse(event.data);
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.text);
    const request = pending.get(message.id);
    if (request) {
      pending.delete(message.id);
      message.error ? request.reject(Error(message.error.message)) : request.resolve(message.result);
    }
  };
  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++requestId;
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
  }
  async function evaluate(expression) {
    const response = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    assert.equal(response.exceptionDetails, undefined, expression);
    return response.result.value;
  }
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 900, height: 700, deviceScaleFactor: 2, mobile: false });
  await send('Page.navigate', { url: 'http://127.0.0.1:5176/avatar-orb-integration.html' });
  for (let attempt = 0; attempt < 100; attempt++) {
    if (await evaluate('document.readyState === "complete" && document.getElementById("minimize") !== null')) break;
    await sleep(100);
  }
  assert.equal(await evaluate('document.getElementById("state").textContent'), 'LISTENING');
  await evaluate(`{ const slider = document.getElementById('sim-level'); slider.value = '0.8'; slider.dispatchEvent(new Event('input')); }`);
  assert.equal(await evaluate('document.getElementById("sim-value").textContent'), '80%');
  await evaluate('document.getElementById("minimize").click()');
  await sleep(2400);
  assert.equal(await evaluate('document.getElementById("stage").classList.contains("compact")'), true);
  for (const mode of ['idle', 'thinking', 'speaking', 'transcribing', 'error']) {
    await evaluate(`document.querySelector('[data-mode="${mode}"]').click()`);
    assert.equal(await evaluate('document.getElementById("state").textContent'), mode.toUpperCase());
  }
  await evaluate(`{
    const canvas = document.getElementById('sand'), rect = canvas.getBoundingClientRect();
    const position = { clientX: rect.right - 110, clientY: rect.top + 115, pointerId: 1, pointerType: 'mouse' };
    canvas.dispatchEvent(new PointerEvent('pointerdown', position));
    canvas.dispatchEvent(new PointerEvent('pointerup', position));
  }`);
  await sleep(2400);
  assert.equal(await evaluate('document.getElementById("stage").classList.contains("compact")'), false);
  assert.deepEqual(errors, []);
  console.log(`Avatar/orb smoke passed (${process.env.MOSAIC_DISABLE_WEBGL ? 'Canvas 2D fallback' : 'WebGL2'}).`);
} finally {
  socket?.close();
  try { process.kill(-chrome.pid, 'SIGTERM'); } catch {}
}
