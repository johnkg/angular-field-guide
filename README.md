# Angular Field Guide

A static, visual guide to Angular (v22) and AngularJS (1.x). It runs from beginner to advanced across five tracks: AngularJS, Modern Angular, CLI, RxJS and Migration.

Every lesson has an animation you can step through, which shows the difference a command or technique makes. Below the animation is the code for both frameworks.

The plan, decisions and roadmap are in [PLAN.md](PLAN.md).

## Run

There is no build step, no install and no dependencies. Open `index.html` in a browser, or serve the folder:

```powershell
python -m http.server 8767 --directory .
```

Search (press `/`) looks through the full text of every lesson and your own notes. Learned marks, quiz scores, saved lessons, notes and review questions stay in your browser only. Use the Backup page to save them to a file or move them to another computer.

The routes are:

| Route | Shows |
|---|---|
| `#/` | Roadmap |
| `#/lesson/<id>` | One lesson |
| `#/lab` | Visual Lab: every animation primitive with sample data |
| `#/errors[/<code>]` | Error lookup: paste a message or type a code, get the cause and fix |
| `#/bugs[/<id>]` | Spot the bug: click the broken line, then see the fix |
| `#/practice[/<track>]` | Interview practice: explain a topic, then reveal the lesson's Why and Gotcha |
| `#/review` | Quiz questions and bugs you missed, asked again after 1, 3, 7 and 14 days |
| `#/backup` | Export your study data to a file, or import one |
| `#/new` | What's new, from `lessons/changelog.js` |

## Add a lesson

1. Copy `lessons/_template.js` to `lessons/<track>/<id>.js`. The `id` must match an entry in `lessons/manifest.js`.
2. Add `<script src="lessons/<track>/<id>.js"></script>` to `index.html`, under that track's comment.
3. Reload. The lesson's nav dot turns solid.

## Check before pushing

```powershell
node tools/check.js
```

If you changed review, backup, the bug challenges or the error lookup, run the tests too:

```powershell
node tools/study.test.js
```

```powershell
node tools/error-lookup.test.js
```

After an engine change, also serve the folder and open `http://localhost:8767/tools/selftest.html`. It plays every lesson animation and checks that each step looks the same when you reach it by stepping, jumping or going back.

The check needs no install. It confirms that:

- every JS file parses
- every script tag points at a real file
- every lesson file is loaded and matches the manifest
- every lesson has a "Why" and valid quiz answers

CI runs the check and the tests, and a failure blocks the deploy.

To check new lesson files before adding their script tags, pass them as arguments (draft mode):

```powershell
node tools/check.js lessons/ng/ng-onpush.js lessons/ng/ng-zoneless.js
```

## Deploy to GitHub Pages

All paths are relative and routing uses the hash (`#/…`), so the site works at `https://<user>.github.io/<repo>/` with no config.

1. Create an **empty** repository on GitHub, for example `angular-field-guide`, with no README or licence.
2. Push this folder:

   ```powershell
   git init -b main
   git add .
   git commit -m "feat: angular field guide scaffold and pilot lessons"
   git remote add origin https://github.com/<user>/angular-field-guide.git
   git push -u origin main
   ```

   Or use one command with the GitHub CLI: `gh repo create angular-field-guide --public --source . --push`

3. On GitHub, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**. This is a one-off step.
4. The **Deploy to GitHub Pages** workflow runs on every push to `main`. It:
   1. runs `tools/check.js` and the tests in `tools/*.test.js`
   2. copies only `index.html`, `css/`, `js/` and `lessons/` into `_site/`
   3. publishes `_site/`

   Docs, tools and notes are not published. Pull requests run the check and tests only.

### Push an update

Once the repository exists, every later update is the same three steps. Run the check first, so a red build never reaches `main`:

```powershell
node tools/check.js
git add -A
git commit -m "feat(lessons): add intermediate lessons"
git push
```

The live site refreshes about a minute after the workflow turns green. If the page still shows old lessons, hard-refresh (Ctrl+F5): GitHub Pages caches files for about 10 minutes.

## Single-file build

```powershell
node tools/build-artifact.js
```

This writes `dist/angular-field-guide.html` with all CSS and JS inlined.
