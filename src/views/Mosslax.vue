<script setup>
import Sprite from "../components/Sprite.vue";
import { inject } from "vue";
const { db, section, more, daily, open, d } = inject("guide");
const boosts = [
  [
    "Neutral",
    "#92a2b4",
    [
      "Leppa Berry|Lum Berry|Bruised berry|Curry and rice|Fresh Water",
      "Simple salad|Simple soup|Simple bread|Simple hamburger steak",
      "Vibrant hamburger steak",
    ],
    ["Slightly more friendship", "More friendship", "Much more friendship"],
  ],
  [
    "Sour",
    "#ebbe38",
    [
      "Aspear Berry|Tomato|Soda Pop",
      "Shredded salad|Leppa bread|Tomato hamburger steak",
      "Flavorful soup",
    ],
    [
      "+1 daily shop discount",
      "+2 daily shop discounts",
      "+3 daily shop discounts",
    ],
  ],
  [
    "Dry",
    "#a49af2",
    [
      "Chesto Berry|Wheat|Cave mushrooms|Roserade Tea",
      "Mushroom soup|Mushroom hamburger steak",
      "Crushed-berry salad",
    ],
    [
      "Slightly more Lugia & Ho-Oh spawns",
      "More Lugia & Ho-Oh spawns",
      "Many more Lugia & Ho-Oh spawns",
    ],
  ],
  [
    "Sweet",
    "#f38eb6",
    [
      "Pecha Berry|Bean|Common Candy|Rare Candy|Moomoo Milk coffee",
      "Leppa salad|Potato hamburger steak",
      "Fluffy bread",
    ],
    ["+3 treasures per area", "+6 treasures per area", "+9 treasures per area"],
  ],
  [
    "Bitter",
    "#a1d660",
    [
      "Rawst Berry|Potato|Seaweed",
      "Seaweed salad|Seaweed soup|Recycled bread",
      "Bitter hamburger steak",
    ],
    [
      "+1 ripple per area · Slightly more Stardust",
      "+2 ripples per area · More Stardust",
      "+3 ripples per area · Much more Stardust",
    ],
  ],
  [
    "Spicy",
    "#ffae51",
    [
      "Fresh carrot|Chili Sauce",
      "Electrifying soup|Carrot bread",
      "Crouton salad|Healthy soup|Bread bowl",
    ],
    [
      "Slightly more habitat spawns",
      "More habitat spawns",
      "Many more habitat spawns",
    ],
  ],
];
const food = (name) =>
  section("Cooking").find((x) => x.name === name) ||
  section("Items").find((x) => x.cat === "Food" && x.name === name);
</script>
<template>
  <div class="flavors">
    <section
      v-for="[title, color, rows, effects] in boosts"
      :style="{ '--flavor': color }"
      class="flavor panel"
    >
      <h2>{{ title }}</h2>
      <div v-for="(row, i) in rows" class="tier">
        <div class="foods">
          <button v-for="f in row.split('|').map(food)" @click="open(f.id)">
            <Sprite :d="f" :size="46" />{{ f.name }}
            <span v-if="f.tool" class="mini"
              ><Sprite :d="db[f.tool]" :size="17" /><template
                v-for="[k] in f.variants[0].need"
                ><Sprite
                  v-if="db[k].icon != null"
                  :d="db[k]"
                  :size="17"
                /><small v-else>?</small></template
              ></span
            >
          </button>
        </div>
        <strong>{{ effects[i] }}</strong>
      </div>
    </section>
  </div>
</template>
