// 启动无头 Chrome，打开构建好的 HTML，提供 evaluate。export.mjs 与 check.mjs 共用。
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { access, mkdtemp, readFile, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

export const exists = file => access(file).then(() => true, () => false);

export async function findChrome(explicit) {
  if (explicit || process.env.CHROME_BIN) return explicit || process.env.CHROME_BIN;
  const candidates = [
    ...[process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA]
      .filter(Boolean).map(base => join(base, 'Google', 'Chrome', 'Application', 'chrome.exe')),
    ...[process.env.ProgramFiles, process.env['ProgramFiles(x86)']]
      .filter(Boolean).map(base => join(base, 'Microsoft', 'Edge', 'Application', 'msedge.exe')),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  ];
  for (const candidate of candidates) if (await exists(candidate)) return candidate;
  throw new Error('未找到 Chrome 或 Chromium，请用 --chrome 指定路径');
}

function command(socket) {
  let id = 0;
  const pending = new Map();
  socket.addEventListener('message', event => {
    const data = JSON.parse(event.data);
    const request = pending.get(data.id);
    if (!request) return;
    pending.delete(data.id);
    if (data.error) request.reject(new Error(data.error.message));
    else request.resolve(data.result);
  });
  socket.addEventListener('close', () => {
    for (const request of pending.values()) request.reject(new Error('Chrome 调试连接已关闭'));
    pending.clear();
  });
  return (method, params = {}) => new Promise((resolve, reject) => {
    const message = { id: ++id, method, params };
    const timer = setTimeout(() => {
      pending.delete(message.id);
      reject(new Error(method + ' 超时'));
    }, 60000);
    pending.set(id, {
      resolve: value => { clearTimeout(timer); resolve(value); },
      reject: error => { clearTimeout(timer); reject(error); },
    });
    socket.send(JSON.stringify(message));
  });
}

async function choosePage(profile, proc, log) {
  const portFile = join(profile, 'DevToolsActivePort');
  for (let tries = 0; tries < 160; tries++) {
    if (proc.error) throw proc.error;
    if (proc.exitCode !== null) throw new Error('Chrome 提前退出，状态 ' + proc.exitCode + '\n' + log.text.trim());
    const text = await readFile(portFile, 'utf8').catch(error => {
      if (error.code !== 'ENOENT') throw error;
      return '';
    });
    if (text) {
      const port = Number(text.split('\n')[0]);
      const tabs = await fetch('http://127.0.0.1:' + port + '/json/list', { signal: AbortSignal.timeout(2000) })
        .then(response => response.json()).catch(() => []);
      const page = tabs.find(item => item.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    }
    await delay(100);
  }
  throw new Error('Chrome 未打开本地调试页');
}

// withPlayer(html, { chrome, noSandbox, query }, async ({ evaluate, duration }) => { ... })
export async function withPlayer(htmlPath, options, work) {
  const html = resolve(htmlPath);
  if (!await exists(html)) throw new Error('找不到 HTML ' + html);
  const chrome = await findChrome(options.chrome);
  const tempRoot = await realpath(tmpdir());
  const profile = await mkdtemp(join(tempRoot, 'dossier-chrome-'));
  const proc = spawn(chrome, [
    '--headless=new', '--disable-background-networking', '--disable-gpu', '--no-first-run',
    '--no-default-browser-check', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1',
    ...(options.noSandbox ? ['--no-sandbox'] : []),
    '--user-data-dir=' + profile, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
  const log = { text: '' };
  proc.stderr.on('data', chunk => { log.text = (log.text + chunk).slice(-2500); });
  proc.once('error', error => { proc.error = error; });
  const closed = new Promise(resolve => proc.once('close', resolve));
  let socket;
  try {
    const url = pathToFileURL(html);
    url.searchParams.set('cap', '1');
    for (const [k, v] of Object.entries(options.query || {})) url.searchParams.set(k, v);
    socket = new WebSocket(await choosePage(profile, proc, log));
    await once(socket, 'open', { signal: AbortSignal.timeout(12000) });
    const send = command(socket);
    const evaluate = async expression => {
      const value = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (value.exceptionDetails) {
        throw new Error(value.exceptionDetails.exception?.description || value.exceptionDetails.text);
      }
      return value.result.value;
    };
    await send('Page.navigate', { url: url.href });
    let duration = null;
    for (let tries = 0; tries < 100 && !duration; tries++) {
      const probe = await evaluate('typeof window.captureFrameAt === "function" ? window.__dur : null');
      if (typeof probe === 'number' && probe > 0) duration = probe;
      else await delay(80);
    }
    if (!duration) {
      const error = await evaluate('window.__error || null').catch(() => null);
      throw new Error(error ? '场景脚本出错：' + error : '找不到播放接口，请先用 build.mjs 构建 HTML');
    }
    return await work({ evaluate, duration });
  } finally {
    socket?.close();
    if (proc.exitCode === null) proc.kill();
    await closed;
    const finalProfile = await realpath(profile).catch(() => null);
    if (finalProfile && dirname(finalProfile) === tempRoot && basename(finalProfile).startsWith('dossier-chrome-')) {
      await rm(finalProfile, { recursive: true, force: true, maxRetries: 7, retryDelay: 200 });
    }
  }
}

export const decodePng = data => Buffer.from(data.slice('data:image/png;base64,'.length), 'base64');
