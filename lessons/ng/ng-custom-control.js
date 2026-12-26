(function () {
  /* One rating field. Left column: the form's side. Right column: the control's side. One row per thing they tell each other. */
  const L = (k, y, label, val, s) => ({ k, x: 120, y, w: 170, h: 56, label, val, s: s || '' });
  const R = (k, y, label, val, s) => ({ k, x: 470, y, w: 230, h: 56, label, val, s: s || '' });
  const E = (from, to, label, s) => ({ from, to, label, s: s || 'dim' });
  // st: which row is active and in which direction. names = the control's three members
  const step = (names, o) => ({
    nodes: [
      L('v', 60, 'value', o.v, o.on === 'in' || o.on === 'out' ? 'hot' : ''), L('t', 170, 'touched', o.t, o.on === 'touch' ? 'hot' : ''), L('d', 280, 'disabled', o.d, o.on === 'off' ? 'hot' : ''),
      R('cv', 60, names[0], 'shows ' + o.shows, o.shows === o.v ? (o.on === 'in' || o.on === 'out' ? 'ok' : '') : 'bad'), R('ct', 170, names[1], null, o.on === 'touch' ? 'ok' : ''), R('cd', 280, names[2], o.on === 'off' && o.shows !== o.v ? 'buttons still on' : null, o.on === 'off' ? (o.shows === o.v ? 'ok' : 'bad') : '')
    ],
    edges: [
      o.on === 'out' ? E('cv', 'v', 'user picks 4', 'pulse') : E('v', 'cv', o.on === 'in' ? 'form sets it' : '', o.on === 'in' ? 'pulse' : 'dim'),
      E('ct', 't', o.on === 'touch' ? 'focus left' : '', o.on === 'touch' ? 'pulse' : 'dim'),
      E('d', 'cd', o.on === 'off' ? 'form disables it' : '', o.on === 'off' ? 'pulse' : 'dim')
    ]
  });
  const run = (names, last) => [
    step(names, { v: 3, shows: 3, t: false, d: false, on: 'in' }),
    step(names, { v: 4, shows: 4, t: false, d: false, on: 'out' }),
    step(names, { v: 4, shows: 4, t: true, d: false, on: 'touch' }),
    step(names, { v: 5, shows: last, t: true, d: false, on: 'in' }),
    step(names, { v: 5, shows: last, t: null, d: true, on: 'off' })
  ];

  AFG.lesson({
    id: 'ng-custom-control',
    lead: 'A star rating, a date picker or a money box can be a real form field. Since v22 you give the component a <code>value = model()</code> and it works with <code>[formField]</code>, <code>formControlName</code> and <code>[(ngModel)]</code>. Before that, you wrote four callback methods called <code>ControlValueAccessor</code>, which you will still meet in most code.',
    why: 'If your component is not a real form field, you pass its value in and out by hand and the form knows nothing about it. It is not in <code>form.value</code>, <code>required</code> does not work, <code>disable()</code> does nothing, and the form can be sent while the field is empty.',

    visual: {
      captions: [
        'The form opens with a saved rating of 3 and gives it to the control: <code>writeValue(3)</code> on the left, a normal <code>value</code> input on the right.',
        'The user picks 4 and the control reports it: the old way calls the stored <code>onChange</code>, the new way is just <code>value.set(4)</code>.',
        'Focus leaves the control and it says so; without this the field never counts as touched, so its error message may never show.',
        'Code sets the field to 5, for example after loading data: the old control stores it in a plain property, nothing redraws a zoneless app, and it still shows 4.',
        'The form disables the field, and the control must turn off its own buttons. The old one keeps that in a plain property too, so its buttons stay on.'
      ],
      lanes: [
        { label: 'ControlValueAccessor, plain property', type: 'flow', steps: run(['writeValue / onChange', 'onTouched()', 'setDisabledState()'], 4) },
        { label: 'FormValueControl (v22)', type: 'flow', steps: run(['value = model(0)', 'touch = output()', 'disabled = input(false)'], 5) }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'js', src: `angular.module('app').component('starRating', {
  require: { ngModel: 'ngModel' },      // <star-rating ng-model="vm.stars" required>
  template:
    '<button type="button" ng-repeat="n in [1, 2, 3, 4, 5]" ng-click="$ctrl.pick(n)">' +
    '{{ n <= $ctrl.value ? "★" : "☆" }}</button>',
  controller: function () {
    var $ctrl = this;
    $ctrl.$onInit = function () {
      // form → control
      $ctrl.ngModel.$render = function () { $ctrl.value = $ctrl.ngModel.$viewValue; };
    };
    // control → form
    $ctrl.pick = function (n) {
      $ctrl.value = n;
      $ctrl.ngModel.$setViewValue(n);
    };
  }
});` },
      { label: 'ControlValueAccessor', lang: 'ts', src: `import { Component, forwardRef, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

@Component({
  selector: 'app-rating',
  template: \`
    @for (n of [1, 2, 3, 4, 5]; track n) {
      <button type="button" [disabled]="disabled()" [attr.aria-label]="n + ' of 5'"
              [attr.aria-pressed]="n === value()" (click)="pick(n)" (blur)="onTouched()">
        {{ n <= value() ? '★' : '☆' }}
      </button>
    }
  \`,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => Rating), multi: true }]
})
export class Rating implements ControlValueAccessor {
  value = signal(0);                  // a signal, so writeValue() redraws
  disabled = signal(false);
  onChange = (n: number) => {};
  onTouched = () => {};

  writeValue(n: number | null) { this.value.set(n ?? 0); }
  registerOnChange(fn: (n: number) => void) { this.onChange = fn; }
  registerOnTouched(fn: () => void) { this.onTouched = fn; }
  setDisabledState(off: boolean) { this.disabled.set(off); }

  pick(n: number) { this.value.set(n); this.onChange(n); }
}` },
      { label: 'FormValueControl (v22)', lang: 'ts', src: `import { Component, input, model, output } from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';

@Component({
  selector: 'app-rating',
  template: \`
    @for (n of [1, 2, 3, 4, 5]; track n) {
      <button type="button" [disabled]="disabled()" [attr.aria-label]="n + ' of 5'"
              [attr.aria-pressed]="n === value()" (click)="value.set(n)" (blur)="touch.emit()">
        {{ n <= value() ? '★' : '☆' }}
      </button>
    }
  \`
})
export class Rating implements FormValueControl<number> {
  value = model(0);          // required: this name and a model()
  disabled = input(false);   // optional: the form fills these in
  touch = output<void>();    // optional: tells the form "focus left"
}

// all three work:
// <app-rating [formField]="reviewForm.stars" />
// <app-rating formControlName="stars" />
// <app-rating [(ngModel)]="stars" />` }
    ],

    tips: [
      'Always send <code>touch</code> (or call <code>onTouched()</code>) when focus leaves. <b>Why:</b> most forms show an error only on a touched field, so without it the user sees no message until they press Save.',
      'For an on/off control, name the model <code>checked</code> instead of <code>value</code> and implement <code>FormCheckboxControl</code>. <b>Why:</b> Angular decides by the name which kind it is, and a control may have only one of the two.',
      'Keep rules such as "at least 1 star" in the form, not in the control. Add <code>invalid = input(false)</code> if the control should look different when wrong. <b>Why:</b> another form may need other rules, and the form can only block Save for rules it knows about.',
      'Still on <code>ControlValueAccessor</code>? Store what <code>writeValue()</code> gets in a signal. <b>Why:</b> the form calls it from code, not from a click in your component, so with a plain property nothing tells a zoneless app to redraw. (<code>ngModel</code> does ask for a redraw, so the bug can hide until someone uses the control with <code>formControlName</code>.)',
      'Accept <code>null</code> in <code>writeValue()</code>. <b>Why:</b> <code>reset()</code> on a reactive form sends <code>null</code>, unless the control was made non-nullable.'
    ],

    gotcha: 'Forget the provider or the <code>value</code> model, and the error depends on the kind of form: <code>NG01203: No value accessor</code> with <code>formControl</code> or <code>ngModel</code>, <code>NG01914: … is an invalid [formField] directive host</code> with Signal Forms. Both mean the same thing: Angular found your component, but not a way to read and write its value.',

    quiz: [
      { q: 'What is the least a v22 component needs to work as a form field with <code>[formField]</code>?', options: ['An <code>NG_VALUE_ACCESSOR</code> provider', 'A model signal called <code>value</code> (or <code>checked</code>)', '<code>writeValue()</code> and <code>registerOnChange()</code>', 'An <code>&lt;input&gt;</code> in its template'], answer: 1, why: 'Angular looks for the model by name and connects it to the field. disabled, touch and the rest are optional.' },
      { q: 'Your rating works, but its "Required" message never shows when the user tabs past it. What is missing?', options: ['A <code>required</code> rule inside the control', 'The <code>name</code> attribute', '<code>setDisabledState()</code>', 'Telling the form that focus left: <code>touch.emit()</code> or <code>onTouched()</code>'], answer: 3, why: 'The message waits for touched. A native input reports blur by itself, but your component must do it.' },
      { q: 'A <code>ControlValueAccessor</code> keeps its value in a plain property. Clicking works, but <code>setValue(5)</code> from code changes nothing on screen. Why?', options: ['<code>setValue()</code> does not call <code>writeValue()</code>', 'The control is disabled', 'Nothing told Angular to redraw the control: use a signal', '<code>multi: true</code> is missing'], answer: 2, why: 'writeValue(5) ran and the property is 5. A click marks the component for redraw, a plain assignment does not. Setting a signal does.' }
    ]
  });
})();
