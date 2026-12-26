(function () {
  /* One schematic per step: the Before lane marks the lines it rewrites, the After lane shows what it writes.
     Rows: [key, depth, label, lang, changed]. */
  const STEPS = [
    { // control-flow
      before: [['cf0', 0, 'user-list.html', 'sh'], ['cf1', 1, '<li *ngFor="let u of users; trackBy: byId">', 'html', 1], ['cf2', 2, '<span *ngIf="u.admin; else member">admin</span>', 'html', 1], ['cf3', 2, '<ng-template #member>member</ng-template>', 'html', 1], ['cf4', 1, '</li>', 'html']],
      after: [['cg0', 0, 'ng g @angular/core:control-flow', 'sh'], ['cg1', 1, '@for (u of users; track byId($index, u)) {', 'html', 1], ['cg2', 2, '<li>', 'html'], ['cg3', 3, '@if (u.admin) { <span>admin</span> } @else { member }', 'html', 1], ['cg4', 2, '</li>', 'html'], ['cg5', 1, '}', 'html', 1]]
    },
    { // standalone
      before: [['sa0', 0, 'users.module.ts', 'sh'], ['sa1', 1, '@NgModule({ declarations: [UserList], imports: [CommonModule] })', 'ts', 1], ['sa2', 1, 'export class UsersModule {}', 'ts', 1], ['sa3', 0, 'user-list.ts', 'sh'], ['sa4', 1, "@Component({ selector: 'app-user-list', standalone: false })", 'ts', 1]],
      after: [['sb0', 0, 'ng g @angular/core:standalone', 'sh'], ['sb1', 1, '// users.module.ts removed (prune mode)', 'ts', 1], ['sb3', 0, 'user-list.ts', 'sh'], ['sb4', 1, "@Component({ selector: 'app-user-list', imports: [NgClass] })", 'ts', 1], ['sb5', 0, 'main.ts', 'sh'], ['sb6', 1, 'bootstrapApplication(App, { providers: [ … ] })', 'ts', 1]]
    },
    { // inject
      before: [['ij0', 0, 'user-list.ts', 'sh'], ['ij1', 1, 'constructor(', 'ts', 1], ['ij2', 2, 'private api: UserApi,', 'ts', 1], ['ij3', 2, '@Optional() private log?: Logger', 'ts', 1], ['ij4', 1, ') {}', 'ts', 1]],
      after: [['ik0', 0, 'ng g @angular/core:inject', 'sh'], ['ik1', 1, 'private api = inject(UserApi);', 'ts', 1], ['ik2', 1, 'private log = inject(Logger, { optional: true });', 'ts', 1]]
    },
    { // signal inputs
      before: [['si0', 0, 'user-card.ts', 'sh'], ['si1', 1, '@Input({ required: true }) user!: User;', 'ts', 1], ['si2', 0, 'user-card.html', 'sh'], ['si3', 1, '<h3>{{ user.name }}</h3>', 'html', 1]],
      after: [['sj0', 0, 'ng g @angular/core:signal-input-migration', 'sh'], ['sj1', 1, 'readonly user = input.required<User>();', 'ts', 1], ['sj2', 0, 'user-card.html', 'sh'], ['sj3', 1, '<h3>{{ user().name }}</h3>', 'html', 1]]
    },
    { // outputs
      before: [['so0', 0, 'user-card.ts', 'sh'], ['so1', 1, '@Output() select = new EventEmitter<User>();', 'ts', 1], ['so2', 1, 'pick() { this.select.emit(this.user()); }', 'ts']],
      after: [['sp0', 0, 'ng g @angular/core:output-migration', 'sh'], ['sp1', 1, 'readonly select = output<User>();', 'ts', 1], ['sp2', 1, 'pick() { this.select.emit(this.user()); }', 'ts']]
    },
    { // queries
      before: [['sq0', 0, 'search-box.ts', 'sh'], ['sq1', 1, "@ViewChild('box') box?: ElementRef<HTMLInputElement>;", 'ts', 1], ['sq2', 1, 'focus() { this.box?.nativeElement.focus(); }', 'ts', 1]],
      after: [['sr0', 0, 'ng g @angular/core:signal-queries-migration', 'sh'], ['sr1', 1, "readonly box = viewChild<ElementRef<HTMLInputElement>>('box');", 'ts', 1], ['sr2', 1, 'focus() { this.box()?.nativeElement.focus(); }', 'ts', 1]]
    }
  ];
  const rows = (list, mark, badge) => list.map(([k, d, label, lang, changed], n) => ({ k, d, label, lang, s: changed ? mark : '', badge: n === 0 ? badge : '' }));
  const before = STEPS.map((s) => ({ nodes: rows(s.before, 'dirty', 'file') }));
  const after = STEPS.map((s, n) => ({ nodes: rows(s.after, 'new', 'schematic'), meters: [{ label: 'schematics run', value: n + 1, tone: 'good' }] }));

  AFG.lesson({
    id: 'cli-migrations',
    lead: 'Angular ships <b>migration schematics</b> that rewrite old-style code into the current style for you: <code>*ngIf</code> to <code>@if</code>, NgModules to standalone, constructor injection to <code>inject()</code>, and decorator inputs, outputs and queries to their signal versions. You run them with <code>ng generate @angular/core:&lt;name&gt;</code>.',
    why: 'A mid-sized app has hundreds of <code>*ngFor</code>s, <code>@Input</code>s and constructors. Converting them by hand takes weeks and invites typos; the schematic does it in seconds, updates every template and TypeScript reference, and skips what it can\'t convert safely. You then only review a diff.',

    visual: {
      captions: [
        '<code>control-flow</code> turns <code>*ngFor</code>, <code>*ngIf</code> (with its <code>else</code> template) and <code>*ngSwitch</code> into <code>@for</code>, <code>@if</code> and <code>@switch</code> blocks, which need no <code>CommonModule</code> import.',
        '<code>standalone</code> runs in three passes: convert declarations, prune now-empty NgModules, then switch <code>main.ts</code> to <code>bootstrapApplication</code>.',
        '<code>inject</code> moves constructor parameters to <code>inject()</code> fields; <code>@Optional()</code> becomes <code>{ optional: true }</code>.',
        '<code>signal-input-migration</code> turns <code>@Input</code> into <code>input()</code> and adds <code>()</code> to every read, in templates and in TypeScript.',
        '<code>output-migration</code> swaps <code>@Output() … new EventEmitter</code> for <code>output()</code>; <code>.emit()</code> calls stay exactly as they were.',
        '<code>signal-queries-migration</code> turns <code>@ViewChild</code> and friends into <code>viewChild()</code> signals and rewrites each read as a call.'
      ],
      lanes: [
        { label: 'Before (marked lines get rewritten)', type: 'tree', steps: before },
        { label: 'After the schematic', type: 'tree', steps: after }
      ]
    },

    code: [
      { label: 'Recommended order', lang: 'sh', src: `# commit before each one, then build + test after each one
ng generate @angular/core:standalone            # run 3 times: convert, prune, bootstrap
ng generate @angular/core:control-flow
ng generate @angular/core:inject
ng generate @angular/core:signal-input-migration
ng generate @angular/core:output-migration
ng generate @angular/core:signal-queries-migration

# tidy-ups
ng generate @angular/core:cleanup-unused-imports
ng generate @angular/core:self-closing-tag` },
      { label: 'Before (signal inputs)', lang: 'ts', src: `import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-user-card',
  template: \`<h3>{{ user.name }}</h3>\`
})
export class UserCard {
  @Input({ required: true }) user!: User;

  initials() {
    return this.user.name.slice(0, 2);
  }
}` },
      { label: 'After (signal inputs)', lang: 'ts', src: `import { Component, input } from '@angular/core';

@Component({
  selector: 'app-user-card',
  template: \`<h3>{{ user().name }}</h3>\`
})
export class UserCard {
  readonly user = input.required<User>();

  initials() {
    return this.user().name.slice(0, 2);
  }
}` },
      { label: 'Skipped fields (--insert-todos)', lang: 'ts', src: `// The migration skips inputs it can't convert safely, e.g. one that is
// written to from inside the class (signal inputs are read-only).
// With --insert-todos it leaves a comment above the field saying why
// (wording below is a sample):

// TODO: Skipped for migration because: the input is written to.
@Input() page = 1;

next() { this.page++; }` }
    ],

    commands: [
      { cmd: 'ng g @angular/core:control-flow --path src/app/users', why: '<code>--path</code> limits the run to one folder. Smaller diffs are easier to review and to revert when one area breaks.' },
      { cmd: 'ng g @angular/core:standalone', why: 'Prompts for a mode. Run it three times in order (convert, prune, bootstrap) and build in between, because the docs say it cannot handle every edge case.' },
      { cmd: 'ng g @angular/core:inject', why: 'Moves constructor DI to <code>inject()</code>. Abstract classes are skipped unless you opt in with the <code>migrateAbstractClasses</code> option, because they can need manual fixes afterwards.' },
      { cmd: 'ng g @angular/core:signal-input-migration --insert-todos', why: 'Leaves a TODO on every input it skipped, explaining why. Without it you only get a count of the skipped inputs, not which ones or why.' },
      { cmd: 'ng g @angular/core:signal-queries-migration --best-effort-mode', why: 'Converts even queries it can\'t prove safe. Expect build errors to fix by hand; use it only once the safe run is committed.' },
      { cmd: 'ng g @angular/core:output-migration', why: 'Turns <code>@Output</code> + <code>EventEmitter</code> into <code>output()</code>. Parents and <code>.emit()</code> calls need no change.' },
      { cmd: 'ng g @angular/core:cleanup-unused-imports', why: 'Removes entries from component <code>imports</code> that the template never uses, which the compiler already warns about since v19.' }
    ],

    tips: [
      'Commit before every schematic and build plus test after it. <b>Why:</b> each one touches many files; if the build breaks you can see which schematic did it and revert just that commit.',
      'Run the safe mode first, read the TODOs, then decide on <code>--best-effort-mode</code>. <b>Why:</b> safe mode skips anything that could break the build; best-effort trades that safety for coverage and hands the breakages to you.',
      'Don\'t combine <code>--analysis-dir</code> with a partial run unless you know the folder is self-contained. <b>Why:</b> references outside that folder are skipped silently, so code elsewhere can keep reading <code>user</code> where it should now read <code>user()</code>, and the build breaks.',
      'In VS Code, the Angular language service offers the input and query migrations as a lightbulb refactor on a single field. <b>Why:</b> handy for one component you are already editing, without a workspace-wide diff.'
    ],

    gotcha: 'Signal inputs are read-only. Code that assigns to an input inside the component (<code>this.page++</code>) cannot be migrated, so the schematic leaves it as <code>@Input</code>. If you force it with best-effort mode, you will need a <code>linkedSignal</code> or a separate <code>signal</code> to hold the local copy.',

    quiz: [
      { q: 'Which command converts *ngIf and *ngFor into @if and @for?', options: ['ng update @angular/core --name control-flow', 'ng generate @angular/core:control-flow', 'ng generate control-flow', 'ng add @angular/control-flow'], answer: 1, why: 'Migrations you run on demand are schematics in @angular/core, called with ng generate @angular/core:&lt;name&gt;.' },
      { q: 'After signal-input-migration, what happens to {{ user.name }} in the template?', options: ['Nothing, templates are not touched', 'It is wrapped in an async pipe', 'It becomes {{ $user.name }}', 'It becomes {{ user().name }}'], answer: 3, why: 'An input() is a signal, so every read is a call. The migration updates templates, host bindings and TypeScript references.' },
      { q: 'What does the standalone migration do in its last pass?', options: ['Switches main.ts to bootstrapApplication', 'Deletes all components', 'Adds standalone: false everywhere', 'Converts services to inject()'], answer: 0, why: 'Order matters: convert declarations first, prune empty NgModules second, and switch bootstrapping to the standalone API last.' }
    ]
  });
})();
