'use strict';
const assert = require('node:assert/strict');
global.window = {};
for (const name of ['database', 'catalog', 'engine', 'codec', 'optimizer']) {
  require('./' + name + '.js');
}
const armory = window.createArmory(window.DATABASE, window.MW4_CATALOG, window.MW4_EXTRA_BUILDS);
const { optimizeBuilds, OPTIMIZER_PROFILES: profiles } = window;
const fit = (weapon, profile) => optimizeBuilds(armory, weapon, profile);
assert.deepEqual(fit('warlord', 'unknown'), []);
assert.deepEqual(fit('unknown', 'control'), []);
assert.deepEqual(fit('jokr', 'control'), []);
assert.ok(fit('cronen-osprey', 'range').length > 0);

function score(weapon, values, profile) {
  const base = armory.base(weapon);
  let total = 0, delta = 0;
  for (const [id, weight] of Object.entries(profiles[profile].weights)) {
    if (!(base[id] > 0)) continue;
    const sign = armory.stats.get(id).better === 'lower' ? -1 : 1;
    total += weight;
    delta += sign * weight * (values[id] - base[id]) / base[id];
  }
  return delta * 100 / total;
}

let count = 0;
for (const weapon of armory.guns.keys()) {
  for (const profile of Object.keys(profiles)) {
    const rows = fit(weapon, profile);
    if (!rows.length) continue;
    assert.ok(rows.length <= 5);
    assert.equal(new Set(rows.map(r => r.code)).size, rows.length);
    let previous = Infinity;
    for (const row of rows) {
      count++;
      assert.equal(row.weapon, weapon);
      assert.ok(armory.valid(weapon, row.parts));
      assert.ok(armory.count(row.parts) <= 5);
      assert.ok(row.score > 0 && row.score <= previous);
      previous = row.score;
      const { values, missing } = armory.calculate(row);
      assert.deepEqual(missing, []);
      assert.ok(Math.abs(row.score - score(weapon, values, profile)) < 1e-8);
      assert.deepEqual(armory.codec.decode(row.code), { weapon, parts: row.parts });
      assert.equal(armory.codec.encode(weapon, row.parts, { requireMapped: true }), row.code);
    }
  }
}
assert.ok(count >= 540);

// Independently search Warlord subsets by slot to verify the first-place
// result of each profile, including builds with fewer than five standard parts.
const weapon = 'warlord';
const pool = armory.choices.get(weapon).filter(p => armory.codec.supported(weapon, p.type, p.id));
const best = { rush: 0, control: 0, balanced: 0, range: 0 };
// Exercise all small subsets without exponential work for larger catalogs.
function* subsets(start=0, prefix=[]) {
  for(let i=start;i<pool.length;i++){
    const items=[...prefix,pool[i]];
    if(prefix.some(x=>x.type===pool[i].type))continue;
    yield items;
    if(items.length<6)yield* subsets(i+1,items);
  }
}
for (const items of subsets()) {
  const parts = Object.fromEntries(items.map(p => [p.type, p.id]));
  if (!armory.valid(weapon, parts)||!armory.codec.encode(weapon,parts,{requireMapped:true})) continue;
  const { values, missing } = armory.calculate({ weapon, parts });
  if (missing.length) continue;
  for (const profile of Object.keys(best)) best[profile] = Math.max(best[profile], score(weapon, values, profile));
}
for (const [profile, max] of Object.entries(best)) {
  const rows = fit(weapon, profile);
  assert.deepEqual(rows, fit(weapon, profile));
  assert.equal(rows.length, 5);
  assert.ok(Math.abs(rows[0].score - max) < 1e-8);
  for (const [index, a] of rows.entries()) {
    for (const b of rows.slice(index + 1)) {
      const slots = Object.keys({ ...a.parts, ...b.parts });
      assert.ok(slots.filter(k => a.parts[k] !== b.parts[k]).length >= 2);
    }
  }
}
console.log(count, 'ranked recommendations verified across four profiles');
