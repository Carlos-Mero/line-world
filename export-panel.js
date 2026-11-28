'use strict';

if (!frameMode) {
  const form = document.getElementById('export-panel');
  const scope = document.getElementById('export-scope');
  const status = document.getElementById('export-status');
  const download = document.getElementById('export-download');
  const button = form.querySelector('button');
  const requested = new URLSearchParams(location.search).get('scope');
  if (['intro','opening','chorus','verse2','rap','bridge','finale','outro','credits','full'].includes(requested)) scope.value = requested;
  let timer;

  function show(job) {
    clearTimeout(timer);
    const busy = job.state === 'running';
    button.disabled = scope.disabled = busy;
    if (busy) scope.value = job.scope;
    download.hidden = job.state !== 'done';
    if (job.state === 'done') {
      download.href = job.url;
      status.textContent = '成片已保存到项目的 exports 文件夹。';
    } else if (job.state === 'failed') {
      status.textContent = job.message;
    } else if (busy) {
      status.textContent = job.total ? '正在导出 ' + job.frame + ' / ' + job.total + ' 帧' : '正在启动 GPU 渲染器…';
      timer = setTimeout(refresh, 1100);
    }
  }

  async function refresh() {
    try {
      const response = await fetch('/api/export', {cache:'no-store'});
      if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) {
        if (button.disabled) throw new Error();
        return;
      }
      show(await response.json());
    } catch {
      if (button.disabled) {
        status.textContent = '正在重新连接本地导出服务…';
        timer = setTimeout(refresh, 2500);
      }
    }
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (location.protocol === 'file:') {
      status.textContent = '首次导出请双击项目里的「启动导出.command」。服务运行时可直接打开放映室。';
      download.hidden = false;
      download.removeAttribute('download');
      download.href = 'http://127.0.0.1:4319/?scope=' + scope.value;
      download.textContent = '打开放映室';
      return;
    }
    button.disabled = true;
    try {
      const response = await fetch('/api/export', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({scope:scope.value})});
      if (!response.headers.get('content-type')?.includes('application/json')) throw new Error();
      const job = await response.json();
      if (!response.ok && response.status !== 409) throw new Error(job.message);
      show(job);
    } catch (error) {
      button.disabled = false;
      status.textContent = error.message || '请双击项目里的「启动导出.command」以使用本地导出服务。';
    }
  });
  if (location.protocol !== 'file:') refresh();
}
