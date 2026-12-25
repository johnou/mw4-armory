// Season 1 additions, December 2026. Activision specs use the source URLs.
// The statsSource pages show multiplayer base values. Build codes and
// modifiers use CODMunity multiplayer and DMZ cards at codeSource. Do not mix
// in the Warzone figures that appear by default on the same pages.
(() => {
  const season = 'https://www.callofduty.com/blog/2026/11/call-of-duty-modern-warfare-4-season-1-battle-pass-blackcell-store-bundles/'
  const reloaded = 'https://www.callofduty.com/blog/2026/12/call-of-duty-modern-warfare-4-warzone-season-1-reloaded-announcement'
  const community = 'https://codmunity.gg/weapon/mw4/'
  const standard = ['optic', 'muzzle', 'barrel', 'underbarrel', 'magazine', 'rear-grip', 'stock', 'laser', 'ammunition']
  // Value of 1 means unchanged. The source rounds percentages, so derived
  // stats are estimates. "range" is a percentage of the unmodified range.
  const recoil = factor => ({horiz_recoil: factor, vert_recoil: factor})
  const kick = factor => ({horiz_gun_kick: factor, vert_gun_kick: factor})
  const sight = (ads, ads_out = ads) => ({ads, ads_out})
  const partial = (...names) => Object.fromEntries(names.map(name => [name, true]))

  function preset(weapon, mode, style, apex, code, day, attachments) {
    const tag = mode === 'multiplayer' ? 'mp' : mode
    return {
      id: weapon + '-' + tag + '-' + code.toLowerCase(), weapon, mode, style, apex, code,
      attachments, updated: '2026-12-' + day, source: community + weapon
    }
  }

  window.MW4_CATALOG = [
    {
      id: 'cronen-osprey', name: 'Cronen Osprey', class: 'assault-rifle', slot: 'primary',
      season: 'Season 1', unlock: 'Battle Pass tier 16', unlockLevel: null,
      weaponLevels: 70, magazine: 30, reserve: 90, rpm: 882, caliber: '5.56 mm',
      attachmentTypes: [...standard], summary: 'A fast-firing rifle with recoil that climbs to the right.',
      apex: {
        id: 'cronen-helix-mk-ii', name: 'Cronen Helix Mk.II',
        summary: 'The second barrel fires when you release the trigger.',
        blocks: [], note: 'Slot restrictions unverified.'
      },
      source: season, codeSource: community + 'cronen-osprey',
      statsSource: 'https://codmunity.gg/weapon-stats/mw4',
      magazineSource: 'https://codcentral.net/mw4-weapons/cronen-osprey/',
      communityStats: {
        movement: 4.66, ads_movement: 2.51, sprint: 6.18, tac_sprint: 7.26,
        crouch_movement: 2.12, strafe_movement: 3.57, firing_movement: 4.15,
        ads: 240, ads_out: 370, stf: 210, reload: 2933, raise_speed: 1267, drop_speed: 700,
        vert_recoil: 42.6, horiz_recoil: 12.5, vert_gun_kick: 16.9, horiz_gun_kick: 3.1,
        ads_idle_sway: 0.4, ads_gun_bob: 0.09, bv: 590, bullet_penetration: 21,
        hip_idle_sway: 1.31, hip_gun_bob: 1.09, hip_turn_sway: 20.9, flinch_received: 0.22, range: 100,
        rpm: 882, mag_size: 30, reserve_ammo: 120
      },
      modifiers: {
        muzzle: {
          'XRK Mil-Tac Suppressor': sight(1.07, 1.05),
          'FSS IS300': {...recoil(0.94), ads_idle_sway: 1.15, ads_gun_bob: 1.15}
        },
        'rear-grip': {'Cronen 56': {ads_idle_sway: 0.9, hip_idle_sway: 0.95}},
        ammunition: {'5.56 NATO Overpressured': {bullet_penetration: 0.43}},
        underbarrel: {'FSS Tac90 Grip': {ads_idle_sway: 0.5, ads_gun_bob: 0.5}},
        laser: {
          'SZ Gen.6 PEQ': {ads_gun_bob: 0.85, ads: 0.92},
          'SA Laz-500': sight(0.96)
        },
        magazine: {
          '60 Round Mag': {mag_size: 2, reserve_ammo: 180/120, ads_gun_bob: 1.03, sprint: 0.98},
          '100 Round Drum': {mag_size: 100/30, reserve_ammo: 200/120, ads_gun_bob: 1.06, sprint: 0.96},
          // The published 120-round setup uses a 60-round Helix receiver.
          '120 Round Drum': {mag_size: 2, ads_gun_bob: 1.07, sprint: 0.95}
        },
        apex: {'Cronen Helix Mk.II': {mag_size: 2, horiz_recoil: 1.62, vert_recoil: 1.01}}
      },
      partialModifiers: {
        muzzle: partial('FSS IS300'), 'rear-grip': partial('Cronen 56'), laser: partial('SZ Gen.6 PEQ'),
        magazine: partial('60 Round Mag', '100 Round Drum', '120 Round Drum'),
        apex: partial('Cronen Helix Mk.II')
      },
      builds: [
        preset('cronen-osprey', 'multiplayer', 'Versatile', false, 'A02-43QCD-CXJDX-MS11', 11, {
          muzzle: 'XRK Mil-Tac Suppressor', 'rear-grip': 'Cronen 56', ammunition: '5.56 NATO Overpressured',
          magazine: '60 Round Mag', underbarrel: 'FSS Tac90 Grip'
        }),
        preset('cronen-osprey', 'multiplayer', 'Close Range', false, 'A02-3PXLB-NS511', 11, {
          muzzle: 'XRK Mil-Tac Suppressor', laser: 'SZ Gen.6 PEQ', 'rear-grip': 'Cronen 56',
          magazine: '60 Round Mag', underbarrel: 'FSS Tac90 Grip'
        }),
        preset('cronen-osprey', 'multiplayer', 'Apex Attachment', true, 'A02-43QCI-KVEKS-M911', 15, {
          muzzle: 'XRK Mil-Tac Suppressor', laser: 'SA Laz-500', 'rear-grip': 'Cronen 56',
          ammunition: '5.56 NATO Overpressured', underbarrel: 'FSS Tac90 Grip'
        }),
        preset('cronen-osprey', 'dmz', 'Long Range', false, 'A02-Y1MVA-PVJ11-1', 11, {
          muzzle: 'FSS IS300', optic: 'KV Corsac Holo', 'rear-grip': 'Cronen 56',
          magazine: '100 Round Drum', underbarrel: 'FSS Tac90 Grip'
        }),
        preset('cronen-osprey', 'dmz', 'Apex Attachment', true, 'A02-Y1MVA-PZ3J1-1', 15, {
          muzzle: 'FSS IS300', optic: 'KV Corsac Holo', 'rear-grip': 'Cronen 56',
          magazine: '120 Round Drum', underbarrel: 'FSS Tac90 Grip'
        })
      ]
    },
    {
      id: 'csg-35', name: 'CSG-35', class: 'smg', slot: 'primary',
      season: 'Season 1', unlock: 'Battle Pass tier 36', unlockLevel: null,
      weaponLevels: 42, magazine: 28, reserve: 112, rpm: 1200, caliber: '9 mm',
      attachmentTypes: standard.filter(slot => slot !== 'barrel'),
      summary: 'A compact SMG that empties its standard magazine in under a second and a half.',
      apex: {
        id: 'csg-crossfire', name: 'CSG Crossfire',
        summary: 'Dual-wield a pair of CSG-35s.', blocks: ['laser', 'optic', 'underbarrel', 'guard'],
        source: 'https://dotesports.com/call-of-duty/guides/best-csg-35-loadout-mw4', note: null
      },
      source: season, codeSource: community + 'csg-35',
      statsSource: 'https://codcentral.net/mw4-weapons/csg-35/',
      communityStats: {
        movement: 4.8, ads_movement: 3.28, sprint: 6.33, tac_sprint: 7.43,
        crouch_movement: 2.10, strafe_movement: 3.67, firing_movement: 4.32,
        ads: 210, ads_out: 285, stf: 110, reload: 2700, raise_speed: 450, drop_speed: 767,
        vert_recoil: 39.6, horiz_recoil: 12.5, vert_gun_kick: 54, horiz_gun_kick: 8.5,
        ads_idle_sway: 0.54, ads_gun_bob: 0.09, bv: 540, bullet_penetration: 13,
        hip_idle_sway: 1.63, hip_gun_bob: 1.09, hip_turn_sway: 20.9, flinch_received: 0.19, range: 100,
        rpm: 1200, mag_size: 28, reserve_ammo: 140
      },
      modifiers: {
        muzzle: {
          'EXP Forage-Tac': sight(1.08, 1.06),
          'EXP Forage-Hvy': {...recoil(0.94), ads_idle_sway: 1.15, ads_gun_bob: 1.15}
        },
        stock: {
          'RASH-90 Heavy Stock': {ads_idle_sway: 0.49, ads_gun_bob: 0.65, ads_movement: 0.98},
          'XRK Slight Stock': {...recoil(1.04), movement: 1.02, ads_movement: 1.04}
        },
        'rear-grip': {'Matuzek Fire-Pro': {...recoil(0.94), ...sight(1.06, 1.04)}},
        ammunition: {'9mm Parabellum Overpressured': {bullet_penetration: 0.48}},
        magazine: {'40 Round Mag': {mag_size: 40/28, reserve_ammo: 200/140, ads_gun_bob: 1.01, sprint: 0.99}},
        underbarrel: {'CQC Stop': {...recoil(0.91), ...sight(1.1, 1.07)}},
        apex: {'CSG Crossfire': {sprint: 1.07, movement: 1.04, ads_movement: 0.95, ads: 1.48}}
      },
      partialModifiers: {
        muzzle: partial('EXP Forage-Hvy'), stock: partial('RASH-90 Heavy Stock', 'XRK Slight Stock'),
        'rear-grip': partial('Matuzek Fire-Pro'), magazine: partial('40 Round Mag'),
        underbarrel: partial('CQC Stop'), apex: partial('CSG Crossfire')
      },
      builds: [
        preset('csg-35', 'multiplayer', 'Versatile', false, 'S01-3K9Y5-NZF8J-NL11', 11, {
          muzzle: 'EXP Forage-Tac', stock: 'RASH-90 Heavy Stock', ammunition: '9mm Parabellum Overpressured',
          magazine: '40 Round Mag', underbarrel: 'CQC Stop'
        }),
        ...['multiplayer', 'dmz'].map(mode =>
          preset('csg-35', mode, 'Close Range', true, 'S01-3K9Y5-K6HJZ-P111', 15, {
            muzzle: 'EXP Forage-Hvy', stock: 'XRK Slight Stock', 'rear-grip': 'Matuzek Fire-Pro',
            ammunition: '9mm Parabellum Overpressured', magazine: '40 Round Mag'
          }))
      ]
    },
    {
      id: 'jak-12', name: 'JAK 12', class: 'shotgun', slot: 'primary',
      season: 'Season 1 Reloaded', unlock: 'War on Christmas Event Pass', unlockLevel: null,
      weaponLevels: 60, magazine: 8, reserve: 16, rpm: 323, caliber: '12 gauge',
      attachmentTypes: [...standard], summary: 'An automatic shotgun with a delay before the first shot.',
      apex: {
        id: 'jak-barrage', name: 'JAK Barrage',
        summary: 'Explosive rounds stick to targets and surfaces before detonating.',
        blocks: ['laser'], note: null
      },
      source: reloaded, codeSource: community + 'jak-12',
      statsSource: 'https://codcentral.net/mw4-weapons/jak-12/',
      communityStats: {
        movement: 4.72, ads_movement: 3.09, sprint: 6.26, tac_sprint: 7.34,
        crouch_movement: 2.26, strafe_movement: 3.61, firing_movement: 4.34,
        ads: 320, ads_out: 320, stf: 210, reload: 3000, raise_speed: 1067, drop_speed: 800,
        vert_recoil: 77.7, horiz_recoil: 20.1, vert_gun_kick: 25.9, horiz_gun_kick: 2.2,
        ads_idle_sway: 0.54, ads_gun_bob: 0.09, bv: 320, bullet_penetration: 9,
        hip_idle_sway: 1.63, hip_gun_bob: 1.09, hip_turn_sway: 20.9, flinch_received: 0.31, range: 100,
        rpm: 324, mag_size: 8, reserve_ammo: 24
      },
      modifiers: {
        muzzle: {
          'EXP Firelite 12': {
            ...recoil(0.94), ...kick(0.94), ...sight(1.09), bv: 1.16, ads_idle_sway: 1.15, ads_gun_bob: 1.15,
            movement: 0.98, ads_movement: 0.98, firing_movement: 0.98, strafe_movement: 0.98, crouch_movement: 0.98
          }
        },
        barrel: {
          'XRK Rev-1200': {
            ...recoil(0.96), ...kick(0.96), ...sight(1.08), bv: 1.2, ads_idle_sway: 1.08, sprint: 0.99,
            movement: 0.98, tac_sprint: 0.99, ads_movement: 0.98, firing_movement: 0.98,
            strafe_movement: 0.97, crouch_movement: 0.97, stf: 1.07, hip_idle_sway: 1.08
          },
          'Crestline-54 MKV': {
            ...recoil(1.1), ...kick(1.1), ...sight(0.92), bv: 0.86, ads_idle_sway: 0.9, ads_gun_bob: 0.93,
            sprint: 1.01, movement: 1.06, tac_sprint: 1.01, ads_movement: 1.02, firing_movement: 1.05,
            strafe_movement: 1.06, crouch_movement: 1.06, stf: 0.94, hip_idle_sway: 0.9
          },
          'XRK Rockbreaker 40': {
            ...recoil(0.9), ...kick(0.9), ...sight(1.09), bv: 1.15, ads_idle_sway: 1.08, ads_gun_bob: 1.04,
            sprint: 0.98, movement: 0.96, tac_sprint: 0.98, ads_movement: 0.95, firing_movement: 0.97,
            strafe_movement: 0.96, crouch_movement: 0.94, stf: 1.05, hip_idle_sway: 1.08
          }
        },
        laser: {'QFL-S4.5': {stf: 0.83, hip_idle_sway: 0.85, hip_gun_bob: 0.85}},
        magazine: {
          '30 Round Drum': {
            mag_size: 30/8, reserve_ammo: 60/24, ads_gun_bob: 1.01, sprint: 0.99, movement: 0.99, tac_sprint: 0.99,
            ads_movement: 0.98, firing_movement: 0.98, strafe_movement: 0.99, crouch_movement: 0.98,
            ...sight(1.02), reload: 1.16
          }
        },
        stock: {'LT-JK12 Sleeve': {...sight(0.9), ...recoil(1.05), ...kick(1.05)}},
        'rear-grip': {'JAK Stonegrip': {ads_idle_sway: 0.9, hip_idle_sway: 0.95, flinch_received: 0.49}},
        underbarrel: {
          'Mire-50 Tac Grip': {movement: 1.04, firing_movement: 1.04, strafe_movement: 1.05, ...sight(1.05)},
          'FSS Tac90 Grip': {ads_idle_sway: 0.5, ads_gun_bob: 0.5}
        },
        apex: {
          'JAK Barrage': {
            horiz_recoil: 0.76, vert_recoil: 0.64, bv: 0.31, sprint: 0.88, tac_sprint: 0.96,
            ads_movement: 0.8, firing_movement: 0.97, ...sight(1.56, 1.45), stf: 1.5,
            flinch_received: 1.24, horiz_gun_kick: 3.86, vert_gun_kick: 2.29
          }
        }
      },
      partialModifiers: {
        magazine: partial('30 Round Drum'), apex: partial('JAK Barrage')
      },
      builds: [
        ...['multiplayer', 'dmz'].map(mode =>
          preset('jak-12', mode, mode === 'multiplayer' ? 'Versatile' : 'Close Range', false, 'C02-8UWUE-12771', 15, {
            muzzle: 'EXP Firelite 12', barrel: 'XRK Rev-1200', laser: 'QFL-S4.5',
            magazine: '30 Round Drum', underbarrel: 'Mire-50 Tac Grip'
          })),
        preset('jak-12', 'multiplayer', 'Apex Attachment', true, 'C02-445XZ-E51', 11, {
          muzzle: 'FTAC LTS-707', barrel: 'Crestline-54 MKV', stock: 'LT-JK12 Sleeve',
          'rear-grip': 'JAK Stonegrip', underbarrel: 'FSS Tac90 Grip'
        }),
        preset('jak-12', 'dmz', 'Apex Attachment', true, 'C02-VJTZX-AWGM5-1', 11, {
          muzzle: 'EXP Firelite 12', barrel: 'XRK Rockbreaker 40', optic: 'KV Corsac Holo',
          'rear-grip': 'JAK Stonegrip', underbarrel: 'FSS Tac90 Grip'
        })
      ]
    },
    {
      id: 'zlr-talonhawk', name: 'ZLR Talonhawk', class: 'melee', slot: 'melee',
      season: 'Season 1 Reloaded', unlock: 'War on Christmas Event Pass', unlockLevel: null,
      weaponLevels: 46, magazine: null, reserve: null, rpm: null, caliber: null,
      attachmentTypes: [], summary: 'A compact survival axe with a steel head.', apex: null,
      source: reloaded, codeSource: null, communityStats: {}, builds: []
    }
  ]

  // The launch bundle omitted these pistol builds.
  window.MW4_EXTRA_BUILDS = [
    // Keep references for the featured class and the original Lumen comparisons
    // when the live list rotates. Live records with the same code win.
    preset('hyeon-burst','multiplayer','Versatile',true,'A09-43QCD-D4HTW-VI11',11,{
      muzzle:'FSS IS40',barrel:'Mugi Hwando-Z3 521mm',underbarrel:'FSS TAC90 Grip',
      'rear-grip':'HYN-Meipeul',ammunition:'6.8x43mm Overpressured'
    }),
    preset('warlord','multiplayer','Close Range',true,'C04-3YJ11-ZY11',11,{
      muzzle:'Mugi Kalnal-T 12G',barrel:'NK Gangta-12G','rear-grip':'DV3-Sinsok Grip',
      stock:'Mugi Tac-717 Stock',bolt:'L-Strike Bolt'
    }),
    preset('warlord','dmz','Close Range',true,'C04-3SKJY-9J71',11,{
      muzzle:'Mugi Kalnal-H 12G',barrel:'NK Gangta-12G',underbarrel:'MIRE-50 Tac Grip',
      stock:'Mugi Tac-717 Stock',bolt:'L-Strike Bolt'
    }),
    preset('50-gs', 'multiplayer', 'Close Range', true, 'P02-32TKA-XXLQU-4D11', 11, {
      muzzle: 'FTAC HVY-S50', laser: 'XT-100', 'rear-grip': 'TT Iron Guard Kit',
      ammunition: '.50 Pistol Overpressured', magazine: '25 Round Drum Mag'
    }),
    preset('50-gs', 'multiplayer', 'Versatile', false, 'P02-L3Z8M-TBGJ1-1', 11, {
      muzzle: 'FTAC HVY-S50', laser: 'XT-100', optic: 'FJX 708 PRO',
      'rear-grip': 'TT Iron Guard Kit', 'trigger-action': 'Corio Lightning N6'
    }),
    preset('50-gs', 'dmz', 'Close Range', true, 'P02-2LKA5-2MR5W-11', 11, {
      muzzle: 'FTAC HVY-S50', laser: 'XT-100', optic: 'Z-Dot 9',
      'rear-grip': 'TT Iron Guard Kit', magazine: '25 Round Drum Mag'
    })
  ]
})()
