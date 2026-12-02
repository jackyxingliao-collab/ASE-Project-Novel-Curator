import hashlib
import hmac
import json
import os
import secrets
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_FILE = os.path.join(BASE_DIR, 'data', 'novel_curator.db')
SEED_USERS_FILE = os.path.join(BASE_DIR, 'data', 'users.json')

DEFAULT_USER_DATA = {
    'shortlist': [],
    'evaluatedCount': 0,
    'skippedIds': [],
    'readIds': [],
    'filters': {'genres': [], 'status': 'all', 'search': ''},
    'preferences': {'genres': {}, 'tags': {}, 'authors': {}, 'status': {}},
    'sortMode': 'recommended',
    'updatedAt': None,
}


def utc_now_iso():
    return datetime.now(timezone.utc).isoformat()


@contextmanager
def get_connection(db_path=None):
    resolved_path = db_path or DB_FILE
    os.makedirs(os.path.dirname(resolved_path), exist_ok=True)
    conn = sqlite3.connect(resolved_path)
    conn.row_factory = sqlite3.Row
    conn.execute('PRAGMA foreign_keys = ON;')
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def hash_password(password):
    salt = secrets.token_hex(16)
    digest = hashlib.scrypt(
        password.encode('utf-8'),
        salt=salt.encode('utf-8'),
        n=16384,
        r=8,
        p=1,
    ).hex()
    return f'scrypt${salt}${digest}'


def verify_password(stored_password, candidate_password, user_id=''):
    if user_id == 'demo' and not stored_password:
        return hmac.compare_digest(candidate_password, 'demo')
    if not stored_password:
        return False
    if stored_password.startswith('scrypt$'):
        parts = stored_password.split('$', 2)
        if len(parts) != 3:
            return False
        _, salt, expected_hex = parts
        candidate_hex = hashlib.scrypt(
            candidate_password.encode('utf-8'),
            salt=salt.encode('utf-8'),
            n=16384,
            r=8,
            p=1,
        ).hex()
        return hmac.compare_digest(candidate_hex, expected_hex)
    return hmac.compare_digest(stored_password, candidate_password)


def init_db(db_path=None, seed_path=None):
    resolved_seed = seed_path or SEED_USERS_FILE
    with get_connection(db_path) as conn:
        conn.executescript(
            '''
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                display_name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS user_state (
                user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                evaluated_count INTEGER NOT NULL DEFAULT 0,
                sort_mode TEXT NOT NULL DEFAULT 'recommended',
                filters_json TEXT NOT NULL,
                preferences_json TEXT NOT NULL,
                updated_at TEXT
            );

            CREATE TABLE IF NOT EXISTS shortlist (
                user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                novel_id TEXT NOT NULL,
                title TEXT NOT NULL,
                author TEXT NOT NULL,
                position INTEGER NOT NULL DEFAULT 0,
                PRIMARY KEY (user_id, novel_id)
            );

            CREATE TABLE IF NOT EXISTS skipped_novels (
                user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                novel_id TEXT NOT NULL,
                PRIMARY KEY (user_id, novel_id)
            );

            CREATE TABLE IF NOT EXISTS read_novels (
                user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                novel_id TEXT NOT NULL,
                recommended INTEGER NOT NULL DEFAULT 0,
                read_at TEXT NOT NULL,
                PRIMARY KEY (user_id, novel_id)
            );

            CREATE TABLE IF NOT EXISTS novel_likes (
                novel_id TEXT PRIMARY KEY,
                likes_count INTEGER NOT NULL DEFAULT 0
            );

            CREATE INDEX IF NOT EXISTS idx_users_email_lower ON users(LOWER(email));
            '''
        )

    migrate_seed_json(db_path=db_path, seed_path=resolved_seed)


