(function () {
  /* Size bars on a kB axis. The dashed lines are the two budgets; the stacked top bar is the initial total, split by part. */
  const LIMITS = [{ at: 500, label: 'warn 500 kB', tone: 'warn' }, { at: 1000, label: 'error 1 MB', tone: 'bad' }];
  const MAIN = { k: 'm', label: 'main.js', start: 0, end: 240, kind: 'js' };
  const CSS = { k: 'c', label: 'styles.css', start: 240, end: 270, kind: 'css' };
  const bars = (parts, lazy) => [{ k: 'all', label: 'initial total', start: 0, note: parts[parts.length - 1].end + ' kB',
    segs: parts.map((p) => ({ k: p.k, v: p.end - p.start, kind: p.kind })) }].concat(parts, lazy || []);
  const INIT = (v, tone) => ({ label: 'initial kB (sample)', value: v, tone });

  AFG.lesson({
    id: 'cli-budgets',
    lead: 'A <b>budget</b> is a size limit in <code>angular.json</code> that <code>ng build</code> checks on every production build: past the warning size you get a warning, past the error size the build fails. <code>--stats-json</code> then tells you <i>what</i> made the bundle grow.',
    why: 'Bundles grow one innocent import at a time, and nobody notices until the app is slow on a phone. A budget turns "the app got heavier" into a failed CI build on the exact pull request that did it, while the fix is still one line.',

    visual: {
      captions: [
        'Healthy start: the initial bundle (the code every visitor downloads first) is well under both default budgets, shown as the two dashed lines; the top bar adds up the parts below it (all sizes are samples).',
        'A dashboard imports a chart library eagerly, so initial crosses 500 kB: the build still succeeds but prints a warning.',
        'Someone adds a whole date library with every locale, initial passes 1 MB and the build fails, so this change cannot ship.',
        '<code>ng build --stats-json</code> plus the esbuild analyzer shows the culprits; swapping the date library for <code>Intl</code> brings the total down.',
        'Lazy-load the dashboard route and the chart moves to its own chunk, which no longer counts toward <code>initial</code>; it gets its own per-file budget instead.'
      ],
      steps: [
        { total: 1400, unit: 'kB', axis: 'size of the initial download', limits: LIMITS, meters: [INIT(270, 'good'), { label: 'build', value: 'ok', tone: 'good' }],
          bars: bars([MAIN, CSS]) },
        { meters: [INIT(560, 'warn'), { label: 'build', value: 'warning', tone: 'warn' }],
          bars: bars([MAIN, CSS, { k: 'ch', label: 'chart lib', start: 270, end: 560, kind: 'defer', note: 'eager' }]) },
        { meters: [INIT(1080, 'bad'), { label: 'build', value: 'failed', tone: 'bad' }],
          bars: bars([MAIN, CSS, { k: 'ch', label: 'chart lib', start: 270, end: 560, kind: 'defer', note: 'eager' }, { k: 'dt', label: 'date lib', start: 560, end: 1080, kind: 'bad', note: 'all locales' }]) },
        { meters: [INIT(600, 'warn'), { label: 'build', value: 'warning', tone: 'warn' }],
          bars: bars([MAIN, CSS, { k: 'ch', label: 'chart lib', start: 270, end: 560, kind: 'defer', note: 'eager' }, { k: 'dt', label: 'date lib', start: 560, end: 600, kind: 'render', note: 'Intl' }]) },
        { meters: [INIT(310, 'good'), { label: 'build', value: 'ok', tone: 'good' }],
          bars: bars([MAIN, CSS, { k: 'dt', label: 'date lib', start: 270, end: 310, kind: 'render', note: 'Intl' }], [{ k: 'ch', label: 'chart (lazy)', start: 0, end: 290, kind: 'net', note: 'own chunk' }]) }
      ]
    },

    code: [
      { label: 'AngularJS era (webpack 4)', lang: 'js', src: `// AngularJS has no CLI; bundled apps used webpack's performance hints
module.exports = {
  entry: './app/app.module.js',
  performance: {
    hints: 'error',               // fail the build instead of warning
    maxEntrypointSize: 512000,    // bytes, everything needed to start
    maxAssetSize: 256000          // bytes, any single file
  }
};` },
      { label: 'Angular v22 budgets', lang: 'json', src: `"configurations": {
  "production": {
    "budgets": [
      { "type": "initial", "maximumWarning": "500kB", "maximumError": "1MB" },
      { "type": "anyComponentStyle", "maximumWarning": "4kB", "maximumError": "8kB" },
      { "type": "anyScript", "maximumWarning": "150kB", "maximumError": "300kB" },
      { "type": "bundle", "name": "styles", "maximumWarning": "60kB" },
      { "type": "initial", "baseline": "300kB", "maximumWarning": "10%", "maximumError": "20%" }
    ]
  }
}` },
      { label: 'Build output (sample)', lang: 'sh', src: `$ ng build
Initial chunk files   | Names         |  Raw size | Estimated transfer size
main-HASH.js          | main          | 1.05 MB   |               281.40 kB
styles-HASH.css       | styles        | 30.10 kB  |                 5.20 kB

▲ [WARNING] Module 'moment' used by 'src/app/dashboard/dashboard.ts' is not ESM
✘ [ERROR] bundle initial exceeded maximum budget.
  Budget 1.00 MB was not met by 80.10 kB with a total of 1.08 MB.` },
      { label: 'The fix: lazy route + @defer', lang: 'ts', src: `// app.routes.ts: the dashboard (and its chart import) becomes a lazy chunk
export const routes: Routes = [
  { path: 'dashboard', loadComponent: () => import('./dashboard/dashboard').then(m => m.Dashboard) }
];

// or keep the route eager and defer just the heavy part of the template:
// @defer (on viewport) { <app-sales-chart /> } @placeholder { <p>Chart…</p> }` },
      { label: 'Find the culprit', lang: 'sh', src: `ng build --stats-json
# writes browser-stats.json next to the output
# open https://esbuild.github.io/analyze/ and drop the file in:
# a treemap of every module and how many bytes it adds` }
    ],

    commands: [
      { cmd: 'ng build', why: 'Budgets live in the <code>production</code> configuration, which a plain <code>ng build</code> uses. A budget error exits non-zero, so CI stops the merge.' },
      { cmd: 'ng build --stats-json', why: 'Writes <code>browser-stats.json</code> (plus <code>server-stats.json</code> with SSR). The bundle table tells you the total; this file tells you which import caused it.' },
      { cmd: 'ng build -c development', why: 'Development has no budgets and no minification, so it is the wrong build to judge size with. Sizes there look several times bigger than production.' },
      { cmd: 'npx source-map-explorer dist/my-app/browser/main-*.js', why: 'An alternative analyzer that reads source maps instead of a stats file. Needs <code>"sourceMap": true</code> for that build, so do it on a throwaway build.' }
    ],

    tips: [
      'Tighten the <code>initial</code> budget to just above today\'s size, not the 1 MB default. <b>Why:</b> with a lot of headroom, a 200 kB regression slips through without even a warning.',
      'Use <code>baseline</code> with percentages (<code>"maximumWarning": "10%"</code>) when you want "no more than 10% growth". <b>Why:</b> a fixed number goes stale; a percentage of a recorded baseline catches relative growth. Update the baseline when you accept a change on purpose.',
      'Add an <code>anyScript</code> budget once you lazy-load. <b>Why:</b> lazy chunks don\'t count toward <code>initial</code>, so a 900 kB lazy chunk passes the initial budget but still makes that page slow to open.',
      'Read the "is not ESM" warning as a size warning too. <b>Why:</b> CommonJS packages can\'t be tree-shaken well, so you ship the whole library. Prefer an ESM build (for example <code>lodash-es</code>), or list the package in <code>allowedCommonJsDependencies</code> only once you accept the cost.',
      'Keep <code>anyComponentStyle</code> on. <b>Why:</b> a component that <code>@import</code>s a whole CSS framework copies it into its own styles; the 4 kB/8 kB default catches that immediately.'
    ],

    gotcha: 'Raising <code>maximumError</code> to make a red build green is the most common "fix". It hides the regression instead of removing it. Run <code>--stats-json</code> first; usually one import (a full icon set, a locale bundle, a chart library on the first page) is the cause and can be lazy-loaded or swapped.',

    quiz: [
      { q: 'The initial bundle is 620 kB with the default budgets. What does ng build do?', options: ['Fails the build', 'Silently succeeds', 'Succeeds and prints a budget warning', 'Splits the bundle automatically'], answer: 2, why: 'The default initial budget warns at 500 kB and errors at 1 MB, so 620 kB is a warning.' },
      { q: 'You move a heavy page behind loadComponent. Which budget type still catches that chunk if it grows to 900 kB?', options: ['anyScript', 'initial', 'anyComponentStyle', 'none, lazy chunks are never checked'], answer: 0, why: 'Lazy chunks are not part of initial. anyScript (or a bundle budget for a named bundle) checks each script file on its own.' },
      { q: 'What does ng build --stats-json give you?', options: ['A smaller bundle', 'A stats file you can load into a bundle analyzer to see which modules take the space', 'A list of failing tests', 'Gzip files for the server'], answer: 1, why: 'It changes nothing about the output. It records what went into each bundle so you can find the import to remove or lazy-load.' }
    ]
  });
})();
