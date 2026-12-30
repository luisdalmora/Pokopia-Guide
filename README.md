# Pokopia Guide

Private fan guide for Pokémon Pokopia. Vue 3, TypeScript, Vite and IndexedDB. Use Node 22.12+ with npm. Run `npm ci`, `npm test`, then `npm run build`. The compiled site is in dist. Serve at the root of an HTTPS origin or on localhost. No login is necessary for local progress. Never put account credentials or backups in this repository.

## Profiles

The main profile stores checklists, inventory, projects, houses and personal pins. Export your profile under the offline status button in the footer before moving between origins. The home page applies the approved public snapshot (1,861 checklist keys) once per local profile. Later edits stay in IndexedDB.
## Provenance

Catalog, sprite sheets and field positions adapted from [Xzonn / PokemonPokopiaDatabase](https://github.com/Xzonn/PokemonPokopiaDatabase), GPL v3. Transformed identifiers, English filters and joins for items, habitats, recipes, buildings and Pokémon forms. Additional locations, cooking comparisons and cooking effects from [Serebii](https://www.serebii.net/pokemonpokopia/). Design research includes Pokopia Companion and PokoTraqr. Game names and artwork remain the rights holders’ property. No affiliation with Nintendo, The Pokémon Company or the developers. GPL v3 covers the guide code and applicable database material. Do not assume permission to redistribute game artwork.

## Coverage

This is a development edition. Counts include forms and separate item IDs. No equivalence with a particular installed version or entitlement to DLC is asserted. Eight approximate terrain diagrams use community cartography from [Pokopia.cv](https://pokopia.cv/maps) and [Pokopia Map](https://pokopiamap.com/map/bubbly-basin). They are schematic. The coordinate grid preserves all 194 X/Z records, including two outside Bleak Beach. Some item sources, charge units, recipes with generic slots  need review. Do not infer availability from an empty field. Local builds can include extra item descriptions and a user-supplied reference map, omitted from deployment.

## Release 1.0.0

The album follows the community collection order where known. Unknown entries open the same detail panel as collected entries. Item printing and selected resource actions use item-acquisition.json from the credited database. Only target-matched drops with an identified source and no extra conditions are included.

The six zone diagrams derive from 128 × 128 game tables in LD_C0_R.BIN. The region assignments and scale are inferred. The first little-endian zone code in each 25-byte cell determines its color. Cropping bounds and record IDs are in src/data/zones.json. Positions use ((X+0.5)/16 − x)/w and ((Z+0.5)/16 − y)/h with Y shown separately. The 194 catalog entries land inside populated cells. This is a consistency check. Exact visual alignment with the game remains unverified. The other layers preserve older custom pins and backgrounds.


Run npm ci, npm test and npm run build with Node 22.12+ or 24. The test script runs vue-tsc for TypeScript modules and typed Vue components plus tests for catalog joins, profile validation, calculations,  service worker failure recovery. The existing JavaScript views use runtime verification. The GitHub workflow repeats installation, checks and the production build on pushes and pull requests.

The app reads an index for search and progress. Section details and art tiles load on demand. Select the offline status button in the footer → Download data & images for full offline access. Missing files can be retried. After a new release, accept Update now and download the current pack again if needed. Offline data and custom map backgrounds are browser-specific.

The production URL remains accessible by link. Its noindex directive is a search engine preference. Keep private content out of the production directory. Use prepare.py from the private distribution before publishing. The local edition may contain user progress and game descriptions. Never publish the personal ZIP or local dist.

The source is under src with reusable components, dedicated views, a data loader, material engine, sync and styles. The catalog generator consumes src/data/db.json and the illustration sheets in src/illustrations. Assets in public/content are generated. Do not hand edit them.

## Release 1.1.0

Navigation uses one row of section tabs, scrollable on narrow displays. The calculator remains on the top bar. Backup and source links remain in the footer. Existing local profiles are preserved.

Habitat discovery and construction have independent flags. A complete Habitat Dex entry requires discovery and registration of all linked Pokémon in the Pokédex. The Friend flag is tracked separately. The album shows the missing count and the detail view allows direct registration. The optional offline pack now contains larger lossless WebP tiles. Habitat art is resampled from 128 to 256 pixels and sharpened at build time.

## Release 1.2.0

Lossless WebP sheets use 20 columns and three rows. Each habitat has a 295 × 191 illustration centered in a square tile. Pokémon use a 156-pixel tile and items use 200 pixels. The original texture containers include extra padding. Artwork was compared by shape, color and position with the previous sheets. Uncertain matches retain the previous art and are listed in src/illustrations/coverage.json. Counts refer to distinct artwork, not checklist entries. Game containers, ROMs and personal data are excluded. The generator slices the small home set separately to keep larger sheets optional.

## Release 1.3.0

Maps opens on Surface. Select an icon or use Finds to center the item. A number groups nearby markers. Select Relief for all 194 catalog locations across six regions, including two Bleak Beach entries without surface projections. Blue to cream encodes relative height per region. The shaded contours interpolate signed cell values from LD_C0_R records listed in zones.json. They are estimates, not extracted HD screenshots. All-floor markers use the center of each catalog block at an assumed 16 blocks per grid cell. Y appears separately. Coordinates have not been verified in play.
