# Novel Curator

Novel Curator helps experienced readers of translated web novels decide which unfamiliar titles are worth shortlisting. This is Prototype 1 for the University of Windsor COMP 8117 SPLASH project. The first reader test asks what information helps someone decide whether to try a title.

## Run the app locally

From the repository root, start the backend with Python 3:

```sh
python server.py
```

On Windows, you can also use `py -3 server.py`. Open [the local app](http://localhost:8000/) in your browser. The backend uses Python’s standard library and SQLite. The frontend runs directly in the browser without a build step. Press Ctrl+C in the terminal to stop the server.

## Try Prototype 1

1. Sign in or register a test account. Open a novel card to see its synopsis, tags, and an explanation of the suggested fit.
2. Shortlist a promising title, skip it, or choose **Already Read** and indicate whether you recommend it. **Top Picks** uses these choices to update preference weights and reorder the remaining titles. **Default Order** uses the original catalogue order.
3. Search by title or author, filter by genre or publication status, or open your profile to revisit your shortlist and taste summary.

Useful entry points are `index.html`, `styles.css`, and `app.js` for the reader interface, `server.py` and `db.py` for the API and persistence, and `data/novels.json` for the catalogue. Running the backend saves account state in `data/novel_curator.db`. Use test accounts for development and keep personal reader data out of commits.

## Where the team works

GitHub holds the runnable app, its catalogue, and its version history. For a reader-test round, record the exact Git commit in the matching Drive test record and prototype specification so feedback can be traced to the build readers used.

Use the [project documentation folder](https://drive.google.com/drive/folders/1PUgzISJef30XQXWEBgsZSJJQkJNP8QNe) for requirements and versioned SRS documents, planning and decisions, reader testing and feedback, and the team tracker. Team progress reports and individual reflections live in the [Expert Review folder](https://drive.google.com/drive/folders/1gqp0w0i4raowmOKNcLDb-D78JTYSwSIl).

See [Contributing](CONTRIBUTING.md) for the code-change workflow.
