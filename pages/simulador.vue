<script setup lang="ts">
const store = useFinanceStore()
const { formatCurrency } = useCurrency()
const period = usePeriodFinance()
onMounted(() => store.initialize())

const form = reactive({
  name: '',
  price: null as number | null,
  downPayment: 0,
  months: 48,
  monthlyRate: 1.5,
  extraMonthlyCost: 0,
})

const result = computed(() => {
  const price = Number(form.price || 0)
  const down = Math.min(price, Math.max(0, Number(form.downPayment || 0)))
  const financed = Math.max(0, price - down)
  const months = Math.max(1, Number(form.months || 1))
  const rate = Math.max(0, Number(form.monthlyRate || 0)) / 100
  const installment =
    financed <= 0
      ? 0
      : rate === 0
        ? financed / months
        : (financed * (rate * Math.pow(1 + rate, months))) / (Math.pow(1 + rate, months) - 1)
  const ownershipCost = installment + Number(form.extraMonthlyCost || 0)
  const monthlyIncome = store.recurringItems
    .filter((x) => x.active && x.type === 'income')
    .reduce((sum, x) => sum + x.amount * (x.frequency === 'biweekly' ? 2 : x.frequency === 'weekly' ? 4.33 : 1), 0)
  const recurringExpenses = store.recurringItems
    .filter((x) => x.active && x.type === 'expense')
    .reduce((sum, x) => sum + x.amount * (x.frequency === 'biweekly' ? 2 : x.frequency === 'weekly' ? 4.33 : 1), 0)
  const debtPayments = store.monthlyDebtMinimum
  const committedAfter = recurringExpenses + debtPayments + ownershipCost
  const commitmentRatio = monthlyIncome ? (committedAfter / monthlyIncome) * 100 : 100
  const remaining = monthlyIncome - committedAfter
  const cashAfterDown = store.totalCash - down
  const healthy =
    price > 0 && monthlyIncome > 0 && commitmentRatio <= 70 && remaining >= monthlyIncome * 0.1 && cashAfterDown >= 0
  const caution = price > 0 && monthlyIncome > 0 && commitmentRatio <= 85 && remaining >= 0 && cashAfterDown >= 0
  const targetRatio = 0.7
  const recommendedIncome = committedAfter / targetRatio
  const maxHealthyOwnership = Math.max(0, monthlyIncome * targetRatio - recurringExpenses - debtPayments)
  return {
    price,
    down,
    financed,
    installment,
    ownershipCost,
    monthlyIncome,
    recurringExpenses,
    debtPayments,
    committedAfter,
    commitmentRatio,
    remaining,
    cashAfterDown,
    healthy,
    caution,
    recommendedIncome,
    maxHealthyOwnership,
  }
})
</script>

