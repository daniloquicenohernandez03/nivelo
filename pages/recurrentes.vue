<script setup lang="ts">
import { effectiveOccurrenceDate, occurrenceDatesForMonth, recurringOccurrenceAmount } from '~/utils/periods'

const store = useFinanceStore()
const { formatCurrency } = useCurrency()
const period = usePeriodFinance()
onMounted(() => store.initialize())
const dialog = ref(false)
const editingId = ref<string | null>(null)
const postpone = reactive({ open: false, id: '', originalDate: '', date: '' })
const blank = () => ({
  name: '',
  amount: null as number | null,
  type: 'income',
  frequency: 'biweekly',
  dayOfMonth: 15,
  dayOfMonthSecond: 30,
  categoryId: 'needs',
  accountId: '',
  active: true,
  incomeKind: 'salary',
  grossMonthlyAmount: null as number | null,
  autoPayrollDeductions: true,
  healthRate: 4,
  pensionRate: 4,
  paymentMode: 'manual',
  payrollApplyTo: 'both',
  valueMode: 'fixed',
  percentageOfSalary: null as number | null,
  linkedDebtId: '',
})
const form = reactive(blank())
const frequencies = [
  { title: 'Mensual', value: 'monthly' },
  { title: 'Quincenal', value: 'biweekly' },
  { title: 'Semanal', value: 'weekly' },
  { title: 'Personalizada', value: 'custom' },
]
const incomeKinds = [
  { title: 'Salario como empleado', value: 'salary' },
  { title: 'Independiente', value: 'independent' },
  { title: 'Freelance', value: 'freelance' },
  { title: 'Negocio / ventas', value: 'business' },
  { title: 'Comisión', value: 'commission' },
  { title: 'Otro', value: 'other' },
]
const paymentModes = [
  { title: 'Pago manual', value: 'manual' },
  { title: 'Débito automático', value: 'automatic_debit' },
  { title: 'Descuento por nómina', value: 'payroll_deduction' },
]

function reset() {
  Object.assign(form, blank())
  editingId.value = null
}
function openNew() {
  reset()
  dialog.value = true
}
function edit(item: any) {
  editingId.value = item.id
  Object.assign(form, blank(), JSON.parse(JSON.stringify(item)))
  if (item.grossMonthlyAmount) form.grossMonthlyAmount = item.grossMonthlyAmount
  dialog.value = true
}
function save() {
  if (!form.name) return
  const payload: any = {
    ...form,
    amount: Number(form.amount || 0),
    grossMonthlyAmount: form.grossMonthlyAmount ? Number(form.grossMonthlyAmount) : undefined,
    percentageOfSalary: form.percentageOfSalary ? Number(form.percentageOfSalary) : undefined,
    accountId: form.accountId || undefined,
    linkedDebtId: form.linkedDebtId || undefined,
    categoryId: form.type === 'expense' ? form.categoryId : undefined,
  }
  if (form.type === 'income' && form.incomeKind === 'salary') payload.amount = Number(form.grossMonthlyAmount || 0)
  if (editingId.value) store.updateRecurring(editingId.value, payload)
  else store.addRecurring(payload)
  dialog.value = false
  reset()
}
function occurrences(item: any) {
  const months = new Set([period.range.value.start.slice(0, 7), period.range.value.end.slice(0, 7)])
  return [...months]
    .flatMap((m) =>
      occurrenceDatesForMonth(item, `${m}-01`).map((originalDate) => ({
        originalDate,
        date: effectiveOccurrenceDate(item, originalDate),
      })),
    )
    .filter((x) => x.date >= period.range.value.start && x.date <= period.range.value.end)
    .sort((a, b) => a.date.localeCompare(b.date))
}
function done(item: any, originalDate: string) {
  return (item.confirmedOccurrences || []).includes(originalDate)
}
function amount(item: any, date: string) {
  return recurringOccurrenceAmount(item, date, store.recurringItems)
}
function openPostpone(item: any, o: any) {
  postpone.open = true
  postpone.id = item.id
  postpone.originalDate = o.originalDate
  const d = new Date(`${o.date}T12:00:00`)
  d.setDate(d.getDate() + 15)
  postpone.date = d.toISOString().slice(0, 10)
}
function savePostpone() {
  if (postpone.date) store.postponeRecurring(postpone.id, postpone.originalDate, postpone.date)
  postpone.open = false
}
</script>

<template>
  <v-container fluid class="pa-4 pa-md-8 page-shell">
    <div class="d-flex flex-wrap justify-space-between align-end ga-3 mb-5">
      <div>
        <h1 class="text-h4 font-weight-bold">Ingresos y gastos recurrentes</h1>
        <div class="muted">Nivelo proyecta tu nómina, obligaciones y descuentos antes de que llegue el dinero.</div>
      </div>
      <v-btn color="primary" prepend-icon="mdi-plus" @click="openNew">Agregar recurrente</v-btn>
    </div>
    <PeriodSelector />
    <v-alert type="info" variant="tonal" class="mb-5"
      >Para salario, escribe el <strong>salario bruto mensual</strong>. Si marcas quincenal, Nivelo divide el salario y
      estima salud, pensión y descuentos de nómina automáticamente.</v-alert
    >
    <v-row
      ><v-col v-for="item in store.recurringItems" :key="item.id" cols="12" md="6"
        ><v-card class="finance-card pa-5 h-100">
          <div class="d-flex justify-space-between ga-4">
            <div>
              <v-chip :color="item.type === 'income' ? 'success' : 'warning'" variant="tonal" size="small">{{
                item.paymentMode === 'payroll_deduction'
                  ? 'Descuento por nómina'
                  : item.type === 'income'
                    ? 'Ingreso esperado'
                    : 'Gasto previsto'
              }}</v-chip>
              <div class="text-h6 font-weight-bold mt-2">{{ item.name }}</div>
              <div class="muted">{{ frequencies.find((f) => f.value === item.frequency)?.title }}</div>
            </div>
            <div class="text-right">
              <div class="text-h5 font-weight-bold">
                {{
                  formatCurrency(
                    item.incomeKind === 'salary' && item.grossMonthlyAmount ? item.grossMonthlyAmount : item.amount,
                  )
                }}
              </div>
              <v-btn icon="mdi-pencil-outline" size="small" variant="text" @click="edit(item)" /><v-btn
                icon="mdi-delete-outline"
                size="small"
                variant="text"
                @click="store.deleteRecurring(item.id)"
              />
            </div>
          </div>
          <div v-if="item.incomeKind === 'salary'" class="text-caption mt-2">
            Salario bruto mensual · salud {{ item.healthRate ?? 4 }}% · pensión {{ item.pensionRate ?? 4 }}%
          </div>
          <v-divider class="my-4" />
          <div class="metric-label">En {{ period.range.value.label }}</div>
          <div
            v-for="o in occurrences(item)"
            :key="o.originalDate"
            class="d-flex justify-space-between align-center ga-3 py-2"
          >
            <div>
              <div class="font-weight-medium">{{ o.date }} · {{ formatCurrency(amount(item, o.date)) }}</div>
              <div class="text-caption muted">
                {{
                  o.date !== o.originalDate
                    ? 'Aplazado desde ' + o.originalDate
                    : done(item, o.originalDate)
                      ? 'Ya impactó el saldo real'
                      : item.type === 'income'
                        ? 'Aún esperado'
                        : 'Pendiente de pagar'
                }}
              </div>
            </div>
            <div class="d-flex ga-1">
              <v-btn
                v-if="
                  item.type === 'expense' && !done(item, o.originalDate) && item.paymentMode !== 'payroll_deduction'
                "
                size="small"
                variant="text"
                @click="openPostpone(item, o)"
                >Aplazar</v-btn
              ><v-btn
                size="small"
                :disabled="done(item, o.originalDate)"
                :color="done(item, o.originalDate) ? 'success' : 'primary'"
                variant="tonal"
                @click="store.confirmRecurring(item.id, o.date, o.originalDate)"
                >{{ done(item, o.originalDate) ? 'Confirmado' : item.type === 'income' ? 'Recibí' : 'Pagué' }}</v-btn
              >
            </div>
          </div>
          <div v-if="!occurrences(item).length" class="muted py-3">No tiene ocurrencias en este período.</div>
        </v-card></v-col
      ></v-row
    >

    <v-dialog v-model="dialog" max-width="700"
      ><v-card class="pa-5"
        ><div class="text-h6 font-weight-bold mb-4">
          {{ editingId ? 'Editar' : 'Nuevo' }} ingreso o gasto recurrente
        </div>
        <v-btn-toggle v-model="form.type" mandatory color="primary" class="mb-4"
          ><v-btn value="income">Ingreso</v-btn><v-btn value="expense">Gasto</v-btn></v-btn-toggle
        >
        <v-text-field
          v-model="form.name"
          label="Nombre"
          placeholder="Ej: Salario, arriendo, libranza"
          variant="outlined"
        />
        <template v-if="form.type === 'income'"
          ><v-select
            v-model="form.incomeKind"
            :items="incomeKinds"
            label="Tipo de ingreso"
            variant="outlined"
          /><v-text-field
            v-if="form.incomeKind === 'salary'"
            v-model.number="form.grossMonthlyAmount"
            type="number"
            label="Salario bruto mensual"
            prefix="$"
            variant="outlined"
          /><v-text-field
            v-else
            v-model.number="form.amount"
            type="number"
            label="Valor de cada pago"
            prefix="$"
            variant="outlined"
          />
          <v-switch
            v-if="form.incomeKind === 'salary'"
            v-model="form.autoPayrollDeductions"
            label="Calcular salud y pensión automáticamente"
            color="primary"
          /><v-row v-if="form.incomeKind === 'salary' && form.autoPayrollDeductions"
            ><v-col
              ><v-text-field v-model.number="form.healthRate" type="number" label="Salud %" variant="outlined" /></v-col
            ><v-col
              ><v-text-field
                v-model.number="form.pensionRate"
                type="number"
                label="Pensión %"
                variant="outlined" /></v-col
          ></v-row>
        </template>
        <template v-else
          ><v-select
            v-model="form.paymentMode"
            :items="paymentModes"
            label="¿Cómo se paga?"
            variant="outlined" /><v-select
            v-if="form.paymentMode === 'payroll_deduction'"
            v-model="form.valueMode"
            :items="[
              { title: 'Valor fijo', value: 'fixed' },
              { title: 'Porcentaje del salario', value: 'percentage' },
            ]"
            label="Forma de cálculo"
            variant="outlined" /><v-text-field
            v-if="form.paymentMode !== 'payroll_deduction' || form.valueMode === 'fixed'"
            v-model.number="form.amount"
            type="number"
            label="Valor"
            prefix="$"
            variant="outlined" /><v-text-field
            v-else
            v-model.number="form.percentageOfSalary"
            type="number"
            label="Porcentaje del salario"
            suffix="%"
            variant="outlined" /><v-select
            v-if="form.paymentMode === 'payroll_deduction'"
            v-model="form.payrollApplyTo"
            :items="[
              { title: 'Primera quincena', value: 'first' },
              { title: 'Segunda quincena', value: 'second' },
              { title: 'Ambas', value: 'both' },
            ]"
            label="¿En qué quincena se descuenta?"
            variant="outlined" /><v-select
            v-if="form.paymentMode === 'payroll_deduction'"
            v-model="form.linkedDebtId"
            :items="store.debts"
            item-title="name"
            item-value="id"
            label="Deuda asociada (opcional)"
            clearable
            variant="outlined"
        /></template>
        <v-select v-model="form.frequency" :items="frequencies" label="Periodicidad" variant="outlined" /><v-row
          ><v-col
            ><v-text-field
              v-model.number="form.dayOfMonth"
              type="number"
              min="1"
              max="31"
              :label="form.frequency === 'biweekly' ? 'Primer día' : 'Día del mes'"
              variant="outlined" /></v-col
          ><v-col v-if="form.frequency === 'biweekly'"
            ><v-text-field
              v-model.number="form.dayOfMonthSecond"
              type="number"
              min="1"
              max="31"
              label="Segundo día"
              variant="outlined" /></v-col
        ></v-row>
        <v-select
          v-if="form.type === 'expense'"
          v-model="form.categoryId"
          :items="store.selectedBudgetMethod?.categories || []"
          item-title="name"
          item-value="id"
          label="Categoría"
          variant="outlined"
        /><v-select
          v-model="form.accountId"
          :items="store.accounts"
          item-title="name"
          item-value="id"
          label="Cuenta"
          variant="outlined"
          clearable
        />
        <div class="d-flex justify-end ga-2">
          <v-btn variant="text" @click="dialog = false">Cancelar</v-btn
          ><v-btn color="primary" @click="save">Guardar</v-btn>
        </div></v-card
      ></v-dialog
    >
    <v-dialog v-model="postpone.open" max-width="450"
      ><v-card class="pa-5"
        ><div class="text-h6 font-weight-bold mb-3">Aplazar pago</div>
        <v-text-field v-model="postpone.date" type="date" label="Nueva fecha" variant="outlined" /><v-alert
          type="warning"
          variant="tonal"
          class="mb-4"
          >El pago seguirá pendiente y pasará a comprometer el período de la nueva fecha.</v-alert
        >
        <div class="d-flex justify-end ga-2">
          <v-btn variant="text" @click="postpone.open = false">Cancelar</v-btn
          ><v-btn color="primary" @click="savePostpone">Aplazar</v-btn>
        </div></v-card
      ></v-dialog
    >
  </v-container>
</template>
