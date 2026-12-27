"""Serve only the bundled studio, on this computer."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser

class Studio(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                      '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.webp': 'image/webp'}

    def send_head(self):
        if self.headers.get('Host') != '127.0.0.1:48731':
            self.send_error(403)
            return
        return super().send_head()

    def list_directory(self, path):
        self.send_error(404)

    def log_message(self, *args):
        pass

if __name__ == '__main__':
    handler = partial(Studio, directory=str(Path(__file__).resolve().parent / 'studio'))
    with ThreadingHTTPServer(('127.0.0.1', 48731), handler) as server:
        url = 'http://127.0.0.1:48731/model-studio.html'
        print('Model Studio —', url, '\nPress Ctrl+C to quit.')
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
