(function () {
  /* Line-by-line template map: each step highlights a matching pair of lines in both lanes. */
  const OLD = [
    ['a1', 0, '<ul>'],
    ['a2', 1, '<li ng-repeat="u in vm.users track by u.id"'],
    ['a3', 2, 'ng-class="{ active: u.id === vm.selectedId }"'],
    ['a4', 2, 'ng-click="vm.select(u)">'],
    ['a5', 2, '{{ u.name | uppercase }}'],
    ['a6', 2, '<span ng-if="u.admin">admin</span>'],
    ['a7', 1, '</li>'],
    ['a8', 0, '</ul>'],
    ['a9', 0, '<input ng-model="vm.search">'],
    ['a10', 0, '<p ng-show="vm.loading">Loading…</p>']
  ];
  const NEW = [
    ['b1', 0, '<ul>'],
    ['b2', 1, '@for (u of users(); track u.id) {'],
    ['b3', 2, '<li [class.active]="u.id === selectedId()"'],
    ['b4', 3, '(click)="select(u)">'],
    ['b5', 3, '{{ u.name | uppercase }}'],
    ['b6', 3, '@if (u.admin) { <span>admin</span> }'],
    ['b7', 2, '</li>'],
    ['b8', 1, '} @empty { <li>No users</li> }'],
    ['b9', 0, '</ul>'],
    ['b10', 0, '<input [(ngModel)]="search">'],
    ['b11', 0, '<p [hidden]="!loading()">Loading…</p>']
  ];
  const PAIRS = [
    [[], []],
    [['a2', 'a7'], ['b2', 'b8']],
    [['a3', 'a4'], ['b3', 'b4']],
    [['a5'], ['b5']],
    [['a6'], ['b6']],
    [['a9'], ['b10']],
    [['a10'], ['b11']]
  ];
  const lane = (lines, side) => PAIRS.map((p) => ({
    nodes: lines.map(([k, d, label]) => ({ k, d, label, s: p[side].length ? (p[side].includes(k) ? 'focus' : 'skip') : '' }))
  }));

  AFG.lesson({
    id: 'mig-templates',
    lead: 'Most AngularJS template directives map one-to-one onto Angular syntax. Step through a real template and watch each line find its partner.',
    why: 'If you know the map, most of a template migration is mechanical. You can then spend your attention on the few places that really change: no <code>vm.</code>, signals are called with <code>()</code>, and the <code>filter</code>/<code>orderBy</code> filters are gone.',

    visual: {
      captions: [
        'The same user list in both frameworks. The template barely changes shape.',
        '<code>ng-repeat … track by</code> becomes <code>@for (…; track …)</code>, and <code>track</code> is now <b>required</b>. <code>@empty</code> replaces the usual extra <code>ng-if="!vm.users.length"</code>.',
        '<code>ng-class</code> becomes <code>[class.name]</code>, and <code>ng-click</code> becomes <code>(click)</code>. Square brackets mean data goes in; round brackets mean an event comes out. There is no <code>vm.</code>, because the template reads the component class directly.',
        'Interpolation and pipes look the same. AngularJS <i>filters</i> are Angular <i>pipes</i>, but each pipe must be imported into the component.',
        '<code>ng-if</code> becomes <code>@if</code>, a block in the template rather than an attribute on an element.',
        '<code>ng-model</code> becomes <code>[(ngModel)]</code> (import FormsModule), a reactive form control, or Signal Forms. The <code>[( )]</code> "banana in a box" means two-way binding.',
        '<code>ng-show</code> becomes <code>[hidden]</code>, or <code>@if</code> when the block does not need to stay in the DOM.'
      ],
      lanes: [
        { label: 'AngularJS 1.x', type: 'tree', steps: lane(OLD, 0) },
        { label: 'Angular v22', type: 'tree', steps: lane(NEW, 1) }
      ]
    },

    code: [
      { label: 'AngularJS template', lang: 'html', src: `<ul>
  <li ng-repeat="u in vm.users | orderBy:'name' track by u.id"
      ng-class="{ active: u.id === vm.selectedId }"
      ng-click="vm.select(u)">
    {{ u.name | uppercase }}
    <span ng-if="u.admin">admin</span>
  </li>
</ul>
<p ng-if="!vm.users.length">No users</p>
<input ng-model="vm.search">
<p ng-show="vm.loading">Loading…</p>` },
      { label: 'Angular template', lang: 'html', src: `<ul>
  @for (u of sortedUsers(); track u.id) {
    <li [class.active]="u.id === selectedId()"
        (click)="select(u)">
      {{ u.name | uppercase }}
      @if (u.admin) { <span>admin</span> }
    </li>
  } @empty {
    <li>No users</li>
  }
</ul>
<input [(ngModel)]="search">
<p [hidden]="!loading()">Loading…</p>` },
      { label: 'Angular component', lang: 'ts', src: `import { Component, computed, signal } from '@angular/core';
import { UpperCasePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-user-list',
  imports: [UpperCasePipe, FormsModule],
  templateUrl: './user-list.html'
})
export class UserList {
  users = signal<User[]>([]);
  selectedId = signal<number | null>(null);
  search = signal('');
  loading = signal(false);
  // orderBy has no pipe: sort in a computed instead
  sortedUsers = computed(() => [...this.users()].sort((a, b) => a.name.localeCompare(b.name)));
  select(u: User) { this.selectedId.set(u.id); }
}` }
    ],

    tips: [
      '<b>Map:</b> <code>ng-repeat</code> → <code>@for</code>, <code>ng-if</code> → <code>@if</code>, <code>ng-switch</code> → <code>@switch</code>, <code>ng-click</code> → <code>(click)</code>, <code>ng-class</code> → <code>[class.x]</code> or <code>[class]</code>, <code>ng-style</code> → <code>[style.width.px]</code>, <code>ng-src</code> → <code>[src]</code>, <code>ng-bind-html</code> → <code>[innerHTML]</code>, <code>ng-show</code> → <code>[hidden]</code>. <b>Why:</b> learning the pattern (brackets for data in, parentheses for events out) covers almost every directive.',
      '<code>@for</code> keeps <code>$index</code>, <code>$first</code>, <code>$last</code>, <code>$even</code> and <code>$odd</code> from <code>ng-repeat</code>. It drops <code>$middle</code> (use <code>!$first &amp;&amp; !$last</code>) and adds <code>$count</code>. <b>Why:</b> most row-numbering logic carries over unchanged.',
      'The <code>filter</code> and <code>orderBy</code> filters have no built-in pipe. Move the logic into a <code>computed</code>. <b>Why:</b> the Angular team left them out on purpose, because they re-ran on every check and made lists slow.',
      'Signals are read by calling them in templates: <code>users()</code>, not <code>users</code>. <b>Why:</b> the call is how the template subscribes to changes.'
    ],

    gotcha: '<code>ng-repeat</code> could run without <code>track by</code>. <code>@for</code> refuses to compile without <code>track</code>. Using <code>track $index</code> just to get past the error causes a quieter bug. Rows are reused by position, so after a sort or filter, per-row state (typed text, focus, child component state) stays on the wrong item. Track a real id.',

    quiz: [
      { q: 'What does ng-click="vm.save()" become in Angular?', options: ['[click]="save()"', '(click)="save()"', '[(click)]="save()"', 'on-click="vm.save()"'], answer: 1, why: 'Parentheses mean an event flowing out of the element. The vm. prefix goes away because the template reads the component class directly.' },
      { q: 'Your template uses ng-repeat="u in vm.users | filter:vm.q". What replaces the filter?', options: ['The filter pipe', 'A computed() that returns the filtered list', '@for with a filter option', 'ng-filter'], answer: 1, why: 'Angular ships no filter or orderBy pipe. A computed caches the result and only recalculates when users or q change.' },
      { q: 'What is required in @for that was optional in ng-repeat?', options: ['$index', 'track', '@empty', 'as'], answer: 1, why: 'track is mandatory, so Angular always knows which DOM row belongs to which item.' }
    ]
  });
})();
