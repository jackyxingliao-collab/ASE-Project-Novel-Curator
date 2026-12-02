# Novel Curator

Novel Curator is an interactive web app for reviewing novels, discovering personalized recommendations, and building a personal shortlist.

## Running the project

No package installation or external dependencies are required.

### Option 1: Python Backend Server (Recommended)
Runs the application with direct live persistence to `data/users.json`:

```powershell
python server.py
```

### Option 2: Static HTTP Server
Runs the application using a static file server with browser `localStorage` persistence:

```powershell
py -m http.server 8000
```

After starting either server, open `http://localhost:8000` in your browser.

## Structure

```text
index.html       Page structure & recommendation UI
styles.css       Responsive interface, badges, and taste profile styling
app.js           Recommendation algorithm, preference weighting, filters, sessions
server.py        Lightweight HTTP & API server (persists live data to data/users.json)
data/
├── novels.json  Novel catalog (genres, tags, authors, status, synopsis, covers)
└── users.json   Account database, preference weights, and user data seed
```

## Features

- **Personalized Recommendation Algorithm**:
  - Dynamically weights genres, tags, authors, and publication status based on user actions.
  - Shortlisting a novel boosts related attributes (+3.0 genre, +1.2 tag, +2.5 author); skipping applies a balanced negative penalty.
  - Dynamically re-ranks the remaining candidate queue in real time so the highest-affinity novels appear first.
- **Match Percentage & Explainability**:
  - Displays a dynamic match badge (e.g. `95% Match`) on novel cards.
  - Explains the recommendation reason (e.g. `⭐ Recommended based on: Fantasy, Cultivation`).
- **Live Taste Profile**:
  - Displays your top weighted tastes in the sidebar with live points.
  - Includes a "Reset" button to clear learned preferences and re-train anytime.
- **Sort Mode Toggle**:
  - Switch between `✨ Top Recommendations` (weighted algorithm) and `Default Catalog Order`.
- **Search & Filter**: Search by title or author, and filter by genre and status.
- **Novel Evaluation**: Review candidates one by one with Skip and Shortlist actions.
- **Shortlist & Preference Persistence**: Shortlisted novels, preference weights, review counts, and skipped items persist across page reloads (F5).
- **Candidate Queue Management**: Already-shortlisted and skipped novels are automatically excluded from the candidate cards.
- **Session Restart**: Reset skipped novels for active filters to re-evaluate them while keeping your shortlisted collection and learned preferences intact.
- **Account Management**: Supports demo login (`demo@example.com` / `demo`) and new account registration with password storage.
- **Resilient Data Normalization**: JavaScript normalizes missing dataset fields and ignores non-object entries instead of halting.

## User Data & Storage

`data/users.json` serves as the central account and user data store.

- **When running with `server.py`**: All user actions (shortlisting, skipping, preference weight updates, registering new accounts) are automatically synced and saved directly to `data/users.json` on disk in real time.
- **When running with `py -m http.server`**: The app gracefully falls back to browser `localStorage` under keys `novel-curator:users` and `novel-curator:<userId>`.

Demo login credentials:
- **Email**: `demo@example.com`
- **Password**: `demo`

> [!NOTE]
> Authentication is designed for interface testing and local demonstration; passwords are not encrypted for production use.
