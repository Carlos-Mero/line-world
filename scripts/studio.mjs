import http from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { basename, extname, join } from 'node:path';
import { spawn } from 'node:child_process';
import { exportDir, renderMovie, root } from './render.mjs';

const port = Number(process.env.MV_PORT || 4319);
const host = '127.0.0.1';
const origin = 'http://' + host + ':' + port;
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
  '.svg':'image/svg+xml','.mp3':'audio/mpeg','.mp4':'video/mp4','.txt':'text/plain; charset=utf-8'};
const files = new Set(['index.html','style.css','player.js','export-panel.js','timeline.js','从一条线到一个世界.mp3']);
let job = {state:'idle'}, controller;

function json(response, code, value) {
  response.writeHead(code, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  response.end(JSON.stringify(value));
}

async function serveFile(request, response, file, download) {
  const details = await stat(file);
  if (!details.isFile()) return json(response,404,{message:'文件不存在'});
  let start = 0, end = details.size - 1;
  const headers = {'Content-Type':mime[extname(file)],'Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff'};
  if (download) headers['Content-Disposition'] = "attachment; filename*=UTF-8''" + encodeURIComponent(basename(file));
  const range = request.headers.range;
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (match && (match[1] || match[2])) {
      if (match[1]) start = Number(match[1]);
      else start = Math.max(0,details.size - Number(match[2]));
      if (match[1] && match[2]) end = Math.min(end,Number(match[2]));
    }
    if (!match || (!match[1] && !match[2]) || start > end || start >= details.size) {
      response.writeHead(416, {'Content-Range':'bytes */' + details.size}); return response.end();
    }
    headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + details.size;
  }
  response.writeHead(range ? 206 : 200, {...headers,'Content-Length':end - start + 1});
  if (request.method === 'HEAD') return response.end();
  const stream = createReadStream(file, {start,end});
  stream.on('error', () => response.destroy());
  response.on('close', () => stream.destroy());
  stream.pipe(response);
}

const server = http.createServer(async (request, response) => {
  try {
    // Only this local studio may launch work on the GPU.
    if (request.headers.host !== host + ':' + port) return json(response,403,{message:'请从本地放映室访问'});
    const path = decodeURIComponent(new URL(request.url, origin).pathname);
    if (path === '/api/export' && request.method === 'POST') {
      if ((request.headers.origin && request.headers.origin !== origin) ||
          request.headers['content-type']?.split(';')[0] !== 'application/json') {
        return json(response,403,{message:'请从本地放映室导出'});
      }
      let body = '';
      for await (const chunk of request) {
        body += chunk;
        if (body.length > 512) return json(response,413,{message:'请求过长'});
      }
      const {scope} = JSON.parse(body);
      if (!['intro','opening','chorus','verse2','rap','bridge','finale','outro','credits','full'].includes(scope)) return json(response,400,{message:'请选择有效的导出范围'});
      if (job.state === 'running') return json(response,409,job);
      controller = new AbortController();
      job = {state:'running', scope, frame:0, total:0};
      json(response,202,job);
      renderMovie(scope, data => Object.assign(job,data), controller.signal)
        .then(filename => { job = {...job,state:'done',url:'/exports/' + encodeURIComponent(filename)}; })
        .catch(error => { job = {...job,state:'failed',message:'导出失败。' + error.message}; });
      return;
    }
    if (!['GET','HEAD'].includes(request.method)) return json(response,405,{message:'不支持该方法'});
    if (path === '/api/export') return json(response,200,job);
    const relative = path === '/' ? 'index.html' : path.slice(1);
    if (relative.startsWith('exports/') && /^exports\/[^/.][^/]*\.mp4$/.test(relative)) {
      return await serveFile(request,response,join(exportDir,basename(relative)),true);
    }
    const asset = /^(scenes|assets(?:\/vendor)?)\/[\w.-]+\.(js|css|svg|txt)$/.test(relative);
    if (!files.has(relative) && !asset) return json(response,404,{message:'文件不存在'});
    return await serveFile(request,response,join(root,relative),false);
  } catch (error) {
    if (!response.headersSent) json(response,error.code === 'ENOENT' ? 404 : 400,{message:'无法读取请求或文件'});
    else response.destroy();
  }
});

function openStudio() {
  if (process.argv.includes('--open')) spawn('open',[origin],{stdio:'ignore'}).on('error',() => {});
}
server.once('error', async error => {
  if (error.code === 'EADDRINUSE') {
    try {
      const r = await fetch(origin + '/api/export');
      if ((await r.json()).state) { openStudio(); return; }
    } catch {}
  }
  console.error(error.message); process.exitCode = 1;
});
server.listen(port, host, () => {
  console.log('MV 放映室 ' + origin + '\n成片将保存到 ' + exportDir);
  openStudio();
});
for (const signal of ['SIGTERM','SIGINT']) process.once(signal, () => {
  controller?.abort();
  server.close();
  server.closeAllConnections();
});
