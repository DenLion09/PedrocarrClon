import type { Currency } from '@/lib/api'

const dateOnlyFormatter = new Intl.DateTimeFormat('es-CU', {
  dateStyle: 'medium',
  timeZone: 'UTC',
})

/** Formatea una fecha ISO de solo fecha sin desplazarla de zona horaria. */
export function formatDateOnly(value: string): string {
  const [year, month, day] = value.split('-').map(Number)
  if (!year || !month || !day) return value
  return dateOnlyFormatter.format(new Date(Date.UTC(year, month - 1, day)))
}

export function formatMoney(value: string | number, currency: Currency): string {
  const amount = typeof value === 'string' ? Number(value) : value
  return new Intl.NumberFormat('es-CU', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0)
}
