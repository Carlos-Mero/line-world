import { spawn } from 'node:child_process';
import { access, link, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { constants } from 'node:fs';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const exportDir = join(root, 'exports');
const fps = 30, width = 1920, height = 1080;

async function chromePath() {
  const names = process.platform === 'win32' ? ['chrome.exe', 'msedge.exe'] : ['google-chrome', 'chromium', 'chromium-browser'];
  const candidates = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    process.env.PROGRAMFILES && join(process.env.PROGRAMFILES, 'Google/Chrome/Application/chrome.exe'),
    ...(process.env.PATH || '').split(delimiter).flatMap(dir => names.map(name => join(dir, name)))];
  for (const path of candidates.filter(Boolean)) {
    try { await access(path, constants.X_OK); return path; } catch {}
  }
  throw new Error('找不到 Chrome，请安装 Chrome 或用 CHROME_PATH 指定浏览器路径。');
}

// Chrome DevTools pipe uses NUL-delimited JSON. This isolated profile needs no network port.
function connect(browser) {
  const pending = new Map();
  let sequence = 0, chunks = [], stopped;
  function fail(error) {
    stopped = error;
    for (const {reject} of pending.values()) reject(error);
    pending.clear();
  }
  browser.once('error', fail);
  browser.once('exit', () => fail(new Error('Chrome 渲染进程已退出')));
  browser.stdio[3].on('error', fail);
  browser.stdio[4].on('error', fail);
  browser.stdio[4].on('data', data => {
    while (data.length) {
      const end = data.indexOf(0);
      if (end < 0) { chunks.push(data); return; }
      chunks.push(data.subarray(0, end));
      const response = JSON.parse(Buffer.concat(chunks).toString());
      chunks = [];
      const task = pending.get(response.id);
      if (task) {
        pending.delete(response.id);
        if (response.error) task.reject(new Error(response.error.message));
        else task.resolve(response.result);
      }
      data = data.subarray(end + 1);
    }
  });
  return (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    if (stopped) { reject(stopped); return; }
    const id = ++sequence;
    const timeout = setTimeout(() => { pending.delete(id); reject(new Error('Chrome 超时 ' + method)); }, 60000);
    pending.set(id, {
      resolve: value => { clearTimeout(timeout); resolve(value); },
      reject: error => { clearTimeout(timeout); reject(error); }
    });
    browser.stdio[3].write(JSON.stringify({id, method, params, sessionId}) + '\0');
  });
}

