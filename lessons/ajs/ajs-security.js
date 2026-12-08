(function () {
  /* The same user comment rendered two ways. Left: the developer silenced the $sce error with trustAsHtml.
     Right: ngSanitize's $sanitize cleans it (the default for ng-bind-html once ngSanitize is loaded).
     steal() stands for any attacker script. */
  const host = (badge) => ({ k: 'host', d: 0, label: '<div ng-bind-html="vm.comment">', badge });
  const R = (risk, tone) => [{ label: 'script paths open', value: risk, tone }];
  const b = { k: 'b', d: 1, label: '<b>Thanks!</b>' };

  AFG.lesson({
    id: 'ajs-security',
    lead: 'AngularJS escapes <code>{{ }}</code> output, and <code>ng-bind-html</code> only renders HTML that <code>$sce</code> (Strict Contextual Escaping) accepts: either cleaned by <code>ngSanitize</code> or explicitly marked with <code>$sce.trustAsHtml</code>. Your job is to keep those guards on, keep user text out of templates, add a CSP with <code>ng-csp</code>, and plan for the fact that 1.8.3 gets no more security fixes.',
    why: 'One <code>trustAsHtml</code> on user content, or one server page that pastes user text into an AngularJS template, lets an attacker run script in your users\' sessions: read what they see, act as them, steal tokens from storage. Since support ended in January 2022, newly found AngularJS flaws are published without an official fix, so every year on 1.x the list of known, unpatched issues grows.',

    visual: {
      captions: [
        'A comment arrives from the API: <code>&lt;b&gt;Thanks!&lt;/b&gt;&lt;img src="x" onerror="steal()"&gt;</code>; on the left a developer silenced the <code>$sce:unsafe</code> error with <code>$sce.trustAsHtml</code>, on the right <code>ngSanitize</code> is loaded and cleans it.',
        'Trusted HTML is inserted as is, so the broken image fires <code>onerror</code> and the attacker\'s script runs; <code>$sanitize</code> keeps the <code>&lt;b&gt;</code> and the image but drops the <code>onerror</code> attribute.',
        'A link with <code>href="javascript:steal()"</code> goes the same way: trusted, it runs script when clicked; sanitised, the unsafe <code>href</code> is removed and only the link text is left.',
        'The server renders the user\'s name into the page before AngularJS compiles it: the sanitizer never sees it, so <code>{{ … }}</code> typed by the user runs as an AngularJS expression unless that part is inert under <code>ng-non-bindable</code>.',
        'End of life: flaws keep being found in the URL checks built into AngularJS, such as <code>srcset</code> (CVE-2024-8372) and SVG <code>&lt;image href&gt;</code> (CVE-2025-0716), which let user-supplied URLs load images from hosts you meant to block, and 1.8.3 gets no fix on either side.'
      ],
      lanes: [
        { label: '$sce.trustAsHtml(userHtml)', type: 'tree', steps: [
          { meters: R(0), nodes: [host('trusted: no checks')] },
          { meters: R(1, 'bad'), nodes: [host('trusted: no checks'), b, { k: 'img', d: 1, label: '<img src="x" onerror="steal()">', s: 'dirty', note: 'image fails, onerror runs the script' }] },
          { meters: R(2, 'bad'), nodes: [host('trusted: no checks'), b, { k: 'img', d: 1, label: '<img src="x" onerror="steal()">', s: 'dirty' }, { k: 'a', d: 1, label: '<a href="javascript:steal()">profile</a>', s: 'dirty', note: 'runs script on click' }] },
          { meters: R(3, 'bad'), nodes: [{ k: 'tpl', d: 0, label: '<p>Hi {{ …attacker expression… }}</p>', s: 'dirty', note: 'server put user text in the template: AngularJS evaluates it' }, host('trusted: no checks'), b, { k: 'img', d: 1, label: '<img src="x" onerror="steal()">', s: 'dirty' }, { k: 'a', d: 1, label: '<a href="javascript:steal()">profile</a>', s: 'dirty' }] },
          { meters: R(3, 'bad'), nodes: [{ k: 'tpl', d: 0, label: '<p>Hi {{ …attacker expression… }}</p>', s: 'dirty' }, host('trusted: no checks'), b, { k: 'img', d: 1, label: '<img src="x" onerror="steal()">', s: 'dirty' }, { k: 'a', d: 1, label: '<a href="javascript:steal()">profile</a>', s: 'dirty' }, { k: 'cve', d: 0, label: '<img ng-srcset="{{ vm.user.photos }}">', s: 'dirty', badge: 'no 1.x patch', note: 'CVE-2024-8372: blocked image hosts get through' }] }
        ] },
        { label: 'ngSanitize ($sanitize)', type: 'tree', steps: [
          { meters: R(0), nodes: [host('sanitised')] },
          { meters: R(0, 'good'), nodes: [host('sanitised'), b, { k: 'img', d: 1, label: '<img src="x">', s: 'new', note: 'onerror stripped' }] },
          { meters: R(0, 'good'), nodes: [host('sanitised'), b, { k: 'img', d: 1, label: '<img src="x">' }, { k: 'a', d: 1, label: '<a>profile</a>', s: 'new', note: 'unsafe href removed' }] },
          { meters: R(0, 'good'), nodes: [{ k: 'tpl', d: 0, label: '<p ng-non-bindable>Hi {{ … }}</p>', s: 'focus', note: 'shown as plain text, never compiled' }, host('sanitised'), b, { k: 'img', d: 1, label: '<img src="x">' }, { k: 'a', d: 1, label: '<a>profile</a>' }] },
          { meters: R(0, 'warn'), nodes: [{ k: 'tpl', d: 0, label: '<p ng-non-bindable>Hi {{ … }}</p>', s: 'focus' }, host('sanitised'), b, { k: 'img', d: 1, label: '<img src="x">' }, { k: 'a', d: 1, label: '<a>profile</a>' }, { k: 'cve', d: 0, label: '<img ng-srcset="{{ vm.user.photos }}">', s: 'dirty', badge: 'no 1.x patch', note: 'CVE-2024-8372: blocked image hosts get through' }] }
        ] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'js', src: `// load angular-sanitize.js and depend on ngSanitize:
// ng-bind-html then runs every untrusted value through $sanitize
angular.module('app', ['ngSanitize'])
  .config(['$sceDelegateProvider', function ($sceDelegateProvider) {
    // templates and ng-include only from these URLs
    // (trustedResourceUrlList since 1.8.1; older: resourceUrlWhitelist)
    $sceDelegateProvider.trustedResourceUrlList([
      'self',
      'https://cdn.example.com/templates/**'
    ]);
  }])
  .controller('CommentCtrl', ['$sce', function ($sce) {
    var vm = this;

    // from the API: <div ng-bind-html="vm.comment"> strips onerror
    vm.comment = '<b>Thanks!</b><img src="x" onerror="steal()">';

    // trustAsHtml skips the sanitizer: only for HTML your own code built
    vm.banner = $sce.trustAsHtml('<b>Maintenance at 22:00</b>');
  }]);

/* index.html
   <html ng-app="app" ng-csp>          no eval() in $parse, no inline styles
     <link rel="stylesheet" href="angular-csp.css">
     ...
     <p ng-non-bindable>Hi @Model.UserName</p>   server-rendered user text: never compiled
*/` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

@Component({
  selector: 'app-comment-view',
  template: \`
    <!-- sanitised automatically: onerror is stripped, javascript: URLs get an unsafe: prefix -->
    <div [innerHTML]="html()"></div>

    <!-- bypassed: rendered as is, like $sce.trustAsHtml -->
    <div [innerHTML]="banner"></div>
  \`
})
export class CommentView {
  html = input('');
  private sanitizer = inject(DomSanitizer);

  // only for HTML your own code built, never for user content
  banner = this.sanitizer.bypassSecurityTrustHtml('<b>Maintenance at 22:00</b>');
}

// Templates are compiled ahead of time, so user text can never become
// template code, and supported versions still get security patches.` }
    ],

    tips: [
      'When <code>ng-bind-html</code> throws <code>$sce:unsafe</code>, add <code>ngSanitize</code>; do not reach for <code>$sce.trustAsHtml</code>. <b>Why:</b> the error means "nothing has cleaned this HTML yet". Trusting it removes the only check, so any <code>onerror</code> or <code>javascript:</code> in the data runs in your users\' browsers.',
      'Never let the server render user input into a page that AngularJS compiles (Razor, JSP, PHP views with <code>ng-app</code>). If you must, wrap that part in <code>ng-non-bindable</code>. <b>Why:</b> the docs warn that anyone who controls a template or expression can run code, in every version; the sandbox was removed in 1.6 because it never stopped this.',
      'Add a Content-Security-Policy and put <code>ng-csp</code> on <code>&lt;html&gt;</code>, with <code>angular-csp.css</code> linked. <b>Why:</b> with CSP the browser refuses inline scripts and <code>eval</code>, so many injected payloads fail; <code>ng-csp</code> stops AngularJS itself from needing <code>unsafe-eval</code> and inline styles (the docs say eval only buys <code>$parse</code> about 30% speed, a fair price to give up).',
      'Keep <code>$sceDelegateProvider.trustedResourceUrlList</code> as narrow as possible. <b>Why:</b> it decides where templates and <code>ng-include</code> URLs may come from; a wildcard over a host you do not control lets someone else supply your templates.',
      'Treat the 1.x end of life as a security task: track CVEs that name AngularJS, consider a commercial long-term-support build if you must stay, and plan the migration to Angular. <b>Why:</b> 1.8.3 (April 2022) was the last release, so no later fix will reach it, and scanners will keep flagging the package.'
    ],

    gotcha: '<code>ngSanitize</code> protects <code>ng-bind-html</code>, nothing else. Code that writes HTML itself (<code>element.html(userHtml)</code> in a directive, a jQuery plugin, <code>innerHTML</code>) bypasses <code>$sce</code> completely. Search directives for <code>.html(</code>, <code>.append(</code> and <code>innerHTML</code>, and pass that HTML through <code>$sanitize</code> first.',

    quiz: [
      { q: '<code>ng-bind-html="vm.bio"</code> throws <code>$sce:unsafe</code>. <code>vm.bio</code> comes from user profiles. What is the right fix?', options: ['Wrap it: <code>$sce.trustAsHtml(vm.bio)</code>', 'Switch to <code>{{ vm.bio }}</code> and accept the tags showing', 'Turn off SCE with <code>$sceProvider.enabled(false)</code>', 'Load <code>angular-sanitize.js</code> and add <code>ngSanitize</code> so the HTML is cleaned'], answer: 3, why: 'With ngSanitize loaded, ng-bind-html runs untrusted values through $sanitize, which keeps safe markup and drops scripts and event handlers. trustAsHtml and disabling SCE both render the attacker\'s HTML unchecked.' },
      { q: 'A Razor page renders <code>&lt;h1&gt;Hello @Model.Name&lt;/h1&gt;</code> inside <code>ng-app</code>. Why is that dangerous even with ngSanitize loaded?', options: ['Razor double-escapes the name', 'If the name contains <code>{{ }}</code>, AngularJS compiles it as an expression; the sanitizer only checks ng-bind-html values', 'ngSanitize does not work with server pages', 'It is not dangerous; AngularJS escapes interpolations'], answer: 1, why: 'Server-side escaping does not touch curly braces, so the user\'s text reaches AngularJS as part of the template and is evaluated. The docs list this as the most common pitfall; keep user text out of templates or mark that part ng-non-bindable.' },
      { q: 'What does support ending in January 2022 mean for an app on 1.8.3?', options: ['Security issues found since then are published, but 1.8.3 gets no official fix', 'The library stops working in new browsers', 'ngSanitize is turned off', 'Nothing; 1.8.3 has no known issues'], answer: 0, why: 'The code keeps running, but CVEs keep appearing (for example CVE-2024-8372 and CVE-2025-0716, both image-URL sanitisation bypasses) and the AngularJS project ships no patches for them.' }
    ]
  });
})();
