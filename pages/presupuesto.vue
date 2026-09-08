<script setup lang="ts">
const store = useFinanceStore()
const { formatCurrency } = useCurrency()
const period = usePeriodFinance()
onMounted(() => store.initialize())
const dialog = ref(false)
const name = ref('Mi método')
const rows = ref([
  { name: 'Necesidades', percentage: 60 },
  { name: 'Deseos', percentage: 15 },
  { name: 'Ahorro / deuda', percentage: 25 },
])
const total = computed(() => rows.value.reduce((s, r) => s + Number(r.percentage || 0), 0))
function saveCustom() {
  if (total.value !== 100) return
  store.createCustomBudget({
    id: `custom-${Date.now()}`,
    name: name.value,
    description: 'Distribución creada por ti para adaptarse a tu situación.',
    custom: true,
    recommendedFor: 'Tu situación personal.',
    categories: rows.value.map((r, i) => ({
      id: `custom-${Date.now()}-${i}`,
      name: r.name,
      percentage: Number(r.percentage),
      description: 'Categoría personalizada.',
    })),
  })
  dialog.value = false
}
</script>
<template>
  <v-container fluid class="pa-5 pa-md-8 page-shell"
    ><div class="d-flex flex-wrap justify-space-between align-end ga-3 mb-6">
      <div>
        <h1 class="text-h4 font-weight-bold">Presupuesto con explicación</h1>
        <div class="muted">
          El método no manda sobre tu vida: sirve para darle un trabajo a cada peso antes de gastarlo.
        </div>
      </div>
      <v-btn variant="outlined" prepend-icon="mdi-plus" @click="dialog = true">Crear método</v-btn>
    </div>
    <PeriodSelector /><v-alert type="info" variant="tonal" class="mb-5"
      >Si tus necesidades o cuotas ya superan los porcentajes sugeridos, no escondas el problema: ajusta temporalmente
      el método, reduce gastos flexibles y prioriza estabilizar deuda y fondo de emergencia.</v-alert
    ><v-row
      ><v-col v-for="m in store.budgetMethods" :key="m.id" cols="12" lg="4"
        ><v-card
          class="finance-card pa-5 h-100"
          :class="store.settings.selectedBudgetMethodId === m.id ? 'selected-card' : ''"
          ><div class="d-flex justify-space-between">
            <div class="text-h6 font-weight-bold">{{ m.name }}</div>
            <v-icon v-if="store.settings.selectedBudgetMethodId === m.id" color="success">mdi-check-circle</v-icon>
          </div>
          <div class="muted mt-2">{{ m.description }}</div>
          <v-alert class="my-4" density="compact" variant="tonal" type="info"
            ><strong>Puede servirte si:</strong> {{ m.recommendedFor }}</v-alert
          >
          <div v-for="c in m.categories" :key="c.id" class="budget-guide mb-3">
            <div class="d-flex justify-space-between">
              <strong>{{ c.name }}</strong
              ><strong>{{ c.percentage }}%</strong>
            </div>
            <div class="muted text-body-2 mt-1">{{ c.description }}</div>
            <div v-if="c.examples?.length" class="text-caption mt-2">Ejemplos: {{ c.examples.join(', ') }}</div>
            <div
              v-if="store.settings.selectedBudgetMethodId === m.id && period.expectedIncome.value"
              class="text-caption mt-2"
            >
              Tu referencia: <strong>{{ formatCurrency((period.expectedIncome.value * c.percentage) / 100) }}</strong>
            </div>
          </div>
          <v-btn
            block
            :variant="store.settings.selectedBudgetMethodId === m.id ? 'tonal' : 'flat'"
            color="primary"
            @click="store.selectBudget(m.id)"
            >{{ store.settings.selectedBudgetMethodId === m.id ? 'Método actual' : 'Usar este método' }}</v-btn
          ></v-card
        ></v-col
      ></v-row
    ><v-dialog v-model="dialog" max-width="620"
      ><v-card class="pa-5"
        ><div class="text-h6 font-weight-bold mb-4">Crear presupuesto propio</div>
        <v-text-field v-model="name" label="Nombre" variant="outlined" />
        <div v-for="(r, i) in rows" :key="i" class="d-flex ga-2">
          <v-text-field v-model="r.name" label="Categoría" variant="outlined" /><v-text-field
            v-model.number="r.percentage"
            type="number"
            label="%"
            variant="outlined"
            style="max-width: 130px"
          /><v-btn icon="mdi-close" variant="text" @click="rows.splice(i, 1)" />
        </div>
        <v-btn variant="text" prepend-icon="mdi-plus" @click="rows.push({ name: 'Nueva categoría', percentage: 0 })"
          >Agregar categoría</v-btn
        ><v-alert class="my-4" :type="total === 100 ? 'success' : 'warning'" variant="tonal"
          >Total: {{ total }}%. Debe sumar exactamente 100%.</v-alert
        ><v-btn block color="primary" :disabled="total !== 100" @click="saveCustom">Guardar y usar</v-btn></v-card
      ></v-dialog
    ></v-container
  >
</template>
