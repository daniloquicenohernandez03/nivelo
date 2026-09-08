# Nivelo

Nivelo es un gestor financiero personal hecho con Nuxt, Pinia y Vuetify. Funciona sin backend: toda la información se guarda en `localStorage` y puedes moverla entre dispositivos exportando/importando un respaldo JSON.

## Funciones principales

- Períodos mensuales y quincenales.
- Ingresos esperados mensuales, quincenales y semanales.
- Plan financiero desde el inicio del período, incluso antes de recibir el sueldo.
- Separación entre dinero esperado y dinero realmente recibido.
- Gastos previstos vs. gastos realmente pagados.
- Registro rápido de gastos cotidianos.
- Presupuesto 50/30/20 y otros métodos con explicación y métodos personalizados.
- Deudas con interés opcional, cuotas y estrategias avalancha / bola de nieve.
- Gastos e ingresos recurrentes.
- Cuentas y transferencias.
- Metas de ahorro.
- Salud financiera.
- Historial por mes o por quincena.
- Plan de compra y financiamiento para analizar carros, motos, tecnología u otras compras.
- Backup y restauración JSON.

## Ejecutar

```bash
npm install
npm run dev
```

## Formatear todo el código

```bash
npm run format
```

Para verificar que el código ya está formateado sin modificar archivos:

```bash
npm run format:check
```

## Build

```bash
npm run build
npm run preview
```

## Datos

Los datos se guardan en el navegador. Si abres Nivelo en otro celular o computador, usa **Configuración → Descargar respaldo** y luego **Restaurar respaldo** en el otro dispositivo.
