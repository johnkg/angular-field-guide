(function () {
  /* One Signal Forms login form. Rows = the field tree that form() builds from the model signal.
     s: '' untouched · 'focus' has focus · 'dirty' invalid and shown · 'new' valid. Badges show the state signals. */
  const row = (k, d, label, s, badge, note) => ({ k, d, label, s: s || '', badge: badge || '', note: note || '' });
  const form = (s, b) => row('f', 0, 'loginForm()', s, b);
  const em = (s, b, n) => row('e', 1, 'loginForm.email()', s, b, n);
  const pw = (s, b, n) => row('p', 1, 'loginForm.password()', s, b, n);
  const model = (v) => row('m', 0, 'loginModel()', 'onpush', '', v);
  const M = (valid, runs, tone) => [{ label: 'form valid', value: valid, tone }, { label: 'submit action runs', value: runs }];

  AFG.lesson({
    id: 'ng-forms',
    lead: 'Typed reactive forms (v14) gave <code>FormGroup</code> and <code>FormControl</code> real types. <b>Signal Forms</b> go further: your data lives in one <code>signal</code>, <code>form()</code> builds a field tree from it, and every field\'s state (<code>value</code>, <code>valid</code>, <code>dirty</code>, <code>touched</code>, <code>errors</code>) is a signal.',
    why: 'In reactive forms, <code>form.valid</code> and <code>control.errors</code> are plain properties and changes arrive as Observables, so in an OnPush, zoneless app a value set from code can leave the screen stale. Signal Forms state is all signals, so the right message and button state appear exactly where they are read, and the model signal is always the single source of truth.',

    visual: {
      steps: [
        { caption: '<code>form(loginModel, …)</code> builds one field per property. Both fields start pristine and untouched, and invalid because they are <code>required</code>.', meters: M('false', 0, 'bad'),
          nodes: [model("{ email: '', password: '' }"), form('', 'invalid'), em('', 'pristine · untouched · invalid'), pw('', 'pristine · untouched · invalid')] },
        { caption: 'The user types <code>ana@</code>. The model signal updates on every keystroke; email is now dirty and fails the <code>email</code> rule, but no message shows yet because it is not touched.', meters: M('false', 0, 'bad'),
          nodes: [model("{ email: 'ana@', password: '' }"), form('', 'invalid'), em('focus', 'dirty · untouched · invalid'), pw('', 'pristine · untouched · invalid')] },
        { caption: 'The user tabs away. Email becomes <code>touched</code>, so <code>touched() &amp;&amp; invalid()</code> is true and the error message appears, on that field only.', meters: M('false', 0, 'bad'),
          nodes: [model("{ email: 'ana@', password: '' }"), form('', 'invalid'), em('dirty', 'dirty · touched · invalid', 'Enter a valid email address'), pw('focus', 'pristine · untouched · invalid')] },
        { caption: 'They fix the email and click Log in with no password. <code>submit()</code> marks every field touched, finds a failed rule and does not run the action. The password error appears.', meters: M('false', 0, 'bad'),
          nodes: [model("{ email: 'ana@x.io', password: '' }"), form('dirty', 'invalid · submit blocked'), em('new', 'dirty · touched · valid'), pw('dirty', 'pristine · touched · invalid', 'Password is required')] },
        { caption: 'A valid password makes the whole tree valid. Submit runs the action once with <code>loginModel()</code>, and <code>submitting()</code> is true while it runs.', meters: M('true', 1, 'good'),
          nodes: [model("{ email: 'ana@x.io', password: '••••••••' }"), form('new', 'valid · submitting'), em('new', 'dirty · touched · valid'), pw('new', 'dirty · touched · valid')] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'html', src: `<form name="login" novalidate ng-submit="login.$valid && vm.submit()">
  <input type="email" name="email" ng-model="vm.user.email" required>
  <p ng-show="login.email.$touched && login.email.$error.required">Email is required</p>
  <p ng-show="login.email.$touched && login.email.$error.email">Enter a valid email address</p>

  <input type="password" name="password" ng-model="vm.user.password" required ng-minlength="8">

  <!-- $pristine/$dirty, $untouched/$touched, $valid/$invalid live on each control -->
  <button type="submit" ng-disabled="login.$invalid">Log in</button>
</form>` },
      { label: 'Typed reactive (v14+)', lang: 'ts', src: `import { Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  template: \`
    <form [formGroup]="form" (ngSubmit)="submit()">
      <input type="email" formControlName="email" />
      <input type="password" formControlName="password" />
      <button type="submit">Log in</button>
    </form>
  \`
})
export class Login {
  // FormGroup<{ email: FormControl<string>; password: FormControl<string> }>
  form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]]
  });

  submit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const { email, password } = this.form.getRawValue(); // both typed as string
  }
}` },
      { label: 'Signal Forms (v22)', lang: 'ts', src: `import { Component, inject, signal } from '@angular/core';
import { email, form, FormField, minLength, required, submit } from '@angular/forms/signals';

@Component({
  selector: 'app-login',
  imports: [FormField],
  template: \`
    <!-- novalidate: let Angular show the errors, not the browser -->
    <form novalidate (submit)="onSubmit($event)">
      <input type="email" [formField]="loginForm.email" />
      @if (loginForm.email().touched() && loginForm.email().invalid()) {
        @for (e of loginForm.email().errors(); track e) { <p>{{ e.message }}</p> }
      }

      <input type="password" [formField]="loginForm.password" />
      @if (loginForm.password().touched() && loginForm.password().invalid()) {
        @for (e of loginForm.password().errors(); track e) { <p>{{ e.message }}</p> }
      }

      <button type="submit">Log in</button>
    </form>
  \`
})
export class Login {
  private auth = inject(AuthService);
  loginModel = signal({ email: '', password: '' });   // the single source of truth

  loginForm = form(this.loginModel, (p) => {
    required(p.email, { message: 'Email is required' });
    email(p.email, { message: 'Enter a valid email address' });
    required(p.password, { message: 'Password is required' });
    minLength(p.password, 8, { message: 'At least 8 characters' });
  });

  async onSubmit(event: Event) {
    event.preventDefault();
    // marks fields touched, stops if any rule fails, else runs the action
    await submit(this.loginForm, async () => {
      await this.auth.login(this.loginModel());
    });
  }
}` }
    ],

    tips: [
      'Show errors on <code>touched() &amp;&amp; invalid()</code>, not on <code>invalid()</code> alone. <b>Why:</b> every required field is invalid the moment the form opens, so the user would see a wall of red before typing anything.',
      'Keep one model signal and read it on submit. <b>Why:</b> the form writes straight into it, so there is no separate "form value" to keep in sync with your data.',
      'Use <code>submit()</code> instead of hand-rolling "mark all touched, then check valid". <b>Why:</b> it marks fields touched so the errors appear, skips the action when a rule fails, and blocks a double submit while one is running.',
      'Put <code>novalidate</code> on the <code>&lt;form&gt;</code> (<code>[formRoot]</code> adds it for you). <b>Why:</b> Signal Forms also sets the HTML <code>required</code> attribute, so without it the browser blocks the submit first, and neither your handler nor your messages run.',
      'Use the <code>when</code> option for conditional rules: <code>required(p.promo, { when: ({ valueOf }) => valueOf(p.hasPromo) })</code>. <b>Why:</b> the rule switches on and off by itself as the other field changes, with no subscription to clean up.',
      'Still on reactive forms? Use <code>NonNullableFormBuilder</code>. <b>Why:</b> without it, <code>reset()</code> sets controls to <code>null</code>, so every value is typed <code>string | null</code> and you write null checks everywhere.'
    ],

    gotcha: 'A reactive form loads saved data with <code>this.form.patchValue(data)</code> inside a <code>subscribe()</code>. The inputs change, but a <code>{{ form.value.email }}</code> preview can keep the old text. <b>Why:</b> <code>form.value</code> is a plain property. Angular only redraws when something it tracks changes too, such as the form going from invalid to valid, so the bug comes and goes. Read it through <code>toSignal(form.valueChanges)</code>, or move the form to Signal Forms, where that state is already signals.',

    quiz: [
      { q: 'A Signal Forms field is invalid but no error shows until the user leaves it. What is the template checking?', options: ['invalid() only', 'touched() &amp;&amp; invalid()', 'dirty() only', 'pending()'], answer: 1, why: 'touched becomes true on blur. Checking it together with invalid() hides errors until the user has had a chance to fill the field.' },
      { q: 'Where does a Signal Forms form keep its data?', options: ['In a FormGroup created by form()', 'In the DOM inputs', 'In the model signal passed to form()', 'In a separate value() copy that you sync on submit'], answer: 2, why: 'form() wraps your model signal and writes into it as the user types, so the signal is the single source of truth.' },
      { q: 'What does submit() from @angular/forms/signals do when a required field is empty?', options: ['Runs the action anyway', 'Clears the form', 'Throws an error', 'Marks fields touched and does not run the action'], answer: 3, why: 'submit() marks interactive fields touched so their errors appear, and resolves false without running the action when validation fails.' }
    ]
  });
})();
