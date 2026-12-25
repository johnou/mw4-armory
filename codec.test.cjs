'use strict';
const assert = require('node:assert/strict');
global.window = {};
const createCodec = require('./codec.js');
require('./database.js');
require('./catalog.js');
require('./engine.js');
const armory = window.createArmory(window.DATABASE, window.MW4_CATALOG, window.MW4_EXTRA_BUILDS);
const { encode, decode, supported, toggleWarlord } = armory.codec;

// Exact submitted codes must survive normalization, duplicates, and slot order.
for (const { weapon, code, parts } of armory.builds) {
  const reversed = Object.fromEntries(Object.entries(parts).reverse());
  assert.equal(encode(weapon, reversed), code);
  assert.deepEqual(decode(code.toLowerCase().replaceAll('-', '')), { weapon, parts });
}

// Independent controls observed by removing individual attachments in Codbuilds.
for (const [off, on] of [
  ['3YJ11-ZW11', '3YJ11-ZY11'], ['3SKJY-9H71', '3SKJY-9J71'], ['Y11', '2111'],
  ['G311', 'G511'], ['45QBU-11', '45QBW-11'], ['3SM5A-YD11', '3SM5A-YF11'],
  ['3SM5B-EF11', '3SM5B-EH11'], ['3SKJY-8J71', '3SKJY-8L71'], ['3SIZL-3L11', '3SIZL-3N11'],
]) {
  const a = 'C04-' + off, b = 'C04-' + on;
  assert.equal(toggleWarlord(a, true), b);
  assert.equal(toggleWarlord(b, false), a);
  assert.equal(toggleWarlord(b, true), b);
  const preset = decode(a);
  assert.equal(encode('warlord', { ...preset.parts, apex: 'warlord-lumen' }), b);
}
assert.equal(encode('warlord', { apex: 'warlord-lumen' }), 'C04-311');
assert.equal(encode('warlord', { underbarrel: 'mire-50-tac-grip' }), 'C04-171');
assert.equal(toggleWarlord('C04-311', false), null);
assert.equal(toggleWarlord('C04-3M5W2-KH511', true), null); // laser
assert.equal(toggleWarlord('C04-Q11', true), 'C04-S11'); // barrel in bit 3
assert.equal(toggleWarlord('C04-411', true), null);
assert.equal(toggleWarlord('C03-Y11', true), null);

for (const bad of [null, {}, 7, '', 'C04-', 'C04-OB1', 'C04--311', 'C04-111', 'C04-411',
  'C04-1311', 'C04-3111', 'C04-311ZZ-ZZZZZ-ZZZZZ', 'Z99-311']) assert.equal(decode(bad), null);
for (const invalid of [{}, null, { apex: 'wrong' }, { optic: 'warlord-lumen' },
  { apex: 'warlord-lumen', laser: 'sz-gen-6-peq' },
  { ...decode('C04-3YJ11-ZY11').parts, underbarrel: 'mire-50-tac-grip' }
]) assert.equal(encode('warlord', invalid), null);

// Contradictions in either direction must not silently resolve to the last row.
const observations = [
  { weapon: 'example', code: 'A01-Y11', parts: { barrel: 'x' } },
  { weapon: 'example', code: 'A01-Q11', parts: { barrel: 'x' } },
  { weapon: 'example', code: 'A01-Q11', parts: { barrel: 'y' } },
];
for (const rows of [observations, observations.slice().reverse()]) {
  const codec = createCodec(rows);
  assert.equal(codec.supported('example', 'barrel', 'x'), false);
  assert.equal(codec.supported('example', 'barrel', 'y'), false);
  assert.equal(codec.decode('A01-Q11'), null);
  assert.equal(codec.encode('example', { barrel: 'x' }), null);
}

// Every mapped single attachment should generate a code and be recoverable.
let singles = 0, weapons = 0;
for (const [weapon, options] of armory.choices) {
  let count = 0;
  for (const { type, id } of options) {
    if (!supported(weapon, type, id)) continue;
    const parts = { [type]: id };
    assert.deepEqual(decode(encode(weapon, parts)), { weapon, parts });
    count++;
  }
  singles += count;
  if (count) weapons++;
}
assert.ok(weapons >= 27 && singles >= 290);
console.log(armory.builds.length, 'presets,', singles, 'mapped parts across', weapons, 'weapons');
