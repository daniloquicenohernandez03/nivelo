export type TransactionType = 'income' | 'expense' | 'transfer'
export type Frequency = 'weekly' | 'biweekly' | 'monthly' | 'custom'
export type DebtStrategy = 'avalanche' | 'snowball'
export type RecurringType = 'income' | 'expense'
export type IncomeKind = 'salary' | 'independent' | 'freelance' | 'business' | 'commission' | 'other'
export type ExpensePaymentMode = 'manual' | 'automatic_debit' | 'payroll_deduction'
export type PeriodView = 'monthly' | 'biweekly'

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
  recurringId?: string
  date: string
  createdAt: string
  notes?: string
}

export interface DebtPostponement {
  originalDate: string
  newDate: string
  reason?: string
  createdAt: string
}

export interface DebtPayment {
  amount: number
  date: string
  accountId?: string
  createdAt: string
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
  nextDueDate?: string
  postponements?: DebtPostponement[]
  payments?: DebtPayment[]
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
  incomeKind?: IncomeKind
  grossMonthlyAmount?: number
  autoPayrollDeductions?: boolean
  healthRate?: number
  pensionRate?: number
  paymentMode?: ExpensePaymentMode
  payrollApplyTo?: 'first' | 'second' | 'both'
  valueMode?: 'fixed' | 'percentage'
  percentageOfSalary?: number
  linkedDebtId?: string
  postponedOccurrences?: Record<string, string>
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
  periodView: PeriodView
  selectedPeriodDate: string
}

export interface FinanceBackup {
  app: 'Nivelo'
  version: 3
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
