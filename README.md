# Angular Field Guide

A static, visual guide to Angular (v22) and AngularJS (1.x). It runs from beginner to advanced across five tracks: AngularJS, Modern Angular, CLI, RxJS and Migration.

Every lesson has an animation you can step through, which shows the difference a command or technique makes. Below the animation is the code for both frameworks.

The plan, decisions and roadmap are in [PLAN.md](PLAN.md).

## Run

There is no build step, no install and no dependencies. Open `index.html` in a browser, or serve the folder:

```powershell
python -m http.server 8767 --directory .
```

Search (press `/`) looks through the full text of every lesson. Your learned marks and quiz scores stay in your browser only.

The routes are:

| Route | Shows |
|---|---|
| `#/` | Roadmap |
| `#/lesson/<id>` | One lesson |
| `#/lab` | Visual Lab: every animation primitive with sample data |

## Add a lesson

1. Copy `lessons/_template.js` to `lessons/<track>/<id>.js`. The `id` must match an entry in `lessons/manifest.js`.
2. Add `<script src="lessons/<track>/<id>.js"></script>` to `index.html`, under that track's comment.
3. Reload. The lesson's nav dot turns solid.

## Check before pushing

```powershell
node tools/check.js
```

The check needs no install. It confirms that:

- every JS file parses
- every script tag points at a real file
- every lesson file is loaded and matches the manifest
- every lesson has a "Why" and valid quiz answers

CI runs the same check, and a failure blocks the deploy.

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
   1. runs `tools/check.js`
   2. copies only `index.html`, `css/`, `js/` and `lessons/` into `_site/`
   3. publishes `_site/`

   Docs, tools and notes are not published. Pull requests run the check only.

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
