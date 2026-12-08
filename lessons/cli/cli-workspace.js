(function () {
  /* The CLI on top, two apps in the middle row, two libraries below; edges = "imports". */
  const CLI = (s, label, val) => ({ k: 'cli', x: 300, y: 40, w: 230, h: 48, label, val, s, shape: 'pill' });
  const P = (k, x, y, label, s, val) => ({ k, x, y, w: 160, h: 52, label, val, s });
  const shop = (s, val) => P('shop', 150, 165, 'shop (app)', s, val);
  const admin = (s, val) => P('admin', 450, 165, 'admin (app)', s, val);
  const ui = (s, val) => P('ui', 150, 300, 'ui-kit (lib)', s, val);
  const api = (s, val) => P('api', 450, 300, 'api-client', s, val);
  const LIBS = (n) => ({ label: 'libs built', value: n + '/2', tone: n === 2 ? 'good' : 'warn' });
  const deps = (s) => [{ from: 'shop', to: 'ui', s }, { from: 'shop', to: 'api', s }, { from: 'admin', to: 'ui', s }];

  AFG.lesson({
    id: 'cli-workspace',
    lead: 'One <code>angular.json</code> can hold several <b>projects</b>: apps and libraries side by side under <code>projects/</code>, sharing one <code>node_modules</code> and one Angular version. Commands then need to know which project you mean, and libraries have to be built before the apps that import them.',
    why: 'Copy-pasting shared code into two apps means fixing every bug twice, and the copies drift apart. Separate repos per library mean publishing and bumping versions for every small change. A workspace keeps both apps on the same library source and the same Angular version, at the price of a build order you need to know.',

    visual: {
      captions: [
        'An empty workspace now holds two apps and two libraries; arrows show which project imports which.',
        'Plain <code>ng build</code> at the root stops: four projects have a build target, and v22 has no <code>defaultProject</code> to guess from.',
        'Building <code>shop</code> first fails because its imports resolve through tsconfig <code>paths</code> to <code>dist/ui-kit</code>, which doesn\'t exist yet.',
        'Build the libraries first; each lands in <code>dist/</code> as a real package.',
        'Now both apps build against the same library output.',
        'Day to day: a watching library build plus <code>ng serve</code> for the app, so a library edit reloads the app.'
      ],
      steps: [
        { h: 360, meters: [{ label: 'projects', value: 4, tone: 'good' }, LIBS(0)],
          nodes: [CLI('dim', 'angular.json', 'projects/'), shop(''), admin(''), ui(''), api('')], edges: deps('') },
        { meters: [{ label: 'projects', value: 4, tone: 'good' }, LIBS(0)],
          nodes: [CLI('bad', 'ng build', 'which project?'), shop('hot'), admin('hot'), ui('hot'), api('hot')],
          edges: [{ from: 'cli', to: 'shop', s: 'bad' }, { from: 'cli', to: 'admin', s: 'bad' }].concat(deps('dim')) },
        { nodes: [CLI('hot', 'ng build shop', 'TS2307'), shop('bad', 'build failed'), admin(''), ui('bad', 'no dist/ui-kit'), api('bad', 'no dist/')],
          edges: [{ from: 'cli', to: 'shop', s: 'pulse' }, { from: 'shop', to: 'ui', s: 'bad' }, { from: 'shop', to: 'api', s: 'bad' }, { from: 'admin', to: 'ui', s: 'dim' }] },
        { meters: [{ label: 'projects', value: 4, tone: 'good' }, LIBS(2)],
          nodes: [CLI('hot', 'ng build ui-kit …', 'then api-client'), shop('', 'waiting'), admin('', 'waiting'), ui('ok', 'dist/ui-kit'), api('ok', 'dist/api-client')],
          edges: [{ from: 'cli', to: 'ui', s: 'pulse' }, { from: 'cli', to: 'api', s: 'pulse' }].concat(deps('dim')) },
        { nodes: [CLI('ok', 'ng build shop …', 'then admin'), shop('ok', 'dist/shop'), admin('ok', 'dist/admin'), ui('ok', 'dist/ui-kit'), api('ok', 'dist/api-client')],
          edges: [{ from: 'cli', to: 'shop', s: 'pulse' }, { from: 'cli', to: 'admin', s: 'pulse' }].concat(deps('flow')) },
        { nodes: [CLI('hot', 'ng serve shop', '+ ui-kit --watch'), shop('hot', 'reloads'), admin(''), ui('hot', 'rebuilt on save'), api('ok', 'dist/api-client')],
          edges: [{ from: 'ui', to: 'shop', s: 'pulse', label: 'new dist' }, { from: 'cli', to: 'shop', s: 'flow' }, { from: 'shop', to: 'api' }, { from: 'admin', to: 'ui', s: 'dim' }] }
      ]
    },

    code: [
      { label: 'AngularJS era (gulp, shared folder)', lang: 'js', src: `// gulpfile.js: two apps share common/ by concatenating it into each bundle
const { src, dest, parallel } = require('gulp');
const concat = require('gulp-concat');

const app = (name) => function bundle() {
  return src(['common/**/*.module.js', 'common/**/*.js', \`apps/\${name}/**/*.js\`])
    .pipe(concat(\`\${name}.js\`))
    .pipe(dest('dist'));
};

// no build order to manage, but also no boundaries:
// any app file can reach into any common/ file
exports.build = parallel(app('shop'), app('admin'));` },
      { label: 'angular.json (v22)', lang: 'json', src: `{
  "$schema": "./node_modules/@angular/cli/lib/config/schema.json",
  "version": 1,
  "newProjectRoot": "projects",
  "projects": {
    "shop":       { "projectType": "application", "root": "projects/shop",  "sourceRoot": "projects/shop/src",  "architect": { "build": {}, "serve": {}, "test": {} } },
    "admin":      { "projectType": "application", "root": "projects/admin", "sourceRoot": "projects/admin/src", "architect": { "build": {}, "serve": {}, "test": {} } },
    "ui-kit":     { "projectType": "library", "root": "projects/ui-kit",     "architect": { "build": {}, "test": {} } },
    "api-client": { "projectType": "library", "root": "projects/api-client", "architect": { "build": {}, "test": {} } }
  }
}
// target bodies trimmed; no "defaultProject": commands get the project from an argument,
// from the folder you run them in, or from being the only project with that target` },
      { label: 'Setup and build order', lang: 'sh', src: `ng new acme --no-create-application   # workspace only, no src/
cd acme
ng generate application shop
ng generate application admin
ng generate library ui-kit
ng generate library api-client

# libraries first: apps resolve them from dist/ through tsconfig "paths"
ng build ui-kit
ng build api-client
ng build shop
ng build admin

# package.json
#   "build:libs": "ng build ui-kit && ng build api-client",
#   "build":      "npm run build:libs && ng build shop && ng build admin"` },
      { label: 'Which project? (sample output)', lang: 'sh', src: `$ ng build
Error: Cannot determine project for command.
This is a multi-project workspace and more than one project supports this command. Run "ng build [project]" to execute the command for a specific project or change the current working directory to a project directory.

Available projects are:
- admin
- api-client
- shop
- ui-kit

$ ng generate component cart
Error: ... Use the "--project" option to specify a project or change the current working directory to a project directory.

$ ng generate component cart --project shop
CREATE projects/shop/src/app/cart/cart.ts (190 bytes)` }
    ],

    commands: [
      { cmd: 'ng new acme --no-create-application', why: 'Creates the workspace without a root app. Every app then lives under <code>projects/</code> the same way, instead of one special app in <code>src/</code> and the rest elsewhere.' },
      { cmd: 'ng generate application admin', why: 'Adds a second app with its own build, serve and test targets, sharing <code>node_modules</code> and the Angular version with the first.' },
      { cmd: 'ng build ui-kit && ng build shop', why: 'Libraries first. The app imports <code>ui-kit</code> through tsconfig <code>paths</code> pointing at <code>dist/ui-kit</code>, so an unbuilt library is a "Cannot find module" error.' },
      { cmd: 'ng generate component cart --project shop', why: 'Generators take <code>--project</code>. Without it, in a multi-project workspace you get an error, or the file lands in whichever project your current folder belongs to.' },
      { cmd: 'ng run shop:build:production', why: 'The long form <code>project:target:configuration</code> works for every target, including custom ones, which is handy in CI scripts.' },
      { cmd: 'ng serve admin --port 4300', why: 'Each app has its own dev server. Give the second one another port so both can run at once.' },
      { cmd: 'ng build ui-kit --watch', why: 'Run it in a second terminal next to <code>ng serve shop</code>. Each library save rebuilds <code>dist/ui-kit</code>, and the app reloads with the change.' }
    ],

    tips: [
      'Let apps depend on libraries, never on each other. <b>Why:</b> once <code>admin</code> imports from <code>shop</code>, you can\'t build, test or deploy one without the other, and the workspace has quietly become one app.',
      'Write the build order down as npm scripts. <b>Why:</b> the CLI doesn\'t work out that <code>shop</code> needs <code>ui-kit</code> built first. A script makes CI and new teammates run the same order.',
      'Run commands from inside a project folder for less typing. <b>Why:</b> the CLI picks the project from your current folder, so <code>cd projects/shop</code> then <code>ng test</code> tests only that project.',
      'Keep one Angular version for the whole workspace and update it with one <code>ng update</code>. <b>Why:</b> apps and libraries share <code>node_modules</code>, so a project "staying on v21" is not possible here; plan updates for every project together.'
    ],

    gotcha: 'Old guides say to set <code>"defaultProject"</code> in <code>angular.json</code>. v22\'s workspace schema has no such key, so it doesn\'t help. In a workspace with one app and one library, plain <code>ng build</code> already fails with "Cannot determine project for command.", because the library has a <code>build</code> target too. Name the project (<code>ng build shop</code>) in scripts and CI.',

    quiz: [
      { q: 'A workspace has the app shop and the library ui-kit. You run ng build at the root. What happens?', options: ['It builds shop because apps come first', 'It builds both in dependency order', 'It fails with "Cannot determine project for command." and lists the projects', 'It builds whatever defaultProject says'], answer: 2, why: 'Both projects have a build target and nothing picks one. Name the project, or run the command from inside its folder.' },
      { q: 'On a fresh checkout, ng build shop fails with "Cannot find module \'ui-kit\'". What is the fix?', options: ['Run ng build ui-kit first', 'Add ui-kit to package.json dependencies', 'Delete the tsconfig paths entry', 'Run ng add ui-kit'], answer: 0, why: 'tsconfig paths map ui-kit to dist/ui-kit, the built package. It exists only after the library has been built.' },
      { q: 'How do you add a component to the admin app from the workspace root?', options: ['ng generate component cart admin', 'ng generate component cart --project admin', 'ng build admin --generate cart', 'Set defaultProject to admin'], answer: 1, why: 'Generators take --project. Architect commands such as build and serve take the project as an argument instead (ng build admin).' }
    ]
  });
})();
