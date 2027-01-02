<script setup lang="ts">
import { computed, ref } from 'vue'
import { categories } from '../../../packages/domain/categories'
import type { SettingsChange } from '../../../packages/validation/offlineSettings'
import type { SettingsSnapshot } from '../settings'
import moon from 'bootstrap-icons/icons/moon-stars.svg'
import coins from 'bootstrap-icons/icons/cash-coin.svg'
import gift from 'bootstrap-icons/icons/gift.svg'
import heart from 'bootstrap-icons/icons/heart.svg'
import box from 'bootstrap-icons/icons/box-seam.svg'
import meal from 'bootstrap-icons/icons/cup-hot.svg'

const props = defineProps<{
  snapshot: NonNullable<SettingsSnapshot['categories']>
  busy: boolean
}>()
const emit = defineEmits<{ save: [change: SettingsChange]; edit: [] }>()
const icons = {
  'Zakat fitrah': moon,
  'Zakat mal': coins,
  Infak: gift,
  Sedekah: heart,
  Wakaf: box,
  Fidyah: meal,
}
const active = ref({ ...props.snapshot.active })
const count = computed(() => categories.filter(({ id }) => active.value[id]).length)
const dirty = computed(() =>
  categories.some(({ id }) => active.value[id] !== props.snapshot.active[id]),
)
</script>

<template>
  <form
    aria-labelledby="categories-title"
    @change="emit('edit')"
    @submit.prevent="emit('save', { kind: 'categories', revision: snapshot.revision, active })"
  >
    <div class="category-heading">
      <h3 id="categories-title" tabindex="-1">Kategori ZISWAF</h3>
      <span class="badge-state" :class="{ inactive: !count }" aria-live="polite">
        {{ count }} dari {{ categories.length }} aktif
      </span>
    </div>
    <p class="intro">Pilih kategori untuk penerimaan dan penyaluran. Riwayat tetap tersimpan.</p>
    <fieldset :disabled="busy" class="category-list">
      <legend class="visually-hidden">Status kategori</legend>
      <label v-for="{ id, name, assets } in categories" :key="id" class="category-row">
        <span class="category-icon"><img :src="icons[name]" width="20" height="20" alt="" /></span>
        <span class="category-details">
          <span :id="'name-' + id">{{ name }}</span>
          <small :id="'assets-' + id">{{
            assets.map(({ label }, i) => (i ? label.toLowerCase() : label)).join(' atau ')
          }}</small>
        </span>
        <span class="state" aria-hidden="true">{{ active[id] ? 'Aktif' : 'Nonaktif' }}</span>
        <input
          v-model="active[id]"
          role="switch"
          type="checkbox"
          :aria-labelledby="'name-' + id"
          :aria-describedby="'assets-' + id"
        />
      </label>
    </fieldset>
    <p v-if="!count && dirty" class="caution" role="alert">
      Jika disimpan, tidak ada kategori yang bisa dipilih untuk transaksi baru.
    </p>
    <div class="form-actions">
      <small v-if="dirty">Perubahan belum disimpan.</small>
      <button type="submit" class="primary" :disabled="busy || !dirty">
        {{ busy ? 'Menyimpan…' : 'Simpan kategori' }}
      </button>
    </div>
  </form>
</template>

<style scoped>
.category-heading,
.category-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
.category-heading {
  justify-content: space-between;
  flex-wrap: wrap;
}
.intro {
  color: var(--muted);
  font-size: 0.93rem;
  margin: 0.45rem 0 1.15rem;
}
.category-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.85rem;
}
.category-list .category-row {
  padding: 1rem;
  border: 1px solid var(--line);
  border-radius: 0.9rem;
  cursor: pointer;
  margin: 0;
}
.category-row:hover {
  border-color: #85b9a4;
}
.category-icon {
  display: grid;
  place-items: center;
  width: 2.55rem;
  height: 2.55rem;
  border-radius: 0.75rem;
  background: var(--soft);
  flex: none;
}
.category-details {
  margin-right: auto;
}
.category-list .category-details small {
  margin: 0;
  font-size: 0.84rem;
  font-weight: 450;
}
.state {
  flex: none;
  white-space: nowrap;
  font-size: 0.8rem;
  color: var(--brand);
}
.category-row:has(input:not(:checked)) .state {
  color: #794315;
}
.category-row:has(input:not(:checked)) .category-icon {
  background: #eff1ef;
  filter: grayscale(1);
}
.category-row input {
  appearance: none;
  flex: none;
  width: 2.6rem;
  height: 1.55rem;
  padding: 0.2rem;
  background: #70837d;
  border-radius: 2rem;
  cursor: pointer;
}
.category-row input::before {
  content: '';
  display: block;
  background: white;
  border-radius: 50%;
  width: 1.15rem;
  height: 1.15rem;
}
.category-row input:checked {
  background: var(--brand);
}
.category-row input:checked::before {
  margin-left: auto;
}
.caution {
  margin-top: 1rem;
}
@media (max-width: 805px) {
  .category-list {
    grid-template-columns: 1fr;
    gap: 0;
  }
  .category-list .category-row {
    padding: 0.6rem 0;
    gap: 0.6rem;
    border: none;
    border-top: 1px solid var(--line);
    border-radius: 0;
  }
}
@media (max-width: 680px) {
  .intro {
    margin: 0.32rem 0 0.8rem;
  }
  .form-actions {
    margin-top: 0.85rem;
    gap: 0.45rem;
  }
  .form-actions small {
    margin: 0;
  }
}
@media (max-width: 380px) {
  .category-heading {
    gap: 0.5rem;
  }
  .category-icon {
    width: 2rem;
    height: 2rem;
  }
  .category-list .category-details small {
    font-size: 0.78rem;
  }
}
@media (forced-colors: active) {
  .category-row input {
    appearance: auto;
  }
  .category-row input::before {
    display: none;
  }
}
</style>
