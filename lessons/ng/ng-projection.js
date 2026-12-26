(function () {
  /* The rendered DOM of one <app-card>. Keys follow the parent's nodes as they move into the card's slots. */
  const card = { k: 'card', d: 0, label: '<app-card>' };
  const hdr = { k: 'hdr', d: 1, label: '<header>' };
  const sec = { k: 'sec', d: 1, label: '<section>' };
  const ftr = { k: 'ftr', d: 1, label: '<footer>' };
  const slotT = { k: 'sT', d: 2, label: '<ng-content select="[card-title]" />', s: 'dim' };
  const slotD = { k: 'sD', d: 2, label: '<ng-content />', s: 'dim' };
  const slotA = { k: 'sA', d: 2, label: '<ng-content select="[card-actions]" />', s: 'dim' };
  const h2 = (o) => Object.assign({ k: 'h2', d: 2, label: '<h2 card-title>Orders</h2>' }, o);
  const chart = (o) => Object.assign({ k: 'ch', d: 2, label: '<app-chart />' }, o);
  const btn = (o) => Object.assign({ k: 'btn', d: 2, label: '<button card-actions>Refresh</button>' }, o);
  const M = (filled, created, tone) => [{ label: 'slots filled', value: filled }, { label: 'app-chart instances', value: created, tone }];

  AFG.lesson({
    id: 'ng-projection',
    lead: 'Content projection lets a component wrap markup that its parent supplies. The child marks slots with <code>&lt;ng-content&gt;</code>; <code>select</code> picks which parent nodes go into which slot, and one slot without <code>select</code> catches everything else.',
    why: 'Without projection, a reusable card or dialog needs an input for every title, button and body variant, and grows a new flag each time someone wants something slightly different. Projection lets the parent pass real markup and components, so the card stays small. The catch: projected content belongs to the parent, so it is always created, even when the card hides it.',

    visual: {
      steps: [
        { caption: 'The parent writes three children inside <code>&lt;app-card&gt;</code>. They are created by the parent, in the parent\'s template.', meters: M(0, 1),
          nodes: [card, h2({ d: 1, badge: 'from parent' }), chart({ d: 1, badge: 'from parent' }), btn({ d: 1, badge: 'from parent' })] },
        { caption: 'The card renders its own template: a header, section and footer, each with an <code>&lt;ng-content&gt;</code> slot. The parent\'s nodes wait to be placed.', meters: M(0, 1),
          nodes: [card, hdr, slotT, sec, slotD, ftr, slotA, h2({ d: 1, s: 'hide', badge: 'waiting' }), chart({ d: 1, s: 'hide', badge: 'waiting' }), btn({ d: 1, s: 'hide', badge: 'waiting' })] },
        { caption: '<code>&lt;h2 card-title&gt;</code> matches <code>select="[card-title]"</code> and moves into the header. It is the same node, not a copy.', meters: M(1, 1),
          nodes: [card, hdr, h2({ s: 'focus', badge: 'matched [card-title]' }), sec, slotD, ftr, slotA, chart({ d: 1, s: 'hide', badge: 'waiting' }), btn({ d: 1, s: 'hide', badge: 'waiting' })] },
        { caption: 'The button matches <code>[card-actions]</code> and goes to the footer. <code>&lt;app-chart&gt;</code> matches no selector, so the slot without <code>select</code> takes it.', meters: M(3, 1),
          nodes: [card, hdr, h2(), sec, chart({ s: 'focus', badge: 'default slot' }), ftr, btn({ s: 'focus', badge: 'matched [card-actions]' })] },
        { caption: 'The card wraps its body slot in <code>@if (expanded())</code> and the user collapses it. The chart disappears from view, but the parent still created it: it is not destroyed and its constructor already ran.', meters: M(2, 1, 'warn'),
          nodes: [card, hdr, h2(), sec, chart({ s: 'hide', badge: 'still alive', note: 'Projected content lives as long as the parent, not the slot. Use ng-template to create it lazily.' }), ftr, btn()] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'js', src: `// multi-slot transclusion (1.5+): slot name → element name, '?' = optional
angular.module('app').component('appCard', {
  transclude: { title: '?cardTitle', actions: '?cardActions' },
  template:
    '<header ng-transclude="title"></header>' +
    '<section ng-transclude></section>' +            // everything else
    '<footer ng-transclude="actions">Close</footer>'  // fallback if no actions
});

// usage: transcluded content is linked to the PARENT scope
// <app-card>
//   <card-title>Orders</card-title>
//   <order-chart></order-chart>
//   <card-actions><button ng-click="vm.refresh()">Refresh</button></card-actions>
// </app-card>` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component } from '@angular/core';

@Component({
  selector: 'app-card',
  template: \`
    <header><ng-content select="[card-title]" /></header>
    <section><ng-content /></section>
    <footer>
      <ng-content select="[card-actions]">
        <button>Close</button>  <!-- fallback when the parent passes no actions -->
      </ng-content>
    </footer>
  \`
})
export class Card {}

// parent template
// <app-card>
//   <h2 card-title>Orders</h2>
//   <app-chart [data]="orders()" />
//   <button card-actions (click)="refresh()">Refresh</button>
// </app-card>` },
      { label: 'Lazy content', lang: 'ts', src: `import { Component, TemplateRef, contentChild, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';

// The parent passes a template, not live nodes, so nothing is created until shown.
@Component({
  selector: 'app-expander',
  imports: [NgTemplateOutlet],
  template: \`
    <button (click)="open.update(o => !o)">Toggle</button>
    @if (open()) {
      <ng-container [ngTemplateOutlet]="body()" />
    }
  \`
})
export class Expander {
  open = signal(false);
  body = contentChild.required(TemplateRef);
}

// parent: <app-expander><ng-template><app-chart /></ng-template></app-expander>` }
    ],

    tips: [
      'Select on attributes like <code>[card-title]</code> rather than tag names. <b>Why:</b> the parent can then use any element (<code>h2</code>, <code>h3</code>, a component) for the title, and the card does not care.',
      'Write the attribute or class you select on as plain text in the template. <b>Why:</b> Angular picks the slot once, when the card is created, and never checks again. A class added with <code>[class.title]="x"</code> is not seen, so the node lands in the default slot.',
      'Use <code>ngProjectAs="[card-title]"</code> when the node you pass is wrapped in an <code>&lt;ng-container&gt;</code>. <b>Why:</b> Angular only looks at the direct children of <code>&lt;app-card&gt;</code>, so it checks the container, not the <code>h2</code> inside it, and the content falls into the default slot.',
      'Always add one <code>&lt;ng-content /&gt;</code> without <code>select</code> unless you mean to drop extras. <b>Why:</b> parent nodes that match no slot are not rendered at all, with no warning.',
      'Never wrap <code>&lt;ng-content&gt;</code> in <code>@if</code>, <code>@for</code> or <code>@switch</code>; pass an <code>&lt;ng-template&gt;</code> instead. <b>Why:</b> projected content is created by the parent whether or not the slot is shown, so a hidden chart still runs its constructor, subscriptions and HTTP calls.'
    ],

    gotcha: 'A tabs component wraps each tab\'s <code>&lt;ng-content&gt;</code> in <code>@if (active())</code> to make the tabs lazy. Every tab\'s components are still created up front and keep running while hidden. <b>Why:</b> projected content is instantiated by the parent that wrote it; the <code>@if</code> only decides where the DOM is attached. Lazy tabs need <code>&lt;ng-template&gt;</code> plus <code>ngTemplateOutlet</code> (or <code>@defer</code> inside the tab).',

    quiz: [
      { q: 'A card has <code>&lt;ng-content select="[card-title]" /&gt;</code> and nothing else. The parent also passes a <code>&lt;p&gt;</code>. What happens to it?', options: ['It goes into the title slot', 'It is not rendered', 'It is appended after the card', 'Angular throws an error'], answer: 1, why: 'Content that matches no slot is only rendered when there is an ng-content without select to catch it. Otherwise it is silently dropped.' },
      { q: 'The card hides its body slot with <code>@if (open())</code>. While closed, does the projected <code>&lt;app-chart&gt;</code> exist?', options: ['No, it is destroyed', 'Only its template exists', 'Yes: the parent created it and it stays alive', 'Only in development mode'], answer: 2, why: 'Projected content belongs to the parent, which always creates it. The @if only controls whether it is attached in the card.' },
      { q: 'What is the AngularJS equivalent of <code>&lt;ng-content select="[card-title]"&gt;</code>?', options: ['A named transclusion slot: ng-transclude="title"', 'ng-include', 'ng-bind-html', 'require: "^appCard"'], answer: 0, why: 'AngularJS 1.5+ multi-slot transclusion maps slot names to element names, and ng-transclude="slotName" marks where each one goes.' }
    ]
  });
})();
