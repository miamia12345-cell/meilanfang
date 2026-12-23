// A small local preview server. The website itself remains a static, movable folder.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const port = 8765;
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.m4a': 'audio/mp4', '.md': 'text/plain; charset=utf-8'
};

http.createServer((request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, {'Allow': 'GET, HEAD'}).end();
    return;
  }
  let relative;
  try { relative = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname).replace(/^\/+/, '') || 'index.html'; }
  catch { response.writeHead(400).end(); return; }
  const file = path.resolve(root, relative);
  if (file !== root && !file.startsWith(root + path.sep)) {
    response.writeHead(403).end();
    return;
  }
  fs.stat(file, (error, stat) => {
    if (error || !stat.isFile()) { response.writeHead(404).end(); return; }
    const headers = {'Content-Type': types[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Accept-Ranges': 'bytes'};
    let start = 0, end = stat.size - 1, code = 200;
    const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range || '');
    if (range) {
      start = Number(range[1]);
      end = range[2] ? Math.min(Number(range[2]), stat.size - 1) : end;
      if (start > end || start >= stat.size) {
        response.writeHead(416, {'Content-Range': `bytes */${stat.size}`}).end();
        return;
      }
      code = 206;
      headers['Content-Range'] = `bytes ${start}-${end}/${stat.size}`;
    }
    headers['Content-Length'] = end - start + 1;
    response.writeHead(code, headers);
    if (request.method === 'HEAD') response.end();
    else fs.createReadStream(file, {start, end}).pipe(response);
  });
}).listen(port, '127.0.0.1', () => {
  console.log(`梅兰芳地图已启动：http://127.0.0.1:${port}/`);
  console.log('关闭这个窗口即可停止本地服务。');
});
