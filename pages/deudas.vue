<script setup lang="ts">
import type { Debt } from '~/types/finance'

const store = useFinanceStore()
const { formatCurrency } = useCurrency()

onMounted(() => store.initialize())

const debtDialog = ref(false)
const payDialog = ref(false)
const postponeDialog = ref(false)
const editingId = ref<string | null>(null)
const selected = ref<Debt | null>(null)
const payment = ref<number | null>(null)
const payAccount = ref('')
const postponeMode = ref<'next-biweekly' | 'next-month' | 'custom'>('next-biweekly')
const customPostponeDate = ref('')
const postponeReason = ref('')

const emptyForm = () => ({
  name: '',
  creditor: '',
  originalAmount: null as number | null,
  balance: null as number | null,
  interestRateMonthly: 0,
  minimumPayment: null as number | null,
  dueDay: 1,
  nextDueDate: '',
  accountId: '',
  notes: '',
})

const form = reactive(emptyForm())

const sorted = computed(() =>
  [...store.debts.filter((d) => !d.paid)].sort((a, b) =>
    store.settings.debtStrategy === 'avalanche'
      ? (b.interestRateMonthly || 0) - (a.interestRateMonthly || 0)
      : a.balance - b.balance,
  ),
)

function resetForm() {
  Object.assign(form, emptyForm())
  editingId.value = null
}

function openCreate() {
  resetForm()
  debtDialog.value = true
}

function openEdit(debt: Debt) {
  editingId.value = debt.id
  Object.assign(form, {
    name: debt.name,
    creditor: debt.creditor || '',
    originalAmount: debt.originalAmount,
    balance: debt.balance,
    interestRateMonthly: debt.interestRateMonthly || 0,
    minimumPayment: debt.minimumPayment,
    dueDay: debt.dueDay,
    nextDueDate: debt.nextDueDate || '',
    accountId: debt.accountId || '',
    notes: debt.notes || '',
  })
  debtDialog.value = true
}

function saveDebt() {
  if (!form.name || !form.balance || !form.minimumPayment) return

  const payload = {
    name: form.name.trim(),
    creditor: form.creditor.trim() || undefined,
    originalAmount: Number(form.originalAmount || form.balance),
    balance: Number(form.balance),
    interestRateMonthly: Number(form.interestRateMonthly) || 0,
    minimumPayment: Number(form.minimumPayment),
    dueDay: Number(form.dueDay),
    nextDueDate: form.nextDueDate || undefined,
    accountId: form.accountId || undefined,
    notes: form.notes.trim() || undefined,
  }

  if (editingId.value) store.updateDebt(editingId.value, payload)
  else store.addDebt(payload)

  debtDialog.value = false
  resetForm()
}

function openPay(debt: Debt) {
  selected.value = debt
  payment.value = Math.min(debt.minimumPayment, debt.balance)
  payAccount.value = debt.accountId || ''
  payDialog.value = true
}

function pay() {
  if (!selected.value || !payment.value) return
  store.payDebt(selected.value.id, Number(payment.value), payAccount.value || undefined)
  payDialog.value = false
}

function openPostpone(debt: Debt) {
  selected.value = debt
  postponeMode.value = 'next-biweekly'
  customPostponeDate.value = ''
  postponeReason.value = ''
  postponeDialog.value = true
}

function nextBiweeklyDate(source: string) {
  const date = new Date(`${source}T12:00:00`)
  const year = date.getFullYear()
  const month = date.getMonth()
  const day = date.getDate()

  if (day <= 15) {
    const lastDay = new Date(year, month + 1, 0).getDate()
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(Math.min(30, lastDay)).padStart(2, '0')}`
  }

  const next = new Date(year, month + 1, 15)
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-15`
}

function nextMonthDate(source: string, dueDay: number) {
  const date = new Date(`${source}T12:00:00`)
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  const lastDay = new Date(year, month + 1, 0).getDate()
  const next = new Date(year, month, Math.min(dueDay, lastDay))
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`
}

const postponeTargetDate = computed(() => {
  if (!selected.value) return ''
  const current = selected.value.nextDueDate || new Date().toISOString().slice(0, 10)
  if (postponeMode.value === 'custom') return customPostponeDate.value
  if (postponeMode.value === 'next-month') return nextMonthDate(current, selected.value.dueDay)
  return nextBiweeklyDate(current)
})

function postpone() {
  if (!selected.value || !postponeTargetDate.value) return
  store.postponeDebt(selected.value.id, postponeTargetDate.value, postponeReason.value)
  postponeDialog.value = false
}

function shortDate(value?: string) {
  if (!value) return 'Sin fecha'
  return new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(`${value}T12:00:00`),
  )
}
</script>

<template>
  <v-container fluid class="pa-5 pa-md-8 page-shell">
    <div class="d-flex flex-wrap justify-space-between align-end ga-3 mb-6">
      <div>
        <h1 class="text-h4 font-weight-bold">Deudas</h1>
        <div class="muted">Edita, paga o aplaza una cuota sin perder el seguimiento de la deuda.</div>
      </div>
      <v-btn color="primary" prepend-icon="mdi-plus" @click="openCreate">Agregar deuda</v-btn>
    </div>

    <v-card class="finance-card pa-5 mb-5">
      <div class="d-flex flex-wrap justify-space-between align-center ga-3">
        <div>
          <div class="text-h6 font-weight-bold">Estrategia de pago</div>
          <div class="muted">
            {{
              store.settings.debtStrategy === 'avalanche'
                ? 'Avalancha prioriza la tasa más alta y normalmente reduce más intereses.'
                : 'Bola de nieve prioriza el saldo más pequeño para liberar deudas más rápido.'
            }}
          </div>
        </div>
        <v-btn-toggle
          v-model="store.settings.debtStrategy"
          mandatory
          color="primary"
          @update:model-value="store.save()"
        >
          <v-btn value="avalanche">Avalancha</v-btn>
          <v-btn value="snowball">Bola de nieve</v-btn>
        </v-btn-toggle>
      </div>
    </v-card>

    <v-row>
      <v-col v-for="(debt, index) in sorted" :key="debt.id" cols="12" md="6">
        <v-card class="finance-card pa-5" :class="index === 0 ? 'priority-card' : ''">
          <div class="d-flex justify-space-between ga-4">
            <div>
              <v-chip v-if="index === 0" color="primary" variant="tonal" size="small" class="mb-2">
                Prioridad recomendada
              </v-chip>
              <div class="text-h6 font-weight-bold">{{ debt.name }}</div>
              <div class="muted">{{ debt.creditor || 'Deuda personal' }}</div>
            </div>
            <div class="text-right">
              <div class="metric-label">Saldo</div>
              <div class="text-h5 font-weight-bold">{{ formatCurrency(debt.balance) }}</div>
            </div>
          </div>

          <v-divider class="my-4" />

          <v-row dense>
            <v-col cols="6" sm="3">
              <div class="metric-label">Cuota</div>
              <strong>{{ formatCurrency(debt.minimumPayment) }}</strong>
            </v-col>
            <v-col cols="6" sm="3">
              <div class="metric-label">Interés/mes</div>
              <strong>{{ debt.interestRateMonthly || 0 }}%</strong>
            </v-col>
            <v-col cols="6" sm="3">
              <div class="metric-label">Próximo pago</div>
              <strong>{{ shortDate(debt.nextDueDate) }}</strong>
            </v-col>
            <v-col cols="6" sm="3">
              <div class="metric-label">Aplazamientos</div>
              <strong>{{ debt.postponements?.length || 0 }}</strong>
            </v-col>
          </v-row>

          <v-progress-linear
            class="mt-5"
            rounded
            height="8"
            :model-value="Math.min(100, (1 - debt.balance / debt.originalAmount) * 100)"
          />

          <v-alert v-if="debt.postponements?.length" type="warning" variant="tonal" density="compact" class="mt-4">
            Esta deuda ha sido aplazada {{ debt.postponements.length }} vez{{
              debt.postponements.length === 1 ? '' : 'es'
            }}.
          </v-alert>

          <div class="d-flex flex-wrap ga-2 mt-4">
            <v-btn color="primary" prepend-icon="mdi-cash-check" @click="openPay(debt)">Pagar</v-btn>
            <v-btn variant="tonal" prepend-icon="mdi-calendar-arrow-right" @click="openPostpone(debt)">Aplazar</v-btn>
            <v-btn variant="text" prepend-icon="mdi-pencil" @click="openEdit(debt)">Editar</v-btn>
          </div>
        </v-card>
      </v-col>

      <v-col v-if="!sorted.length" cols="12">
        <v-alert type="success" variant="tonal">No tienes deudas activas registradas.</v-alert>
      </v-col>
    </v-row>

    <v-dialog v-model="debtDialog" max-width="680">
      <v-card class="pa-5">
        <div class="text-h6 font-weight-bold mb-4">{{ editingId ? 'Editar deuda' : 'Agregar deuda' }}</div>
        <v-text-field v-model="form.name" label="Nombre" variant="outlined" />
        <v-text-field v-model="form.creditor" label="Entidad o persona" variant="outlined" />
        <v-row>
          <v-col cols="12" sm="6">
            <v-text-field
              v-model.number="form.originalAmount"
              type="number"
              label="Valor original"
              prefix="$"
              variant="outlined"
            />
          </v-col>
          <v-col cols="12" sm="6">
            <v-text-field
              v-model.number="form.balance"
              type="number"
              label="Saldo pendiente"
              prefix="$"
              variant="outlined"
            />
          </v-col>
        </v-row>
        <v-row>
          <v-col cols="12" sm="6">
            <v-text-field
              v-model.number="form.minimumPayment"
              type="number"
              label="Cuota mínima"
              prefix="$"
              variant="outlined"
            />
          </v-col>
          <v-col cols="12" sm="6">
            <v-text-field
              v-model.number="form.interestRateMonthly"
              type="number"
              step="0.01"
              label="Interés mensual %"
              variant="outlined"
            />
          </v-col>
        </v-row>
        <v-row>
          <v-col cols="12" sm="5">
            <v-text-field
              v-model.number="form.dueDay"
              type="number"
              min="1"
              max="31"
              label="Día habitual de pago"
              variant="outlined"
            />
          </v-col>
          <v-col cols="12" sm="7">
            <v-text-field v-model="form.nextDueDate" type="date" label="Próxima fecha de pago" variant="outlined" />
          </v-col>
        </v-row>
        <v-select
          v-model="form.accountId"
          :items="store.accounts"
          item-title="name"
          item-value="id"
          label="Cuenta habitual"
          variant="outlined"
          clearable
        />
        <v-textarea v-model="form.notes" label="Notas" variant="outlined" rows="2" />
        <div class="d-flex justify-end ga-2">
          <v-btn variant="text" @click="debtDialog = false">Cancelar</v-btn>
          <v-btn color="primary" @click="saveDebt">{{ editingId ? 'Guardar cambios' : 'Guardar' }}</v-btn>
        </div>
      </v-card>
    </v-dialog>

    <v-dialog v-model="payDialog" max-width="500">
      <v-card class="pa-5">
        <div class="text-h6 font-weight-bold">Pagar {{ selected?.name }}</div>
        <div class="muted mb-4">Saldo actual {{ formatCurrency(selected?.balance || 0) }}</div>
        <v-text-field v-model.number="payment" type="number" label="Valor del pago" prefix="$" variant="outlined" />
        <v-select
          v-model="payAccount"
          :items="store.accounts"
          item-title="name"
          item-value="id"
          label="¿Desde qué cuenta pagaste?"
          variant="outlined"
          clearable
        />
        <v-alert type="info" variant="tonal" class="mb-4">
          El pago reduce el saldo, registra el gasto y, si queda deuda pendiente, mueve la próxima cuota al mes
          siguiente.
        </v-alert>
        <v-btn block color="primary" @click="pay">Confirmar pago</v-btn>
      </v-card>
    </v-dialog>

    <v-dialog v-model="postponeDialog" max-width="560">
      <v-card class="pa-5">
        <div class="text-h6 font-weight-bold">Aplazar {{ selected?.name }}</div>
        <div class="muted mb-4">
          Fecha actual: {{ shortDate(selected?.nextDueDate) }} · Cuota
          {{ formatCurrency(selected?.minimumPayment || 0) }}
        </div>

        <v-radio-group v-model="postponeMode">
          <v-radio label="Próxima quincena" value="next-biweekly" />
          <v-radio label="Próximo mes" value="next-month" />
          <v-radio label="Elegir otra fecha" value="custom" />
        </v-radio-group>

        <v-text-field
          v-if="postponeMode === 'custom'"
          v-model="customPostponeDate"
          type="date"
          label="Nueva fecha"
          variant="outlined"
        />
        <v-textarea v-model="postponeReason" label="Motivo (opcional)" variant="outlined" rows="2" />

        <v-alert v-if="selected?.interestRateMonthly" type="warning" variant="tonal" class="mb-4">
          Esta deuda tiene interés registrado. Aplazarla puede aumentar su costo real.
        </v-alert>

        <v-alert v-if="postponeTargetDate" type="info" variant="tonal" class="mb-4">
          La próxima cuota quedará programada para <strong>{{ shortDate(postponeTargetDate) }}</strong> y pasará a
          comprometer ese período.
        </v-alert>

        <div class="d-flex justify-end ga-2">
          <v-btn variant="text" @click="postponeDialog = false">Cancelar</v-btn>
          <v-btn color="primary" :disabled="!postponeTargetDate" @click="postpone">Confirmar aplazamiento</v-btn>
        </div>
      </v-card>
    </v-dialog>
  </v-container>
</template>
