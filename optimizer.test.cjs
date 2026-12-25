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

// The daily snapshot includes the unrestricted winners. Every coded
// alternative must be achievable by the same model with a smaller pool.
assert.throws(() => window.recommendClass(armory, 'unknown'));
for (const mode of ['core','hardcore']) {
  const hp = mode === 'core' ? 100 : 22;
  for (const scenario of ['pair','duel']) {
    const full = window.CLASS_PICKS[mode][scenario];
    const mapped = window.recommendClass(armory, mode, scenario === 'pair');
    assert.equal(full.hp, hp);
    assert.equal(mapped.hp, hp);
    for (const slot of ['primary','secondary']) {
      const all = full[slot], coded = mapped[slot];
      assert.ok(all.count >= coded.count && coded.count > 0);
      assert.ok(all.picks[0].cost <= coded.picks[0].cost);
      for (const pool of [all,coded]) {
        assert.ok(pool.picks.length >= 2);
        let last = -Infinity;
        for (const row of pool.picks) {
          const {weapon,parts,code,values,firstBand,fights} = row;
          assert.ok(Number.isFinite(row.cost) && row.cost >= last);
          last = row.cost;
          assert.equal(armory.guns.get(weapon).slot, slot);
          assert.ok(armory.valid(weapon,parts));
          assert.deepEqual(armory.calculate(row),{values,missing:[]});
          for (const id of armory.stats.keys()) assert.ok(values[id] > 0 && Number.isFinite(values[id]));
          for (const preset of armory.builds.filter(b=>b.weapon===weapon)) {
            const keys = Object.keys({...preset.parts,...parts});
            assert.ok(keys.filter(k=>parts[k]!==preset.parts[k]).length >= 2);
          }
          if (pool === coded || code) {
            assert.ok(code && !armory.builds.some(b=>b.code===code));
            assert.equal(armory.codeFor(row),code);
            assert.deepEqual(armory.codec.decode(code),{weapon,parts});
          }
          if (mode === 'hardcore') {
            assert.ok(row.floor >= hp && !parts.laser);
            assert.ok([parts.muzzle,parts.barrel].some(id=>/silenc|suppress/i.test(armory.parts.get(id)?.about)));
            assert.ok(fights.every(f=>f.ttk===0 && f.body===1));
          }
          assert.equal(fights.length,slot==='primary'?5:3);
          for (const f of fights) {
            assert.ok(f.followUp > f.cost && f.miss > f.ttk && f.body >= f.chest);
            if (weapon !== 'hyeon-burst') assert.equal(f.ttk,(f.chest-1)*60000/values.rpm);
            if (mode==='core' && f.distance<=firstBand) {
              if (weapon==='ppsh-41') assert.deepEqual([f.chest,f.body],[5,6]);
              if (weapon==='hyeon-burst') assert.deepEqual([Math.round(f.ttk),Math.round(f.miss)],[143,322]);
            }
          }
        }
      }
    }
    console.log(mode,scenario,full.primary.count+full.secondary.count,'eligible builds,',
      mapped.primary.picks[0].code,mapped.secondary.picks[0].code);
  }
}
