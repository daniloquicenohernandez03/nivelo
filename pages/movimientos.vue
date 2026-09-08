<script setup lang="ts">
const store = useFinanceStore()
const { formatCurrency } = useCurrency()
const period = usePeriodFinance()
onMounted(() => store.initialize())
const dialog = ref(false)
const form = reactive({
  type: 'expense',
  description: '',
  amount: null as number | null,
  date: new Date().toISOString().slice(0, 10),
  categoryId: 'wants',
  accountId: '',
  destinationAccountId: '',
  subcategory: '',
})
const categories = computed(() => store.selectedBudgetMethod?.categories ?? [])
const quick = [
  { label: 'Almuerzo', icon: 'mdi-food', category: 'wants', subcategory: 'Comida' },
  { label: 'Transporte', icon: 'mdi-car', category: 'needs', subcategory: 'Transporte' },
  { label: 'Mercado', icon: 'mdi-cart-outline', category: 'needs', subcategory: 'Mercado' },
  { label: 'Café', icon: 'mdi-coffee-outline', category: 'wants', subcategory: 'Comida' },
]
function openQuick(item?: any) {
  form.type = 'expense'
  form.description = item?.label || ''
  form.subcategory = item?.subcategory || ''
  form.categoryId = item?.category || categories.value[0]?.id || 'needs'
  form.date = new Date().toISOString().slice(0, 10)
  dialog.value = true
}
function save() {
  if (!form.description || !form.amount || form.amount <= 0) return
  store.addTransaction({
    description: form.description,
    amount: Number(form.amount),
    type: form.type as any,
    date: form.date,
    categoryId: form.type === 'expense' ? form.categoryId : undefined,
    accountId: form.accountId || undefined,
    destinationAccountId: form.type === 'transfer' ? form.destinationAccountId || undefined : undefined,
    subcategory: form.subcategory || undefined,
  })
  dialog.value = false
  form.description = ''
  form.amount = null
}
</script>

<template>
  <v-container fluid class="pa-4 pa-md-8 page-shell">
    <div class="d-flex flex-wrap justify-space-between align-center ga-3 mb-5">
      <div>
        <h1 class="text-h4 font-weight-bold">Movimientos del día a día</h1>
        <div class="muted">
          ¿Hamburguesa, gasolina o mercado? Regístralo en segundos para que el plan siempre esté actualizado.
        </div>
      </div>
      <v-btn color="primary" prepend-icon="mdi-plus" @click="openQuick()">Registrar movimiento</v-btn>
    </div>
    <PeriodSelector />
    <v-card class="finance-card pa-4 mb-5"
      ><div class="metric-label mb-3">Registro rápido</div>
      <div class="d-flex flex-wrap ga-2">
        <v-btn
          v-for="item in quick"
          :key="item.label"
          variant="tonal"
          :prepend-icon="item.icon"
          @click="openQuick(item)"
          >{{ item.label }}</v-btn
        ><v-btn variant="outlined" prepend-icon="mdi-plus" @click="openQuick()">Otro gasto</v-btn>
      </div></v-card
    >
    <v-row class="mb-2"
      ><v-col cols="12" sm="4"
        ><v-card class="finance-card pa-4"
          ><div class="metric-label">Ingresos reales</div>
          <div class="text-h5 font-weight-bold amount-positive">
            {{ formatCurrency(period.actualIncome.value) }}
          </div></v-card
        ></v-col
      ><v-col cols="12" sm="4"
        ><v-card class="finance-card pa-4"
          ><div class="metric-label">Gastos reales</div>
          <div class="text-h5 font-weight-bold amount-negative">
            {{ formatCurrency(period.actualExpenses.value) }}
          </div></v-card
        ></v-col
      ><v-col cols="12" sm="4"
        ><v-card class="finance-card pa-4"
          ><div class="metric-label">Balance real del período</div>
          <div class="text-h5 font-weight-bold">
            {{ formatCurrency(period.actualIncome.value - period.actualExpenses.value) }}
          </div></v-card
        ></v-col
      ></v-row
    >
    <v-card class="finance-card"
      ><v-table
        ><thead>
          <tr>
            <th>Fecha</th>
            <th>Movimiento</th>
            <th>Cuenta</th>
            <th class="text-right">Valor</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="t in period.transactions.value" :key="t.id">
            <td>{{ t.date }}</td>
            <td>
              <div class="font-weight-medium">{{ t.description }}</div>
              <div class="text-caption muted">
                {{
                  t.subcategory || (t.type === 'income' ? 'Ingreso' : t.type === 'expense' ? 'Gasto' : 'Transferencia')
                }}
              </div>
            </td>
            <td>{{ store.accounts.find((a) => a.id === t.accountId)?.name || '—' }}</td>
            <td
              class="text-right font-weight-bold"
              :class="t.type === 'income' ? 'amount-positive' : t.type === 'expense' ? 'amount-negative' : ''"
            >
              {{ t.type === 'expense' ? '-' : t.type === 'income' ? '+' : '' }}{{ formatCurrency(t.amount) }}
            </td>
            <td>
              <v-btn icon="mdi-delete-outline" variant="text" size="small" @click="store.deleteTransaction(t.id)" />
            </td>
          </tr>
          <tr v-if="!period.transactions.value.length">
            <td colspan="5" class="text-center py-10 muted">No hay movimientos en este período.</td>
          </tr>
        </tbody></v-table
      ></v-card
    >

    <v-dialog v-model="dialog" max-width="620"
      ><v-card class="pa-5"
        ><div class="text-h6 font-weight-bold mb-4">Registrar movimiento</div>
        <v-btn-toggle v-model="form.type" mandatory color="primary" class="mb-4"
          ><v-btn value="income">Ingreso</v-btn><v-btn value="expense">Gasto</v-btn
          ><v-btn value="transfer">Transferencia</v-btn></v-btn-toggle
        ><v-text-field
          v-model="form.description"
          label="¿Qué fue?"
          placeholder="Ej: Hamburguesa"
          variant="outlined"
          autofocus
        /><v-text-field
          v-model.number="form.amount"
          type="number"
          label="Valor"
          prefix="$"
          variant="outlined"
        /><v-text-field v-model="form.date" type="date" label="Fecha" variant="outlined" /><v-select
          v-model="form.accountId"
          :items="store.accounts"
          item-title="name"
          item-value="id"
          label="Cuenta"
          variant="outlined"
          clearable
        /><v-select
          v-if="form.type === 'transfer'"
          v-model="form.destinationAccountId"
          :items="store.accounts.filter((a) => a.id !== form.accountId)"
          item-title="name"
          item-value="id"
          label="Cuenta destino"
          variant="outlined"
        /><v-select
          v-if="form.type === 'expense'"
          v-model="form.categoryId"
          :items="categories"
          item-title="name"
          item-value="id"
          label="Categoría de presupuesto"
          variant="outlined"
        /><v-text-field
          v-if="form.type === 'expense'"
          v-model="form.subcategory"
          label="Detalle"
          placeholder="Restaurante, gasolina, mercado..."
          variant="outlined"
        />
        <div class="d-flex justify-end ga-2">
          <v-btn variant="text" @click="dialog = false">Cancelar</v-btn
          ><v-btn color="primary" @click="save">Guardar</v-btn>
        </div></v-card
      ></v-dialog
    >
  </v-container>
</template>
