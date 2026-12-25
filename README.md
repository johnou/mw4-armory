# Armory for MW4

Plan a class, rotate a 3D weapon preview and compare attachment effects against stock or a saved build. OP Finder ranks configurations for balanced play, rushing, recoil control and range. Copy a supported weapon code to try it in the game.

Armory is an independent fan project with no affiliation with Activision or its studios. It runs in your browser without a login.

[Open Armory](https://just.johno.it/mw4-armory/) · [Core class](https://just.johno.it/mw4-armory/#core) · [Hardcore class](https://just.johno.it/mw4-armory/#hardcore) · [Refresh runs](https://github.com/johnou/mw4-armory/actions/workflows/armory.yml)

## Run locally

Open index.html for the offline site. For consistent browser storage use Node 20.19 or later and run `node serve.cjs` from this folder, then browse to http://127.0.0.1:4174/. The server only serves the app assets on loopback. A different browser, host, port or file URL gets separate saves. Use Saved → Export JSON to back up your builds and class plans.

## Usage

- Click the weapon name or Weapons to start from stock. Presets and Builds load an existing configuration. Switching weapons or presets replaces the draft. Save first to retain the previous setup.
- A build has five standard slots plus compatible Apex. The planner supports more parts than the code generator. Unmapped parts disable code generation unless the exact published preset is known.
- Click Plan class for perks, weapons, equipment and killstreaks, then Save build. Only the active weapon attachments are in an MW4 code.
- OP Finder compares mapped combinations against the selected stock weapon. Profile weights apply to signed percentage changes, reversing the sign for lower-is-better metrics. The top recommendation maximizes this score across eligible combinations. Alternatives favor different parts. This does not predict actual damage, TTK, match results or player skill.
- Use the matching weapon in MW4, select Builds → Import Weapon Build Code, then verify the preview. Neither inferred nor third-party codes have been tested in-game here. The app does not interact with your account.

## Original multiplayer classes

OP Finder offers two searches for each mode. **All parts** includes attachments whose share codes are unknown. When possible, import a starter code and make the listed changes in Gunsmith. **Import codes** restricts the search to combinations that encode and decode to the same parts. Both searches exclude presets and one-slot changes to the current community catalog. The daily build reruns the wider search during `node bundle.cjs`. Smaller code searches run in the browser.

The model ranks primary weapons and sidearms separately for aggressive multiplayer. Counts represent individual weapon setups. Perks, equipment and streaks are handpicked. There are 20 Season 1 damage profiles across assault rifles, SMGs, LMGs and pistols. Candidates need 30 complete stats, standard ammo and iron sights. The search excludes canted lasers, dual wielding and unmodeled conversions. The VEL 46 Snap keeps the normal damage bands. Hardcore also requires a suppressor, no laser and at least 22 base damage in every band.

- Core assumes 100 HP. Hardcore assumes 22 HP. Damage thresholds use direct hits without cover. Range multipliers scale each stock distance. TTK starts with the first shot. Continuous fire takes one fewer shot interval than the number of hits. The Hyeon uses an estimated 840 RPM within bursts and a 179 ms gap. Burst and trigger rates vary between sources.
- Primary distances of 5, 12, 20, 30 and 40 m carry weights of 35%, 30%, 20%, 10% and 5%. Pistols use 5, 9 and 15 m at 50%, 30% and 20%. The model assumes upper chest hits in 70% of fights, base damage in 30%, and one miss in 25%. Back-to-back fights add a second target at the same distance on the next trigger pull, including any remaining burst rounds. Single duel stops after one target.
- The ranking includes bullet travel time and starts from ADS transitions 55% of the time, sprinting 25% and pre-aim 20%. The remaining 25 stats use bounded differences from the median stock weapon for each slot. See [optimizer.js](optimizer.js) for weights. These are preferences. The model cannot predict player accuracy, recoil control, network conditions or patch changes.

Damage profiles are maintained separately from automated stat updates. Sources include [Infinity Ward's Season 1 notes](https://www.callofduty.com/patchnotes/2026/11/call-of-duty-modern-warfare-4-season-1-patch-notes), [PPSh-41 tuning](https://codloadout.gitlab.io/mw4/weapons/ppsh-41/), [GGRanked's Patriot](https://ggranked.com/games/call-of-duty-modern-warfare-4/meta/weapons/patriot-xmr/stats) and [SANG profiles](https://ggranked.com/games/call-of-duty-modern-warfare-4/meta/weapons/sang-9mm/stats), [Hardcore damage comparison](https://mw4.mgn.gg/hardcore-health) and [burst timing estimates](https://codmunity.gg/weapon-stats/mw4).

## Data

Five public [COD Loadout files](https://codloadout.gitlab.io/ai/) are stored under data. Their metadata identifies the original sources and retrieval dates. Activision published the launch weapon sheets. CODMunity supplied community measurements, modifier factors and builds. Attachment sources include DMZ Codex, DMZ Radar, wzranked, ggranked and CODMunity. ggranked and DMZ Radar supply the historical rankings. catalog.js adds seasonal records with source links. levels.js supplies Warlord unlocks from CODMunity.

The app uses community bases and multiplies available modifiers. The damage range index starts at 100 for each gun. Blank and missing data stay unknown. Stock specifications may differ from community measurements or current patches. Some community presets have partial slot lists. The app preserves original codes and skips inconsistent slot mappings during inference. OP Finder excludes incomplete effects. Game codes serialize attachment IDs. Tests check local encoding consistency only.

| COD Loadout snapshot | Initial data date | Original sources |
|---|---|---|
| [Launch data](https://codloadout.gitlab.io/data/mw4.json) | 2026-10-24 | Activision |
| [Attachments](https://codloadout.gitlab.io/data/mw4-community-attachments.json) | 2026-10-28 | DMZ Codex, DMZ Radar, wzranked, ggranked, CODMunity |
| [Stats](https://codloadout.gitlab.io/data/mw4-community-stats.json) | 2026-12-21 | CODMunity |
| [Builds](https://codloadout.gitlab.io/data/mw4-community-builds.json) | 2026-12-21 | CODMunity |
| [Tiers](https://codloadout.gitlab.io/data/mw4-community-tiers.json) | 2026-12-21 | ggranked, DMZ Radar |

The browser draws original interactive class illustrations from model.js. They vary by weapon and selected parts. They are approximations. The optional local install scan supplies patch and package metadata only. Git ignores the generated installation.js file.

## Maintenance

GitHub Actions checks the [COD Loadout index](https://codloadout.gitlab.io/ai/) daily at 04:17 UTC. To check now, use **Actions → Refresh and publish Armory → Run workflow** on main. The job downloads only files with newer dates, validates the combined dataset, runs the test suite, and commits changed snapshots and database.js to main. It publishes only the browser assets to Pages. A failed check leaves the previous deployment live. A push to main rebuilds directly from the checked-in snapshots. Set the Pages source to GitHub Actions.

The site’s information panel shows current snapshot dates. Updates depend on when the source republishes each feed. Seasonal additions, Warlord levels and reference builds in catalog.js and levels.js are curated separately. Live records take priority. Changes pushed by the bot can be brought into a clean local checkout with `git pull --ff-only`.

- `node refresh.cjs` checks for new data and writes changed JSON to data/. Run `node refresh.test.cjs`, `node bundle.cjs` and `node test.cjs` before using or publishing the results.

- `node test.cjs` checks the catalog, share-code mapping and optimizer.
- `node bundle.cjs` regenerates database.js from the five JSON files. If replacing them with newer snapshots from COD Loadout, keep the same names, check provenance and run the tests.
- `node inspect-install.cjs` reads the installed cod26 folder and refreshes installation.js. The optional argument is the Call of Duty HQ root. It inventories file types, checks selected shared and interface files for readable terms and reads patch and package labels. It never writes to the game folder or requires the game to run.
- Barlow Condensed is bundled under fonts with its SIL Open Font License.
