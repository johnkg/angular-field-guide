AFG.lesson({
  id: 'cli-generate',
  lead: '<code>ng generate</code> (or <code>ng g</code>) creates components, services, guards and pipes, with the right file names, selector and test file already in place.',
  why: 'Typing these files by hand leads to inconsistent names and forgotten spec files. <code>--dry-run</code> lets you see exactly what will be written before anything touches the disk.',

  visual: {
    interval: 2400,
    steps: [
      { caption: 'Start from a fresh app. Generate a component named <code>user-card</code>.', title: 'my-app',
        files: ['src/app/app.ts', 'src/app/app.html', 'src/app/app.css'],
        add: [{ t: 'cmd', text: 'ng g c user-card --dry-run' }] },
      { caption: '<code>--dry-run</code> lists the files the command would create, and writes nothing.',
        add: [{ t: 'dim', text: 'CREATE src/app/user-card/user-card.spec.ts' }, { t: 'dim', text: 'CREATE src/app/user-card/user-card.ts' },
          { t: 'dim', text: 'CREATE src/app/user-card/user-card.css' }, { t: 'dim', text: 'CREATE src/app/user-card/user-card.html' },
          { t: 'warn', text: 'NOTE: The "--dry-run" option means no changes were made.' }] },
      { caption: 'Run it for real: you get a folder with four files. The component is standalone, so there is no module to register it in.',
        add: [{ t: 'cmd', text: 'ng g c user-card' }, { t: 'ok', text: 'CREATE src/app/user-card/user-card.spec.ts' }, { t: 'ok', text: 'CREATE src/app/user-card/user-card.ts' },
          { t: 'ok', text: 'CREATE src/app/user-card/user-card.css' }, { t: 'ok', text: 'CREATE src/app/user-card/user-card.html' }],
        files: ['src/app/app.ts', 'src/app/app.html', 'src/app/app.css', '+ src/app/user-card/user-card.ts', '+ src/app/user-card/user-card.html', '+ src/app/user-card/user-card.css', '+ src/app/user-card/user-card.spec.ts'] },
      { caption: 'A small presentational piece: inline template, inline styles and no test, so you get <b>one</b> file.',
        add: [{ t: 'cmd', text: 'ng g c badge --inline-template --inline-style --skip-tests' }, { t: 'ok', text: 'CREATE src/app/badge/badge.ts' }],
        files: ['src/app/app.ts', 'src/app/app.html', 'src/app/app.css', 'src/app/user-card/user-card.ts', 'src/app/user-card/user-card.html', 'src/app/user-card/user-card.css', 'src/app/user-card/user-card.spec.ts', '+ src/app/badge/badge.ts'] },
      { caption: 'A path puts the files in a subfolder. Services, guards and pipes are flat by default, so they get no folder of their own. Components need <code>--flat</code> for that.',
        add: [{ t: 'cmd', text: 'ng g s core/auth' },{ t: 'ok', text: 'CREATE src/app/core/auth.spec.ts' }, { t: 'ok', text: 'CREATE src/app/core/auth.ts' }],
        files: ['src/app/app.ts', 'src/app/badge/badge.ts', 'src/app/user-card/user-card.ts', '…', '+ src/app/core/auth.ts', '+ src/app/core/auth.spec.ts'] }
    ]
  },

  code: [
    { label: 'Generated user-card.ts', lang: 'ts', src: `import { Component } from '@angular/core';

@Component({
  selector: 'app-user-card',
  imports: [],
  templateUrl: './user-card.html',
  styleUrl: './user-card.css'
})
export class UserCard {

}` },
    { label: 'AngularJS 1.x (by hand)', lang: 'js', src: `// no CLI: every file, name and registration was manual
angular.module('app').component('userCard', {
  templateUrl: 'app/user-card/user-card.html',
  controller: UserCardController,
  bindings: { user: '<' }
});

function UserCardController() {}` }
  ],

  commands: [
    { cmd: 'ng g c user-card --dry-run', why: 'Preview the file names and paths. Run it again without the flag once they look right.' },
    { cmd: 'ng g c badge -s -t --skip-tests', why: 'One-file component for tiny UI pieces. <code>-s</code> and <code>-t</code> are short for inline style and inline template.' },
    { cmd: 'ng g s core/auth', why: 'Creates <code>core/auth.ts</code> with no extra folder, because services are flat by default.' },
    { cmd: 'ng g c layout/header --flat', why: 'Components get their own folder unless you pass <code>--flat</code>. Use it when the folder already holds the component.' },
    { cmd: 'ng g guard auth', why: 'Generates a function guard (<code>CanActivateFn</code>) by default. Add <code>--functional=false</code> only if you need a class.' },
    { cmd: 'ng g pipe shared/initials', why: 'Pipes keep formatting out of components. A pure pipe only re-runs when its input changes.' },
    { cmd: 'ng g c user-card --type=component', why: 'Adds the old <code>.component.ts</code> suffix back, for workspaces that still use the pre-v20 naming.' },
    { cmd: 'ng g --help', why: 'Lists the built-in schematics. <code>ng g c --help</code> lists every option for one of them.' }
  ],

  tips: [
    'Since v20, generated names drop the type suffix: <code>user-card.ts</code> and <code>class UserCard</code>, not <code>user-card.component.ts</code>. <b>Why:</b> this follows the updated style guide, and the folder already tells you what the file is.',
    'Set your defaults once in <code>angular.json</code> under <code>schematics</code> (for example <code>"@schematics/angular:component": { "style": "scss", "skipTests": true }</code>). <b>Why:</b> nobody on the team has to remember the flags. OnPush is already the default since v22, so you don\'t need to set it.',
    'Run generators from the project root. Paths are relative to <code>src/app</code>. <b>Why:</b> running from elsewhere puts files in surprising places.'
  ],

  gotcha: 'Renaming a generated component later means changing the file names, class name, selector and every import by hand. The CLI has no rename command. Pick the name before you generate, and use <code>--dry-run</code> to check it.',

  quiz: [
    { q: 'You want to see which files ng g c would create, without writing anything. Which flag do you add?', options: ['--skip-tests', '--dry-run', '--flat', '--force'], answer: 1, why: '--dry-run prints the CREATE lines and then notes that no changes were made.' },
    { q: 'What does --flat change?', options: ['Inlines the template', 'Makes the component standalone', 'Puts the files in the target folder instead of a new subfolder', 'Removes the selector prefix'], answer: 2, why: 'Without --flat, a component gets its own folder named after it. Services, guards and pipes are already flat by default.' },
    { q: 'In a new v22 workspace, what is the generated class name for ng g c user-card?', options: ['UserCard', 'UserCardComponent', 'AppUserCard', 'userCard'], answer: 0, why: 'Since v20 the type suffix is dropped by default. --type=component brings it back.' }
  ]
});
