/* Reads a "Spot the bug" challenge from lessons/bugs.js. No DOM, so tools/study.test.js can run it in Node.
   AFG.bugLines(b) -> { broken: [{ text, bug }], diff: [{ mark: '-' | '+' | ' ', text }] } */
AFG.bugLines = function (b) {
  const lines = b.code.replace(/^\n+|\s+$/g, '').split('\n').map((l) => (/^[»+-]/.test(l) ? { mark: l[0], text: l.slice(1) } : { mark: ' ', text: l }));
  return {
    broken: lines.filter((l) => l.mark !== '+').map((l) => ({ text: l.text, bug: l.mark === '»' })),
    diff: lines.map((l) => ({ mark: l.mark === '»' ? '-' : l.mark, text: l.text }))
  };
};
