import { computed } from 'vue'
import {
  daysInclusive,
  effectiveOccurrenceDate,
  getPeriodRange,
  isDateInRange,
  occurrenceDatesForMonth,
  recurringOccurrenceAmount,
} from '~/utils/periods'

export function usePeriodFinance() {
  const store = useFinanceStore()

  const range = computed(() => getPeriodRange(store.settings.selectedPeriodDate, store.settings.periodView))
  const transactions = computed(() => store.transactions.filter((t) => isDateInRange(t.date, range.value)))
  const actualIncome = computed(() =>
    transactions.value.filter((t) => t.type === 'income').reduce((sum, t) => sum + t.amount, 0),
  )
  const actualExpenses = computed(() =>
    transactions.value.filter((t) => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0),
  )

  const expectedRecurring = computed(() =>
    store.recurringItems
      .filter((item) => item.active)
      .flatMap((item) => {
        const months = new Set([range.value.start.slice(0, 7), range.value.end.slice(0, 7)])
        return [...months]
          .flatMap((month) => occurrenceDatesForMonth(item, `${month}-01`))
          .map((originalDate) => ({
            item,
            originalDate,
            date: effectiveOccurrenceDate(item, originalDate),
            confirmed: item.confirmedOccurrences?.includes(originalDate) ?? false,
          }))
          .filter((x) => isDateInRange(x.date, range.value))
      }),
  )

  const expectedIncome = computed(() => {
    const recurring = expectedRecurring.value
      .filter((x) => x.item.type === 'income')
      .reduce((sum, x) => sum + recurringOccurrenceAmount(x.item, x.date, store.recurringItems), 0)
    const nonRecurringActual = transactions.value
      .filter((t) => t.type === 'income' && !t.recurringId)
      .reduce((sum, t) => sum + t.amount, 0)
    return recurring + nonRecurringActual
  })

  const expectedRecurringExpenses = computed(() =>
    expectedRecurring.value
      .filter((x) => x.item.type === 'expense' && x.item.paymentMode !== 'payroll_deduction')
      .reduce((sum, x) => sum + recurringOccurrenceAmount(x.item, x.date, store.recurringItems), 0),
  )

  const debtDue = computed(() =>
    store.debts
      .filter((debt) => !debt.paid && !!debt.nextDueDate && isDateInRange(debt.nextDueDate, range.value))
      .reduce((sum, debt) => sum + Math.min(debt.minimumPayment, debt.balance), 0),
  )

  const plannedCommitments = computed(() => expectedRecurringExpenses.value + debtDue.value)
  const plannedFree = computed(() => expectedIncome.value - plannedCommitments.value)
  const remainingDays = computed(() => {
    const today = new Date()
    const end = new Date(`${range.value.end}T12:00:00`)
    const start = new Date(`${range.value.start}T12:00:00`)
    if (today < start) return daysInclusive(range.value)
    if (today > end) return 0
    return Math.max(1, Math.ceil((end.getTime() - today.getTime()) / 86_400_000) + 1)
  })
  const dailySafeSpend = computed(() =>
    Math.max(0, (plannedFree.value - actualExpenses.value) / Math.max(1, remainingDays.value)),
  )

  function categorySpent(categoryId: string) {
    return transactions.value
      .filter((t) => t.type === 'expense' && t.categoryId === categoryId)
      .reduce((sum, t) => sum + t.amount, 0)
  }

  return {
    range,
    transactions,
    actualIncome,
    actualExpenses,
    expectedRecurring,
    expectedIncome,
    expectedRecurringExpenses,
    debtDue,
    plannedCommitments,
    plannedFree,
    remainingDays,
    dailySafeSpend,
    categorySpent,
  }
}
