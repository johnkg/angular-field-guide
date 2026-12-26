(function () {
  const C = (n, tone) => [{ label: 'rows created', value: n, tone }];
  const ulA = { k: 'ul', d: 0, label: '<li ng-repeat="c in vm.customers">' };
  const ulB = { k: 'ul', d: 0, label: '<li ng-repeat="c in vm.customers track by c.id">' };
  // no track by: the key is the $$hashKey AngularJS stamps on each object, so new objects mean new rows
  const a = (hk, name, s) => ({ k: 'h' + hk, d: 1, label: '<li>' + name + '</li>', badge: '$$hashKey object:' + hk, s });
  // track by c.id: the key is the id, so the same customer keeps the same row
  const b = (id, name, s, note) => ({ k: 'id' + id, d: 1, label: '<li>' + name + '</li>', badge: 'id ' + id, s, note });

  AFG.lesson({
    id: 'ajs-repeat-track',
    lead: '<code>ng-repeat</code> keeps one DOM row per item and matches rows to items by a key. Without <code>track by</code>, the key is the object itself; with <code>track by c.id</code>, the key is the id.',
    why: 'Most lists are refreshed by replacing the array with new objects from the server. Keyed by object, every refresh throws away every row and builds it again: new scopes, new watchers, a flicker, and lost focus or scroll position. On a 500-row table that is a visible freeze each time.',

    visual: {
      captions: [
        'First load from <code>$http</code>: both lists create 3 rows. Without track by, AngularJS stamps each object with a <code>$$hashKey</code> to recognise it later.',
        'Refresh: <code>vm.customers = response.data</code>. Same data, but brand-new objects with no <code>$$hashKey</code>, so the left list destroys and rebuilds every row. Keyed by id, the right list reuses all 3.',
        'The server renamed Bo to Bob. Left: all 3 rows rebuilt again. Right: row id 2 keeps its DOM node, and only its scope value and text change.',
        'A new customer arrives. Left rebuilds all 4 rows; right creates just one. Counting the first load, that is 13 rows built versus 4.'
      ],
      lanes: [
        { label: 'no track by', type: 'tree', steps: [
          { meters: C(3), nodes: [ulA, a(3, 'Ana'), a(4, 'Bo'), a(5, 'Cy')] },
          { meters: C(6, 'bad'), nodes: [ulA, a(6, 'Ana', 'new'), a(7, 'Bo', 'new'), a(8, 'Cy', 'new')] },
          { meters: C(9, 'bad'), nodes: [ulA, a(9, 'Ana', 'new'), a(10, 'Bob', 'new'), a(11, 'Cy', 'new')] },
          { meters: C(13, 'bad'), nodes: [ulA, a(12, 'Ana', 'new'), a(13, 'Bob', 'new'), a(14, 'Cy', 'new'), a(15, 'Di', 'new')] }
        ] },
        { label: 'track by c.id', type: 'tree', steps: [
          { meters: C(3), nodes: [ulB, b(1, 'Ana'), b(2, 'Bo'), b(3, 'Cy')] },
          { meters: C(3, 'good'), nodes: [ulB, b(1, 'Ana', 'focus'), b(2, 'Bo', 'focus'), b(3, 'Cy', 'focus', 'same 3 DOM nodes reused')] },
          { meters: C(3, 'good'), nodes: [ulB, b(1, 'Ana'), b(2, 'Bob', 'dirty', 'same node; text updated'), b(3, 'Cy')] },
          { meters: C(4, 'good'), nodes: [ulB, b(1, 'Ana'), b(2, 'Bob'), b(3, 'Cy'), b(4, 'Di', 'new', 'only new row built')] }
        ] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'html', src: `<!-- track by goes last: after filters and after "as" -->
<tr ng-repeat="c in vm.customers | filter:vm.q | orderBy:'name'
               as shown track by c.id">
  <td>{{ $index + 1 }}</td>
  <td>{{ c.name }}</td>
</tr>
<tr ng-if="!shown.length"><td colspan="2">No customers</td></tr>

<!-- primitives with repeats ([1, 1, 2]) need a unique key -->
<span ng-repeat="n in vm.scores track by $index">{{ n }}</span>` },
      { label: 'Angular v22', lang: 'html', src: `<!-- track is required in @for -->
@for (c of shown(); track c.id) {
  <tr>
    <td>{{ $index + 1 }}</td>
    <td>{{ c.name }}</td>
  </tr>
} @empty {
  <tr><td colspan="2">No customers</td></tr>
}` }
    ],

    tips: [
      'Track by a stable, unique field from your data, usually <code>c.id</code>. <b>Why:</b> a refresh that returns the same ids reuses every row, so only changed text is touched.',
      'Use <code>track by $index</code> only for lists of primitives or lists that never reorder. <b>Why:</b> rows are matched by position, so after a delete or sort each row\'s scope gets another item\'s data while inputs and directives inside it stay where they were.',
      'Put <code>track by</code> at the very end: <code>c in list | filter:q as shown track by c.id</code>. <b>Why:</b> everything after <code>track by</code> is read as the key expression, so a filter placed after it filters the key, not the list.',
      'Send data back with <code>angular.toJson()</code> or <code>$http</code>, not <code>JSON.stringify</code>. <b>Why:</b> without track by, every object carries a <code>$$hashKey</code>, and plain <code>JSON.stringify</code> posts it to your API.'
    ],

    gotcha: 'Duplicate keys break the whole list. <code>ng-repeat="tag in [\'a\', \'a\']"</code> or two items with the same <code>id</code> throws <code>[ngRepeat:dupes]</code>, and the list stops updating. Use <code>track by $index</code> for primitive lists, and fix the duplicate ids in object lists.',

    quiz: [
      { q: 'The list is reloaded from the server every 30 seconds with identical data. Without track by, what happens to the rows?', options: ['Nothing; the data is equal', 'Only changed rows are rebuilt', 'Every row is destroyed and rebuilt, because the objects are new', 'AngularJS throws ngRepeat:dupes'], answer: 2, why: 'By default rows are keyed by the $$hashKey stored on each object. New objects have no hashKey, so no existing row matches and every row is rebuilt.' },
      { q: 'Where does track by go in an ng-repeat expression with a filter and an alias?', options: ['At the end, after filters and the alias', 'Before the filters', 'Before the "in" keyword', 'Anywhere; order does not matter'], answer: 0, why: 'The ngRepeat docs require track by to come last, after any filters and the alias expression.' },
      { q: 'An editable list of objects with ids uses track by $index. The user deletes row 1. What goes wrong?', options: ['Nothing; $index is the fastest key', 'The list throws ngRepeat:dupes', 'All rows are rebuilt', 'Rows are matched by position, so the remaining rows get shifted data while per-row DOM state stays put'], answer: 3, why: 'With $index the key of the old row 2 is now 1, so DOM rows are reused for different items. Inputs, focus and directive state no longer line up with their data. Track by c.id instead.' }
    ]
  });
})();
