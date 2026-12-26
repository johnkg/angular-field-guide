(function () {
  /* Three order lines in one <form>. Left: every input has name="qty". Right: a unique name per row.
     Values and form.value are what Angular 22.3.4 really gives. */
  const form = (v, s) => ({ k: 'f', d: 0, label: 'form.value', note: v, s: s || '' });
  const row = (id, name, shows, model, s) => ({ k: 'r' + id, d: 1, label: '<input name="' + name + '">', badge: shows === '' ? 'empty' : 'shows ' + shows, note: 'line ' + id + ': qty ' + model, s: s || '' });
  const M = (n, tone) => [{ label: 'controls in the form', value: n, tone }];

  AFG.lesson({
    id: 'ng-ngmodel',
    lead: 'In a <b>template-driven form</b> you write the rules in the HTML and Angular builds the form for you. <code>&lt;form&gt;</code> becomes an <code>NgForm</code>, and each <code>[(ngModel)]</code> adds one control to it under its <code>name</code>. It is the closest thing to an AngularJS form, but the <code>name</code> matters much more.',
    why: 'In AngularJS, two inputs with the same <code>name</code> still keep their own values. In Angular they share <b>one</b> control, so every row shows the last row\'s value and the form keeps only one of them. There is no error, just wrong numbers on the screen, and it usually appears when an <code>ng-repeat</code> form is migrated to <code>@for</code>.',

    visual: {
      captions: [
        'Three order lines with quantities 1, 2 and 3; right after the first render the form is still empty, because Angular adds the controls a moment later.',
        'Each input joins the form under its <code>name</code>: on the left the first one creates <code>qty</code> and the other two get that same control, on the right each row gets its own.',
        'The values are written: on the left they all go into one control, the last one wins, and every input shows 3.',
        'The user types 9 in the first row, and on the left <code>form.value</code> now says 9 while lines 2 and 3 have no value of their own in the form.'
      ],
      lanes: [
        { label: 'name="qty" on every row', type: 'tree', steps: [
          { meters: M(0), nodes: [form('{ }'), row(1, 'qty', '', 1), row(2, 'qty', '', 2), row(3, 'qty', '', 3)] },
          { meters: M(1, 'bad'), nodes: [form('{ qty }', 'dirty'), row(1, 'qty', '', 1), row(2, 'qty', '', 2), row(3, 'qty', '', 3)] },
          { meters: M(1, 'bad'), nodes: [form('{ qty: 3 }', 'dirty'), row(1, 'qty', 3, 1, 'dirty'), row(2, 'qty', 3, 2, 'dirty'), row(3, 'qty', 3, 3)] },
          { meters: M(1, 'bad'), nodes: [form('{ qty: 9 }', 'dirty'), row(1, 'qty', 9, 9, 'focus'), row(2, 'qty', 3, 2, 'dirty'), row(3, 'qty', 3, 3)] }
        ] },
        { label: 'a unique name per row', type: 'tree', steps: [
          { meters: M(0), nodes: [form('{ }'), row(1, 'qty1', '', 1), row(2, 'qty2', '', 2), row(3, 'qty3', '', 3)] },
          { meters: M(3, 'good'), nodes: [form('{ qty1, qty2, qty3 }', 'new'), row(1, 'qty1', '', 1), row(2, 'qty2', '', 2), row(3, 'qty3', '', 3)] },
          { meters: M(3, 'good'), nodes: [form('{ qty1: 1, qty2: 2, qty3: 3 }'), row(1, 'qty1', 1, 1, 'new'), row(2, 'qty2', 2, 2, 'new'), row(3, 'qty3', 3, 3, 'new')] },
          { meters: M(3, 'good'), nodes: [form('{ qty1: 9, qty2: 2, qty3: 3 }', 'new'), row(1, 'qty1', 9, 9, 'focus'), row(2, 'qty2', 2, 2), row(3, 'qty3', 3, 3)] }
        ] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'html', src: `<form name="order" novalidate ng-submit="order.$valid && vm.save()">
  <div ng-repeat="l in vm.lines track by l.id">
    <!-- the same name on every row still works for the values,
         but order.qty is only the last row -->
    <input type="number" name="qty{{ ::l.id }}" ng-model="l.qty" required min="1">
    <p ng-show="order['qty' + l.id].$touched && order['qty' + l.id].$invalid">
      Enter 1 or more
    </p>
  </div>
  <button type="submit">Save</button>
</form>` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';

@Component({
  selector: 'app-order',
  imports: [FormsModule],
  template: \`
    <form #order="ngForm" (ngSubmit)="save(order)">
      @for (l of lines; track l.id) {
        <input type="number" [name]="'qty' + l.id" [(ngModel)]="l.qty"
               required min="1" #qty="ngModel">
        @if (qty.touched && qty.invalid) { <p>Enter 1 or more</p> }
      }
      <button type="submit">Save</button>
    </form>
  \`
})
export class Order {
  lines = [{ id: 1, qty: 1 }, { id: 2, qty: 2 }, { id: 3, qty: 3 }];

  save(order: NgForm) {
    if (order.invalid) {
      order.control.markAllAsTouched();   // show every message
      return;
    }
    console.log(order.value);             // { qty1: 1, qty2: 2, qty3: 3 }
  }
}` }
    ],

    tips: [
      'Inside a loop, build the name from the row\'s id: <code>[name]="\'qty\' + l.id"</code>. <b>Why:</b> the name is the key in the form. An id stays with its row, while <code>$index</code> moves to another row when you delete one.',
      'For a field that should not be part of the form, such as a search box inside it, add <code>[ngModelOptions]="{ standalone: true }"</code>. <b>Why:</b> without a <code>name</code> or this option Angular throws <code>NG01352</code>.',
      'Get a field\'s state with <code>#qty="ngModel"</code>. <b>Why:</b> plain <code>#qty</code> gives you the HTML element, which has no <code>touched</code> or <code>invalid</code>.',
      'Keep the value in a signal when code other than the form can change it: <code>[(ngModel)]="name"</code> accepts a signal. <b>Why:</b> in a zoneless app, a plain property set after an <code>await</code> or a timer does not redraw the input.',
      'For a new form with rules that depend on each other, choose Signal Forms. <b>Why:</b> there the rules live in typed code you can test without a page. Template-driven is fine for a few simple fields, and is the smallest step from AngularJS.'
    ],

    gotcha: 'Reading <code>form.value</code> or <code>form.valid</code> in <code>ngAfterViewInit</code> gives an empty, valid form. <code>ngModel</code> adds its control and writes its value just <b>after</b> the first render, so the fields are not there yet. The same goes for tests: <code>await fixture.whenStable()</code> before you read an input\'s value.',

    quiz: [
      { q: 'Three rows in <code>@for</code> have <code>name="qty"</code> and values 1, 2 and 3. What do the inputs show in Angular?', options: ['1, 2, 3', 'Nothing: Angular throws an error', '1, 1, 1', '3, 3, 3'], answer: 3, why: 'All three share the one control called qty. Each row writes its value into it, the last write wins, and every input shows that value.' },
      { q: 'An input with <code>[(ngModel)]</code> inside a <code>&lt;form&gt;</code> has no <code>name</code>. What happens?', options: ['It works like in AngularJS', 'Angular throws NG01352', 'Angular uses the <code>id</code> instead', 'It joins the form under an empty name'], answer: 1, why: 'The form needs a key for the control. Give it a name, or mark it standalone if it should stay out of the form.' },
      { q: 'Which gives you <code>touched</code> and <code>invalid</code> of one field in the template?', options: ['<code>#email="ngModel"</code>', '<code>#email</code>', '<code>name="email"</code>', '<code>#email="ngForm"</code>'], answer: 0, why: 'ngModel is the name the directive exports. A bare #email points at the HTML element, and ngForm is the whole form.' }
    ]
  });
})();
