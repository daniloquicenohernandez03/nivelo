<script setup lang="ts">
const store = useFinanceStore()
const { formatCurrency } = useCurrency()
onMounted(() => store.initialize())
const dialog = ref(false)
const contributeDialog = ref(false)
const selected = ref<any>(null)
const amount = ref<number | null>(null)
const accountId = ref('')
const form = reactive({
  name: '',
  targetAmount: null as number | null,
  savedAmount: 0,
  monthlyContribution: 0,
  targetDate: '',
  accountId: '',
})
function save() {
  if (!form.name || !form.targetAmount) return
  store.addGoal({
    name: form.name,
    targetAmount: Number(form.targetAmount),
    savedAmount: Number(form.savedAmount) || 0,
    monthlyContribution: Number(form.monthlyContribution) || 0,
    targetDate: form.targetDate || undefined,
    accountId: form.accountId || undefined,
  })
  dialog.value = false
}
function open(g: any) {
  selected.value = g
  amount.value = g.monthlyContribution || null
  accountId.value = g.accountId || ''
  contributeDialog.value = true
}
function contribute() {
  if (selected.value && amount.value) {
    store.contributeGoal(selected.value.id, Number(amount.value), accountId.value || undefined)
    contributeDialog.value = false
  }
}
</script>
<template>
  <v-container fluid class="pa-5 pa-md-8 page-shell"
    ><div class="d-flex justify-space-between align-end mb-6">
      <div>
        <h1 class="text-h4 font-weight-bold">Metas</h1>
        <div class="muted">Convierte “quiero ahorrar” en objetivos medibles y alcanzables.</div>
      </div>
      <v-btn color="primary" prepend-icon="mdi-plus" @click="dialog = true">Nueva meta</v-btn>
    </div>
    <v-row
      ><v-col v-for="g in store.goals" :key="g.id" cols="12" md="6"
        ><v-card class="finance-card pa-5"
          ><div class="d-flex justify-space-between">
            <div>
              <div class="text-h6 font-weight-bold">{{ g.name }}</div>
              <div class="muted">Meta {{ formatCurrency(g.targetAmount) }}</div>
            </div>
            <v-chip :color="g.completed ? 'success' : 'primary'" variant="tonal"
              >{{ Math.min(100, Math.round((g.savedAmount / g.targetAmount) * 100)) }}%</v-chip
            >
          </div>
          <div class="text-h5 font-weight-bold mt-5">{{ formatCurrency(g.savedAmount) }}</div>
          <div class="muted">Faltan {{ formatCurrency(Math.max(0, g.targetAmount - g.savedAmount)) }}</div>
          <v-progress-linear
            class="my-4"
            rounded
            height="10"
            :model-value="Math.min(100, (g.savedAmount / g.targetAmount) * 100)"
          />
          <div v-if="g.monthlyContribution" class="muted text-body-2">
            Aporte planeado: {{ formatCurrency(g.monthlyContribution) }}/mes
          </div>
          <v-btn block class="mt-4" color="primary" variant="tonal" :disabled="g.completed" @click="open(g)"
            >Registrar aporte</v-btn
          ></v-card
        ></v-col
      ></v-row
    ><v-dialog v-model="dialog" max-width="580"
      ><v-card class="pa-5"
        ><div class="text-h6 font-weight-bold mb-4">Nueva meta</div>
        <v-text-field v-model="form.name" label="¿Para qué estás ahorrando?" variant="outlined" /><v-text-field
          v-model.number="form.targetAmount"
          type="number"
          label="Valor de la meta"
          prefix="$"
          variant="outlined"
        /><v-text-field
          v-model.number="form.savedAmount"
          type="number"
          label="Ya tengo ahorrado"
          prefix="$"
          variant="outlined"
        /><v-text-field
          v-model.number="form.monthlyContribution"
          type="number"
          label="Aporte mensual deseado"
          prefix="$"
          variant="outlined"
        /><v-text-field
          v-model="form.targetDate"
          type="date"
          label="Fecha objetivo (opcional)"
          variant="outlined"
        /><v-select
          v-model="form.accountId"
          :items="store.accounts"
          item-title="name"
          item-value="id"
          label="Cuenta desde donde aportarás"
          variant="outlined"
          clearable
        />
        <div class="d-flex justify-end ga-2">
          <v-btn variant="text" @click="dialog = false">Cancelar</v-btn
          ><v-btn color="primary" @click="save">Guardar</v-btn>
        </div></v-card
      ></v-dialog
    ><v-dialog v-model="contributeDialog" max-width="480"
      ><v-card class="pa-5"
        ><div class="text-h6 font-weight-bold mb-4">Aportar a {{ selected?.name }}</div>
        <v-text-field v-model.number="amount" type="number" label="Aporte" prefix="$" variant="outlined" /><v-select
          v-model="accountId"
          :items="store.accounts"
          item-title="name"
          item-value="id"
          label="Cuenta de origen"
          variant="outlined"
          clearable
        /><v-alert type="info" variant="tonal" class="mb-4"
          >El aporte se registra como salida hacia tu meta, para que tu disponible real no lo cuente dos veces.</v-alert
        ><v-btn block color="primary" @click="contribute">Confirmar aporte</v-btn></v-card
      ></v-dialog
    ></v-container
  >
</template>
