import { format, parse, isValid } from 'date-fns'

/** Khoảng ngày người dùng tự chọn, dạng YYYY-MM-DD (giá trị của input[type=date]). Một ngày cụ thể: from === to. */
export interface CustomDateRange {
  from: string
  to: string
}

const DATE_INPUT_FORMAT = 'yyyy-MM-dd'

export function toDateInputValue(d: Date): string {
  return format(d, DATE_INPUT_FORMAT)
}

export function todayCustomRange(): CustomDateRange {
  const today = toDateInputValue(new Date())
  return { from: today, to: today }
}

/** Đổi sang Date theo giờ local: từ 00:00:00.000 của ngày đầu đến 23:59:59.999 của ngày cuối. null nếu giá trị không hợp lệ. */
export function customRangeToDates(range: CustomDateRange): { from: Date; to: Date } | null {
  const from = parse(range.from, DATE_INPUT_FORMAT, new Date())
  const to = parse(range.to, DATE_INPUT_FORMAT, new Date())
  if (!isValid(from) || !isValid(to) || from > to) return null
  to.setHours(23, 59, 59, 999)
  return { from, to }
}
