AFG.lesson({
  id: 'cli-new',
  lead: '<code>ng new</code> creates a workspace with one app in it: config files, a root component, routes, a test file and installed packages. A few prompts decide the shape of that starter.',
  why: 'Each prompt answer turns into files and settings you would otherwise wire up later by hand: a stylesheet format, server-rendering files, AI rule files. Picking them up front saves a migration later, and passing them as flags gives the same project every time, also in CI, where no question appears and the defaults are used.',

  visual: {
    interval: 2600,
    steps: [
      { caption: 'Run <code>ng new</code> with a name. The CLI asks a few questions first (sample wording; prompts change between versions).', title: 'projects',
        files: [],
        add: [{ t: 'cmd', text: 'ng new my-app' },
          { t: 'out', text: '? Which stylesheet system would you like to use? CSS' },
          { t: 'out', text: '? Do you want to enable Server-Side Rendering (SSR) and Static Site Generation (SSG/Prerendering)? No' },
          { t: 'out', text: '? Which AI tools should Angular integrate with? None' }] },
      { caption: 'The answers become files: a CSS stylesheet, no server files, no AI rule files. Routing, a root component and its spec come with every new app.',
        add: [{ t: 'ok', text: 'CREATE my-app/angular.json' }, { t: 'ok', text: 'CREATE my-app/package.json' }, { t: 'ok', text: 'CREATE my-app/tsconfig.json' },
          { t: 'ok', text: 'CREATE my-app/src/main.ts' }, { t: 'ok', text: 'CREATE my-app/src/styles.css' }, { t: 'ok', text: 'CREATE my-app/src/app/app.config.ts' },
          { t: 'ok', text: 'CREATE my-app/src/app/app.routes.ts' }, { t: 'ok', text: 'CREATE my-app/src/app/app.ts' }, { t: 'dim', text: '… (sample, trimmed)' }],
        files: ['+ angular.json', '+ package.json', '+ tsconfig.json', '+ tsconfig.app.json', '+ tsconfig.spec.json', '+ public/favicon.ico', '+ src/index.html', '+ src/main.ts', '+ src/styles.css',
          '+ src/app/app.config.ts', '+ src/app/app.routes.ts', '+ src/app/app.ts', '+ src/app/app.html', '+ src/app/app.css', '+ src/app/app.spec.ts'] },
      { caption: 'It then installs the npm packages and makes the first git commit, so the app is ready for <code>ng serve</code>.',
        add: [{ t: 'ok', text: '✔ Packages installed successfully.' }, { t: 'ok', text: '    Successfully initialized git.' }],
        files: ['angular.json', 'package.json', 'tsconfig.json', 'tsconfig.app.json', 'tsconfig.spec.json', 'public/favicon.ico', 'src/index.html', 'src/main.ts', 'src/styles.css',
          'src/app/app.config.ts', 'src/app/app.routes.ts', 'src/app/app.ts', 'src/app/app.html', 'src/app/app.css', 'src/app/app.spec.ts', '+ node_modules/', '+ .git/'] },
      { caption: 'Answer the prompts with flags instead. <code>--ssr</code> adds the server files and <code>--style=scss</code> switches every stylesheet to SCSS.', title: 'projects',
        add: [{ t: 'cmd', text: 'ng new shop --style=scss --ssr --ai-config=none' },
          { t: 'ok', text: 'CREATE shop/src/styles.scss' }, { t: 'ok', text: 'CREATE shop/src/server.ts' }, { t: 'ok', text: 'CREATE shop/src/main.server.ts' },
          { t: 'ok', text: 'CREATE shop/src/app/app.config.server.ts' }, { t: 'ok', text: 'CREATE shop/src/app/app.routes.server.ts' }, { t: 'dim', text: '… (sample, trimmed)' }],
        files: ['angular.json', 'package.json', 'src/main.ts', '+ src/main.server.ts', '+ src/server.ts', '+ src/styles.scss', 'src/app/app.config.ts', '+ src/app/app.config.server.ts', 'src/app/app.routes.ts', '+ src/app/app.routes.server.ts', 'src/app/app.ts', 'src/app/app.scss'] },
      { caption: '<code>--dry-run</code> prints what would be created and writes nothing. Here it previews the pre-v20 file names and Karma instead of Vitest.',
        add: [{ t: 'cmd', text: 'ng new legacy --file-name-style-guide=2016 --test-runner=karma --dry-run' },
          { t: 'dim', text: 'CREATE legacy/src/app/app.component.ts' }, { t: 'dim', text: 'CREATE legacy/src/app/app.component.spec.ts' },
          { t: 'warn', text: 'NOTE: The "--dry-run" option means no changes were made.' }] }
    ]
  },

  code: [
    { label: 'AngularJS 1.x era', lang: 'sh', src: `# no official CLI: clone a seed or use a community generator
git clone https://github.com/angular/angular-seed my-app
# or
npm install -g yo generator-angular
yo angular my-app

# then add every <script> tag to index.html by hand` },
    { label: 'Generated app.config.ts', lang: 'ts', src: `import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes)
  ]
};` },
    { label: 'Generated main.ts', lang: 'ts', src: `import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

bootstrapApplication(App, appConfig)
  .catch((err) => console.error(err));` },
    { label: 'package.json scripts', lang: 'ts', src: `"scripts": {
  "ng": "ng",
  "start": "ng serve",
  "build": "ng build",
  "watch": "ng build --watch --configuration development",
  "test": "ng test"
}` }
  ],

  commands: [
    { cmd: 'npm install -g @angular/cli', why: 'Puts the <code>ng</code> command on your PATH. Inside a project it hands over to the project\'s own CLI version; <code>npx ng</code> does the same without a global install.' },
    { cmd: 'ng new my-app', why: 'Interactive: asks about styles, SSR and AI tools, then creates, installs and commits.' },
    { cmd: 'ng new shop --style=scss --ssr', why: 'Answers prompts as flags. CI shows no prompts and silently takes the defaults, so flags are the only way to get SCSS or SSR there.' },
    { cmd: 'ng new my-app --dry-run', why: 'Lists every file it would create without touching the disk. Good for comparing flag combinations.' },
    { cmd: 'ng new my-app --skip-install', why: 'Writes the files but skips <code>npm install</code>. Useful when you want to pick a package manager or registry first.' },
    { cmd: 'ng new my-app --package-manager=pnpm', why: 'Installs with pnpm (or <code>bun</code>, <code>yarn</code>) and records it in the new workspace, so later <code>ng add</code> uses the same one.' },
    { cmd: 'ng new my-app --test-runner=karma', why: 'New apps use Vitest. Pick Karma only to match an existing team setup: the option is deprecated and will go away in a future version.' },
    { cmd: 'ng new my-app --ai-config=claude-code', why: 'Writes a rules file with Angular best practices for that AI tool, so its suggestions follow current Angular style.' },
    { cmd: 'ng new workspace --create-application=false', why: 'Creates an empty workspace with no app. Add apps and libraries later with <code>ng generate application</code> or <code>library</code>.' }
  ],

  tips: [
    'New apps are standalone, zoneless and use the 2025 file names (<code>app.ts</code>, not <code>app.component.ts</code>). <b>Why:</b> tutorials written before v20 show different file names and an <code>NgModule</code>; that doesn\'t mean your project is broken.',
    'Choose the stylesheet format now. <b>Why:</b> it sets <code>styles.scss</code> and the <code>style</code> schematic default, so every later <code>ng g c</code> creates the right file. Changing it later means renaming files and editing <code>angular.json</code>.',
    'Run <code>ng new</code> outside any existing Angular workspace. <b>Why:</b> it is a workspace-creating command, so inside a workspace the CLI refuses it. Use <code>ng generate application</code> to add a second app to an existing workspace instead.'
  ],

  gotcha: 'Inside a project, <code>ng</code> uses the project\'s own CLI, so an old global one hardly matters. <code>ng new</code> has no project yet and uses your <b>global</b> version, so update it (<code>npm i -g @angular/cli@latest</code>) before creating a project, or run <code>npx @angular/cli@latest new my-app</code>.',

  quiz: [
    { q: 'A CI script runs ng new. You wanted SCSS and SSR, but got plain CSS and no SSR. What is the fix?', options: ['Add --dry-run', 'Pass the answers as flags such as --style and --ssr', 'Add --skip-git', 'Run it with sudo'], answer: 1, why: 'Without a terminal the CLI shows no prompts and uses the defaults. Flags are how you choose something else.' },
    { q: 'Which flag adds server-side rendering files such as server.ts to a new app?', options: ['--routing', '--minimal', '--standalone', '--ssr'], answer: 3, why: '--ssr sets up SSR and SSG/prerendering. Without it, you can add it later with ng add @angular/ssr.' },
    { q: 'In a new v22 app, what is the root component file called?', options: ['src/app/app.ts', 'src/app/app.component.ts', 'src/app/app.module.ts', 'src/main.component.ts'], answer: 0, why: 'The 2025 file-name style is the default. --file-name-style-guide=2016 brings back the .component.ts suffix.' }
  ]
});
