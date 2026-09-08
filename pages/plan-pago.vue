<script setup lang="ts">
const store = useFinanceStore()
const { formatCurrency } = useCurrency()
const period = usePeriodFinance()
onMounted(() => store.initialize())

const pendingExpenses = computed(() =>
  period.expectedRecurring.value.filter((x) => x.item.type === 'expense' && !x.confirmed),
)
const pendingIncome = computed(() =>
  period.expectedRecurring.value.filter((x) => x.item.type === 'income' && !x.confirmed),
)
const goalReserve = computed(() => {
  const monthly = store.goals.filter((goal) => !goal.completed).reduce((sum, goal) => sum + goal.monthlyContribution, 0)
  return store.settings.periodView === 'biweekly' ? monthly / 2 : monthly
})
const totalPendingExpense = computed(() => pendingExpenses.value.reduce((sum, x) => sum + x.item.amount, 0))
const projectedFreeAfterGoals = computed(
  () => period.expectedIncome.value - period.plannedCommitments.value - goalReserve.value,
)
function payMinimum(debt: any) {
  store.payDebt(debt.id, Math.min(debt.minimumPayment, debt.balance), debt.accountId)
}
</script>

<template>
  <v-container fluid class="pa-4 pa-md-8 page-shell">
    <div class="mb-5">
      <div class="eyebrow">PLAN DEL PERÍODO</div>
      <h1 class="text-h4 font-weight-bold">Sabe qué hacer antes de que llegue el sueldo</h1>
      <div class="muted">
        Nivelo separa planificación de realidad: primero ves lo que debería pasar y luego confirmas lo que realmente
        entró o salió.
      </div>
    </div>
    <PeriodSelector />

    <v-row>
      <v-col cols="12" sm="6" lg="3"
        ><v-card class="finance-card pa-5"
          ><div class="metric-label">Ingreso esperado</div>
          <div class="metric-value">{{ formatCurrency(period.expectedIncome.value) }}</div>
          <div class="muted text-caption">
            Pendiente: {{ formatCurrency(pendingIncome.reduce((s, x) => s + x.item.amount, 0)) }}
          </div></v-card
        ></v-col
      >
      <v-col cols="12" sm="6" lg="3"
        ><v-card class="finance-card pa-5"
          ><div class="metric-label">Pagos previstos</div>
          <div class="metric-value amount-negative">{{ formatCurrency(period.plannedCommitments.value) }}</div>
          <div class="muted text-caption">Recurrentes + deuda</div></v-card
        ></v-col
      >
      <v-col cols="12" sm="6" lg="3"
        ><v-card class="finance-card pa-5"
          ><div class="metric-label">Reserva para metas</div>
          <div class="metric-value">{{ formatCurrency(goalReserve) }}</div></v-card
        ></v-col
      >
      <v-col cols="12" sm="6" lg="3"
        ><v-card class="finance-card pa-5"
          ><div class="metric-label">Libre planificado</div>
          <div class="metric-value" :class="projectedFreeAfterGoals >= 0 ? 'amount-positive' : 'amount-negative'">
            {{ formatCurrency(projectedFreeAfterGoals) }}
          </div></v-card
        ></v-col
      >
    </v-row>

    <v-alert class="my-5" :type="projectedFreeAfterGoals >= 0 ? 'success' : 'warning'" variant="tonal">
      <strong>{{
        projectedFreeAfterGoals >= 0
          ? 'El período tiene margen según tu planificación.'
          : 'Tu planificación está comprometida antes de empezar.'
      }}</strong>
      {{
        projectedFreeAfterGoals >= 0
          ? `Como referencia, intenta no superar ${formatCurrency(period.dailySafeSpend.value)} diarios si quieres conservar el plan.`
          : 'Revisa gastos flexibles, metas no urgentes y luego deudas para evitar empezar el período en negativo.'
      }}
    </v-alert>

    <v-row>
      <v-col cols="12" lg="7">
        <v-card class="finance-card pa-5 mb-4">
          <div class="text-h6 font-weight-bold mb-4">Ingresos esperados</div>
          <div
            v-for="x in period.expectedRecurring.value.filter((x) => x.item.type === 'income')"
            :key="x.item.id + x.date"
            class="d-flex justify-space-between align-center py-3 border-b"
          >
            <div>
              <strong>{{ x.item.name }}</strong>
              <div class="muted text-body-2">{{ x.date }} · {{ x.confirmed ? 'Recibido' : 'Esperado' }}</div>
            </div>
            <div class="d-flex align-center ga-3">
              <strong>{{ formatCurrency(x.item.amount) }}</strong
              ><v-btn
                size="small"
                :disabled="x.confirmed"
                color="success"
                variant="tonal"
                @click="store.confirmRecurring(x.item.id, x.date)"
                >{{ x.confirmed ? 'Recibido' : 'Confirmar ingreso' }}</v-btn
              >
            </div>
          </div>
          <div
            v-if="!period.expectedRecurring.value.some((x) => x.item.type === 'income')"
            class="muted py-6 text-center"
          >
            No has configurado ingresos esperados para este período.
          </div>
        </v-card>

        <v-card class="finance-card pa-5">
          <div class="text-h6 font-weight-bold mb-4">Obligaciones del período</div>
          <div
            v-for="x in pendingExpenses"
            :key="x.item.id + x.date"
            class="d-flex justify-space-between align-center py-3 border-b"
          >
            <div>
              <strong>{{ x.item.name }}</strong>
              <div class="muted text-body-2">Previsto {{ x.date }}</div>
            </div>
            <div class="d-flex align-center ga-3">
              <strong>{{ formatCurrency(x.item.amount) }}</strong
              ><v-btn size="small" color="primary" variant="tonal" @click="store.confirmRecurring(x.item.id, x.date)"
                >Pagué</v-btn
              >
            </div>
          </div>
          <div
            v-for="debt in store.debts.filter((d) => !d.paid)"
            :key="debt.id"
            class="d-flex justify-space-between align-center py-3 border-b"
          >
            <div>
              <strong>{{ debt.name }}</strong>
              <div class="muted text-body-2">Cuota mínima · día {{ debt.dueDay }}</div>
            </div>
            <div class="d-flex align-center ga-3">
              <strong>{{ formatCurrency(Math.min(debt.minimumPayment, debt.balance)) }}</strong
              ><v-btn size="small" color="primary" variant="tonal" @click="payMinimum(debt)">Pagué cuota</v-btn>
            </div>
          </div>
          <div v-if="!totalPendingExpense && !store.debts.some((d) => !d.paid)" class="muted py-8 text-center">
            No hay obligaciones pendientes registradas.
          </div>
        </v-card>
      </v-col>
      <v-col cols="12" lg="5"
        ><v-card class="finance-card pa-5"
          ><div class="text-h6 font-weight-bold">Orden recomendado</div>
          <v-list density="compact"
            ><v-list-item
              prepend-icon="mdi-home-outline"
              title="1. Cubre lo esencial"
              subtitle="Vivienda, servicios, comida, salud y transporte." /><v-list-item
              prepend-icon="mdi-credit-card-outline"
              title="2. Mantén deudas al día"
              subtitle="Paga mínimos y luego dirige extras con estrategia." /><v-list-item
              prepend-icon="mdi-shield-outline"
              title="3. Construye colchón"
              subtitle="Separa ahorro antes de aumentar gastos flexibles." /><v-list-item
              prepend-icon="mdi-bullseye-arrow"
              title="4. Financia metas"
              subtitle="Aporta sin dejar el período sin liquidez." /><v-list-item
              prepend-icon="mdi-silverware-fork-knife"
              title="5. Disfruta lo que sí está libre"
              subtitle="El sobrante real sí puedes gastarlo con tranquilidad." /></v-list></v-card
      ></v-col>
    </v-row>
  </v-container>
</template>