<template>
  <v-container fluid class="pa-4 pa-md-8 page-shell">
    <div class="mb-5">
      <h1 class="text-h4 font-weight-bold">Plan de compra y financiamiento</h1>
      <div class="muted">
        Antes de endeudarte, Nivelo mide si la compra cabe sin dejarte sin margen para vivir, ahorrar y cumplir tus
        obligaciones.
      </div>
    </div>
    <PeriodSelector />
    <v-row>
      <v-col cols="12" lg="5">
        <v-card class="finance-card pa-6">
          <v-text-field
            v-model="form.name"
            label="¿Qué quieres comprar?"
            placeholder="Ej: carro, moto, computador"
            variant="outlined"
          />
          <v-text-field v-model.number="form.price" type="number" label="Precio" prefix="$" variant="outlined" />
          <v-text-field
            v-model.number="form.downPayment"
            type="number"
            label="Cuota inicial"
            prefix="$"
            variant="outlined"
          />
          <v-row
            ><v-col
              ><v-text-field
                v-model.number="form.months"
                type="number"
                min="1"
                label="Plazo (meses)"
                variant="outlined" /></v-col
            ><v-col
              ><v-text-field
                v-model.number="form.monthlyRate"
                type="number"
                min="0"
                step="0.01"
                label="Interés mensual %"
                variant="outlined" /></v-col
          ></v-row>
          <v-text-field
            v-model.number="form.extraMonthlyCost"
            type="number"
            label="Costos mensuales adicionales"
            prefix="$"
            hint="Gasolina, seguro, parqueadero, mantenimiento, etc."
            persistent-hint
            variant="outlined"
          />
          <v-alert class="mt-4" type="info" variant="tonal"
            >Es una orientación educativa basada en lo que has registrado. Para créditos reales compara también seguros,
            comisiones, impuestos y la tasa efectiva ofrecida.</v-alert
          >
        </v-card>
      </v-col>
      <v-col cols="12" lg="7">
        <v-card class="finance-card pa-6">
          <div class="text-h6 font-weight-bold">Evaluación</div>
          <div v-if="result.price">
            <v-alert
              class="my-4"
              :type="result.healthy ? 'success' : result.caution ? 'warning' : 'error'"
              variant="tonal"
            >
              <strong>{{
                result.healthy
                  ? 'Compra financieramente manejable con tus datos actuales.'
                  : result.caution
                    ? 'Podría hacerse, pero te dejaría con poco margen.'
                    : 'No parece una compra saludable por ahora.'
              }}</strong>
            </v-alert>
            <v-row
              ><v-col cols="6"
                ><div class="metric-label">Monto financiado</div>
                <div class="text-h6 font-weight-bold">{{ formatCurrency(result.financed) }}</div></v-col
              ><v-col cols="6"
                ><div class="metric-label">Cuota estimada</div>
                <div class="text-h6 font-weight-bold">{{ formatCurrency(result.installment) }}</div></v-col
              ><v-col cols="6"
                ><div class="metric-label">Costo mensual real</div>
                <div class="text-h6 font-weight-bold">{{ formatCurrency(result.ownershipCost) }}</div></v-col
              ><v-col cols="6"
                ><div class="metric-label">Te quedaría al mes</div>
                <div class="text-h6 font-weight-bold" :class="result.remaining >= 0 ? 'text-success' : 'text-error'">
                  {{ formatCurrency(result.remaining) }}
                </div></v-col
              ></v-row
            >
            <v-divider class="my-5" />
            <div class="d-flex justify-space-between mb-2">
              <span>Ingreso mensual estimado</span><strong>{{ formatCurrency(result.monthlyIncome) }}</strong>
            </div>
            <div class="d-flex justify-space-between mb-2">
              <span>Gastos recurrentes + deudas</span
              ><strong>{{ formatCurrency(result.recurringExpenses + result.debtPayments) }}</strong>
            </div>
            <div class="d-flex justify-space-between mb-2">
              <span>Compromiso total después de comprar</span><strong>{{ result.commitmentRatio.toFixed(0) }}%</strong>
            </div>
            <div class="d-flex justify-space-between mb-2">
              <span>Efectivo después de la inicial</span><strong>{{ formatCurrency(result.cashAfterDown) }}</strong>
            </div>
            <v-divider class="my-5" />
            <div class="text-subtitle-1 font-weight-bold mb-2">¿Qué tendría que cambiar?</div>
            <div class="muted mb-2">
              Para que tus compromisos queden alrededor de un 70% o menos de tus ingresos, el ingreso mensual de
              referencia sería aproximadamente <strong>{{ formatCurrency(result.recommendedIncome) }}</strong
              >.
            </div>
            <div class="muted">
              Con tus ingresos actuales, intenta que cuota + costos mensuales de esta compra no superen aproximadamente
              <strong>{{ formatCurrency(result.maxHealthyOwnership) }}</strong
              >.
            </div>
          </div>
          <div v-else class="muted py-10 text-center">Ingresa el precio de una compra para empezar el análisis.</div>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>
