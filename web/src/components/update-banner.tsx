import { Button } from '@/components/ui/button'
import { useAppUpdateCheck } from '@/hooks/use-app-update-check'

/** Thanh thông báo có bản mới; bấm "Cập nhật ngay" để tải lại. Giỏ hàng lưu trong localStorage nên không mất. */
export function UpdateBanner() {
  const updateAvailable = useAppUpdateCheck()
  if (!updateAvailable) return null

  return (
    <div
      role="status"
      className="flex items-center justify-between gap-3 bg-primary px-4 py-2 text-sm text-primary-foreground"
    >
      <span>Có bản cập nhật mới</span>
      <Button size="sm" variant="secondary" className="h-7" onClick={() => window.location.reload()}>
        Cập nhật ngay
      </Button>
    </div>
  )
}
