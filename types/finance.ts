export type TransactionType = 'income' | 'expense' | 'transfer'
export type Frequency = 'weekly' | 'biweekly' | 'monthly' | 'custom'
export type DebtStrategy = 'avalanche' | 'snowball'
export type RecurringType = 'income' | 'expense'

export interface BudgetCategory {
  id: string
  name: string
  percentage: number
  description?: string
  examples?: string[]
}

export interface BudgetMethod {
  id: string
  name: string
  description: string
  custom: boolean
  recommendedFor?: string
  categories: BudgetCategory[]
}

export interface Account {
  id: string
  name: string
  type: 'bank' | 'wallet' | 'cash' | 'savings' | 'other'
  initialBalance: number
  createdAt: string
}

export interface Transaction {
  id: string
  description: string
  amount: number
  type: TransactionType
  categoryId?: string
  subcategory?: string
  accountId?: string
  destinationAccountId?: string
  debtId?: string
  goalId?: string
  date: string
  createdAt: string
  notes?: string
}

export interface Debt {
  id: string
  name: string
  creditor?: string
  originalAmount: number
  balance: number
  interestRateMonthly?: number
  minimumPayment: number
  dueDay: number
  accountId?: string
  createdAt: string
  notes?: string
  paid: boolean
}

export interface RecurringItem {
  id: string
  name: string
  amount: number
  type: RecurringType
  frequency: Frequency
  dayOfMonth?: number
  dayOfMonthSecond?: number
  categoryId?: string
  accountId?: string
  active: boolean
  confirmedOccurrences?: string[]
  createdAt: string
}

export interface Goal {
  id: string
  name: string
  targetAmount: number
  savedAmount: number
  monthlyContribution: number
  targetDate?: string
  accountId?: string
  createdAt: string
  completed: boolean
}

export interface FinanceSettings {
  currency: 'COP'
  selectedBudgetMethodId: string
  debtStrategy: DebtStrategy
  emergencyFundMonths: number
  paydayReserveDays: number
}

export interface FinanceBackup {
  app: 'MiPlata'
  version: 2
  exportedAt: string
  data: {
    transactions: Transaction[]
    budgetMethods: BudgetMethod[]
    accounts: Account[]
    debts: Debt[]
    recurringItems: RecurringItem[]
    goals: Goal[]
    settings: FinanceSettings
  }
}
