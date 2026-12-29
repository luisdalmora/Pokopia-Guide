<script setup>
import { Map } from "lucide-vue-next";

import { inject } from "vue";
const { section, catalog, match } = inject("guide");
</script>
<template>
  <section class="panel">
    <h2>About this edition</h2>
    <p>
      Independent fan guide. Collection totals count catalog entries, including
      forms and variants. They do not confirm availability in your edition.
      Blank fields are unverified.
    </p>
    <p>
      Local editions match English item text by name from tables 4906 and 4915.
      Catalog, acquisition methods, collection order, coordinates and fallback illustrations adapted from
      <a href="https://github.com/Xzonn/PokemonPokopiaDatabase"
        >Xzonn / PokemonPokopiaDatabase</a
      >
      (GPL v3). Additional locations and guide facts from
      <a href="https://www.serebii.net/pokemonpokopia/">Serebii</a>. Design
      references include Pokopia Companion and PokoTraqr. Mosslax tiers follow
      the supplied chart by Zert. Terrain diagrams are estimates based on
      Pokopia.cv and Pokopia Map. Game zones are projections of six region
      grids from LD_C0_R.BIN. One cell is estimated at 16 blocks. Colors
      distinguish zone IDs. They do not represent elevation or exact terrain.
      The catalog covers 194 finds, not every item spawn.
    </p>
    <p>
      Matched game textures supply the art for all 277 habitats, 394 Pokémon forms and 1,791 distinct item icons. Other entries retain the previous illustrations.
      Pokémon and game artwork belong to their respective owners. This is a
      development edition.
    </p>
  </section>
</template>