export async function renderMovie(scope, progress, signal) {
  if (!['intro', 'opening', 'chorus', 'verse2', 'rap', 'bridge', 'finale', 'outro', 'credits', 'full'].includes(scope)) throw new Error('未知的导出范围');
  const chrome = await chromePath();
  await mkdir(exportDir, {recursive:true});
  const profile = await mkdtemp(join(tmpdir(), 'mv-chrome-'));
  let work, browser, encoder, browserDone, encoderDone;
  const stop = () => { browser?.kill(); encoder?.kill(); };
  signal?.addEventListener('abort', stop, {once:true});
  try {
    signal?.throwIfAborted();
    work = await mkdtemp(join(exportDir, '.render-'));
    const temporary = join(work, 'movie.mp4');
    browser = spawn(chrome, ['--headless=new', '--enable-gpu', '--disable-software-rasterizer',
      ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
      '--force-color-profile=srgb', '--remote-debugging-pipe', '--disable-background-networking',
      '--disable-component-update', '--disable-sync', '--no-first-run', '--no-default-browser-check',
      '--user-data-dir=' + profile, 'about:blank'], {stdio:['ignore','ignore','ignore','pipe','pipe']});
    browserDone = new Promise(done => browser.once('close', done));
    const send = connect(browser);
    const {targetId} = await send('Target.createTarget', {url:'about:blank'});
    const {sessionId} = await send('Target.attachToTarget', {targetId, flatten:true});
    const call = (method, params) => send(method, params, sessionId);
    const evaluate = async expression => {
      const response = await call('Runtime.evaluate', {expression, awaitPromise:true, returnByValue:true});
      if (response.exceptionDetails) throw new Error(response.exceptionDetails.exception?.description || response.exceptionDetails.text);
      return response.result.value;
    };
    await call('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor:1, mobile:false});
    await call('Emulation.setEmulatedMedia', {features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
    const url = pathToFileURL(join(root, 'index.html'));
    url.search = 'render-frame=1';
    await call('Page.navigate', {url:url.href});
    for (let n = 0; n < 150 && !await evaluate('!!window.mvExport'); n++) {
      await new Promise(done => setTimeout(done, 50));
    }
    const meta = await evaluate('window.mvExport.prepare()');
    if (!meta.device || /SwiftShader|llvmpipe|software rasterizer|WARP/i.test(meta.device)) {
      throw new Error('未检测到硬件 WebGL 2 渲染器，请检查系统和 Chrome 的图形加速设置。');
    }
    const duration = meta[scope];
    const start = meta[scope + 'Start'] ?? 0;
    const total = Math.ceil(duration * fps);
    progress({frame:0,total,device:meta.device});
    signal?.throwIfAborted();
    encoder = spawn(process.env.FFMPEG_PATH || 'ffmpeg', ['-hide_banner','-loglevel','error','-nostdin',
      '-f','image2pipe','-framerate',String(fps),'-c:v','png','-i','pipe:0',
      '-i',join(root,meta.audio),'-map','0:v:0','-map','1:a:0','-map_metadata','-1',
      '-c:v','libx264','-preset','fast','-crf','17','-pix_fmt','yuv420p',
      '-vf','scale=out_color_matrix=bt709','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
      '-c:a','aac','-b:a','256k','-af','atrim=start='+start+':duration='+duration+',asetpts=PTS-STARTPTS','-movflags','+faststart',temporary],
      {stdio:['pipe','ignore','pipe']});
    let encoderError, diagnostics = '';
    encoder.stderr.on('data', data => { diagnostics = (diagnostics + data).slice(-1000); });
    encoderDone = new Promise(done => {
      encoder.once('error', error => { encoderError = error; done(); });
      encoder.once('close', code => {
        if (code !== 0) encoderError ??= new Error(diagnostics || 'FFmpeg 编码中断');
        done();
      });
    });
    encoder.stdin.on('error', error => { encoderError ??= error; });
    for (let frame = 0; frame < total; frame++) {
      signal?.throwIfAborted();
      if (encoderError) throw encoderError;
      await evaluate('window.mvExport.frame(' + (start + frame / fps) + ')');
      const {data} = await call('Page.captureScreenshot', {format:'png', optimizeForSpeed:true, fromSurface:true});
      await new Promise((done, reject) => encoder.stdin.write(Buffer.from(data,'base64'), error => error ? reject(error) : done()));
      if ((frame+1) % 15 === 0 || frame+1 === total) progress({frame:frame+1,total,device:meta.device});
    }
    encoder.stdin.end();
    await encoderDone;
    if (encoderError) throw encoderError;
    signal?.throwIfAborted();
    const filename = '从一条线到一个世界' + ({intro:' · 序章',opening:' · 序章与主歌一',chorus:' · 副歌与回唱',verse2:' · 主歌二',rap:' · 说唱',bridge:' · 桥段',finale:' · 终极副歌',outro:' · 尾声四句',credits:' · 纯乐器尾奏',full:''}[scope]) + ' · ' + new Date().toISOString().replace(/[:.]/g,'-') + '.mp4';
    await link(temporary, join(exportDir,filename));
    return filename;
  } finally {
    signal?.removeEventListener('abort', stop);
    stop();
    await Promise.all([encoderDone,browserDone]);
    if (work) await rm(work, {recursive:true, force:true});
    await rm(profile, {recursive:true, force:true, maxRetries:3, retryDelay:100});
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const controller = new AbortController();
  process.once('SIGINT', () => controller.abort());
  process.once('SIGTERM', () => controller.abort());
  try {
    const filename = await renderMovie(process.argv[2] || 'full', ({frame,total,device}) => {
      if (frame === 0) console.log(device);
      if (frame % 300 === 0 || frame === total) console.log(frame + ' / ' + total);
    }, controller.signal);
    console.log(join(exportDir,filename));
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
