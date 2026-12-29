# Pokopia Guide

Private fan guide for Pokémon Pokopia. Vue 3, TypeScript, Vite and IndexedDB. Use Node 22.12+ with npm. Run `npm ci`, `npm test`, then `npm run build`. The compiled site is in dist. Serve at the root of an HTTPS origin or on localhost. No login is necessary for local progress. Never put account credentials or backups in this repository.

## Profiles

Each world has its own checklist, inventory, projects, houses and personal pins. Export both worlds separately under More → Backup & sync before moving between origins. The optional Supabase integration requires applying sync.sql once to a new project, enabling email authentication and configuring VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY at build time. Use only the publishable or anon key. When configured, both worlds synchronize after changes, reconnect, focus and periodic checks. Different records merge independently. Sync now prompts for conflicting changes. Guest and signed-in progress stay separate in IndexedDB. The browser retains cached profiles after sign-out.

## Provenance

Catalog, sprite sheets and field positions adapted from [Xzonn / PokemonPokopiaDatabase](https://github.com/Xzonn/PokemonPokopiaDatabase), GPL v3. Transformed identifiers, English filters and joins for items, habitats, recipes, buildings and Pokémon forms. Additional locations, cooking comparisons and Mosslax research from [Serebii](https://www.serebii.net/pokemonpokopia/). Design research includes Pokopia Companion and PokoTraqr. Game names and artwork remain the rights holders’ property. No affiliation with Nintendo, The Pokémon Company or the developers. GPL v3 covers the guide code and applicable database material. Do not assume permission to redistribute game artwork.

## Coverage

This is a development edition. Counts include forms and separate item IDs. No equivalence with a particular installed version or entitlement to DLC is asserted. Eight approximate terrain diagrams use community cartography from [Pokopia.cv](https://pokopia.cv/maps) and [Pokopia Map](https://pokopiamap.com/map/bubbly-basin). They are schematic. The coordinate grid preserves all 194 X/Z records, including two outside Bleak Beach. Some item sources, charge units, recipes with generic slots and story conditions need review. Do not infer availability from an empty field. Local builds can include extra item descriptions and a user-supplied reference map, omitted from deployment.
