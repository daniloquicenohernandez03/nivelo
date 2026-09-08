<script setup lang="ts">
const store = useFinanceStore()
const { formatCurrency } = useCurrency()
onMounted(() => store.initialize())
const mode = ref<'monthly' | 'biweekly'>('monthly')

const rows = computed(() => {
  const map = new Map<string, { label: string; income: number; expense: number }>()
  for (const transaction of store.transactions) {
    if (transaction.type === 'transfer') continue
    const date = new Date(`${transaction.date}T12:00:00`)
    const month = transaction.date.slice(0, 7)
    const half = date.getDate() <= 15 ? '1' : '2'
    const key = mode.value === 'monthly' ? month : `${month}-${half}`
    const monthLabel = new Intl.DateTimeFormat('es-CO', { month: 'long', year: 'numeric' }).format(date)
    const label = mode.value === 'monthly' ? monthLabel : `${half === '1' ? '1.ª' : '2.ª'} quincena · ${monthLabel}`
    const item = map.get(key) || { label, income: 0, expense: 0 }
    if (transaction.type === 'income') item.income += transaction.amount
    if (transaction.type === 'expense') item.expense += transaction.amount
    map.set(key, item)
  }
  return [...map.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([key, item]) => ({ key, ...item, balance: item.income - item.expense }))
})
</script>

<template>
  <v-container fluid class="pa-4 pa-md-8 page-shell"
    ><div class="d-flex flex-wrap justify-space-between align-end ga-3 mb-6">
      <div>
        <h1 class="text-h4 font-weight-bold">Historial financiero</h1>
        <div class="muted">Compara meses o quincenas y confirma si tus decisiones están mejorando.</div>
      </div>
      <v-btn-toggle v-model="mode" mandatory color="primary"
        ><v-btn value="monthly">Por mes</v-btn><v-btn value="biweekly">Por quincena</v-btn></v-btn-toggle
      >
    </div>
    <v-card class="finance-card"
      ><v-table
        ><thead>
          <tr>
            <th>Período</th>
            <th class="text-right">Ingresos</th>
            <th class="text-right">Gastos</th>
            <th class="text-right">Balance</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.key">
            <td class="font-weight-bold text-capitalize">{{ row.label }}</td>
            <td class="text-right amount-positive">{{ formatCurrency(row.income) }}</td>
            <td class="text-right amount-negative">{{ formatCurrency(row.expense) }}</td>
            <td class="text-right font-weight-bold" :class="row.balance >= 0 ? 'amount-positive' : 'amount-negative'">
              {{ formatCurrency(row.balance) }}
            </td>
          </tr>
          <tr v-if="!rows.length">
            <td colspan="4" class="text-center py-10 muted">
              Cuando registres movimientos aparecerá aquí tu evolución.
            </td>
          </tr>
        </tbody></v-table
      ></v-card
    ></v-container
  >
</template>
