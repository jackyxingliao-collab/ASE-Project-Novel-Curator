# Novel Curator

Novel Curator is an interactive web app for reviewing novels, discovering personalized recommendations, and building a personal shortlist.

## Running Prototype 2

Use the [P2 hybrid guide](../Hien/P2-HYBRID-RUN.md) to run the current Node app, rehearse with Ngan’s catalogue, or deploy.

## Prototype 1 structure

The sections below document the original P1 implementation. The Python backend and its local account fixtures have been archived.

```text
app/
├── index.html       Page structure & recommendation UI
├── styles.css       Responsive interface, badges, and taste profile styling
├── app.js           Recommendation algorithm, filters, and sessions
├── Novel Curator.png
├── backend/
│   ├── server.py    Lightweight HTTP & API server
│   └── db.py        SQLite persistence and account management
└── data/
    ├── novels.json       Novel catalog
    ├── users.json        Seed account data
    ├── sample-novels.json Test data
    └── novel_curator.db  SQLite user database
.github/              GitHub templates
project-notes/        Project overview and recommendation design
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

`app\data\novel_curator.db` is the account and user data store when using the backend.

- **When running with the backend server**: User actions are saved to SQLite in `app\data\novel_curator.db`. `app\data\users.json` provides seed account data.
- **When running with `py -m http.server`**: The app gracefully falls back to browser `localStorage` under keys `novel-curator:users` and `novel-curator:<userId>`.

Demo login credentials:
- **Email**: `demo@example.com`
- **Password**: `demo`

> [!NOTE]
> Authentication is designed for interface testing and local demonstration; passwords are not encrypted for production use.
