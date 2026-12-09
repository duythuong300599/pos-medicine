import { toDateInputValue, type CustomDateRange } from '@/lib/custom-date-range'

interface DateRangeInputsProps {
  value: CustomDateRange
  onChange: (range: CustomDateRange) => void
}

const inputClass =
  'h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring'

/**
 * Hai ô chọn ngày Từ / Đến, độc lập với nhau. Chọn một ngày cụ thể: đặt Từ = Đến.
 * Chỉ tự điều chỉnh ô còn lại khi khoảng bị đảo ngược, để luôn giữ Từ <= Đến.
 */
export function DateRangeInputs({ value, onChange }: DateRangeInputsProps) {
  const today = toDateInputValue(new Date())

  const handleFromChange = (from: string) => {
    if (!from) return // người dùng bấm xoá → giữ giá trị cũ
    onChange({ from, to: value.to < from ? from : value.to })
  }

  const handleToChange = (to: string) => {
    if (!to) return
    onChange({ from: value.from > to ? to : value.from, to })
  }

  return (
    <div className="grid grid-cols-2 gap-3">
      <label className="space-y-1 text-xs text-muted-foreground">
        <span>Từ ngày</span>
        <input
          type="date"
          value={value.from}
          max={today}
          onChange={(e) => handleFromChange(e.target.value)}
          className={inputClass}
        />
      </label>
      <label className="space-y-1 text-xs text-muted-foreground">
        <span>Đến ngày</span>
        <input
          type="date"
          value={value.to}
          max={today}
          onChange={(e) => handleToChange(e.target.value)}
          className={inputClass}
        />
      </label>
    </div>
  )
}
