# Armory for MW4

Plan a class, rotate a 3D weapon preview and compare attachment effects against stock or a saved build. OP Finder ranks configurations for balanced play, rushing, recoil control and range. Copy a supported weapon code to try it in the game.

Armory is an independent fan project with no affiliation with Activision or its studios. It runs in your browser without a login.

## Run locally

Open index.html for the offline site. For consistent browser storage use Node 20.19 or later and run `node serve.cjs` from this folder, then browse to http://127.0.0.1:4174/. The server only serves the app assets on loopback. A different browser, host, port or file URL gets separate saves. Use Saved → Export JSON to back up your builds and class plans.

## Usage

- Click the weapon name or Weapons to start from stock. Presets and Builds load an existing configuration. Switching weapons or presets replaces the draft. Save first to retain the previous setup.
- A build has five standard slots plus compatible Apex. The planner supports more parts than the code generator. Unmapped parts disable code generation unless the exact published preset is known.
- Click Plan class for perks, weapons, equipment and killstreaks, then Save build. Only the active weapon attachments are in an MW4 code.
- OP Finder compares mapped combinations against the selected stock weapon. Profile weights apply to signed percentage changes, reversing the sign for lower-is-better metrics. The top recommendation maximizes this score across eligible combinations. Alternatives favor different parts. This does not predict actual damage, TTK, match results or player skill.
- Use the matching weapon in MW4, select Builds → Import Weapon Build Code, then verify the preview. Neither inferred nor third-party codes have been tested in-game here. The app does not interact with your account.

## Data

Five public [COD Loadout files](https://codloadout.gitlab.io/ai/) are stored under data. Their metadata identifies the original sources and retrieval dates. Activision published the launch weapon sheets. CODMunity supplied community measurements, modifier factors and builds. Attachment sources include DMZ Codex, DMZ Radar, wzranked, ggranked and CODMunity. ggranked and DMZ Radar supply the historical rankings. catalog.js adds seasonal records with source links. levels.js supplies Warlord unlocks from CODMunity.

The app uses community bases and multiplies available modifiers. The damage range index starts at 100 for each gun. Blank and missing data stay unknown. Stock specifications may differ from community measurements or current patches. Some community presets have partial slot lists. The app preserves original codes and skips inconsistent slot mappings during inference. OP Finder excludes incomplete effects. Game codes serialize attachment IDs. Tests check local encoding consistency only.

| COD Loadout snapshot | Data date | Original sources |
|---|---|---|
| [Launch data](https://codloadout.gitlab.io/data/mw4.json) | 2026-10-24 | Activision |
| [Attachments](https://codloadout.gitlab.io/data/mw4-community-attachments.json) | 2026-10-28 | DMZ Codex, DMZ Radar, wzranked, ggranked, CODMunity |
| [Stats](https://codloadout.gitlab.io/data/mw4-community-stats.json) | 2026-12-21 | CODMunity |
| [Builds](https://codloadout.gitlab.io/data/mw4-community-builds.json) | 2026-12-21 | CODMunity |
| [Tiers](https://codloadout.gitlab.io/data/mw4-community-tiers.json) | 2026-12-21 | ggranked, DMZ Radar |

The browser draws original interactive class illustrations from model.js. They vary by weapon and selected parts. They are approximations. The optional local install scan supplies patch and package metadata only. Git ignores the generated installation.js file.

## Maintenance

- `node test.cjs` checks the catalog, share-code mapping and optimizer.
- `node bundle.cjs` regenerates database.js from the five JSON files. If replacing them with newer snapshots from COD Loadout, keep the same names, check provenance and run the tests.
- `node inspect-install.cjs` reads the installed cod26 folder and refreshes installation.js. The optional argument is the Call of Duty HQ root. It inventories file types, checks selected shared and interface files for readable terms and reads patch and package labels. It never writes to the game folder or requires the game to run.
- Barlow Condensed is bundled under fonts with its SIL Open Font License.
