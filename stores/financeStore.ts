import { defineStore } from 'pinia'
import type {
  Account,
  BudgetMethod,
  Debt,
  FinanceBackup,
  FinanceSettings,
  Goal,
  RecurringItem,
  Transaction,
} from '~/types/finance'
import { defaultBudgetMethods } from '~/utils/budgetMethods'
import { recurringOccurrenceAmount } from '~/utils/periods'

const STORAGE_KEY = 'mi-plata-data-v2'

function cloneDefaults() {
  return JSON.parse(JSON.stringify(defaultBudgetMethods)) as BudgetMethod[]
}
function uid() {
  return crypto.randomUUID()
}
function today() {
  return new Date().toISOString().slice(0, 10)
}
function monthKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}
function pad(value: number) {
  return String(value).padStart(2, '0')
}
function isoDate(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}
function safeDueDate(year: number, month: number, dueDay: number) {
  const lastDay = new Date(year, month + 1, 0).getDate()
  return isoDate(new Date(year, month, Math.min(Math.max(1, dueDay), lastDay)))
}
function initialDebtDueDate(dueDay: number) {
  const now = new Date()
  const current = safeDueDate(now.getFullYear(), now.getMonth(), dueDay)
  if (current >= today()) return current
  return safeDueDate(now.getFullYear(), now.getMonth() + 1, dueDay)
}
function nextDebtDueDate(currentDate: string, dueDay: number) {
  const current = new Date(`${currentDate}T12:00:00`)
  return safeDueDate(current.getFullYear(), current.getMonth() + 1, dueDay)
}

const defaultSettings: FinanceSettings = {
  currency: 'COP',
  selectedBudgetMethodId: '50-30-20',
  debtStrategy: 'avalanche',
  emergencyFundMonths: 3,
  paydayReserveDays: 30,
  periodView: 'biweekly',
  selectedPeriodDate: new Date().toISOString().slice(0, 10),
}

