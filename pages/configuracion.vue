<script setup lang="ts">
import type { FinanceBackup } from '~/types/finance'
const store = useFinanceStore()
onMounted(() => store.initialize())
const snackbar = ref('')
const fileInput = ref<HTMLInputElement | null>(null)
function exportData() {
  if (!import.meta.client) return
  const backup = store.exportBackup()
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `Nivelo-backup-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
  snackbar.value = 'Respaldo descargado.'
}
function triggerImport() {
  fileInput.value?.click()
}
async function importFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  try {
    const text = await file.text()
    store.importBackup(JSON.parse(text) as FinanceBackup)
    snackbar.value = 'Respaldo restaurado correctamente.'
  } catch (err: any) {
    alert(err?.message || 'No fue posible importar el respaldo.')
  } finally {
    input.value = ''
  }
}
function clear() {
  if (
    import.meta.client &&
    confirm('¿Seguro? Esto eliminará toda la información de este navegador. Haz un respaldo antes.')
  ) {
    store.clearAll()
    snackbar.value = 'Datos eliminados.'
  }
}
</script>
<template>
  <v-container fluid class="pa-5 pa-md-8 page-shell narrow"
    ><h1 class="text-h4 font-weight-bold">Configuración y respaldo</h1>
    <div class="muted mb-7">
      Tus datos viven en este dispositivo. El respaldo es la forma de llevarlos a otro navegador o celular.
    </div>
    <v-card class="finance-card pa-6 mb-5"
      ><div class="d-flex align-start ga-4">
        <v-avatar color="primary" variant="tonal"><v-icon>mdi-cloud-download-outline</v-icon></v-avatar>
        <div>
          <div class="text-h6 font-weight-bold">Respaldo portable</div>
          <div class="muted mt-1">
            Descarga un archivo JSON con todo: cuentas, movimientos, deudas, recurrentes, metas y configuración. En tu
            celular abre esta misma app y usa “Restaurar respaldo”.
          </div>
        </div>
      </div>
      <div class="d-flex flex-wrap ga-3 mt-5">
        <v-btn color="primary" prepend-icon="mdi-download" @click="exportData">Descargar respaldo</v-btn
        ><v-btn variant="outlined" prepend-icon="mdi-upload" @click="triggerImport">Restaurar respaldo</v-btn
        ><input
          ref="fileInput"
          type="file"
          accept="application/json,.json"
          class="d-none"
          @change="importFile"
        /></div></v-card
    ><v-card class="finance-card pa-6 mb-5"
      ><div class="text-h6 font-weight-bold">Preferencias financieras</div>
      <v-select
        v-model="store.settings.debtStrategy"
        class="mt-4"
        :items="[
          { title: 'Avalancha: mayor interés primero', value: 'avalanche' },
          { title: 'Bola de nieve: menor saldo primero', value: 'snowball' },
        ]"
        label="Estrategia de deuda"
        variant="outlined"
        @update:model-value="store.save()" /><v-text-field
        v-model.number="store.settings.emergencyFundMonths"
        type="number"
        min="1"
        max="12"
        label="Meses objetivo para fondo de emergencia"
        variant="outlined"
        @change="store.save()" /></v-card
    ><v-card class="finance-card pa-6"
      ><div class="text-h6 font-weight-bold">Privacidad y costo</div>
      <div class="muted mt-2">• Sin cuenta de usuario.</div>
      <div class="muted mt-1">• Sin backend.</div>
      <div class="muted mt-1">• Sin suscripción.</div>
      <div class="muted mt-1">• Sin enviar tus movimientos a servidores externos.</div>
      <v-divider class="my-5" /><v-btn color="error" variant="tonal" prepend-icon="mdi-delete-outline" @click="clear"
        >Borrar todos los datos</v-btn
      ></v-card
    ><v-snackbar
      :model-value="!!snackbar"
      color="success"
      @update:model-value="
        (v) => {
          if (!v) snackbar = ''
        }
      "
      >{{ snackbar }}</v-snackbar
    ></v-container
  >
</template>
