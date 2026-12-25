// The four builder profiles compare each combination with its stock weapon.
(function () {
  'use strict';
  const profiles = {
    rush: {
      name: 'Rush',
      weights: {
        stf: 26, ads: 20, movement: 11, ads_movement: 10, sprint: 9,
        firing_movement: 5, rpm: 5, reload: 4, horiz_recoil: 4, vert_recoil: 4, range: 2,
      },
    },
    control: {
      name: 'Control',
      weights: {
        horiz_recoil: 23, vert_recoil: 22, horiz_gun_kick: 11, vert_gun_kick: 11,
        ads_idle_sway: 9, ads_gun_bob: 5, flinch_received: 4, ads: 7, stf: 4, rpm: 4,
      },
    },
    balanced: {
      name: 'Balanced',
      weights: {
        ads: 14, stf: 11, movement: 6, ads_movement: 7, vert_recoil: 11,
        horiz_recoil: 11, ads_idle_sway: 5, range: 10, bv: 6, rpm: 7,
        reload: 7, mag_size: 5,
      },
    },
    range: {
      name: 'Range',
      weights: {
        range: 32, bv: 25, horiz_recoil: 10, vert_recoil: 10, ads_idle_sway: 7,
        ads: 6, ads_gun_bob: 4, flinch_received: 3, rpm: 3,
      },
    },
  };

  // The visitor receives a shared parts object. Copy it to keep a result.
  function forEachBuild(armory, weapon, visit, eligible) {
    const gun = armory.guns.get(weapon);
    const base = armory.base(weapon);
    // Visit Apex first so it never consumes one of the five standard slots.
    const groups = new Map([['apex', []]]);
    for (const part of armory.choices.get(weapon)) {
      if (eligible ? !eligible(part) : !armory.codec.supported(weapon, part.type, part.id)) continue;
      const effects = armory.effects(weapon, part);
      if (!effects || !Object.keys(effects).length) continue;
      if (Object.entries(effects).some(([id, value]) =>
        !Number.isFinite(base[id]) || !Number.isFinite(value) || value <= 0)) continue;
      if (!groups.has(part.type)) groups.set(part.type, []);
      groups.get(part.type).push(part.id);
    }
    const slots = [...groups.keys()];
    const parts = {};
    function enumerate(start, count) {
      for (let i = start; i < slots.length; i++) {
        const slot = slots[i];
        if (parts.apex && gun.apex?.blocks?.includes(slot)) continue;
        const nextCount = count + (slot === 'apex' ? 0 : 1);
        for (const id of groups.get(slot)) {
          parts[slot] = id;
          const { values, missing } = armory.calculate({ weapon, parts });
          if (!missing.length) visit(parts, values);
          if (nextCount < 5) enumerate(i + 1, nextCount);
          delete parts[slot];
        }
      }
    }
    enumerate(0, 0);
    return slots;
  }

  function checkedCode(armory, weapon, parts) {
    if (!armory.valid(weapon, parts)) return null;
    const code = armory.codec.encode(weapon, parts, { requireMapped: true });
    const back = code && armory.codec.decode(code);
    return back?.weapon === weapon && Object.keys(back.parts).length === Object.keys(parts).length &&
      Object.entries(parts).every(([slot, id]) => back.parts[slot] === id) ? code : null;
  }

  function optimizeBuilds(armory, weapon, profile) {
    if (!armory.guns.has(weapon) || !Object.hasOwn(profiles, profile)) return [];
    const base = armory.base(weapon);
    const terms = [], candidates = [];
    let total = 0;
    for (const [id, weight] of Object.entries(profiles[profile].weights)) {
      const direction = armory.stats.get(id)?.better;
      if (!Number.isFinite(base[id]) || base[id] <= 0 || !direction) continue;
      total += weight;
      terms.push({ id, weight: direction === 'lower' ? -weight : weight });
    }
    if (!total) return [];
    const slots = forEachBuild(armory, weapon, (parts, values) => {
      let score = 0;
      for (const term of terms) score += term.weight * (values[term.id] / base[term.id] - 1);
      score = 100 * score / total;
      if (Number.isFinite(score) && score > 0) candidates.push({ weapon, parts: { ...parts }, score });
    });
    candidates.sort((a, b) => b.score - a.score ||
      Object.keys(a.parts).length - Object.keys(b.parts).length);

    // Prefer alternatives changing two or more slots from every earlier pick.
    const picks = [], similar = [], seen = new Set();
    for (const row of candidates) {
      const code = checkedCode(armory, weapon, row.parts);
      if (!code || seen.has(code)) continue;
      seen.add(code);
      row.code = code;
      const close = picks.some(p => slots.filter(k => p.parts[k] !== row.parts[k]).length < 2);
      if (close) similar.push(row);
      else picks.push(row);
      if (picks.length === 5) break;
    }
    return picks.concat(similar.slice(0, 5 - picks.length)).sort((a, b) => b.score - a.score);
  }

  // Season 1 multiplayer. Each profile is [upper chest multiplier, damage,
  // distance in metres, next damage, ...]. Distances scale with the feed's
  // range index. See README for the patch tables and community measurements.
  const damage = {
    'han-86': [1, 23, 32, 19],
    m4: [1, 23, 35.31, 19],
    'hyeon-burst': [1.13, 31, 29.21, 25],
    'patriot-xmr': [1, 30, 35.56, 25],
    'kastov-762': [1.1, 30, 28.7, 25, 44.07, 22],
    oden: [1.1, 41, 36, 36, 58, 34],
    axion: [1.1, 24, 29.21, 22, 40.13, 20],
    'cronen-squall': [1.07, 29, 31, 26, 47, 24],
    'iso-nightshade': [1, 21, 12.45, 17, 22.99, 16],
    'vel-46': [1, 20, 9.65, 17, 16.51, 15, 24.13, 14],
    'wz-55-striga': [1, 27, 14.61, 23, 28.7, 21],
    'ppsh-41': [1.06, 19, 13.34, 16, 21.34, 14],
    'x-58-nyx': [1, 22, 13.97, 18, 21.59, 16, 29.72, 14],
    'finn-lmg': [1.1, 31, 20, 28, 41, 26],
    'type-73': [1.1, 23, 25.53, 21, 46, 20],
    'apoc-338': [1.1, 41, 22, 37, 48, 32],
    'sang-9mm': [1.2, 40, 9, 33, 20, 28, 27, 24],
    'krait-p68': [1.1, 46, 9, 40, 21, 34, 37, 32],
    '50-gs': [1.1, 70, 22, 58, 43, 46],
    'mojave-357': [1.19, 64, 24, 52, 30, 48, 39, 42],
  };

  function engagement(weapon, values, distance, hp) {
    const bands = damage[weapon];
    let i = 1;
    while (i + 1 < bands.length && distance > bands[i + 1] * values.range / 100) i += 2;
    const chest = Math.ceil(hp / (bands[i] * bands[0]));
    const body = Math.ceil(hp / bands[i]);
    // The menu RPM averages away the opening burst. The fourth shot
    // needs a fresh burst, so missing once can change the ranking.
    function elapsed(rounds) {
      const gaps = rounds - 1;
      if (weapon !== 'hyeon-burst') return gaps * 60000 / values.rpm;
      const delays = Math.floor(gaps / 3);
      return (gaps - delays) * 60000 / 840 + delays * 179;
    }
    const ttk = elapsed(chest);
    const miss = elapsed(chest + 1);
    // 70% upper chest, 30% base damage. In a quarter of fights one shot misses.
    const expected = f => .7 * (.75 * f(chest) + .25 * f(chest + 1)) +
      .3 * (.75 * f(body) + .25 * f(body + 1));
    // A second opponent at the same distance requires a fresh trigger pull.
    // For a burst, wait for the remaining rounds and the inter-burst delay.
    const reset = shots => elapsed(weapon === 'hyeon-burst' ? Math.ceil(shots / 3) * 3 + 1 : shots + 1);
    return { distance, chest, body, ttk, miss, cost: expected(elapsed), followUp: expected(reset) };
  }

  // Time terms use absolute ADS, sprint-to-fire, RPM, velocity and range.
  // Weigh the other 25 stats against a common stock median for each slot.
  // Bound each effect so an extreme stat cannot dominate the entire class.
  const handling = {
    movement: 26, ads_movement: 46, sprint: 24, tac_sprint: 18,
    crouch_movement: 6, strafe_movement: 12, firing_movement: 14,
    ads_out: 10, reload: 18, raise_speed: 12, drop_speed: 10,
    vert_recoil: 28, horiz_recoil: 38, vert_gun_kick: 12, horiz_gun_kick: 14,
    ads_idle_sway: 14, ads_gun_bob: 12, bullet_penetration: 6, hip_idle_sway: 5,
    hip_gun_bob: 5, hip_turn_sway: 5, flinch_received: 14,
    mag_size: 38, reserve_ammo: 8, head_multiplier: 10,
  };

  function rankSlot(armory, slot, hardcore, consecutive, manual) {
    const hp = hardcore ? 22 : 100;
    const secondary = slot === 'secondary';
    const distances = secondary ? [[5,.5],[9,.3],[15,.2]] :
      [[5,.35],[12,.30],[20,.20],[30,.10],[40,.05]];
    const pool = Object.keys(damage).filter(id => armory.guns.get(id)?.slot === slot);
    const terms = Object.entries(handling).map(([id, weight]) => {
      const stock = pool.map(w => armory.base(w)[id]).filter(n => n > 0).sort((a,b) => a-b);
      const mid = Math.floor(stock.length / 2);
      const median = (stock[mid] + stock[Math.floor((stock.length-1)/2)]) / 2;
      if (secondary && id === 'raise_speed') weight *= 3;
      if (hardcore && /recoil|kick|mag_size|head_multiplier/.test(id)) weight *= .25;
      return {id, median, weight: armory.stats.get(id).better === 'lower' ? weight : -weight};
    });
    const fields = [...armory.stats.keys()];
    const silent = id => /silenc|suppress/i.test(armory.parts.get(id)?.about);
    let count = 0;
    const picks = [];
    for (const weapon of pool) {
      const bands = damage[weapon];
      if (hardcore && bands.at(-1) < hp) continue;
      const presets = armory.builds.filter(b => b.weapon === weapon);
      function eligible(part) {
        if (!manual && !armory.codec.supported(weapon, part.type, part.id)) return false;
        // Keep standard ammo and sighted, single-weapon fire. The Snap
        // stock conversion retains the VEL's standard damage bands.
        if (part.type === 'apex') return part.id === 'vel-46-snap';
        if (['ammunition','optic'].includes(part.type) || part.id === 'akimbo' || /canted/i.test(part.about)) return false;
        return !hardcore || (part.type !== 'laser' && (part.type !== 'muzzle' || silent(part.id)));
      }
      let best;
      forEachBuild(armory, weapon, (parts, v) => {
        if (parts.muzzle && silent(parts.barrel)) return;
        if (hardcore && !parts.muzzle && !silent(parts.barrel)) return;
        if (!fields.every(id => Number.isFinite(v[id]) && v[id] > 0)) return;
        // Reject direct matches and one-slot edits, including added or removed parts.
        if (presets.some(b => {
          let differences = 0;
          for (const k in b.parts) if (b.parts[k] !== parts[k] && ++differences >= 2) return false;
          for (const k in parts) if (!b.parts[k] && ++differences >= 2) return false;
          return true;
        })) return;
        const code = manual ? null : checkedCode(armory, weapon, parts);
        if (!manual && (!code || presets.some(b => b.code === code))) return;
        count++;
        const fights = distances.map(([d]) => engagement(weapon, v, d, hp));
        // Exclusive starting conditions avoid counting ADS and sprint-out twice.
        let cost = .55 * v.ads + .25 * v.stf + (weapon === 'wz-55-striga' ? 64 : 0);
        fights.forEach(({cost: fire, followUp, distance}, i) => {
          cost += distances[i][1] * (fire + 1000 * distance / v.bv + (consecutive ? followUp : 0));
        });
        for (const {id, median, weight} of terms) {
          cost += weight * (v[id] - median) / (v[id] + median);
        }
        if (!best || cost < best.cost) best = {
          weapon, parts: {...parts}, code, cost, fights, values: v,
          floor: bands.at(-1), firstBand: bands[2] * v.range / 100,
        };
      }, eligible);
      if (manual && best) best.code = checkedCode(armory, weapon, best.parts);
      if (best) picks.push(best);
    }
    picks.sort((a,b) => a.cost - b.cost);
    return {count, picks};
  }

  window.recommendClass = function (armory, mode, consecutive = true, manual = false) {
    if (mode !== 'core' && mode !== 'hardcore') throw Error('Unknown multiplayer mode');
    const hardcore = mode === 'hardcore';
    const primary = rankSlot(armory, 'primary', hardcore, consecutive, manual);
    const secondary = rankSlot(armory, 'secondary', hardcore, consecutive, manual);
    return {primary, secondary, hp: hardcore ? 22 : 100};
  };

  window.OPTIMIZER_PROFILES = profiles;
  window.optimizeBuilds = optimizeBuilds;
})();
