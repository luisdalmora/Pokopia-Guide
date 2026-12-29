<script setup>
import { Map, Calculator, ArrowLeft, Check, X } from "lucide-vue-next";
import Sprite from "../components/Sprite.vue";
import { inject } from "vue";
const {
  db,
  areas,
  labels,
  section,
  catalog,
  s,
  selected,
  focus,
  stack,
  go,
  open,
  close,
  reg,left,done,
  fav,
  d,
  batch,
  shortage,
  varOf,
  add,
  quantity,
  links,
  points,
  homes,
  friends,
} = inject("guide");
</script>
<template>
  <div
    class="shade"
    v-if="d"
    @click.self="
      selected = null;
      stack = [];
    "
  >
    <section class="detail panel" role="dialog" aria-modal="true">
      <div class="line">
        <button @click="close"><ArrowLeft /> Back</button
        ><small>{{ d.section }} · {{ d.cat }}</small
        ><button
          @click="
            selected = null;
            stack = [];
          "
          aria-label="Close"
        >
          <X />
        </button>
      </div>
      <div class="line">
        <Sprite :d="d" :size="110" />
        <div>
          <h2>{{ d.name }} {{ d.form }}</h2>
          <div class="tags">
            <span
              v-for="v in [
                ...(d.types || []),
                d.env,
                d.flavor,
                ...(d.skills || []),
              ].filter(Boolean)"
              >{{ v }}</span
            >
          </div>
        </div>
      </div>
      <div class="bar">
        <label v-if="d.section === 'Pokédex'"
          ><input type="checkbox" v-model="s.flags[reg(d)]" />Registered</label
        ><label v-for="k in labels[d.section]"
          ><input type="checkbox" v-model="s.flags[d.id + k]" />{{ k }}</label
        ><label
          ><input type="checkbox" v-model="s.flags['fav' + d.id]" />
          Favorite</label
        >
      </div>
      <div class="habNotice" v-if="d.friends" :class="{waiting:left(d)}">
        <b>{{d.friends.length-left(d)}} / {{d.friends.length}} Pokémon registered</b>
        <div v-if="left(d)">Missing · {{d.friends.filter(id=>!done(db[id])).map(id=>db[id].name).join(", ")}}</div>
        <div v-else>{{done(d)?"Habitat complete":"All Pokémon registered · habitat undiscovered"}}</div>
      </div>
      <p v-if="d.desc || db[d.item]?.desc">{{ d.desc || db[d.item]?.desc }}</p>
      <h3 v-if="d.section==='Items' || points.length">How to get it</h3>
      <p v-if="d.source || db[d.recipe]?.source">{{ d.source || db[d.recipe]?.source }}</p>
      <div v-if="d.section === 'Items'" class="bar">
        In stock
        <input
          type="number"
          min="0"
          :value="s.stock[d.id] || 0"
          @change="s.stock[d.id] = quantity($event.target.value)"
        /><button v-if="d.recipe" @click="open(d.recipe)">View recipe</button></div><div class="bar" v-if="points.length"><button
          v-for="t in points"
          @click="
            go('Maps');
            s.area = t.area;
            focus = t.id;
          "
        >
          <Map/>{{ t.area }} · {{t.cat}} · {{t.x}}, {{t.y}}, {{t.z}}
        </button>
      </div>
      <p v-if="d.section === 'Items' && !points.length && !d.source && !d.recipe && !d.areas?.length && !d.printable && !d.gather">
        No confirmed acquisition method in the catalog.
      </p>
      <p v-if="d.printable" class="how"><b>3D printer · Pokémon Center</b>Use a photo taken in object mode.</p>
      <details v-for="(items,action) in d.gather" class="how">
        <summary>{{action}} · {{items.length}} possible sources</summary>
        <button v-for="id in items" @click="open(id)"><Sprite :d="db[id]" :size="30"/>{{db[id].name}}</button>
      </details>
      <div v-if="d.homes">
        <p>{{ d.times.join(" · ") }}<br />{{ d.weather.join(" · ") }}</p>
        <p>Preferences · {{ d.likes.join(", ") }}</p>
        <p v-if="d.avoid">Dislikes · {{ d.avoid }}</p>
        <p v-if="d.moves.length">Teaches · {{ d.moves.join(", ") }}</p>
        <h3>Habitats by missing materials</h3>
        <button v-for="h in homes" @click="open(h.id)">
          <Sprite :d="h" />{{ h.name }} ·
          {{
            isFinite(shortage(h))
              ? shortage(h) + " missing"
              : "Check conditions"
          }}
        </button>
        <p v-if="!homes.length">No confirmed habitat in this catalog.</p>
        <button
          v-for="a in section('Cooking').filter((x) => x.flavor === d.flavor)"
          @click="open(a.id)"
        >
          <Sprite :d="a" :size="32" />{{ a.name }}
        </button>
      </div>
      <p v-if="d.table">Game text · {{ d.table }} / {{ d.slot }}</p>
      <button v-for="k in d.links" @click="open(k)">
        <Sprite :d="db[k]" />{{ db[k].name }}
      </button>
      <button
        v-if="d.section === 'Items' && !points.length"
        v-for="a in d.areas"
        @click="
          go('Maps');
          s.area = a;
        "
      >
        Explore {{ a }}
      </button>
      <p v-if="d.areas?.length">{{ d.areas.join(" · ") }}</p>
      <template v-if="d.tool"
        ><button @click="open(d.tool)">
          <Sprite :d="db[d.tool]" />{{ db[d.tool].name }}
        </button>
        <p>{{ d.boost }} · {{ d.move }} {{ d.skill ? "· " + d.skill : "" }}</p>
        <p>
          {{
            d.duration
              ? "Surf duration · " + d.duration + " min"
              : "Boost charges · " + d.uses
          }}
        </p>
        <p>
          PP recovery ·
          {{ d.ppRef ? d.ppRef + " (Serebii, unverified)" : "Unconfirmed" }}.
          Community raw PP field · {{ d.rawPP }}. Units unresolved.
        </p></template
      >
      <p v-if="d.helpers">
        {{ d.helpers }} helpers · {{ d.minutes }} min
        {{ d.capacity ? "· " + d.capacity + " residents" : "" }} {{ d.size }}
      </p>
      <button v-for="k in d.kits" @click="open(k)">{{ db[k].name }}</button>
      <template v-if="varOf(d)"
        ><div class="line">
          <h3>Materials · yield {{ varOf(d).batch }}</h3>
          <small>Owned / Needed</small>
        </div>
        <select v-if="d.variants.length > 1" v-model="s.variant[d.id]">
          <option :value="undefined" disabled>Choose alternative</option>
          <option v-for="(v, j) in d.variants" :value="j">
            {{ v.need.map(([k, n]) => db[k].name + " × " + n).join(" + ") }}
          </option>
        </select>
        <template v-for="[k, n] in varOf(d).need"
          ><div class="line">
            <button @click="open(s.choice[d.id + '|' + k] || k)">
              <Sprite :d="db[s.choice[d.id + '|' + k] || k]" :size="40" />{{
                db[s.choice[d.id + "|" + k] || k].name
              }}</button
            ><b>{{ s.stock[s.choice[d.id + "|" + k] || k] || 0 }} / {{ n }} <small v-if="n>(s.stock[s.choice[d.id+'|'+k]||k]||0)"> · {{n-(s.stock[s.choice[d.id+'|'+k]||k]||0)}} short</small></b>
          </div>
          <select
            v-if="db[k].choices || k === 'i0'"
            v-model="s.choice[d.id + '|' + k]"
          >
            <option :value="undefined">Select {{ db[k].name }}</option>
            <option
              v-for="v in db[k].choices ||
              section('Items')
                .filter((x) => x.cat === 'Food')
                .map((x) => x.id)"
              :value="v"
            >
              {{ db[v].name }}
            </option>
          </select></template
        >
        <div class="bar">
          <button class="primary" @click="add(d.id)">+ Add to calculator</button
          ><button @click="go('Calculator')">View plan</button>
        </div></template
      >
      <template v-if="d.friends"
        ><h3>Attracted Pokémon</h3>
        <div class="line friendLine" v-for="k in d.friends">
          <button @click="open(k)">
            <Sprite :d="db[k]" />{{ db[k].name }} {{ db[k].form }}</button
          ><label
            ><input type="checkbox" v-model="s.flags[reg(db[k])]" /> Registered</label>
          <label><input type="checkbox" v-model="s.flags[k + 'Friend']" />
            Friend</label
          >
        </div></template
      >
      <template v-if="links.length"
        ><h3>Used in</h3>
        <button v-for="x in links" @click="open(x.id)">
          <Sprite :d="x" :size="32" />{{ x.name }}
        </button></template
      >
    </section>
  </div>
</template>
