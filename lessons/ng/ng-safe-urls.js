(function () {
  /* A profile page: a link and a video, both from what the user typed. */
  const M = (n, loads, tone, lt) => [{ label: 'user URLs trusted as is', value: n, tone }, { label: 'video loads', value: loads, tone: lt }];
  const a = (badge, note, s) => ({ k: 'a', d: 1, label: '<a [href]="site">', badge, note, s: s || '' });
  const f = (label, badge, note, s) => ({ k: 'f', d: 1, label, badge, note, s: s || '' });
  const page = { k: 'p', d: 0, label: '<app-profile>' };
  const okLink = a('unsafe:javascript:…', 'click does nothing harmful', 'new');

  AFG.lesson({
    id: 'ng-safe-urls',
    lead: 'Angular checks every URL you bind. A normal link with <code>javascript:</code> is defused by itself. An <code>&lt;iframe [src]&gt;</code> is stricter: Angular refuses any plain string with <code>NG0904</code>, until you say it is safe with <code>DomSanitizer</code>. That is a promise from you, not a check by Angular.',
    why: 'The error goes away as soon as you add <code>bypassSecurityTrustResourceUrl()</code>, so it is tempting to pass it whatever came in. Then anyone who can type or change that URL decides what runs inside your page: a fake login box in the frame, or a script that acts as the logged-in user.',

    visual: {
      captions: [
        'A user saved <code>javascript:steal()</code> as their website and a strange address as their video; bound as plain strings, the link is defused and the frame is refused with <code>NG0904</code>.',
        'Left: both values are marked as trusted to silence the error, so the script runs on click and the attacker\'s page loads; right: the link stays as it was, because Angular already handles it.',
        'Right: only the video id is taken from the user and checked, the address itself comes from your code, and that result is trusted.',
        'Three redraws later: a method in the template makes a new trusted object each time and the video starts again, while <code>computed()</code> keeps the same one.'
      ],
      lanes: [
        { label: 'Trust what came in', type: 'tree', steps: [
          { meters: M(0, 0), nodes: [page, okLink, f('<iframe [src]="video">', 'NG0904', 'refused, nothing loads', 'skip')] },
          { meters: M(2, 1, 'bad'), nodes: [page, a('trusted', 'runs steal() on click', 'dirty'), f('<iframe [src]="trust(video)">', 'trusted', 'attacker\'s page inside yours', 'dirty')] },
          { meters: M(2, 1, 'bad'), nodes: [page, a('trusted', 'runs steal() on click', 'dirty'), f('<iframe [src]="trust(video)">', 'trusted', 'attacker\'s page inside yours', 'dirty')] },
          { meters: M(2, 4, 'bad', 'bad'), nodes: [page, a('trusted', 'runs steal() on click', 'dirty'), f('<iframe [src]="trust(video)">', 'reloaded', 'new object on every redraw', 'dirty')] }
        ] },
        { label: 'Check, build, then trust', type: 'tree', steps: [
          { meters: M(0, 0), nodes: [page, okLink, f('<iframe [src]="video">', 'NG0904', 'refused, nothing loads', 'skip')] },
          { meters: M(0, 0, 'good'), nodes: [page, okLink, f('<iframe [src]="video">', 'NG0904', 'refused, nothing loads', 'skip')] },
          { meters: M(0, 1, 'good', 'good'), nodes: [page, okLink, f('<iframe [src]="src()">', 'trusted', 'your address + checked id', 'new')] },
          { meters: M(0, 1, 'good', 'good'), nodes: [page, okLink, f('<iframe [src]="src()">', 'kept', 'same object, keeps playing', 'new')] }
        ] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'js', src: `angular.module('app')
  .config(['$sceDelegateProvider', function ($sceDelegateProvider) {
    // iframes and templates may load only from these addresses
    // (trustedResourceUrlList since 1.8.1; older: resourceUrlWhitelist)
    $sceDelegateProvider.trustedResourceUrlList([
      'self',
      'https://player.example.com/embed/**'
    ]);
  }])
  .component('videoPlayer', {
    bindings: { videoId: '<' },
    // one single expression: 'https://…/{{ id }}' throws $interpolate:noconcat
    // ng-if: ng-src ignores undefined and would keep the old video
    template: '<iframe ng-if="$ctrl.src" ng-src="{{ $ctrl.src }}" title="Video"></iframe>',
    controller: function () {
      this.$onChanges = function () {
        this.src = /^[\\w-]{11}$/.test(this.videoId)
          ? 'https://player.example.com/embed/' + this.videoId
          : undefined;
      };
    }
  });

// <a ng-href="{{ vm.site }}"> is checked by itself:
// javascript:… becomes unsafe:javascript:…` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

@Component({
  selector: 'app-video-player',
  template: \`
    @if (src(); as url) {
      <iframe [src]="url" title="Video"></iframe>
    } @else {
      <p>This video is not available.</p>
    }
  \`
})
export class VideoPlayer {
  private sanitizer = inject(DomSanitizer);
  videoId = input.required<string>();

  // computed: a new trusted value only when the id changes
  src = computed(() => {
    const id = this.videoId();
    if (!/^[\\w-]{11}$/.test(id)) return null;       // 1. check
    const url = 'https://player.example.com/embed/' + id; // 2. build
    return this.sanitizer.bypassSecurityTrustResourceUrl(url); // 3. trust
  });
}

// <a [href]="site()"> needs none of this: javascript: is defused by itself` }
    ],

    tips: [
      'Trust an address that your own code built, never the value that came in. <b>Why:</b> <code>bypassSecurityTrust…</code> checks nothing. The check is the line you write before it.',
      'Make the trusted value in a <code>computed()</code> or a field, not in a method the template calls. <b>Why:</b> the method returns a new object on each redraw, Angular writes <code>src</code> again, and the frame reloads: a video restarts, a half-filled form inside it is gone.',
      'For links that users enter, also check that they start with <code>https://</code>. <b>Why:</b> Angular stops only <code>javascript:</code>. Every other address passes, for example <code>data:</code>.',
      'Search your code for <code>bypassSecurityTrust</code> before each release. <b>Why:</b> these are the only places where a binding skips Angular\'s check, so the list is short and worth reading.',
      'Leave <code>[innerHTML]</code> alone too. <b>Why:</b> Angular already removes scripts and <code>onerror</code> from it. If it also removes a <code>style</code> you wanted, use a CSS class in the template instead of trusting the HTML.'
    ],

    gotcha: 'Use the method that fits the place. <code>bypassSecurityTrustUrl()</code> is for links. On an <code>&lt;iframe&gt;</code> it fails with "Required a safe ResourceURL, got a URL". And a trusted value works only in a <code>[property]</code> binding: in <code>{{ }}</code> the page shows the text "SafeValue must use [property]=binding".',

    quiz: [
      { q: 'A user\'s website is <code>javascript:steal()</code> and you bind it with <code>[href]</code>. What does Angular do?', options: ['Changes it to <code>unsafe:javascript:steal()</code>', 'Throws NG0904', 'Runs it on click', 'Removes the link from the page'], answer: 0, why: 'Links are cleaned, not refused. NG0904 is for places that load content into your page, such as an iframe.' },
      { q: 'What does <code>bypassSecurityTrustResourceUrl(url)</code> check?', options: ['That the address uses https', 'That the site is on your allow list', 'Nothing: you promise that it is safe', 'That the URL has no script in it'], answer: 2, why: 'It only marks the value. Angular then uses it as it is, so check or build the address yourself first.' },
      { q: 'An embedded video starts again whenever something else on the page changes. What is the likely cause?', options: ['The iframe has no <code>title</code>', 'The template calls a method that returns a new trusted URL each time', 'NG0904 is thrown in the background', '<code>computed()</code> is used for the URL'], answer: 1, why: 'Each call makes a new object, so Angular sees a change and sets src again, which reloads the frame. A computed() or a field keeps the same object.' }
    ]
  });
})();
