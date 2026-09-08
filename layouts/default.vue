<script setup lang="ts">
const store = useFinanceStore()
onMounted(() => store.initialize())
const drawer = ref(true)
const items = [
  { title: 'Inicio', icon: 'mdi-view-dashboard-outline', to: '/' },
  { title: 'Plan de pago', icon: 'mdi-cash-check', to: '/plan-pago' },
  { title: 'Movimientos', icon: 'mdi-swap-horizontal', to: '/movimientos' },
  { title: 'Cuentas', icon: 'mdi-bank-outline', to: '/cuentas' },
  { title: 'Deudas', icon: 'mdi-credit-card-outline', to: '/deudas' },
  { title: 'Recurrentes', icon: 'mdi-autorenew', to: '/recurrentes' },
  { title: 'Presupuesto', icon: 'mdi-chart-donut', to: '/presupuesto' },
  { title: 'Metas', icon: 'mdi-bullseye-arrow', to: '/metas' },
  { title: 'Salud financiera', icon: 'mdi-heart-pulse', to: '/salud' },
  { title: 'Simulador', icon: 'mdi-calculator-variant-outline', to: '/simulador' },
  { title: 'Historial', icon: 'mdi-calendar-month-outline', to: '/historial' },
  { title: 'Configuración', icon: 'mdi-cog-outline', to: '/configuracion' },
]
</script>
<template>
  <v-app>
    <v-navigation-drawer v-model="drawer" width="280" class="pa-3">
      <div class="d-flex align-center ga-3 px-3 py-4 mb-3">
        <v-avatar color="primary" rounded="lg"><v-icon>mdi-wallet-bifold-outline</v-icon></v-avatar>
        <div>
          <div class="text-h6 font-weight-bold">Nivelo</div>
          <div class="text-caption muted">Tu copiloto financiero</div>
        </div>
      </div>
      <v-list nav density="comfortable"
        ><v-list-item
          v-for="item in items"
          :key="item.to"
          :to="item.to"
          :prepend-icon="item.icon"
          :title="item.title"
          rounded="lg"
      /></v-list>
    </v-navigation-drawer>
    <v-app-bar flat class="px-2 border-b bg-white"
      ><v-app-bar-nav-icon @click="drawer = !drawer" /><v-toolbar-title class="font-weight-bold"
        >Nivelo · Control financiero</v-toolbar-title
      ><v-chip class="d-none d-sm-flex" color="success" variant="tonal" prepend-icon="mdi-shield-lock-outline"
        >100% local</v-chip
      ></v-app-bar
    >
    <v-main><slot /></v-main>
  </v-app>
</template>
