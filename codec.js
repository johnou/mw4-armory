// Local, inferred MW4 share format. Field values are learned only from
// attributed builds for the same weapon. No account or game access is used.
(function () {
  'use strict';
  const alphabet = '123456789ABCDEFGHIJKLMNPQRSTUVWXYZ';
  const layout = [
    ['apex', 0, 3], ['barrel', 3, 4], ['stock', 7, 4], ['magazine', 11, 4],
    ['guard', 15, 6], ['muzzle', 21, 6], ['rear-grip', 27, 4],
    ['underbarrel', 31, 6], ['laser', 37, 5], ['optic', 42, 7],
    ['ammunition', 55, 6],
  ];
  // Slots with different meanings on particular weapons. The final two
  // characters are separate from the main number and are kept as a pair.
  const pistol = { underbarrel: 'trigger-action' };
  const overrides = new Map([
    ['warlord', { underbarrel: 'bolt', tail: 'underbarrel' }],
    ['rezi-12', { underbarrel: 'bolt', tail: 'comb' }],
    ['jak-12', { tail: 'underbarrel' }],
    ['kg-7-vulcan', { 'rear-grip': 'comb', tail: 'bolt' }],
    ['mosin-nagant', { 'rear-grip': 'bolt' }],
    ['oden', { 'rear-grip': 'comb' }],
    ['mar-9', { guard: 'underbarrel' }],
    ['mojave-357', { ...pistol, magazine: 'cylinder' }],
    ['50-gs', { stock: 'trigger-action' }],
    ['sang-9mm', pistol], ['krait-p68', pistol],
  ]);

  function pack(prefix, number, tail) {
    let digits = '';
    do {
      digits = alphabet[Number(number % 34n)] + digits;
      number /= 34n;
    } while (number);
    return prefix + '-' + (digits + tail).match(/.{1,5}/g).join('-');
  }

  function parse(input) {
    if (typeof input !== 'string') return null;
    const text = input.trim().toUpperCase();
    const code = text.replaceAll('-', '');
    if (!/^[A-Z][0-9]{2}[1-9A-NP-Z]{3,14}$/.test(code)) return null;
    const prefix = code.slice(0, 3), tail = code.slice(-2);
    let number = 0n;
    for (const digit of code.slice(3, -2)) number = number * 34n + BigInt(alphabet.indexOf(digit));
    const canonical = pack(prefix, number, tail);
    if (text !== canonical && text !== canonical.replaceAll('-', '')) return null;
    return { prefix, number, tail, canonical };
  }

  function fieldsFor(weapon, parsed) {
    const aliases = overrides.get(weapon) || {};
    const fields = {};
    let remaining = parsed.number;
    for (const [field, start, width] of layout) {
      const value = (remaining >> BigInt(start)) & ((1n << BigInt(width)) - 1n);
      if (!value) continue;
      const slot = aliases[field] || field;
      if (Object.hasOwn(fields, slot)) return null;
      fields[slot] = value << BigInt(start);
      remaining -= fields[slot];
    }
    if (remaining) return null;
    if (parsed.tail !== '11') {
      if (!aliases.tail || Object.hasOwn(fields, aliases.tail)) return null;
      fields[aliases.tail] = parsed.tail;
    }
    return fields;
  }

  function toggleWarlord(input, enabled) {
    const parsed = parse(input);
    if (parsed?.prefix !== 'C04' || typeof enabled !== 'boolean') return null;
    const fields = fieldsFor('warlord', parsed);
    if (!fields || (fields.apex && fields.apex !== 2n)) return null;
    if (enabled && (fields.laser || fields.optic)) return null;
    const count = Object.keys(fields).length - Number(!!fields.apex);
    if (count > 5 || (!enabled && !count)) return null;
    const value = (parsed.number & ~7n) | (enabled ? 2n : 0n);
    return pack('C04', value, parsed.tail);
  }

  // Mark both directions of conflicting associations unusable, regardless
  // of the order or number of repeated community submissions.
  function associate(map, key, value) {
    if (!map.has(key)) map.set(key, value);
    else if (map.get(key) !== value) map.set(key, null);
  }
  const selection = (weapon, parts) => JSON.stringify([weapon, Object.entries(parts).sort()]);
  const slots = parts => Object.keys(parts).sort().join('|');

  function createCodec(builds, weapons = []) {
    const blocks = new Map(weapons.map(w => [w.id, w.apex?.blocks || []]));
    blocks.set('warlord', ['laser', 'optic']);
    const byCode = new Map(), byBuild = new Map();
    const prefixes = new Map(), weaponIds = new Map(), dictionaries = new Map();

    function valid(weapon, parts) {
      if (!parts || typeof parts !== 'object' || Array.isArray(parts)) return false;
      const entries = Object.entries(parts);
      if (!entries.length || entries.length > (parts.apex ? 6 : 5)) return false;
      if (parts.apex && blocks.get(weapon)?.some(k => Object.hasOwn(parts, k))) return false;
      return entries.every(([slot, id]) => /^[a-z][a-z-]*$/.test(slot) && typeof id === 'string' && id);
    }

    for (const { weapon, code, parts } of builds) {
      const parsed = parse(code);
      if (!weapon || !parsed || !valid(weapon, parts)) continue;
      const key = selection(weapon, parts);
      associate(byCode, parsed.canonical, key);
      associate(byBuild, key, parsed.canonical);
      associate(prefixes, weapon, parsed.prefix);
      associate(weaponIds, parsed.prefix, weapon);

      // Some reported presets omit a field or label a different slot.
      // Keep those presets intact but never generalize from them.
      const fields = fieldsFor(weapon, parsed);
      if (!fields || slots(fields) !== slots(parts)) continue;
      if (!dictionaries.has(weapon)) dictionaries.set(weapon, new Map());
      const dict = dictionaries.get(weapon);
      for (const [slot, value] of Object.entries(fields)) {
        if (!dict.has(slot)) dict.set(slot, { names: new Map(), values: new Map() });
        const { names, values } = dict.get(slot);
        associate(names, value, parts[slot]);
        associate(values, parts[slot], value);
      }
    }

    function supported(weapon, slot, id) {
      const field = dictionaries.get(weapon)?.get(slot);
      const value = field?.values.get(id);
      return value != null && field.names.get(value) === id && weaponIds.get(prefixes.get(weapon)) === weapon;
    }

    function encode(weapon, parts, { requireMapped = false } = {}) {
      if (!valid(weapon, parts)) return null;
      const key = selection(weapon, parts);
      if (!requireMapped && byBuild.has(key)) {
        const code = byBuild.get(key);
        return byCode.get(code) === key ? code : null;
      }
      let number = 0n, tail = '11';
      for (const [slot, id] of Object.entries(parts)) {
        if (!supported(weapon, slot, id)) return null;
        const value = dictionaries.get(weapon).get(slot).values.get(id);
        if (typeof value === 'string') tail = value;
        else number |= value;
      }
      const code = pack(prefixes.get(weapon), number, tail);
      if (byBuild.has(key) && byBuild.get(key) !== code) return null;
      return byCode.has(code) && byCode.get(code) !== key ? null : code;
    }

    function decode(input) {
      const parsed = parse(input);
      if (!parsed) return null;
      const key = byCode.get(parsed.canonical);
      if (key) {
        const [weapon, entries] = JSON.parse(key);
        return { weapon, parts: Object.fromEntries(entries) };
      }
      const weapon = weaponIds.get(parsed.prefix);
      if (!weapon || key === null) return null;
      const fields = fieldsFor(weapon, parsed);
      if (!fields) return null;
      const parts = {};
      for (const [slot, value] of Object.entries(fields)) {
        const id = dictionaries.get(weapon)?.get(slot)?.names.get(value);
        if (!supported(weapon, slot, id)) return null;
        parts[slot] = id;
      }
      return encode(weapon, parts) === parsed.canonical ? { weapon, parts } : null;
    }
    return { encode, decode, supported, toggleWarlord };
  }

  if (typeof window !== 'undefined') window.createCodec = createCodec;
  if (typeof module !== 'undefined') module.exports = createCodec;
})();