def migrate_seed_json(db_path=None, seed_path=None):
    seed_path = seed_path or SEED_USERS_FILE
    if not os.path.exists(seed_path):
        return

    try:
        with open(seed_path, 'r', encoding='utf-8') as f:
            payload = json.load(f)
    except Exception as exc:
        print(f'[DB seed warning] Could not read {seed_path}: {exc}')
        return

    seed_users = payload.get('users', [])
    if not isinstance(seed_users, list):
        return

    with get_connection(db_path) as conn:
        for item in seed_users:
            if not isinstance(item, dict) or not item.get('id') or not item.get('email'):
                continue
            existing = conn.execute(
                'SELECT 1 FROM users WHERE id = ? OR LOWER(email) = LOWER(?)',
                (item['id'], item['email']),
            ).fetchone()
            if existing:
                continue

            now = utc_now_iso()
            raw_pw = item.get('password', '')
            if item['id'] == 'demo' and not raw_pw:
                pw_hash = hash_password('demo')
            elif raw_pw:
                pw_hash = hash_password(raw_pw)
            else:
                pw_hash = ''

            conn.execute(
                '''
                INSERT INTO users (id, display_name, email, password_hash, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?)
                ''',
                (
                    item['id'],
                    item.get('displayName', 'User'),
                    item['email'].strip(),
                    pw_hash,
                    now,
                    now,
                ),
            )
            _save_user_state_in_tx(conn, item['id'], item.get('data') or DEFAULT_USER_DATA)


def _save_user_state_in_tx(conn, user_id, data):
    merged = {**DEFAULT_USER_DATA, **(data if isinstance(data, dict) else {})}
    filters = merged.get('filters') or DEFAULT_USER_DATA['filters']
    preferences = merged.get('preferences') or DEFAULT_USER_DATA['preferences']
    evaluated_count = int(merged.get('evaluatedCount') or 0)
    sort_mode = merged.get('sortMode') or 'recommended'
    updated_at = merged.get('updatedAt')

    conn.execute(
        '''
        INSERT INTO user_state (user_id, evaluated_count, sort_mode, filters_json, preferences_json, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET
            evaluated_count = excluded.evaluated_count,
            sort_mode = excluded.sort_mode,
            filters_json = excluded.filters_json,
            preferences_json = excluded.preferences_json,
            updated_at = excluded.updated_at
        ''',
        (
            user_id,
            evaluated_count,
            sort_mode,
            json.dumps(filters, ensure_ascii=False),
            json.dumps(preferences, ensure_ascii=False),
            updated_at,
        ),
    )

    conn.execute('DELETE FROM shortlist WHERE user_id = ?', (user_id,))
    shortlist = merged.get('shortlist') or []
    for pos, novel in enumerate(shortlist):
        if isinstance(novel, dict) and novel.get('id'):
            conn.execute(
                '''
                INSERT OR REPLACE INTO shortlist (user_id, novel_id, title, author, position)
                VALUES (?, ?, ?, ?, ?)
                ''',
                (
                    user_id,
                    novel['id'],
                    novel.get('title', 'Untitled Novel'),
                    novel.get('author', 'Unknown Author'),
                    pos,
                ),
            )

    conn.execute('DELETE FROM skipped_novels WHERE user_id = ?', (user_id,))
    skipped_ids = merged.get('skippedIds') or []
    for novel_id in skipped_ids:
        if isinstance(novel_id, str) and novel_id:
            conn.execute(
                'INSERT OR IGNORE INTO skipped_novels (user_id, novel_id) VALUES (?, ?)',
                (user_id, novel_id),
            )


def _build_user_dict(conn, user_row):
    user_id = user_row['id']
    state_row = conn.execute(
        'SELECT * FROM user_state WHERE user_id = ?',
        (user_id,),
    ).fetchone()

    shortlist_rows = conn.execute(
        'SELECT novel_id, title, author FROM shortlist WHERE user_id = ? ORDER BY position ASC',
        (user_id,),
    ).fetchall()

    skipped_rows = conn.execute(
        'SELECT novel_id FROM skipped_novels WHERE user_id = ?',
        (user_id,),
    ).fetchall()

    read_rows = conn.execute(
        'SELECT novel_id FROM read_novels WHERE user_id = ?',
        (user_id,),
    ).fetchall()

    filters = json.loads(state_row['filters_json']) if state_row else dict(DEFAULT_USER_DATA['filters'])
    preferences = json.loads(state_row['preferences_json']) if state_row else dict(DEFAULT_USER_DATA['preferences'])

    return {
        'id': user_row['id'],
        'displayName': user_row['display_name'],
        'email': user_row['email'],
        'data': {
            'shortlist': [
                {'id': row['novel_id'], 'title': row['title'], 'author': row['author']}
                for row in shortlist_rows
            ],
            'evaluatedCount': state_row['evaluated_count'] if state_row else 0,
            'skippedIds': [row['novel_id'] for row in skipped_rows],
            'readIds': [row['novel_id'] for row in read_rows],
            'filters': filters,
            'preferences': preferences,
            'sortMode': state_row['sort_mode'] if state_row else 'recommended',
            'updatedAt': state_row['updated_at'] if state_row else None,
        },
    }


