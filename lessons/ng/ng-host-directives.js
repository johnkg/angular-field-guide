(function () {
  /* A toolbar with two save buttons. Each button needs three behaviours: tooltip, ripple, click tracking.
     Left: every usage lists the attribute directives. Right: <save-btn> composes them with hostDirectives. */
  const A = (s2, b2, extra) => [
    { k: 'tb', d: 0, label: '<app-toolbar>' },
    { k: 'b1', d: 1, label: '<save-btn appTooltip appRipple appTrackClick>' },
    { k: 'b2', d: 1, label: s2 ? '<save-btn appTooltip appRipple>' : '<save-btn appTooltip appRipple appTrackClick>', s: s2, badge: b2 }
  ].concat(extra || []);
  const kids = (p, s, badges) => [
    { k: p + 'r', d: 2, label: '+ Ripple', s: s, badge: (badges || {}).r || '' },
    { k: p + 't', d: 2, label: '+ Tooltip', s: s, badge: (badges || {}).t || '' },
    { k: p + 'c', d: 2, label: '+ TrackClick', s: s, badge: (badges || {}).c || '' }
  ];
  const B = (s, b1, badges, hostBadge) => [
    { k: 'tb', d: 0, label: '<app-toolbar>' },
    { k: 'b1', d: 1, label: '<save-btn tooltip="Save draft">', badge: hostBadge || '' }
  ].concat(kids('x', s, badges), [{ k: 'b2', d: 1, label: '<save-btn tooltip="Publish">', badge: b1 || '' }], kids('y', s, badges));
  const M = (attrs, forgot, tone) => [{ label: 'attributes per use', value: attrs }, { label: 'behaviours forgotten', value: forgot, tone }];

  AFG.lesson({
    id: 'ng-host-directives',
    lead: '<code>hostDirectives</code> lets a component (or directive) apply other directives to its own host element. Every <code>&lt;save-btn&gt;</code> then gets the tooltip, ripple and click tracking, without the person using it adding a single attribute.',
    why: 'When a behaviour lives in attribute directives, every usage must list them all. Someone forgets one, and that button silently has no analytics or no tooltip. Inheritance cannot help, because a class has one parent. Host directives compose behaviour inside the component, so it cannot be left off, and the component decides which of their inputs it exposes.',

    visual: {
      captions: [
        'Two save buttons. Left: each usage lists three attribute directives. Right: <code>&lt;save-btn&gt;</code> declares them in <code>hostDirectives</code>; the rows under each button are what Angular attaches.',
        'The second button on the left was copied without <code>appTrackClick</code>, so its clicks never reach analytics. On the right every instance gets all three, because the component owns the list.',
        'Inputs are private unless exposed. <code>{ directive: Tooltip, inputs: [\'text: tooltip\'] }</code> lets callers write <code>tooltip="…"</code>; the ripple has no inputs to expose.',
        'Order: host directives are created and bound first, then the host. The host\'s own host bindings run last, so they win, and it can <code>inject(Tooltip)</code> to talk to the instance on its element.'
      ],
      lanes: [
        { label: 'Attributes at every use', type: 'tree', steps: [
          { meters: M(3, 0), nodes: A('', '') },
          { meters: M(3, 1, 'bad'), nodes: A('dirty', 'no tracking') },
          { meters: M(3, 1, 'bad'), nodes: A('dirty', 'no tracking').map((n) => n.k === 'b1' ? Object.assign({}, n, { badge: 'every input open' }) : n) },
          { meters: M(3, 1, 'bad'), nodes: A('dirty', 'no tracking') }
        ] },
        { label: 'hostDirectives', type: 'tree', steps: [
          { meters: M(0, 0), nodes: B('') },
          { meters: M(0, 0, 'good'), nodes: B('new') },
          { meters: M(0, 0, 'good'), nodes: B('', '', { t: 'tooltip → text', r: 'no inputs exposed' }) },
          { meters: M(0, 0, 'good'), nodes: B('check', '', { r: '1st', t: '2nd', c: '3rd' }, '4th: host wins') }
        ] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'html', src: `<!-- Each usage repeats every behaviour; nothing ties them together. -->
<button save-btn tooltip="Save draft" ripple track-click="save_draft">Save</button>
<button save-btn tooltip="Publish" ripple>Publish</button>   <!-- forgot track-click -->

<!-- The closest thing to composition: a directive whose template adds the
     others, which needs replace/compile tricks and an extra wrapper element. -->` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, Directive, Injectable, inject, input } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class Analytics { track(event: string) { /* send */ } }

@Directive({ selector: '[appTooltip]', host: { '[attr.title]': 'text()' } })
export class Tooltip { text = input(''); }

@Directive({ selector: '[appRipple]', host: { class: 'ripple', '(pointerdown)': 'start($event)' } })
export class Ripple { start(e: PointerEvent) { /* draw at e.offsetX, e.offsetY */ } }

@Directive({ selector: '[appTrackClick]', host: { '(click)': 'send()' } })
export class TrackClick {
  event = input.required<string>();
  private analytics = inject(Analytics);
  send() { this.analytics.track(this.event()); }
}

@Component({
  selector: 'save-btn',
  hostDirectives: [
    Ripple,                                                  // no inputs exposed
    { directive: Tooltip, inputs: ['text: tooltip'] },       // <save-btn tooltip="…">
    { directive: TrackClick, inputs: ['event: trackAs'] }    // required: must be exposed
  ],
  host: { role: 'button', tabindex: '0' },
  template: \`<ng-content />\`
})
export class SaveBtn {
  private tooltip = inject(Tooltip); // same instance that sits on this element
}` },
      { label: 'Usage', lang: 'html', src: `<!-- No behaviour attributes: they come with the component. -->
<save-btn tooltip="Save draft" trackAs="save_draft">Save</save-btn>
<save-btn tooltip="Publish" trackAs="publish">Publish</save-btn>` }
    ],

    tips: [
      'Expose only the inputs and outputs callers need, and rename them to fit the component: <code>inputs: [\'text: tooltip\']</code>. <b>Why:</b> everything you expose becomes public API you must keep working; anything else stays an internal detail you can change.',
      'A required input of a host directive must be exposed. <b>Why:</b> nobody else can set it, so the compiler rejects the component instead of letting it fail at runtime.',
      'Use host directives for behaviour shared by many components; the <code>@angular/aria</code> <code>TabPanel</code> uses one for its deferred content. <b>Why:</b> one class can have only one parent, but any number of host directives.',
      'Do not overuse them on components rendered hundreds of times. <b>Why:</b> each host directive is a real instance with its own injector entry and bindings, so ten of them on every table cell add up.'
    ],

    gotcha: '<code>&lt;save-btn appTooltip="Save"&gt;</code> shows no tooltip and gives no error. <b>Why:</b> host directive inputs are not exposed by default and the directive\'s <code>selector</code> is ignored, so <code>appTooltip</code> is just a plain HTML attribute. Expose the input in <code>hostDirectives</code> and use the public name you gave it.',

    quiz: [
      { q: 'A component lists <code>Tooltip</code> in <code>hostDirectives</code> with no <code>inputs</code>. Can a caller set the tooltip text?', options: ['Yes, with appTooltip="…"', 'No: host directive inputs are private until the host exposes them', 'Yes, with [text]="…"', 'Only from a parent component'], answer: 1, why: 'Inputs and outputs of host directives are not part of the host\'s API unless listed in inputs/outputs, optionally with an alias.' },
      { q: 'Both the host directive and the host component set <code>[attr.role]</code>. Which value ends up on the element?', options: ['The host directive\'s', 'Neither; it is a compile error', 'Whichever was declared first in the file', 'The host component\'s, because its host bindings are applied last'], answer: 3, why: 'Host directives are created and bound before their host, so the host\'s own host bindings run last and override them.' },
      { q: 'How can <code>SaveBtn</code> call a method on the <code>Tooltip</code> instance on its own element?', options: ['inject(Tooltip) in SaveBtn', 'viewChild(Tooltip)', 'contentChild(Tooltip)', 'It cannot'], answer: 0, why: 'A host and its host directives can inject each other. Queries would not work: the tooltip is on the host element, not in the template or projected content.' }
    ]
  });
})();
