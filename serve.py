# -*- coding: utf-8 -*-
"""本地预览服务：支持 HTTP Range，适合播放较大的开屏视频。

用法：
    python serve.py            # 默认 8899 端口
    python serve.py 8000       # 指定端口

启动后打开：
    http://127.0.0.1:8899/index.html
    http://127.0.0.1:8899/map/index.html

说明：
    Python 自带的 `python -m http.server` 对视频拖动进度支持不稳定。
    使用本脚本可返回 206 Partial Content，便于浏览器按需加载视频片段。
"""
import os
import re
import sys
import http.server
import socketserver

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8899


class RangeHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        self.send_header('Accept-Ranges', 'bytes')
        super().end_headers()

    def do_GET(self):
        rng = self.headers.get('Range')
        if not rng:
            return super().do_GET()

        path = self.translate_path(self.path)
        if os.path.isdir(path):
            return super().do_GET()
        try:
            f = open(path, 'rb')
        except OSError:
            return super().do_GET()

        size = os.fstat(f.fileno()).st_size
        match = re.match(r'bytes=(\d*)-(\d*)', rng)
        if not match:
            f.close()
            return super().do_GET()

        start = int(match.group(1)) if match.group(1) else 0
        end = int(match.group(2)) if match.group(2) else size - 1
        end = min(end, size - 1)
        if start > end:
            f.close()
            self.send_error(416)
            return

        length = end - start + 1
        self.send_response(206)
        self.send_header('Content-Type', self.guess_type(path))
        self.send_header('Content-Range', 'bytes %d-%d/%d' % (start, end, size))
        self.send_header('Content-Length', str(length))
        self.end_headers()
        try:
            f.seek(start)
            remaining = length
            while remaining > 0:
                chunk = f.read(min(65536, remaining))
                if not chunk:
                    break
                self.wfile.write(chunk)
                remaining -= len(chunk)
        except (BrokenPipeError, ConnectionResetError):
            pass
        finally:
            f.close()

    def log_message(self, fmt, *args):
        pass


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


if __name__ == '__main__':
    with Server(('127.0.0.1', PORT), RangeHandler) as httpd:
        print('serving %s at http://127.0.0.1:%d/' % (ROOT, PORT))
        print('open http://127.0.0.1:%d/index.html' % PORT)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass
