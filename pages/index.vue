<script setup lang="ts">
const store = useFinanceStore()
const { formatCurrency } = useCurrency()
const { score, label, recommendations } = useFinancialHealth()
const period = usePeriodFinance()
onMounted(() => store.initialize())

const method = computed(() => store.selectedBudgetMethod)
const budget = computed(
  () =>
    method.value?.categories.map((category) => {
      const limit = (period.expectedIncome.value * category.percentage) / 100
      const spent = period.categorySpent(category.id)
      return { ...category, limit, spent, available: limit - spent, used: limit ? (spent / limit) * 100 : 0 }
    }) ?? [],
)
const pendingPlanned = computed(() =>
  period.expectedRecurring.value.filter((x) => !x.confirmed && x.item.type === 'expense'),
)
const expectedIncomePending = computed(() =>
  period.expectedRecurring.value
    .filter((x) => !x.confirmed && x.item.type === 'income')
    .reduce((sum, x) => sum + x.item.amount, 0),
)
const realAvailable = computed(
  () => store.totalCash - pendingPlanned.value.reduce((sum, x) => sum + x.item.amount, 0) - period.debtDue.value,
)
</script>

<template>
  <v-container fluid class="pa-4 pa-md-8 page-shell">
    <div class="d-flex flex-wrap justify-space-between align-end ga-3 mb-5">
      <div>
        <div class="eyebrow">TU PLAN FINANCIERO</div>
        <h1 class="text-h4 font-weight-bold">Empieza el período sabiendo qué hacer</h1>
        <div class="muted">Planea con lo que esperas recibir y confirma después lo que realmente ocurrió.</div>
      </div>
      <v-btn color="primary" prepend-icon="mdi-plus" to="/movimientos">Registrar gasto o ingreso</v-btn>
    </div>

    <PeriodSelector />

    <v-alert v-if="period.expectedIncome.value === 0" type="info" variant="tonal" class="mb-5">
      Para que Nivelo calcule tu presupuesto desde el inicio, agrega tu salario o ingreso en
      <strong>Recurrentes</strong> indicando si es mensual o quincenal.
      <template #append><v-btn variant="text" to="/recurrentes">Configurar</v-btn></template>
    </v-alert>

    <v-row>
      <v-col cols="12" sm="6" lg="3"
        ><v-card class="finance-card pa-5"
          ><div class="metric-label">Ingreso esperado</div>
          <div class="metric-value">{{ formatCurrency(period.expectedIncome.value) }}</div>
          <div class="muted text-caption">Recibido: {{ formatCurrency(period.actualIncome.value) }}</div></v-card
        ></v-col
      >
      <v-col cols="12" sm="6" lg="3"
        ><v-card class="finance-card pa-5"
          ><div class="metric-label">Compromisos previstos</div>
          <div class="metric-value">{{ formatCurrency(period.plannedCommitments.value) }}</div>
          <div class="muted text-caption">Recurrentes + cuotas del período</div></v-card
        ></v-col
      >
      <v-col cols="12" sm="6" lg="3"
        ><v-card class="finance-card pa-5"
          ><div class="metric-label">Libre planificado</div>
          <div class="metric-value text-success">{{ formatCurrency(period.plannedFree.value) }}</div>
          <div class="muted text-caption">Antes de gastos variables</div></v-card
        ></v-col
      >
      <v-col cols="12" sm="6" lg="3"
        ><v-card class="finance-card pa-5"
          ><div class="metric-label">Disponible real</div>
          <div class="metric-value" :class="realAvailable >= 0 ? 'text-success' : 'text-error'">
            {{ formatCurrency(realAvailable) }}
          </div>
          <div class="muted text-caption">Saldo menos compromisos pendientes</div></v-card
        ></v-col
      >
    </v-row>

    <v-row class="mt-2">
      <v-col cols="12" lg="8">
        <v-card class="finance-card pa-5 h-100">
          <div class="d-flex flex-wrap justify-space-between align-center ga-2 mb-5">
            <div>
              <div class="text-h6 font-weight-bold">Presupuesto {{ method?.name }}</div>
              <div class="muted text-body-2">
                Calculado con el ingreso esperado del período, aunque todavía no te hayan pagado.
              </div>
            </div>
            <v-btn variant="text" to="/presupuesto">Entender mi presupuesto</v-btn>
          </div>
          <div v-for="category in budget" :key="category.id" class="mb-5">
            <div class="d-flex justify-space-between ga-4 mb-2">
              <div>
                <strong>{{ category.name }}</strong
                ><span class="muted"> · {{ category.percentage }}%</span>
              </div>
              <div class="text-right">
                <strong>{{ formatCurrency(category.limit) }}</strong>
                <div class="text-caption muted">Gastado {{ formatCurrency(category.spent) }}</div>
              </div>
            </div>
            <v-progress-linear
              :model-value="Math.min(category.used, 100)"
              rounded
              height="10"
              :color="category.used > 100 ? 'error' : category.used > 80 ? 'warning' : 'primary'"
            />
          </div>
        </v-card>
      </v-col>
      <v-col cols="12" lg="4">
        <v-card class="finance-card pa-5 mb-4">
          <div class="text-h6 font-weight-bold">Ritmo seguro</div>
          <div class="metric-value mt-3">{{ formatCurrency(period.dailySafeSpend.value) }}</div>
          <div class="muted">
            aprox. por día durante los {{ period.remainingDays.value }} días restantes, según lo registrado.
          </div>
        </v-card>
        <v-card class="finance-card pa-5 mb-4">
          <div class="text-h6 font-weight-bold">Por confirmar</div>
          <div class="mt-3">
            Ingresos pendientes: <strong>{{ formatCurrency(expectedIncomePending) }}</strong>
          </div>
          <div>
            Gastos previstos pendientes:
            <strong>{{ formatCurrency(pendingPlanned.reduce((s, x) => s + x.item.amount, 0)) }}</strong>
          </div>
          <v-btn class="mt-4" block variant="tonal" color="primary" to="/recurrentes">Revisar pagos</v-btn>
        </v-card>
        <v-card class="finance-card pa-5"
          ><div class="text-h6 font-weight-bold">Salud financiera · {{ score }}/100</div>
          <v-chip class="my-3" :color="score >= 70 ? 'success' : score >= 50 ? 'warning' : 'error'" variant="tonal">{{
            label
          }}</v-chip>
          <div class="muted">{{ recommendations[0] }}</div></v-card
        >
      </v-col>
    </v-row>
  </v-container>
</template>
