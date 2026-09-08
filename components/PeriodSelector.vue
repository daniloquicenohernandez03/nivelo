<script setup lang="ts">
const store = useFinanceStore()
const { range } = usePeriodFinance()

function shiftPeriod(direction: number) {
  const current = new Date(`${store.settings.selectedPeriodDate}T12:00:00`)
  if (store.settings.periodView === 'monthly') current.setMonth(current.getMonth() + direction)
  else current.setDate(current.getDate() + direction * 15)
  store.setSelectedPeriodDate(current.toISOString().slice(0, 10))
}
</script>

<template>
  <v-card class="finance-card pa-3 mb-5">
    <div class="d-flex flex-wrap align-center ga-2 justify-space-between">
      <div class="d-flex align-center ga-1">
        <v-btn icon="mdi-chevron-left" size="small" variant="text" @click="shiftPeriod(-1)" />
        <div class="px-2 text-subtitle-2 font-weight-bold text-capitalize">{{ range.label }}</div>
        <v-btn icon="mdi-chevron-right" size="small" variant="text" @click="shiftPeriod(1)" />
      </div>
      <div class="d-flex align-center ga-2 flex-wrap">
        <v-btn-toggle
          :model-value="store.settings.periodView"
          mandatory
          density="comfortable"
          color="primary"
          @update:model-value="store.setPeriodView($event)"
        >
          <v-btn value="biweekly">Quincena</v-btn>
          <v-btn value="monthly">Mes</v-btn>
        </v-btn-toggle>
        <v-text-field
          :model-value="store.settings.selectedPeriodDate"
          type="date"
          hide-details
          density="compact"
          variant="outlined"
          style="width: 165px"
          @update:model-value="store.setSelectedPeriodDate($event)"
        />
      </div>
    </div>
  </v-card>
</template>
