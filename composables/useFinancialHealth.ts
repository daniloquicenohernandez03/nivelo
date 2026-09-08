export const useFinancialHealth = () => {
  const store = useFinanceStore()
  const score = computed(() => {
    const income = store.currentMonthIncome
    if (!income) return 0
    const expenseRatio = store.currentMonthExpenses / income
    const debtRatio = store.monthlyDebtMinimum / income
    const savings = store.currentMonthTransactions
      .filter((t) => t.type === 'expense' && ['future', 'goals'].includes(t.categoryId || ''))
      .reduce((s, t) => s + t.amount, 0)
    const savingsRatio = savings / income
    let points = 100
    if (expenseRatio > 1) points -= 35
    else if (expenseRatio > 0.9) points -= 20
    else if (expenseRatio > 0.8) points -= 10
    if (debtRatio > 0.4) points -= 25
    else if (debtRatio > 0.3) points -= 15
    else if (debtRatio > 0.2) points -= 8
    if (savingsRatio < 0.05) points -= 15
    else if (savingsRatio < 0.1) points -= 8
    if (store.totalCash < Math.max(1, store.currentMonthExpenses * 0.5)) points -= 10
    return Math.max(0, Math.min(100, Math.round(points)))
  })
  const label = computed(() =>
    score.value >= 85
      ? 'Excelente'
      : score.value >= 70
        ? 'Buena'
        : score.value >= 50
          ? 'En progreso'
          : 'Necesita atención',
  )
  const recommendations = computed(() => {
    const out: string[] = []
    const income = store.currentMonthIncome
    if (!income) return ['Registra tus ingresos del mes para poder construir recomendaciones personalizadas.']
    if (store.currentMonthExpenses > income)
      out.push('Tus gastos superan tus ingresos este mes. Prioriza obligaciones y pausa gastos no esenciales.')
    if (store.monthlyDebtMinimum / income > 0.3)
      out.push(
        'Tus cuotas de deuda consumen una parte importante del ingreso. Evita adquirir nuevas cuotas y acelera la deuda prioritaria.',
      )
    if (store.totalCash < store.currentMonthExpenses)
      out.push(
        'Tu colchón disponible todavía es bajo. Construye primero un fondo de emergencia de al menos un mes de gastos.',
      )
    if (!store.goals.length)
      out.push('Crea una meta concreta de ahorro. Tener un objetivo hace más fácil separar dinero antes de gastarlo.')
    if (!out.length)
      out.push(
        'Vas en una estructura saludable. Mantén tus obligaciones al día y aumenta gradualmente el ahorro o los abonos extra a deuda.',
      )
    return out
  })
  return { score, label, recommendations }
}
