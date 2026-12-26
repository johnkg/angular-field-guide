(function () {
  const W = (n, tone) => ({ label: 'watchers', value: n, tone });
  const ctrl = { k: 'c', d: 0, label: '<div ng-controller="FormCtrl">' };

  AFG.lesson({
    id: 'ajs-if-show',
    lead: '<code>ng-if</code> takes the element out of the DOM. <code>ng-show</code> leaves it in and hides it with CSS. They look the same on screen, but they behave very differently.',
    why: 'Watchers inside a hidden <code>ng-show</code> block keep running on every digest, so a page full of hidden panels stays slow. <code>ng-if</code> destroys its block, so anything kept only in its own scope or components is lost each time it hides.',

    visual: {
      captions: [
        'Both panels are visible. The user has typed <code>hi</code> into the input.',
        '<code>show = false</code>: ng-if removes the &lt;section&gt; and destroys its child scope, so only its own watcher is left. ng-show adds the <code>ng-hide</code> class (display:none), and all 3 watchers still run every digest.',
        '<code>show = true</code>: ng-if compiles the block again with a new child scope, so the draft is gone. ng-show just removes the class, and the same nodes come back with the draft intact.',
        'Rule of thumb: use ng-if for big blocks that are rarely shown, and ng-show for small things toggled often.'
      ],
      lanes: [
        { label: 'ng-if', type: 'tree', steps: [
          { meters: [W(3)], nodes: [ctrl,
            { k: 's1', d: 1, label: '<section ng-if="show">', badge: 'child scope' },
            { k: 'i1', d: 2, label: '<input ng-model="draft">', note: "draft = 'hi'" },
            { k: 'p1', d: 2, label: '<p>{{ draft }}</p>' }] },
          { meters: [W(1, 'good')], nodes: [ctrl, { k: 'cm', d: 1, label: '<!-- ngIf: show -->', s: 'dim', note: 'only a comment marker is left' }] },
          { meters: [W(3)], nodes: [ctrl,
            { k: 's2', d: 1, label: '<section ng-if="show">', s: 'new', badge: 'new child scope' },
            { k: 'i2', d: 2, label: '<input ng-model="draft">', s: 'new', note: "draft = '' (lost)" },
            { k: 'p2', d: 2, label: '<p>{{ draft }}</p>', s: 'new' }] },
          {}
        ] },
        { label: 'ng-show', type: 'tree', steps: [
          { meters: [W(3)], nodes: [ctrl,
            { k: 's', d: 1, label: '<section ng-show="show">' },
            { k: 'i', d: 2, label: '<input ng-model="draft">', note: "draft = 'hi'" },
            { k: 'p', d: 2, label: '<p>{{ draft }}</p>' }] },
          { meters: [W(3, 'bad')], nodes: [ctrl,
            { k: 's', d: 1, label: '<section ng-show="show" class="ng-hide">', s: 'hide', badge: 'display:none' },
            { k: 'i', d: 2, label: '<input ng-model="draft">', s: 'hide', note: 'still watched' },
            { k: 'p', d: 2, label: '<p>{{ draft }}</p>', s: 'hide' }] },
          { meters: [W(3)], nodes: [ctrl,
            { k: 's', d: 1, label: '<section ng-show="show">', s: 'focus', badge: 'same node' },
            { k: 'i', d: 2, label: '<input ng-model="draft">', note: "draft = 'hi' (kept)" },
            { k: 'p', d: 2, label: '<p>{{ draft }}</p>' }] },
          {}
        ] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'html', src: `<!-- removed from the DOM when false; new child scope each time -->
<section ng-if="vm.showDetails">
  <order-history customer="vm.customer"></order-history>
</section>

<!-- always in the DOM; hidden with the .ng-hide class -->
<p class="hint" ng-show="vm.saving">Saving…</p>` },
      { label: 'Angular v22', lang: 'html', src: `<!-- like ng-if: the block is created and destroyed -->
@if (showDetails()) {
  <app-order-history [customer]="customer()" />
}

<!-- like ng-show: stays in the DOM, hidden by the hidden attribute -->
<p class="hint" [hidden]="!saving()">Saving…</p>` }
    ],

    tips: [
      'Use <b>ng-if</b> for heavy, rarely opened blocks such as tabs, dialogs and admin sections. While they are closed they cost no watchers and no DOM. <b>Why:</b> every watcher is checked on every digest, even when nobody can see it.',
      'Use <b>ng-show</b> for small, frequently toggled bits such as spinners, hints and validation messages. <b>Why:</b> toggling a CSS class is cheaper than compiling and linking a template again.',
      'Content inside a hidden <b>ng-show</b> is still compiled at startup, so its images load and its directives run. <b>Why:</b> hiding is only CSS; the elements are still built.',
      'In Angular, <code>[hidden]</code> loses to any CSS rule that sets <code>display</code> (for example <code>display: flex</code>). Add <code>[hidden] { display: none !important; }</code> to your global styles, or use <code>@if</code>. <b>Why:</b> the browser\'s built-in <code>hidden</code> style is weaker than your own CSS.'
    ],

    gotcha: '<code>ng-if</code> creates a <b>child scope</b>. <code>ng-model="draft"</code> inside it writes <code>draft</code> onto that child scope, not your controller, so the parent never sees the value. Bind to an object property instead (<code>ng-model="vm.draft"</code>, with <code>controllerAs</code>). That is the "dot rule".',

    quiz: [
      { q: 'A settings panel is opened about once per session and holds 200 bindings. Which directive should it use?', options: ['ng-show', 'ng-if', 'ng-hide', 'Either; they cost the same'], answer: 1, why: 'While closed, ng-if keeps those 200 watchers out of every digest. ng-show and ng-hide would keep checking them even when the panel is hidden.' },
      { q: 'An input inside an ng-if block has ng-model="draft" (no dot). The user types, hides the block, then shows it again. What happens to the text?', options: ['It is lost, because the block and its scope were rebuilt', 'It is kept, because Angular caches it', 'It is kept only if track by is used', 'It moves to $rootScope'], answer: 0, why: 'ng-if destroys the element and its child scope when it hides, then compiles fresh ones. draft lived only on that scope, so it is gone. With ng-model="vm.draft" the text lives on the controller and comes back.' },
      { q: 'What does ng-show actually do when its expression is false?', options: ['Removes the element', 'Sets visibility: hidden', 'Adds the ng-hide class (display: none !important)', 'Stops the element\'s watchers'], answer: 2, why: 'ng-show only toggles the ng-hide CSS class. The element, its scope and its watchers all stay alive.' }
    ]
  });
})();
