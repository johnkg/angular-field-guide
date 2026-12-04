AFG.lesson({
  id: 'cli-update',
  lead: '<code>ng update</code> bumps Angular packages <b>and</b> runs the migrations that come with the new version, so your code is rewritten for most breaking changes. You go one major version at a time: v20 to v21, check, then v21 to v22.',
  why: 'Editing <code>package.json</code> by hand only changes the version number. The breaking changes stay in your code and show up as build errors or, worse, as behaviour that quietly changed. <code>ng update</code> applies the fixes the Angular team wrote for each release, which turns days of hunting into a reviewable diff.',

  visual: {
    interval: 2800,
    steps: [
      { caption: 'Start by checking where you are: this project is on v20 and the current release is v22 (all output here is a sample).', title: 'my-app',
        files: ['package.json', 'angular.json', 'src/app/app.ts', 'src/app/user-list/user-list.ts'],
        add: [{ t: 'cmd', text: 'ng version' }, { t: 'out', text: 'Angular CLI       : 20.3.4' }, { t: 'out', text: 'Angular           : 20.3.6' },
          { t: 'out', text: 'Node.js           : 22.14.0' }, { t: 'out', text: 'Package Manager   : npm 10.9.2' }] },
      { caption: '<code>ng update</code> with no arguments changes nothing; it lists what can be updated and the exact command for the <b>next</b> major.',
        add: [{ t: 'cmd', text: 'ng update' }, { t: 'dim', text: 'We analyzed your package.json, there are some packages to update:' },
          { t: 'out', text: '  @angular/cli    20.3.4 -> 21.0.3   ng update @angular/cli@21' },
          { t: 'out', text: '  @angular/core   20.3.6 -> 21.0.2   ng update @angular/core@21' }] },
      { caption: 'Jumping straight to v22 is refused, because each major\'s migrations expect the code shape the previous major left behind.',
        add: [{ t: 'cmd', text: 'ng update @angular/core@22 @angular/cli@22' },
          { t: 'err', text: 'Updating multiple major versions of \'@angular/core\' at once is not supported.' },
          { t: 'err', text: 'Please migrate each major version individually.' }] },
      { caption: 'One major at a time: packages are installed, then the migrations rewrite the highlighted files.',
        add: [{ t: 'cmd', text: 'ng update @angular/core@21 @angular/cli@21' }, { t: 'dim', text: 'Using package manager: npm' },
          { t: 'ok', text: 'UPDATE package.json (1120 bytes)' }, { t: 'ok', text: '✔ Packages successfully installed.' },
          { t: 'dim', text: '** Executing migrations of package \'@angular/core\' **' },
          { t: 'ok', text: '  Migration completed (3 files modified).' },
          { t: 'warn', text: '** Optional migrations of package \'@angular/core\' **' }, { t: 'dim', text: '? Select the migrations that you\'d like to run (Press <space> to select)' }],
        files: ['+ package.json', '+ angular.json', 'src/app/app.ts', '+ src/app/user-list/user-list.ts', '+ src/main.ts'] },
      { caption: 'Prove v21 works before going on: build and test, then commit, so the next migration diff contains only the next major\'s changes.',
        add: [{ t: 'cmd', text: 'ng build && ng test --no-watch' }, { t: 'ok', text: 'Application bundle generation complete. [3.2 seconds]' }, { t: 'ok', text: '      Tests  24 passed (24)' }],
        files: ['package.json', 'angular.json', 'src/app/app.ts', 'src/app/user-list/user-list.ts', 'src/main.ts'] },
      { caption: 'Now repeat for v22: same command, next number, its own migrations.',
        add: [{ t: 'cmd', text: 'ng update @angular/core@22 @angular/cli@22' }, { t: 'ok', text: '✔ Packages successfully installed.' },
          { t: 'dim', text: '** Executing migrations of package \'@angular/core\' **' }, { t: 'ok', text: '  Migration completed (5 files modified).' }],
        files: ['+ package.json', '+ angular.json', '+ src/app/app.ts', '+ src/app/user-list/user-list.ts', 'src/main.ts'] }
    ]
  },

  code: [
    { label: 'AngularJS 1.x (by hand)', lang: 'sh', src: `# no migrations: bump the version, then read the changelog yourself
npm install angular@1.8.3 angular-route@1.8.3 angular-mocks@1.8.3

# every breaking change in CHANGELOG.md / the migration guide is a manual fix,
# e.g. 1.8 jqLite no longer expands self-closing tags:
#   angular.element('<div/><span/>')  used to make 2 elements, now it does not
grep -rn "/>'" app/` },
    { label: 'Angular v22: the safe loop', lang: 'sh', src: `# 1. clean tree, so the migration diff is easy to review
git status

# 2. one major at a time
ng update @angular/core@21 @angular/cli@21
ng build && ng test --no-watch
git commit -am "chore: update to angular 21"

ng update @angular/core@22 @angular/cli@22
ng build && ng test --no-watch

# 3. third-party Angular packages follow the same pattern
ng update @angular/material@22` },
    { label: 'What a migration diff looks like (sample)', lang: 'ts', src: `// package.json
-  "@angular/core": "^20.3.6",
+  "@angular/core": "^21.0.2",

// src/app/user-list/user-list.ts: the migration edits code
// you never opened, so review the diff like any teammate's PR
-  const nav = this.router.getCurrentNavigation();
+  const nav = this.router.currentNavigation();` },
    { label: 'Re-run migrations', lang: 'sh', src: `# packages already on v22, but you reverted the migration commit:
ng update @angular/core --migrate-only --from 21 --to 22

# run one named migration only
ng update @angular/cli --name use-application-builder` }
  ],

  commands: [
    { cmd: 'ng version', why: 'Shows the installed Angular, CLI, Node and TypeScript versions. You need the starting major before you can plan the steps.' },
    { cmd: 'ng update', why: 'Read-only: lists outdated Angular packages and the command to run for each. Nothing is installed or changed.' },
    { cmd: 'ng update @angular/core@22 @angular/cli@22', why: 'Updates core and CLI together and runs their migrations. Updating only one of them leaves mismatched versions that refuse to build.' },
    { cmd: 'ng update @angular/core --migrate-only --from 21 --to 22', why: 'Runs the migrations again without installing anything. Useful when you rolled the code back but kept the new packages.' },
    { cmd: 'ng update @angular/cli --name use-application-builder', why: 'Runs a single named migration, for example an optional one you skipped at the prompt.' },
    { cmd: 'ng update @angular/core --next', why: 'Targets the next pre-release (RC). Try it on a branch to find breakages before the stable version ships.' },
    { cmd: 'ng update @angular/core@22 --force', why: 'Ignores peer dependency mismatches. Last resort only: a library that has not released a v22 build can then break at runtime instead of at install.' },
    { cmd: 'ng update @angular/core@22 --create-commits', why: 'Commits each update and migration separately, so you can review or revert one migration without losing the others.' }
  ],

  tips: [
    'Open <a href="https://angular.dev/update-guide" target="_blank" rel="noopener">angular.dev/update-guide</a> with your from and to versions before you start. <b>Why:</b> it lists the manual steps no migration can do, and the Node and TypeScript versions the new major needs; an old Node fails the install before any migration runs.',
    'Update third-party Angular libraries (Material, NgRx, your UI kit) to the matching major in the same step. <b>Why:</b> a library built for v21 can fail its peer dependency check on v22, and <code>ng update</code> then stops halfway.',
    'Answer the optional-migrations prompt on purpose. <b>Why:</b> optional migrations change style, not correctness (for example builder or API moves). Skipping one is safe, and you can run it later with <code>--name</code>.',
    'Stay on the LTS (v21) only if you must. <b>Why:</b> LTS gets security fixes, but every major you fall behind is another update loop to run later, each with its own migrations.'
  ],

  gotcha: '<code>ng update</code> stops with "Repository is not clean" when you have uncommitted changes. Don\'t reach for <code>--allow-dirty</code>: commit or stash first. Otherwise the migration edits get mixed in with your own, and you can\'t tell which change broke the build.',

  quiz: [
    { q: 'An app is on v20. What is the right way to reach v22?', options: ['ng update @angular/core@22 @angular/cli@22 once', 'Edit package.json to ^22 and run npm install', 'Update to v21 with ng update, check build and tests, then update to v22', 'Delete node_modules and run ng new'], answer: 2, why: 'ng update refuses to skip a major. Each major\'s migrations assume the previous one already ran, and checking in between tells you which step broke something.' },
    { q: 'What does a plain ng update, with no package names, do?', options: ['Lists what can be updated and the commands to run, and changes nothing', 'Updates every package to its latest version', 'Runs all migrations again', 'Updates only @angular/cli'], answer: 0, why: 'Without arguments it only analyses package.json and suggests commands, which makes it a safe first step.' },
    { q: 'Why run ng update instead of bumping versions in package.json by hand?', options: ['It downloads packages faster', 'It also runs migrations that rewrite your code for the breaking changes', 'It removes unused packages', 'It upgrades Node.js for you'], answer: 1, why: 'The migrations (schematics shipped with each package) edit your source files, and that is the part a version bump cannot do.' }
  ]
});
