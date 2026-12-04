/* Lesson template. NOT loaded by index.html.
   To write a lesson:
   1. Copy to lessons/<track>/<id>.js  (id must match an entry in lessons/manifest.js)
   2. Add <script src="lessons/<track>/<id>.js"></script> to index.html under its track comment
   3. Title, level, version and visual type come from the manifest; this file holds the content only.
   All string fields that say "html" accept inline HTML (<code>, <b>, <a>). Escape < as &lt; inside them. */
AFG.lesson({
  id: 'ajs-if-show',

  lead: 'One sentence: what this lesson shows.',                    // html
  why: 'Plain-language reason: what breaks, leaks or slows without it.', // html, required (house rule)

  visual: {                       // AFG.Player spec. Start from a demo in js/lab.js
    lanes: [
      { label: 'A', type: 'tree', steps: [ /* { caption, meters, nodes } */ ] },
      { label: 'B', type: 'tree', steps: [ ] }
    ],
    captions: [ 'Step 1 caption', 'Step 2 caption' ]
  },

  code: [                         // 1 entry = plain block; 2+ = tabs + side-by-side toggle
    { label: 'AngularJS 1.x', lang: 'html', src: `<div ng-if="show">…</div>` },
    { label: 'Angular v22', lang: 'html', src: `@if (show()) { <div>…</div> }` }
  ],

  tips: [ 'Short trick. <b>Why</b> one line.' ],                    // html each

  commands: [                     // optional, CLI lessons
    { cmd: 'ng generate component user-card --dry-run', why: 'See the files before writing them.' }
  ],

  gotcha: 'The mistake people actually make.',                       // html, optional

  quiz: [                         // 3 per lesson; vary the correct index. q, options and why are html
    { q: 'Question?', options: ['A', 'B', 'C', 'D'], answer: 1, why: 'Reason the answer is right.' }
  ]
});
