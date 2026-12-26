(function () {
  /* The same three tabs. Left: divs with (click) handlers. Right: @angular/aria/tabs directives.
     Badges show the attributes and focus state a screen reader and the keyboard see. */
  const hand = (sel, f) => [
    { k: 'w', d: 0, label: '<div class="tabs">', badge: 'no role' },
    { k: 't1', d: 1, label: '<div (click)> Overview', s: f.t1 || '', badge: sel === 1 ? 'class="active"' : '' },
    { k: 't2', d: 1, label: '<div (click)> Specs', s: f.t2 || '', badge: sel === 2 ? 'class="active"' : '' },
    { k: 't3', d: 1, label: '<div (click)> Reviews', s: f.t3 || '' },
    { k: 'p1', d: 0, label: '<section> Overview panel', s: sel === 1 ? '' : 'hide', badge: sel === 1 ? '' : 'display:none' },
    { k: 'p2', d: 0, label: '<section> Specs panel', s: sel === 2 ? '' : 'hide', badge: sel === 2 ? '' : 'display:none' }
  ];
  const tab = (k, name, on, s) => ({ k, d: 1, label: '<div ngTab> ' + name, s: s || '', badge: on ? 'aria-selected=true · tabindex=0' : 'aria-selected=false · tabindex=-1' });
  const aria = (sel, focus, listBadge) => [
    { k: 'w', d: 0, label: '<div ngTabList>', s: focus === 'list' ? 'focus' : '', badge: listBadge || 'role=tablist' },
    tab('t1', 'Overview', sel === 1, focus === 1 ? 'focus' : ''),
    tab('t2', 'Specs', sel === 2, focus === 2 ? 'focus' : ''),
    tab('t3', 'Reviews', false),
    { k: 'p1', d: 0, label: '<div ngTabPanel> Overview', s: focus === 'p1' ? 'focus' : (sel === 1 ? '' : 'hide'), badge: sel === 1 ? 'role=tabpanel · aria-labelledby' : 'inert' },
    { k: 'p2', d: 0, label: '<div ngTabPanel> Specs', s: focus === 'p2' ? 'focus' : (sel === 2 ? '' : 'hide'), badge: sel === 2 ? 'role=tabpanel · aria-labelledby' : 'inert' }
  ];
  const M = (reach, read, tone) => [{ label: 'reachable by keyboard', value: reach, tone }, { label: 'screen reader hears', value: read, tone }];

  AFG.lesson({
    id: 'ng-aria',
    lead: '<code>@angular/aria</code> is a set of <b>headless</b> directives for the WAI-ARIA patterns: tabs, listbox, combobox, menu, toolbar, tree, grid, accordion. They add the roles, <code>aria-*</code> state, keyboard handling and focus management. You bring the HTML and all of the CSS.',
    why: 'A tab strip made of <code>&lt;div (click)&gt;</code> works with a mouse and nothing else: keyboard users cannot reach it, and a screen reader announces plain text with no hint that it is a tab or which one is selected. Getting roving <code>tabindex</code>, arrow keys, Home/End and <code>aria-selected</code> right by hand takes days per widget and regresses easily. These directives do it once, tested, and leave the look entirely to you.',

    visual: {
      captions: [
        'The same three tabs. Left: divs with click handlers. Right: <code>ngTabList</code>, <code>ngTab</code> and <code>ngTabPanel</code>, which add roles and state. Each tab knows its panel.',
        'The user presses Tab. The divs are not focusable, so focus jumps past the whole widget. On the right, focus lands on the selected tab, the only one with <code>tabindex=0</code> (roving tabindex).',
        'ArrowRight. Nothing happens on the left. On the right, focus moves to Specs and, with the default <code>selectionMode="follow"</code>, selects it: <code>aria-selected</code> moves and the old panel becomes <code>inert</code>. A screen reader announces something like "Specs, tab, selected, 2 of 3" (wording varies by screen reader).',
        'Tab again. The tab list is one tab stop, so focus moves on into the visible panel instead of through every tab. The panel is named after its tab through <code>aria-labelledby</code>.'
      ],
      lanes: [
        { label: '<div (click)> by hand', type: 'tree', steps: [
          { meters: M('0 of 3', 'plain text'), nodes: hand(1, {}) },
          { meters: M('0 of 3', 'plain text', 'bad'), nodes: hand(1, { t1: 'skip', t2: 'skip', t3: 'skip' }) },
          { meters: M('0 of 3', 'plain text', 'bad'), nodes: hand(1, { t1: 'skip', t2: 'skip', t3: 'skip' }) },
          { meters: M('0 of 3', 'plain text', 'bad'), nodes: hand(1, { t1: 'skip', t2: 'skip', t3: 'skip' }) }
        ] },
        { label: '@angular/aria/tabs', type: 'tree', steps: [
          { meters: M('3 of 3', 'tab, selected'), nodes: aria(1, null) },
          { meters: M('3 of 3', '"Overview, tab, selected"', 'good'), nodes: aria(1, 1) },
          { meters: M('3 of 3', '"Specs, tab, selected, 2 of 3"', 'good'), nodes: aria(2, 2) },
          { meters: M('3 of 3', '"Specs" panel', 'good'), nodes: aria(2, 'p2') }
        ] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'js', src: `// ngAria adds some attributes to built-in directives, nothing more:
//   ng-show / ng-hide -> aria-hidden     ng-disabled -> aria-disabled
//   ng-model          -> aria-checked, aria-invalid, aria-required, roles on inputs
//   ng-click on a div -> tabindex, role="button", Enter/Space keydown
// No tabs, menus or arrow-key navigation: those you write yourself.
angular.module('shop', ['ngAria']);` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component } from '@angular/core';
import { Tab, TabContent, TabList, TabPanel, Tabs } from '@angular/aria/tabs';

@Component({
  selector: 'product-tabs',
  imports: [Tabs, TabList, Tab, TabPanel, TabContent],
  template: \`
    <div ngTabs>
      <div ngTabList selectedTab="overview" aria-label="Product details">
        <div ngTab value="overview">Overview</div>
        <div ngTab value="specs">Specs</div>
        <div ngTab value="reviews">Reviews</div>
      </div>

      <div ngTabPanel value="overview">
        <ng-template ngTabContent>…</ng-template>  <!-- exists only while open -->
      </div>
      <div ngTabPanel value="specs">
        <ng-template ngTabContent>…</ng-template>
      </div>
      <div ngTabPanel value="reviews">
        <ng-template ngTabContent><app-reviews /></ng-template>
      </div>
    </div>
  \`,
  styles: \`
    [ngTab][aria-selected='true'] { border-bottom: 2px solid currentColor; }
    [ngTabPanel][inert] { display: none; }   /* hiding is your CSS */
  \`
})
export class ProductTabs {}` },
      { label: 'Options', lang: 'html', src: `<!-- selectionMode: "follow" (default) selects as focus moves;
     "explicit" moves focus only, Enter/Space selects (use for heavy panels) -->
<div ngTabList selectionMode="explicit" [(selectedTab)]="current">…</div>

<!-- orientation="vertical": Up/Down instead of Left/Right -->
<!-- focusMode="activedescendant": focus stays on the list, aria-activedescendant moves -->
<!-- [wrap]="false": stop at the ends instead of wrapping -->` }
    ],

    commands: [
      { cmd: 'npm install @angular/aria', why: 'A separate package, versioned with <code>@angular/cdk</code> (a peer dependency). <b>Why:</b> it is not part of <code>@angular/core</code>, so apps that never need these widgets do not ship their code.' }
    ],

    tips: [
      'Style state through the ARIA attributes, for example <code>[aria-selected=\'true\']</code>. <b>Why:</b> the look can then never disagree with what the screen reader announces, because both read the same attribute.',
      'Add CSS that hides panels marked <code>inert</code>. <b>Why:</b> the directive removes hidden panels from the accessibility tree and from focus, but being headless it does not hide them visually.',
      'Use <code>selectionMode="explicit"</code> when a panel is expensive to render. <b>Why:</b> with <code>follow</code>, every ArrowRight through the list renders the panel it passes and removes the one it left. Add <code>[preserveContent]="true"</code> to a panel to keep its content once opened.',
      'Choose Angular Aria for a custom design and Angular Material for ready-made components. <b>Why:</b> Aria has no styles at all; Material gives you finished visuals, and fighting its styles costs more than writing your own CSS here.',
      'Test with the shipped harnesses, for example <code>TabsHarness</code> from <code>@angular/aria/tabs/testing</code>. <b>Why:</b> tests then select tabs the way users do and survive markup changes.'
    ],

    gotcha: 'Adding your own <code>(keydown)</code> handler or <code>tabindex</code> to an <code>ngTab</code> to "help". <b>Why:</b> the directive manages <code>tabindex</code> and the arrow keys itself (roving tabindex); a second handler fights it, and focus jumps twice or gets stuck. Configure behaviour through its inputs (<code>orientation</code>, <code>wrap</code>, <code>selectionMode</code>) instead.',

    quiz: [
      { q: 'With the defaults, what happens when focus is on a tab and the user presses ArrowRight?', options: ['Nothing until Enter is pressed', 'Focus leaves the tab list', 'The page scrolls right', 'Focus moves to the next tab and selects it'], answer: 3, why: 'The default selectionMode is follow, so moving focus also selects. With explicit, ArrowRight only moves focus and Enter or Space selects.' },
      { q: 'How many Tab-key stops does an <code>ngTabList</code> with five tabs have?', options: ['Five', 'One: only the active tab has tabindex=0', 'None', 'Six, including the list'], answer: 1, why: 'Roving tabindex makes the whole list one stop; arrow keys move within it. Tab then goes on to the panel.' },
      { q: 'What does <code>@angular/aria</code> leave to you?', options: ['All visual styling, including hiding inactive panels', 'ARIA roles', 'Keyboard navigation', 'aria-selected state'], answer: 0, why: 'It is headless: it supplies roles, state, keyboard and focus handling, and no CSS at all.' }
    ]
  });
})();
