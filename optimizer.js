// Scores compare each combination to the same weapon with no attachments.
// Weights are a preference model, not measured damage or combat outcomes.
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

  function optimizeBuilds(armory, weapon, profile) {
    const gun = armory.guns.get(weapon);
    if (!gun || !Object.hasOwn(profiles, profile)) return [];
    const base = armory.base(weapon);
    const terms = [];
    let total = 0;
    for (const [id, weight] of Object.entries(profiles[profile].weights)) {
      const direction = armory.stats.get(id)?.better;
      if (!Number.isFinite(base[id]) || base[id] <= 0 || !direction) continue;
      total += weight;
      terms.push({ id, weight: direction === 'lower' ? -weight : weight });
    }
    if (!total) return [];

    // Visit Apex first so it never consumes one of the five standard slots.
    const groups = new Map([['apex', []]]);
    for (const part of armory.choices.get(weapon)) {
      if (!armory.codec.supported(weapon, part.type, part.id)) continue;
      const effects = armory.effects(weapon, part);
      if (!effects || !Object.keys(effects).length) continue;
      if (Object.entries(effects).some(([id, value]) =>
        !Number.isFinite(base[id]) || !Number.isFinite(value) || value <= 0)) continue;
      if (!groups.has(part.type)) groups.set(part.type, []);
      groups.get(part.type).push(part.id);
    }
    const slots = [...groups.keys()];
    const candidates = [], parts = {};
    function enumerate(start, count) {
      for (let i = start; i < slots.length; i++) {
        const slot = slots[i];
        if (parts.apex && gun.apex?.blocks?.includes(slot)) continue;
        const nextCount = count + (slot === 'apex' ? 0 : 1);
        for (const id of groups.get(slot)) {
          parts[slot] = id;
          const { values, missing } = armory.calculate({ weapon, parts });
          let score = 0;
          for (const term of terms) {
            score += term.weight * (values[term.id] / base[term.id] - 1);
          }
          score = 100 * score / total;
          if (!missing.length && Number.isFinite(score) && score > 0) {
            candidates.push({ weapon, parts: { ...parts }, score });
          }
          if (nextCount < 5) enumerate(i + 1, nextCount);
          delete parts[slot];
        }
      }
    }
    enumerate(0, 0);
    candidates.sort((a, b) => b.score - a.score ||
      Object.keys(a.parts).length - Object.keys(b.parts).length);

    // Prefer alternatives changing two or more slots from every earlier pick.
    const picks = [], similar = [], seen = new Set();
    for (const row of candidates) {
      if (!armory.valid(weapon, row.parts)) continue;
      const code = armory.codec.encode(weapon, row.parts, { requireMapped: true });
      if (!code || seen.has(code)) continue;
      const back = armory.codec.decode(code);
      if (back?.weapon !== weapon || Object.keys(back.parts).length !== Object.keys(row.parts).length ||
          Object.entries(row.parts).some(([slot, id]) => back.parts[slot] !== id)) continue;
      seen.add(code);
      row.code = code;
      const close = picks.some(p => slots.filter(k => p.parts[k] !== row.parts[k]).length < 2);
      if (close) similar.push(row);
      else picks.push(row);
      if (picks.length === 5) break;
    }
    return picks.concat(similar.slice(0, 5 - picks.length)).sort((a, b) => b.score - a.score);
  }
  window.OPTIMIZER_PROFILES = profiles;
  window.optimizeBuilds = optimizeBuilds;
})();
