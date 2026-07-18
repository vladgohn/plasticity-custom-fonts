const assert = require('assert');
const {
  DEFAULT_TARGET,
  parseArgs,
  readableFilename,
  validateTypeface,
} = require('../src/cli.js');

assert(DEFAULT_TARGET.endsWith('.plasticity\\fonts') || DEFAULT_TARGET.endsWith('.plasticity/fonts'));
assert.strictEqual(readableFilename('DIN Pro', 'Bold', 'font.ttf'), 'DIN-Pro-Bold');

const parsed = parseArgs(['--install', '--force', '--output', 'out', 'font.ttf']);
assert.strictEqual(parsed.install, true);
assert.strictEqual(parsed.force, true);
assert.strictEqual(parsed.fonts.length, 1);

const valid = validateTypeface({
  resolution: 1000,
  glyphs: {
    A: { ha: 10, x_min: 0, x_max: 10, o: 'm 0 0 l 10 0 l 5 10 z ' },
  },
});
assert.deepStrictEqual(valid, { bad: 0, contours: 1, glyphs: 1 });

console.log('Self-test passed.');
