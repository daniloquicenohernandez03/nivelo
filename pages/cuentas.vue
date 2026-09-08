<script setup lang="ts">
const store = useFinanceStore()
const { formatCurrency } = useCurrency()
onMounted(() => store.initialize())
const dialog = ref(false)
const form = reactive({ name: '', type: 'bank', initialBalance: 0 })
const types = [
  { title: 'Banco', value: 'bank' },
  { title: 'Billetera', value: 'wallet' },
  { title: 'Efectivo', value: 'cash' },
  { title: 'Ahorro', value: 'savings' },
  { title: 'Otra', value: 'other' },
]
function save() {
  if (!form.name) return
  store.addAccount({ name: form.name, type: form.type as any, initialBalance: Number(form.initialBalance) || 0 })
  dialog.value = false
  form.name = ''
  form.initialBalance = 0
}
</script>
<template>
  <v-container fluid class="pa-5 pa-md-8 page-shell"
    ><div class="d-flex justify-space-between align-end mb-6">
      <div>
        <h1 class="text-h4 font-weight-bold">Cuentas</h1>
        <div class="muted">Aquí vive tu dinero real: bancos, billeteras y efectivo.</div>
      </div>
      <v-btn color="primary" prepend-icon="mdi-plus" @click="dialog = true">Agregar cuenta</v-btn>
    </div>
    <v-alert v-if="!store.accounts.length" type="info" variant="tonal" class="mb-5"
      >Crea al menos una cuenta para que el saldo disponible sea exacto.</v-alert
    ><v-row
      ><v-col v-for="a in store.accounts" :key="a.id" cols="12" md="6" lg="4"
        ><v-card class="finance-card pa-5"
          ><div class="d-flex justify-space-between">
            <v-avatar color="primary" variant="tonal"><v-icon>mdi-bank-outline</v-icon></v-avatar
            ><v-btn icon="mdi-delete-outline" variant="text" size="small" @click="store.deleteAccount(a.id)" />
          </div>
          <div class="text-h6 font-weight-bold mt-4">{{ a.name }}</div>
          <div class="muted text-body-2">{{ types.find((t) => t.value === a.type)?.title }}</div>
          <div class="metric-value mt-4">{{ formatCurrency(store.accountBalances[a.id] || 0) }}</div></v-card
        ></v-col
      ></v-row
    ><v-dialog v-model="dialog" max-width="520"
      ><v-card class="pa-5"
        ><div class="text-h6 font-weight-bold mb-4">Nueva cuenta</div>
        <v-text-field
          v-model="form.name"
          label="Nombre (Bancolombia, Nequi, Efectivo...)"
          variant="outlined"
        /><v-select v-model="form.type" :items="types" label="Tipo" variant="outlined" /><v-text-field
          v-model.number="form.initialBalance"
          type="number"
          label="Saldo que tienes hoy"
          prefix="$"
          variant="outlined"
        />
        <div class="d-flex justify-end ga-2">
          <v-btn variant="text" @click="dialog = false">Cancelar</v-btn
          ><v-btn color="primary" @click="save">Guardar</v-btn>
        </div></v-card
      ></v-dialog
    ></v-container
  >
</template>