def list_users(db_path=None):
    with get_connection(db_path) as conn:
        rows = conn.execute('SELECT * FROM users ORDER BY created_at ASC').fetchall()
        return [_build_user_dict(conn, row) for row in rows]


def authenticate_user(email, password, db_path=None):
    cleaned_email = (email or '').strip()
    with get_connection(db_path) as conn:
        row = conn.execute(
            'SELECT * FROM users WHERE LOWER(email) = LOWER(?)',
            (cleaned_email,),
        ).fetchone()
        if not row:
            return None, 'Account not found. Please register first.'
        if not verify_password(row['password_hash'], password or '', row['id']):
            if row['id'] == 'demo':
                return None, 'The demo password is demo.'
            return None, 'Incorrect email or password.'
        return _build_user_dict(conn, row), None


def register_user(user_id, display_name, email, password, data=None, db_path=None):
    cleaned_email = (email or '').strip()
    if not cleaned_email or not display_name:
        return None, 'Display name and email are required.'

    with get_connection(db_path) as conn:
        existing = conn.execute(
            'SELECT 1 FROM users WHERE LOWER(email) = LOWER(?)',
            (cleaned_email,),
        ).fetchone()
        if existing or cleaned_email.lower() == 'demo@example.com':
            return None, 'This email is already registered.'

        now = utc_now_iso()
        pw_hash = hash_password(password) if password else ''
        conn.execute(
            '''
            INSERT INTO users (id, display_name, email, password_hash, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?)
            ''',
            (user_id, display_name.strip(), cleaned_email, pw_hash, now, now),
        )
        _save_user_state_in_tx(conn, user_id, data or DEFAULT_USER_DATA)
        row = conn.execute('SELECT * FROM users WHERE id = ?', (user_id,)).fetchone()
        return _build_user_dict(conn, row), None


def save_user_data(user_id, display_name, email, data, db_path=None):
    if not user_id:
        return False
    now = utc_now_iso()
    with get_connection(db_path) as conn:
        existing = conn.execute('SELECT 1 FROM users WHERE id = ?', (user_id,)).fetchone()
        if not existing:
            conn.execute(
                '''
                INSERT INTO users (id, display_name, email, password_hash, created_at, updated_at)
                VALUES (?, ?, ?, '', ?, ?)
                ''',
                (user_id, display_name or 'User', email or '', now, now),
            )
        else:
            conn.execute(
                'UPDATE users SET updated_at = ? WHERE id = ?',
                (now, user_id),
            )
        _save_user_state_in_tx(conn, user_id, data or DEFAULT_USER_DATA)
    return True


def get_all_novel_likes(db_path=None):
    with get_connection(db_path) as conn:
        rows = conn.execute('SELECT novel_id, likes_count FROM novel_likes').fetchall()
        return {row['novel_id']: row['likes_count'] for row in rows}


def mark_novel_read(user_id, novel_id, recommend, db_path=None):
    if not novel_id:
        return 0
    now = utc_now_iso()
    rec_flag = 1 if recommend else 0
    with get_connection(db_path) as conn:
        already_voted = False
        if user_id:
            existing_read = conn.execute(
                'SELECT recommended FROM read_novels WHERE user_id = ? AND novel_id = ?',
                (user_id, novel_id),
            ).fetchone()
            already_voted = existing_read is not None

        if not already_voted:
            if user_id:
                user_exists = conn.execute('SELECT 1 FROM users WHERE id = ?', (user_id,)).fetchone()
                if user_exists:
                    conn.execute(
                        '''
                        INSERT INTO read_novels (user_id, novel_id, recommended, read_at)
                        VALUES (?, ?, ?, ?)
                        ''',
                        (user_id, novel_id, rec_flag, now),
                    )
            if recommend:
                conn.execute(
                    '''
                    INSERT INTO novel_likes (novel_id, likes_count)
                    VALUES (?, 1)
                    ON CONFLICT(novel_id) DO UPDATE SET
                        likes_count = novel_likes.likes_count + 1
                    ''',
                    (novel_id,),
                )

        row = conn.execute(
            'SELECT likes_count FROM novel_likes WHERE novel_id = ?',
            (novel_id,),
        ).fetchone()
        return row['likes_count'] if row else 0
