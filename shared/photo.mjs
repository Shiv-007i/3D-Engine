// Looks at a web page the way a visitor does: whole page, HTML and 3D together, laptop or phone, and says what went wrong in it.
//   const eye = await openEye(); const shot = await eye.photo('http://localhost:5173/', { width: 1440, height: 900, ready:
//       'document.documentElement.classList.contains("live")' });
//   shot.png, shot.errors, shot.value (of `ask`, any expression), shot.megabytes; await eye.close()
// Speaks with Chrome directly; needs no other package. Works without a graphics card too (cloud computers): Chrome then draws with the
//     processor, slowly.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { BROWSER } from './preview.mjs';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function openEye() {
  if (!BROWSER) throw new Error('no Chrome or Edge found; set CHROME to its path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'eye-')),
    chrome = spawn(
      BROWSER,
      [
        '--headless=new',
        '--enable-unsafe-swiftshader',
        '--hide-scrollbars',
        '--no-first-run',
        '--remote-debugging-port=0',
        `--user-data-dir=${dir}`,
        'about:blank',
      ],
      { stdio: 'ignore' },
    ),
    file = path.join(dir, 'DevToolsActivePort');
  let trouble = '';
  chrome.on('error', (e) => (trouble = e.message));
  for (let i = 0; i < 100 && !trouble && !fs.existsSync(file); i++) await wait(100);
  if (!fs.existsSync(file)) {
    chrome.kill();
    await wait(300);
    fs.rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }, () => {});
    throw new Error(`Chrome did not start${trouble ? `: ${trouble}` : ''}`);
  }
  await wait(50);
  const [port] = fs.readFileSync(file, 'utf8').split('\n');

  async function open(
    url,
    {
      width = 1440,
      height = 900,
      ratio = 1,
      phone = false,
      calm = false,
      ready = 'document.readyState==="complete"',
      patience = 45,
      before = '',
      slow = null,
    } = {},
  ) {
    const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json(),
      ws = new WebSocket(tab.webSocketDebuggerUrl),
      waiting = new Map(),
      errors = [];
    let n = 0,
      bytes = 0;
    await new Promise((r, j) => {
      ws.onopen = r;
      ws.onerror = () => j(new Error('no connection to Chrome'));
    }).catch(async (e) => {
      await fetch(`http://127.0.0.1:${port}/json/close/${tab.id}`).catch(() => {});
      throw e;
    });
    ws.onclose = () => {
      for (const [, no] of waiting.values()) no(new Error('the page was closed, or it crashed'));
      waiting.clear();
    };
    ws.onmessage = ({ data }) => {
      const m = JSON.parse(data);
      if (m.id) {
        const w = waiting.get(m.id);
        waiting.delete(m.id);
        return m.error ? w[1](new Error(m.error.message)) : w[0](m.result);
      }
      if (m.method === 'Runtime.exceptionThrown')
        errors.push(
          (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).split('\n')[0],
        );
      if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type))
        errors.push(`${m.params.type}: ${m.params.args.map((a) => a.value ?? a.description).join(' ')}`.slice(0, 300));
      if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/favicon\.ico/.test(m.params.entry.url))
        errors.push(`${m.params.entry.text} ${m.params.entry.url ?? ''}`.slice(0, 300));
      if (m.method === 'Network.loadingFinished') bytes += m.params.encodedDataLength;
    };
    const say = (method, params = {}) => {
        const answer = new Promise((r, j) => {
          waiting.set(++n, [r, j]);
          ws.send(JSON.stringify({ id: n, method, params }));
        });
        answer.catch(() => {}); // a question nobody waits for any more must not end the program
        return answer;
      },
      run = async (expression, most = 150) => {
        let late;
        const r = await Promise.race([
          say('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }),
          new Promise((_, j) => {
            late = setTimeout(
              () => j(new Error(`the page does not answer for ${most} s: an endless loop?`)),
              most * 1000,
            );
          }),
        ]).finally(() => clearTimeout(late));
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
        return r.result.value;
      };
    const close = async () => {
      ws.close();
      await fetch(`http://127.0.0.1:${port}/json/close/${tab.id}`).catch(() => {});
    };
    try {
      await Promise.all(['Page', 'Runtime', 'Log', 'Network'].map((d) => say(`${d}.enable`)));
      await say('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: ratio, mobile: phone });
      if (phone) await say('Emulation.setTouchEmulationEnabled', { enabled: true });
      await say('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-motion', value: calm ? 'reduce' : 'no-preference' }],
      });
      if (before) await say('Page.addScriptToEvaluateOnNewDocument', { source: before });
      // slow: { megabits, delay, cpu }, a phone on the move instead of this computer
      if (slow) {
        await say('Network.setCacheDisabled', { cacheDisabled: true });
        await say('Network.emulateNetworkConditions', {
          offline: false,
          latency: slow.delay,
          downloadThroughput: slow.megabits * 125000,
          uploadThroughput: slow.megabits * 60000,
        });
        await say('Emulation.setCPUThrottlingRate', { rate: slow.cpu });
      }
      const begin = Date.now();
      const { errorText } = await say('Page.navigate', { url });
      if (errorText) throw new Error(`nothing answers at ${url} (${errorText}). Is the server running?`);
      let ok = false;
      let broken = 0;
      while (
        !ok &&
        Date.now() - begin < (broken ? Math.min(broken + 2500, begin + patience * 1000) - begin : patience * 1000)
      ) {
        broken ||= errors.some((e) =>
          /SyntaxError|does not provide an export|status of 5\d\d|Failed to resolve module/.test(e),
        )
          ? Date.now()
          : 0; // a file that cannot be read will never be ready
        await wait(120);
        ok = await run(`!!(${ready})`, 12).catch((e) => {
          if (/endless loop/.test(e.message)) throw e;
          return false;
        });
      }
      const seconds = (Date.now() - begin) / 1000;
      if (!ok)
        errors.unshift(broken ? 'the page cannot start: one of its files is broken' : `not ready after ${patience} s`);
      return { say, run, errors, close, seconds, size: () => +(bytes / 1e6).toFixed(2) };
    } catch (e) {
      await close();
      throw e;
    }
  }
  async function photo(url, { then = '', ask = '', settle = 400, ...options } = {}) {
    const { say, run, errors, close, seconds, size } = await open(url, options);
    try {
      if (then) await run(`(async()=>{${then}})()`);
      await wait(settle);
      const value = ask ? await run(ask) : undefined,
        { data } = await say('Page.captureScreenshot', { format: 'png' });
      return {
        png: Buffer.from(data, 'base64'),
        errors: [...new Set(errors)],
        value,
        seconds: +seconds.toFixed(1),
        megabytes: size(),
      };
    } finally {
      await close();
    }
  }
  return {
    photo,
    open,
    async close() {
      const gone = new Promise((r) => chrome.once('exit', r));
      chrome.kill();
      await Promise.race([gone, wait(3000)]);
      try {
        fs.rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 });
      } catch {
        /* Windows lets go of it later */
      }
    },
  };
}

// several browsers at once: all of them, or none
export async function openEyes(many) {
  const all = await Promise.allSettled(Array.from({ length: many }, openEye)),
    bad = all.find((r) => r.status === 'rejected');
  if (!bad) return all.map((r) => r.value);
  await Promise.all(all.map((r) => r.value?.close()));
  throw bad.reason;
}
