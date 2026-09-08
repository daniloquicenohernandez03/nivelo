<script setup lang="ts">
const store = useFinanceStore()
const { formatCurrency } = useCurrency()
const { score, label, recommendations } = useFinancialHealth()
onMounted(() => store.initialize())
const debtRatio = computed(() =>
  store.currentMonthIncome ? (store.monthlyDebtMinimum / store.currentMonthIncome) * 100 : 0,
)
const spendingRatio = computed(() =>
  store.currentMonthIncome ? (store.currentMonthExpenses / store.currentMonthIncome) * 100 : 0,
)
</script>
<template>
  <v-container fluid class="pa-5 pa-md-8 page-shell"
    ><div class="mb-6">
      <h1 class="text-h4 font-weight-bold">Salud financiera</h1>
      <div class="muted">
        Una guía educativa basada en tus propios datos. No reemplaza asesoría financiera profesional.
      </div>
    </div>
    <v-row
      ><v-col cols="12" md="4"
        ><v-card class="finance-card pa-6 text-center h-100"
          ><div class="metric-label">Puntuación actual</div>
          <div class="health-score mt-3">{{ score }}</div>
          <v-chip :color="score >= 70 ? 'success' : score >= 50 ? 'warning' : 'error'" variant="tonal" size="large">{{
            label
          }}</v-chip>
          <div class="muted mt-4">
            La puntuación mejora cuando gastas por debajo de tus ingresos, reduces dependencia de deuda y construyes
            ahorro.
          </div></v-card
        ></v-col
      ><v-col cols="12" md="8"
        ><v-card class="finance-card pa-6 h-100"
          ><div class="text-h6 font-weight-bold mb-4">Tus señales principales</div>
          <v-row
            ><v-col cols="12" sm="6"
              ><div class="insight-box">
                <div class="metric-label">Gasto / ingreso</div>
                <div class="text-h5 font-weight-bold">{{ spendingRatio.toFixed(0) }}%</div>
                <div class="muted text-body-2">Idealmente debe dejar margen para ahorro y eventualidades.</div>
              </div></v-col
            ><v-col cols="12" sm="6"
              ><div class="insight-box">
                <div class="metric-label">Cuotas / ingreso</div>
                <div class="text-h5 font-weight-bold">{{ debtRatio.toFixed(0) }}%</div>
                <div class="muted text-body-2">Mientras menor sea, más capacidad tienes para maniobrar.</div>
              </div></v-col
            ><v-col cols="12" sm="6"
              ><div class="insight-box">
                <div class="metric-label">Patrimonio estimado</div>
                <div class="text-h5 font-weight-bold">{{ formatCurrency(store.netWorth) }}</div>
                <div class="muted text-body-2">Cuentas + metas - deudas registradas.</div>
              </div></v-col
            ><v-col cols="12" sm="6"
              ><div class="insight-box">
                <div class="metric-label">Fondo objetivo</div>
                <div class="text-h5 font-weight-bold">{{ formatCurrency(store.emergencyFundTarget) }}</div>
                <div class="muted text-body-2">Meta orientativa de {{ store.settings.emergencyFundMonths }} meses.</div>
              </div></v-col
            ></v-row
          ></v-card
        ></v-col
      ></v-row
    ><v-card class="finance-card pa-6 mt-5"
      ><div class="text-h6 font-weight-bold mb-4">Qué puedes mejorar ahora</div>
      <v-list lines="two"
        ><v-list-item v-for="(r, i) in recommendations" :key="i" prepend-icon="mdi-lightbulb-outline"
          ><v-list-item-title>{{ r }}</v-list-item-title></v-list-item
        ></v-list
      ></v-card
    ></v-container
  >
</template>
