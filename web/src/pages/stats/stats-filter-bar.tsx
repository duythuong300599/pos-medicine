import { cn } from '@/lib/utils'
import { DateRangeInputs } from '@/components/date-range-inputs'
import type { CustomDateRange } from '@/lib/custom-date-range'
import type { StatsDateFilter } from '@/lib/dashboard-utils'

interface StatsFilterBarProps {
  value: StatsDateFilter
  onChange: (filter: StatsDateFilter) => void
  customRange: CustomDateRange
  onCustomRangeChange: (range: CustomDateRange) => void
}

const filters: { label: string; value: StatsDateFilter }[] = [
  { label: 'Hôm nay', value: 'today' },
  { label: '7 ngày', value: '7days' },
  { label: '30 ngày', value: '30days' },
  { label: 'Tháng này', value: 'month' },
  { label: 'Chọn ngày', value: 'custom' },
]

export function StatsFilterBar({ value, onChange, customRange, onCustomRangeChange }: StatsFilterBarProps) {
  return (
    <div className="border-b px-6 py-3 space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {filters.map((f) => (
          <button
            key={f.value}
            onClick={() => onChange(f.value)}
            className={cn(
              'rounded-full px-3 py-1 text-xs font-medium transition-colors',
              value === f.value
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-muted/80',
            )}
          >
            {f.label}
          </button>
        ))}
      </div>
      {value === 'custom' && <DateRangeInputs value={customRange} onChange={onCustomRangeChange} />}
    </div>
  )
}