export const useFinanceStore = defineStore('finance', {
  state: () => ({
    transactions: [] as Transaction[],
    budgetMethods: cloneDefaults(),
    accounts: [] as Account[],
    debts: [] as Debt[],
    recurringItems: [] as RecurringItem[],
    goals: [] as Goal[],
    settings: { ...defaultSettings } as FinanceSettings,
    initialized: false,
  }),
  getters: {
    selectedBudgetMethod(state): BudgetMethod | undefined {
      return state.budgetMethods.find((m) => m.id === state.settings.selectedBudgetMethodId)
    },
    currentMonthTransactions(state): Transaction[] {
      const key = monthKey()
      return state.transactions.filter((t) => t.date.startsWith(key))
    },
    currentMonthIncome(): number {
      return this.currentMonthTransactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0)
    },
    currentMonthExpenses(): number {
      return this.currentMonthTransactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
    },
    currentMonthBalance(): number {
      return this.currentMonthIncome - this.currentMonthExpenses
    },
    totalDebt(state): number {
      return state.debts.filter((d) => !d.paid).reduce((s, d) => s + d.balance, 0)
    },
    monthlyDebtMinimum(state): number {
      return state.debts.filter((d) => !d.paid).reduce((s, d) => s + Math.min(d.minimumPayment, d.balance), 0)
    },
    totalGoalSavings(state): number {
      return state.goals.reduce((s, g) => s + g.savedAmount, 0)
    },
    accountBalances(state): Record<string, number> {
      const result: Record<string, number> = {}
      for (const a of state.accounts) result[a.id] = a.initialBalance
      for (const t of state.transactions) {
        if (t.type === 'income' && t.accountId) result[t.accountId] = (result[t.accountId] || 0) + t.amount
        if (t.type === 'expense' && t.accountId) result[t.accountId] = (result[t.accountId] || 0) - t.amount
        if (t.type === 'transfer') {
          if (t.accountId) result[t.accountId] = (result[t.accountId] || 0) - t.amount
          if (t.destinationAccountId) result[t.destinationAccountId] = (result[t.destinationAccountId] || 0) + t.amount
        }
      }
      return result
    },
    totalCash(): number {
      return Object.values(this.accountBalances).reduce((s, v) => s + v, 0)
    },
    netWorth(): number {
      return this.totalCash + this.totalGoalSavings - this.totalDebt
    },
    essentialMonthlySpend(): number {
      const method = this.selectedBudgetMethod
      const ids = new Set(
        method?.categories.filter((c) => ['needs', 'expenses'].includes(c.id)).map((c) => c.id) ?? ['needs'],
      )
      return this.currentMonthTransactions
        .filter((t) => t.type === 'expense' && t.categoryId && ids.has(t.categoryId))
        .reduce((s, t) => s + t.amount, 0)
    },
    emergencyFundTarget(): number {
      return Math.max(this.essentialMonthlySpend, this.currentMonthIncome * 0.5) * this.settings.emergencyFundMonths
    },
    upcomingRecurring(state): RecurringItem[] {
      return state.recurringItems.filter((r) => r.active)
    },
  },
  actions: {
    initialize() {
      if (!import.meta.client || this.initialized) return
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('mi-plata-data-v1')
      if (raw) {
        try {
          const data = JSON.parse(raw)
          this.transactions = data.transactions ?? []
          this.budgetMethods = data.budgetMethods ?? data.methods ?? cloneDefaults()
          this.accounts = data.accounts ?? []
          this.debts = (data.debts ?? []).map((debt: Debt) => ({
            ...debt,
            nextDueDate: debt.nextDueDate || initialDebtDueDate(debt.dueDay),
            postponements: debt.postponements ?? [],
            payments: debt.payments ?? [],
          }))
          this.recurringItems = data.recurringItems ?? []
          this.goals = data.goals ?? []
          this.settings = {
            ...defaultSettings,
            ...(data.settings ?? {}),
            selectedBudgetMethodId: data.settings?.selectedBudgetMethodId ?? data.selectedMethodId ?? '50-30-20',
          }
        } catch (e) {
          console.error('No fue posible cargar Nivelo', e)
        }
      }
      this.initialized = true
      this.save()
    },
    save() {
      if (!import.meta.client) return
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          transactions: this.transactions,
          budgetMethods: this.budgetMethods,
          accounts: this.accounts,
          debts: this.debts,
          recurringItems: this.recurringItems,
          goals: this.goals,
          settings: this.settings,
        }),
      )
    },
    addTransaction(payload: Omit<Transaction, 'id' | 'createdAt'>) {
      this.transactions.unshift({ ...payload, id: uid(), createdAt: new Date().toISOString() })
      this.save()
    },
    deleteTransaction(id: string) {
      this.transactions = this.transactions.filter((t) => t.id !== id)
      this.save()
    },
    addAccount(payload: Omit<Account, 'id' | 'createdAt'>) {
      this.accounts.push({ ...payload, id: uid(), createdAt: new Date().toISOString() })
      this.save()
    },
    deleteAccount(id: string) {
      this.accounts = this.accounts.filter((a) => a.id !== id)
      this.save()
    },
    addDebt(payload: Omit<Debt, 'id' | 'createdAt' | 'paid'>) {
      this.debts.push({
        ...payload,
        id: uid(),
        createdAt: new Date().toISOString(),
        paid: payload.balance <= 0,
        nextDueDate: payload.nextDueDate || initialDebtDueDate(payload.dueDay),
        postponements: payload.postponements ?? [],
        payments: payload.payments ?? [],
      })
      this.save()
    },
    updateDebt(id: string, payload: Partial<Debt>) {
      const debt = this.debts.find((d) => d.id === id)
      if (!debt) return
      const oldDueDay = debt.dueDay
      Object.assign(debt, payload)
      if (payload.dueDay && payload.dueDay !== oldDueDay && !payload.nextDueDate) {
        const base = debt.nextDueDate ? new Date(`${debt.nextDueDate}T12:00:00`) : new Date()
        debt.nextDueDate = safeDueDate(base.getFullYear(), base.getMonth(), payload.dueDay)
      }
      debt.paid = debt.balance <= 0
      this.save()
    },
    postponeDebt(id: string, newDate: string, reason?: string) {
      const debt = this.debts.find((d) => d.id === id)
      if (!debt || debt.paid || !newDate) return
      const originalDate = debt.nextDueDate || initialDebtDueDate(debt.dueDay)
      debt.postponements = debt.postponements ?? []
      debt.postponements.push({
        originalDate,
        newDate,
        reason: reason?.trim() || undefined,
        createdAt: new Date().toISOString(),
      })
      debt.nextDueDate = newDate
      debt.dueDay = Number(newDate.slice(8, 10))
      this.save()
    },
    payDebt(debtId: string, amount: number, accountId?: string) {
      const debt = this.debts.find((d) => d.id === debtId)
      if (!debt || amount <= 0) return
      const payment = Math.min(amount, debt.balance)
      debt.balance = Math.max(0, debt.balance - payment)
      debt.paid = debt.balance === 0
      debt.payments = debt.payments ?? []
      debt.payments.push({ amount: payment, date: today(), accountId, createdAt: new Date().toISOString() })
      if (!debt.paid)
        debt.nextDueDate = nextDebtDueDate(debt.nextDueDate || initialDebtDueDate(debt.dueDay), debt.dueDay)
      this.transactions.unshift({
        id: uid(),
        description: `Pago deuda: ${debt.name}`,
        amount: payment,
        type: 'expense',
        categoryId: 'needs',
        subcategory: 'Deudas',
        accountId,
        debtId,
        date: today(),
        createdAt: new Date().toISOString(),
      })
      this.save()
    },
    addRecurring(payload: Omit<RecurringItem, 'id' | 'createdAt' | 'confirmedOccurrences'>) {
      this.recurringItems.push({ ...payload, id: uid(), createdAt: new Date().toISOString(), confirmedOccurrences: [] })
      this.save()
    },
    updateRecurring(id: string, payload: Partial<RecurringItem>) {
      const item = this.recurringItems.find((r) => r.id === id)
      if (!item) return
      Object.assign(item, payload)
      this.save()
    },
    postponeRecurring(id: string, originalDate: string, newDate: string) {
      const item = this.recurringItems.find((r) => r.id === id)
      if (!item) return
      item.postponedOccurrences = item.postponedOccurrences || {}
      item.postponedOccurrences[originalDate] = newDate
      this.save()
    },
    confirmRecurring(id: string, occurrenceDate?: string, originalOccurrenceDate?: string) {
      const item = this.recurringItems.find((r) => r.id === id)
      if (!item) return
      const date = occurrenceDate || today()
      const occurrenceKey = originalOccurrenceDate || date
      item.confirmedOccurrences = item.confirmedOccurrences || []
      if (item.confirmedOccurrences.includes(occurrenceKey)) return
      const amount = recurringOccurrenceAmount(item, date, this.recurringItems)
      this.transactions.unshift({
        id: uid(),
        description: item.name,
        amount,
        type: item.type,
        categoryId: item.categoryId,
        accountId: item.accountId,
        recurringId: item.id,
        date,
        createdAt: new Date().toISOString(),
      })
      item.confirmedOccurrences.push(occurrenceKey)
      if (item.linkedDebtId && item.paymentMode === 'payroll_deduction') {
        const debt = this.debts.find((d) => d.id === item.linkedDebtId)
        if (debt) {
          debt.balance = Math.max(0, debt.balance - amount)
          debt.paid = debt.balance === 0
        }
      }
      this.save()
    },
    deleteRecurring(id: string) {
      this.recurringItems = this.recurringItems.filter((r) => r.id !== id)
      this.save()
    },
    addGoal(payload: Omit<Goal, 'id' | 'createdAt' | 'completed'>) {
      this.goals.push({
        ...payload,
        id: uid(),
        createdAt: new Date().toISOString(),
        completed: payload.savedAmount >= payload.targetAmount,
      })
      this.save()
    },
    contributeGoal(goalId: string, amount: number, accountId?: string) {
      const goal = this.goals.find((g) => g.id === goalId)
      if (!goal || amount <= 0) return
      const contribution = Math.min(amount, Math.max(0, goal.targetAmount - goal.savedAmount))
      goal.savedAmount += contribution
      goal.completed = goal.savedAmount >= goal.targetAmount
      this.transactions.unshift({
        id: uid(),
        description: `Aporte meta: ${goal.name}`,
        amount: contribution,
        type: 'expense',
        categoryId: 'future',
        subcategory: 'Ahorro',
        accountId,
        goalId,
        date: today(),
        createdAt: new Date().toISOString(),
      })
      this.save()
    },
    createCustomBudget(method: BudgetMethod) {
      this.budgetMethods.push(method)
      this.settings.selectedBudgetMethodId = method.id
      this.save()
    },
    selectBudget(id: string) {
      this.settings.selectedBudgetMethodId = id
      this.save()
    },
    getCategorySpend(categoryId: string) {
      return this.currentMonthTransactions
        .filter((t) => t.type === 'expense' && t.categoryId === categoryId)
        .reduce((s, t) => s + t.amount, 0)
    },
    setPeriodView(view: 'monthly' | 'biweekly') {
      this.settings.periodView = view
      this.save()
    },
    setSelectedPeriodDate(date: string) {
      this.settings.selectedPeriodDate = date
      this.save()
    },
    exportBackup(): FinanceBackup {
      return {
        app: 'Nivelo',
        version: 3,
        exportedAt: new Date().toISOString(),
        data: {
          transactions: this.transactions,
          budgetMethods: this.budgetMethods,
          accounts: this.accounts,
          debts: this.debts,
          recurringItems: this.recurringItems,
          goals: this.goals,
          settings: this.settings,
        },
      }
    },
    importBackup(backup: FinanceBackup) {
      if (!['Nivelo', 'MiPlata'].includes((backup as any)?.app) || !backup.data)
        throw new Error('El archivo no es un respaldo válido de Nivelo.')
      this.transactions = backup.data.transactions ?? []
      this.budgetMethods = backup.data.budgetMethods?.length ? backup.data.budgetMethods : cloneDefaults()
      this.accounts = backup.data.accounts ?? []
      this.debts = (backup.data.debts ?? []).map((debt: Debt) => ({
        ...debt,
        nextDueDate: debt.nextDueDate || initialDebtDueDate(debt.dueDay),
        postponements: debt.postponements ?? [],
        payments: debt.payments ?? [],
      }))
      this.recurringItems = backup.data.recurringItems ?? []
      this.goals = backup.data.goals ?? []
      this.settings = { ...defaultSettings, ...(backup.data.settings ?? {}) }
      this.save()
    },
    clearAll() {
      this.transactions = []
      this.budgetMethods = cloneDefaults()
      this.accounts = []
      this.debts = []
      this.recurringItems = []
      this.goals = []
      this.settings = { ...defaultSettings }
      if (import.meta.client) localStorage.removeItem(STORAGE_KEY)
      this.save()
    },
  },
})
