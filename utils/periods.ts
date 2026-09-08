import type { Frequency, PeriodView, RecurringItem } from '~/types/finance'

export interface DateRange {
  start: string
  end: string
  label: string
}

const pad = (value: number) => String(value).padStart(2, '0')
const iso = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

export function getPeriodRange(referenceDate: string | Date, view: PeriodView): DateRange {
  const source =
    typeof referenceDate === 'string' ? new Date(`${referenceDate.slice(0, 10)}T12:00:00`) : new Date(referenceDate)
  const year = source.getFullYear()
  const month = source.getMonth()
  const lastDay = new Date(year, month + 1, 0).getDate()
  const monthName = new Intl.DateTimeFormat('es-CO', { month: 'long', year: 'numeric' }).format(source)

  if (view === 'biweekly') {
    const firstHalf = source.getDate() <= 15
    const startDay = firstHalf ? 1 : 16
    const endDay = firstHalf ? 15 : lastDay
    return {
      start: iso(new Date(year, month, startDay)),
      end: iso(new Date(year, month, endDay)),
      label: `${firstHalf ? '1.ª' : '2.ª'} quincena · ${monthName}`,
    }
  }

  return {
    start: iso(new Date(year, month, 1)),
    end: iso(new Date(year, month, lastDay)),
    label: monthName.charAt(0).toUpperCase() + monthName.slice(1),
  }
}

export function isDateInRange(date: string, range: DateRange) {
  return date >= range.start && date <= range.end
}

export function daysInclusive(range: DateRange) {
  const start = new Date(`${range.start}T12:00:00`).getTime()
  const end = new Date(`${range.end}T12:00:00`).getTime()
  return Math.max(1, Math.round((end - start) / 86_400_000) + 1)
}

function safeDay(year: number, month: number, day: number) {
  const last = new Date(year, month + 1, 0).getDate()
  return Math.min(Math.max(1, day), last)
}

export function occurrenceDatesForMonth(item: RecurringItem, referenceDate: string | Date): string[] {
  const source = typeof referenceDate === 'string' ? new Date(`${referenceDate.slice(0, 10)}T12:00:00`) : referenceDate
  const year = source.getFullYear()
  const month = source.getMonth()
  const lastDay = new Date(year, month + 1, 0).getDate()

  const make = (day: number) => iso(new Date(year, month, safeDay(year, month, day)))

  if (item.frequency === 'biweekly') {
    return [make(item.dayOfMonth || 15), make(item.dayOfMonthSecond || 30)]
  }

  if (item.frequency === 'weekly') {
    const dates: string[] = []
    const startDay = safeDay(year, month, item.dayOfMonth || 1)
    for (let day = startDay; day <= lastDay; day += 7) dates.push(make(day))
    return dates
  }

  return [make(item.dayOfMonth || 1)]
}

export function recurringOccurrencesInRange(item: RecurringItem, range: DateRange) {
  if (!item.active) return []
  const months = new Set([range.start.slice(0, 7), range.end.slice(0, 7)])
  return [...months]
    .flatMap((month) => occurrenceDatesForMonth(item, `${month}-01`))
    .filter((date) => isDateInRange(date, range))
    .sort()
}

export function frequencyLabel(frequency: Frequency) {
  return {
    weekly: 'Semanal',
    biweekly: 'Quincenal',
    monthly: 'Mensual',
    custom: 'Personalizada',
  }[frequency]
}

export function effectiveOccurrenceDate(item: RecurringItem, originalDate: string) {
  return item.postponedOccurrences?.[originalDate] || originalDate
}

export function recurringOccurrenceAmount(item: RecurringItem, occurrenceDate: string, allItems: RecurringItem[] = []) {
  if (item.type === 'income' && item.incomeKind === 'salary' && item.grossMonthlyAmount) {
    const health = item.autoPayrollDeductions ? (item.healthRate ?? 4) / 100 : 0
    const pension = item.autoPayrollDeductions ? (item.pensionRate ?? 4) / 100 : 0
    const payroll = allItems.filter((x) => x.active && x.type === 'expense' && x.paymentMode === 'payroll_deduction')
    const day = Number(occurrenceDate.slice(8, 10))
    const half: 'first' | 'second' = day <= 15 ? 'first' : 'second'
    const grossOccurrence =
      item.frequency === 'biweekly'
        ? item.grossMonthlyAmount / 2
        : item.frequency === 'weekly'
          ? item.grossMonthlyAmount / 4.33
          : item.grossMonthlyAmount
    const statutory = grossOccurrence * (health + pension)
    const payrollAmount = payroll.reduce((sum, x) => {
      if (x.payrollApplyTo && x.payrollApplyTo !== 'both' && x.payrollApplyTo !== half) return sum
      if (x.valueMode === 'percentage') return sum + grossOccurrence * ((x.percentageOfSalary || 0) / 100)
      const fixed = x.amount || 0
      return (
        sum +
        (x.frequency === 'monthly' && item.frequency === 'biweekly' && x.payrollApplyTo === 'both' ? fixed / 2 : fixed)
      )
    }, 0)
    return Math.max(0, grossOccurrence - statutory - payrollAmount)
  }
  return item.amount
}
