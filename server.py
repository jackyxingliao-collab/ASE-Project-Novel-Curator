import json
import os
from http.server import HTTPServer, SimpleHTTPRequestHandler

import db

PORT = int(os.environ.get('PORT', 8000))
BASE_DIR = os.path.dirname(os.path.abspath(__file__))


class CuratorHTTPRequestHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def _send_json_response(self, status_code, payload):
        self.send_response(status_code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
        self.wfile.write(json.dumps(payload, ensure_ascii=False).encode('utf-8'))

    def _read_json_body(self):
        content_length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(content_length).decode('utf-8')
        return json.loads(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def do_GET(self):
        if self.path == '/api/users':
            try:
                users = db.list_users()
                self._send_json_response(200, {'users': users})
            except Exception as exc:
                self._send_json_response(500, {'success': False, 'error': str(exc)})
            return

        if self.path == '/api/novel-likes':
            try:
                likes = db.get_all_novel_likes()
                self._send_json_response(200, {'likes': likes})
            except Exception as exc:
                self._send_json_response(500, {'success': False, 'error': str(exc)})
            return

        super().do_GET()

    def do_POST(self):
        if self.path == '/api/login':
            try:
                payload = self._read_json_body()
                user, error = db.authenticate_user(
                    payload.get('email', ''),
                    payload.get('password', ''),
                )
                if error:
                    self._send_json_response(401, {'success': False, 'error': error})
                    return
                self._send_json_response(200, {'success': True, 'user': user})
            except Exception as exc:
                self._send_json_response(400, {'success': False, 'error': str(exc)})

        elif self.path == '/api/save-user':
            try:
                payload = self._read_json_body()
                saved = db.save_user_data(
                    payload.get('userId'),
                    payload.get('displayName', 'User'),
                    payload.get('email', ''),
                    payload.get('data'),
                )
                if saved:
                    self._send_json_response(200, {'success': True, 'message': 'Saved to SQLite database'})
                else:
                    self._send_json_response(400, {'success': False, 'error': 'Missing userId'})
            except Exception as exc:
                self._send_json_response(400, {'success': False, 'error': str(exc)})

        elif self.path == '/api/register':
            try:
                payload = self._read_json_body()
                new_user, error = db.register_user(
                    payload.get('id'),
                    payload.get('displayName', ''),
                    payload.get('email', ''),
                    payload.get('password', ''),
                    payload.get('data'),
                )
                if error:
                    self._send_json_response(400, {'success': False, 'error': error})
                    return
                self._send_json_response(200, {'success': True, 'user': new_user})
            except Exception as exc:
                self._send_json_response(400, {'success': False, 'error': str(exc)})

        elif self.path == '/api/recommend-novel':
            try:
                payload = self._read_json_body()
                novel_id = payload.get('novelId')
                if not novel_id:
                    self._send_json_response(400, {'success': False, 'error': 'Missing novelId'})
                    return
                likes_count = db.mark_novel_read(
                    payload.get('userId'),
                    novel_id,
                    bool(payload.get('recommend')),
                )
                self._send_json_response(200, {
                    'success': True,
                    'novelId': novel_id,
                    'likesCount': likes_count,
                })
            except Exception as exc:
                self._send_json_response(400, {'success': False, 'error': str(exc)})

        else:
            self.send_error(404, 'Endpoint not found')


def run(server_class=HTTPServer, handler_class=CuratorHTTPRequestHandler, port=PORT):
    db.init_db()
    server_address = ('', port)
    httpd = server_class(server_address, handler_class)
    print(f'Novel Curator server running at http://localhost:{port}/')
    print(f'User data is stored in SQLite database: {db.DB_FILE}')
    print('Press Ctrl+C to stop.')
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print('\nShutting down server.')
        httpd.server_close()


if __name__ == '__main__':
    run()
