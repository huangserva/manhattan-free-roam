"""Read-only loopback viewer for a local production build. Python 3.9+."""
import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import mimetypes
from pathlib import Path
import shutil
import webbrowser
import subprocess
import sys
from urllib.parse import urlsplit, parse_qs, unquote

tools = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description='Manhattan local visual comparison')
parser.add_argument('--root', type=Path, default=tools.parents[1]/'dist')
parser.add_argument('--no-open', action='store_true')
parser.add_argument('--winter', action='store_true', help='Start the live West 50th Street experience')
args = parser.parse_args()
root = args.root.resolve()
index = root/'index.html'
if not index.is_file():
    raise SystemExit('请先在游戏副本目录用 npm run build 构建本地版本。')
markup = index.read_text(encoding='utf-8')
panel = (tools/'inspect.html').read_text(encoding='utf-8')
page = markup.replace('</body>',panel + '\n</body>').encode()
files = {}
for location in ['assets','models','island']:
    for f in (root/location).rglob('*'):
        if f.is_file() and not f.is_symlink() and root in f.resolve().parents:
            files['/'+f.relative_to(root).as_posix()] = f
files['/city.json'] = root/'city.json'
types = {'.js':'text/javascript','.json':'application/json','.glb':'model/gltf-binary','.bin':'application/octet-stream','.wasm':'application/wasm'}

class Viewer(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    timeout = 20

    def handle(self):
        # Closing a tab can reset an idle keep-alive connection while
        # BaseHTTPRequestHandler waits for another request on that socket.
        try:
            super().handle()
        except (BrokenPipeError, ConnectionResetError):
            self.close_connection = True

    def log_message(self, template, *args):
        if args and len(args)>1 and str(args[1]) not in ('200','304'):
            print(template%args, flush=True)

    def do_GET(self):
        if self.headers.get('Host') != address:
            self.send_error(403)
            return
        url = urlsplit(self.path)
        path = unquote(url.path)
        data = None
        if path in ('/','/index.html'):
            data = page if parse_qs(url.query).get('compare') == ['1'] else markup.encode()
            size=len(data)
            mime='text/html; charset=utf-8'
        elif path in files:
            f=files[path]
            size=f.stat().st_size
            mime=types.get(f.suffix) or mimetypes.guess_type(f.name)[0] or 'application/octet-stream'
        else:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header('Content-Type',mime)
        self.send_header('Content-Length',str(size))
        self.send_header('Cache-Control','no-store' if data else 'private, max-age=3600')
        self.send_header('Cross-Origin-Resource-Policy','same-origin')
        self.send_header('X-Content-Type-Options','nosniff')
        self.end_headers()
        try:
            if data is not None: self.wfile.write(data)
            else:
                with f.open('rb') as src:
                    shutil.copyfileobj(src,self.wfile)
        except (BrokenPipeError,ConnectionResetError):
            pass

with ThreadingHTTPServer(('127.0.0.1',0),Viewer) as httpd:
    address = '127.0.0.1:%d' % httpd.server_port
    url = 'http://' + address + ('/?start=winter&lang=zh' if args.winter else '/?start=xmas&compare=1')
    print(url,flush=True)
    print('只在这台电脑上运行。关闭终端窗口或按 Control + C 退出。',flush=True)
    if not args.no_open:
        opened = False
        if args.winter and sys.platform == 'darwin' and Path('/Applications/Google Chrome.app').is_dir():
            opened = subprocess.run(['/usr/bin/open','-a','Google Chrome',url]).returncode == 0
        if not opened:
            webbrowser.open_new_tab(url)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
