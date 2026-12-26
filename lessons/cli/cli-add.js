AFG.lesson({
  id: 'cli-add',
  lead: '<code>ng add &lt;package&gt;</code> installs a library and then runs its setup schematic, which edits <code>package.json</code>, <code>angular.json</code> and your source files so the library works straight away.',
  why: 'Installing a library with plain <code>npm install</code> only downloads it. You still have to find the right version, register providers, add styles and config by hand, and a missed step shows up later as a runtime error. <code>ng add</code> does those steps the way the library authors intended, and picks a version that matches your Angular version.',

  visual: {
    interval: 2600,
    steps: [
      { caption: 'An app without server-side rendering. Add it with one command.', title: 'my-app',
        files: ['package.json', 'angular.json', 'tsconfig.app.json', 'src/main.ts', 'src/app/app.config.ts', 'src/app/app.routes.ts'],
        add: [{ t: 'cmd', text: 'ng add @angular/ssr' }] },
      { caption: 'The CLI finds a version that matches your Angular version and asks before it installs and runs anything (sample output).',
        add: [{ t: 'ok', text: '✔ Determining Package Manager' }, { t: 'dim', text: '  › Using package manager: npm' },
          { t: 'ok', text: '✔ Searching for compatible package version' }, { t: 'dim', text: '  › Found compatible package version: @angular/ssr@22.x.' },
          { t: 'out', text: '? The package @angular/ssr@22.x will be installed and executed.' }, { t: 'out', text: '  Would you like to proceed? Yes' },
          { t: 'ok', text: '✔ Installing package' }] },
      { caption: 'Its schematic then creates the server entry files. These are new files you would otherwise write from the docs.',
        add: [{ t: 'ok', text: 'CREATE src/main.server.ts' }, { t: 'ok', text: 'CREATE src/server.ts' },
          { t: 'ok', text: 'CREATE src/app/app.config.server.ts' }, { t: 'ok', text: 'CREATE src/app/app.routes.server.ts' }],
        files: ['package.json', 'angular.json', 'tsconfig.app.json', 'src/main.ts', '+ src/main.server.ts', '+ src/server.ts', 'src/app/app.config.ts', '+ src/app/app.config.server.ts', 'src/app/app.routes.ts', '+ src/app/app.routes.server.ts'] },
      { caption: 'And it edits existing files: new dependencies and a script in <code>package.json</code>, server options in <code>angular.json</code>, hydration in <code>app.config.ts</code>.',
        add: [{ t: 'warn', text: 'UPDATE package.json' }, { t: 'warn', text: 'UPDATE angular.json' },
          { t: 'warn', text: 'UPDATE tsconfig.app.json' }, { t: 'warn', text: 'UPDATE src/app/app.config.ts' }] },
      { caption: 'Some tools are supported by the CLI itself: <code>ng add tailwindcss</code> installs Tailwind, writes the PostCSS config and adds the import to your styles.',
        add: [{ t: 'cmd', text: 'ng add tailwindcss' }, { t: 'ok', text: '✔ Installing package' },
          { t: 'ok', text: 'CREATE .postcssrc.json' }, { t: 'warn', text: 'UPDATE src/styles.css' }, { t: 'warn', text: 'UPDATE package.json' }],
        files: ['+ .postcssrc.json', 'package.json', 'angular.json', 'src/styles.css', 'src/main.ts', 'src/main.server.ts', 'src/server.ts', 'src/app/app.config.ts', '…'] }
    ]
  },

  code: [
    { label: 'AngularJS 1.x era', lang: 'html', src: `<!-- npm install angular-material angular-animate angular-aria -->
<!-- then wire every piece by hand, in the right order -->
<link rel="stylesheet" href="node_modules/angular-material/angular-material.css">
<script src="node_modules/angular/angular.js"></script>
<script src="node_modules/angular-animate/angular-animate.js"></script>
<script src="node_modules/angular-aria/angular-aria.js"></script>
<script src="node_modules/angular-material/angular-material.js"></script>
<script>
  angular.module('app', ['ngMaterial']);   // forget this and nothing works
</script>` },
    { label: 'package.json (after, excerpt)', lang: 'ts', src: `"scripts": {
  "serve:ssr:my-app": "node dist/my-app/server/server.mjs"
},
"dependencies": {
  "@angular/platform-server": "^22.0.0",
  "@angular/ssr": "^22.0.0",
  "express": "^5.1.0"
},
"devDependencies": {
  "@types/express": "^5.0.1"
}` },
    { label: 'angular.json (after, excerpt)', lang: 'ts', src: `"build": {
  "builder": "@angular/build:application",
  "options": {
    "browser": "src/main.ts",
    "server": "src/main.server.ts",
    "outputMode": "server",
    "ssr": {
      "entry": "src/server.ts"
    }
  }
}` },
    { label: 'Tailwind result', lang: 'ts', src: `// .postcssrc.json
{
  "plugins": {
    "@tailwindcss/postcss": {}
  }
}

/* src/styles.css */
@import 'tailwindcss';` }
  ],

  commands: [
    { cmd: 'ng add @angular/ssr', why: 'Adds server-side rendering and prerendering to an existing app: server files, config and dependencies.' },
    { cmd: 'ng add @angular/material', why: 'Installs Angular Material and its CDK, then asks which colour theme to use and applies your answer.' },
    { cmd: 'ng add @angular/pwa', why: 'Adds a service worker config, a web manifest and icons, so the app can install and work offline.' },
    { cmd: 'ng add tailwindcss', why: 'Installs Tailwind and its PostCSS plugin and wires them up; no config to copy from a blog post.' },
    { cmd: 'ng add @angular/localize', why: 'Sets up the polyfill and types for <code>$localize</code>, which <code>i18n</code> attributes need at runtime.' },
    { cmd: 'ng add @angular/ssr --skip-confirmation', why: 'Skips the "install and execute?" question. Use it in scripts; otherwise read the prompt, since it runs the package\'s code.' },
    { cmd: 'ng add @angular/material --defaults --skip-confirmation', why: '<code>--defaults</code> answers the setup questions and <code>--skip-confirmation</code> answers the install question, so it never stops to ask.' }
  ],

  tips: [
    'Commit (or stash) before you run <code>ng add</code>. <b>Why:</b> it edits several files at once; a clean diff lets you review every change and undo it in one step if you don\'t like it.',
    'Use <code>ng add</code> for packages that ship an <code>ng-add</code> schematic, and plain <code>npm install</code> for the rest. <b>Why:</b> for a package with no schematic, <code>ng add</code> can only install it, so check the library\'s docs for which command they recommend.',
    'Let <code>ng add</code> pick the version unless you have a reason not to. <b>Why:</b> it looks for a release whose peer dependencies match your Angular version; a hand-picked <code>@latest</code> can target the next major and fail to install or build.'
  ],

  gotcha: '<code>ng add</code> runs code from the package you name, with access to your project files. Typos in package names are a known attack route, so double-check the name, and read the "will be installed and executed" prompt instead of skipping it out of habit.',

  quiz: [
    { q: 'What does ng add do that npm install does not?', options: ['Downloads the package faster', 'Runs the package\'s setup schematic to configure your project', 'Installs the package globally', 'Removes unused packages'], answer: 1, why: 'npm install only downloads the package. ng add installs it and then runs its ng-add schematic, which edits config and source files.' },
    { q: 'Which command adds server-side rendering to an existing app?', options: ['ng add @angular/ssr', 'ng build --ssr', 'ng generate server', 'ng serve --ssr'], answer: 0, why: 'ng add @angular/ssr installs the package and creates server.ts, main.server.ts and the server config and routes.' },
    { q: 'You run ng add in a CI script and it fails because it cannot ask for confirmation. Which flag avoids that?', options: ['--force', '--dry-run', '--skip-confirmation', '--verbose'], answer: 2, why: '--skip-confirmation answers the install-and-execute prompt; --defaults also skips the schematic\'s own questions where they have defaults.' }
  ]
});
