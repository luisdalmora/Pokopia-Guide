# Pokopia Guide

Private fan guide for Pokémon Pokopia. Vue 3, TypeScript, Vite and IndexedDB. Use Node 22.12+ with npm. Run `npm ci`, `npm test`, then `npm run build`. The compiled site is in dist. Serve at the root of an HTTPS origin or on localhost. No login is necessary for local progress. Never put account credentials or backups in this repository.

## Profiles

The main profile stores checklists, inventory, projects, houses and personal pins. Export your profile under More → Backup & sync before moving between origins. The home page applies the approved public snapshot (1,861 checklist keys) once per local profile. Later edits stay in IndexedDB. Only opening the separate private link enables sync. Anyone with this link can read and edit the profile. Keep the link private. The public URL alone does not grant access. Disconnecting removes the link from browser storage but retains local backups. Apply personal.sql to install the revision-checked RPC. Provision a new world with a random 32-byte hex link, storing only its SHA-256 digest and a valid initial profile in guide_private.worlds. Never commit personal links or live profile backups.


## Provenance

Catalog, sprite sheets and field positions adapted from [Xzonn / PokemonPokopiaDatabase](https://github.com/Xzonn/PokemonPokopiaDatabase), GPL v3. Transformed identifiers, English filters and joins for items, habitats, recipes, buildings and Pokémon forms. Additional locations, cooking comparisons and cooking effects from [Serebii](https://www.serebii.net/pokemonpokopia/). Design research includes Pokopia Companion and PokoTraqr. Game names and artwork remain the rights holders’ property. No affiliation with Nintendo, The Pokémon Company or the developers. GPL v3 covers the guide code and applicable database material. Do not assume permission to redistribute game artwork.

## Coverage

This is a development edition. Counts include forms and separate item IDs. No equivalence with a particular installed version or entitlement to DLC is asserted. Eight approximate terrain diagrams use community cartography from [Pokopia.cv](https://pokopia.cv/maps) and [Pokopia Map](https://pokopiamap.com/map/bubbly-basin). They are schematic. The coordinate grid preserves all 194 X/Z records, including two outside Bleak Beach. Some item sources, charge units, recipes with generic slots  need review. Do not infer availability from an empty field. Local builds can include extra item descriptions and a user-supplied reference map, omitted from deployment.

## Release 0.4.0

Run npm ci, npm test and npm run build with Node 22.12+ or 24. The test script runs vue-tsc for TypeScript modules and typed Vue components plus tests for catalog joins, profile validation, calculations, merge behavior and service worker failure recovery. The existing JavaScript views use runtime verification. The GitHub workflow repeats installation, checks and the production build on pushes and pull requests.

The app reads an index for search and progress. Section details and art tiles load on demand. Select More → Backup & sync → Download data & images for full offline access. Missing files can be retried. After a new release, accept Update now and download the current pack again if needed. Offline data and custom map backgrounds are browser-specific.

The production URL remains accessible by link. Its noindex directive is a search engine preference. Keep private content out of the production directory. Use prepare.py from the private distribution before publishing. The local edition may contain user progress and game descriptions. Never publish the personal ZIP or local dist.

The source is under src with reusable components, dedicated views, a data loader, material engine, sync and styles. The catalog generator consumes src/data/db.json and the three sprite sheets. Assets in public/content are generated. Do not hand edit them.
