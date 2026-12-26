import { useEffect, useState } from 'react'

const CHECK_INTERVAL_MS = 5 * 60 * 1000

/**
 * Cho biết đã có bản web mới hay chưa, bằng cách so version.json (sinh lúc build, luôn lấy mới từ server)
 * với mã phiên bản đang chạy. Kiểm tra khi mở app, khi quay lại app từ nền (app thêm vào màn hình chính
 * thường chỉ bị "đóng băng" chứ không tải lại) và định kỳ 5 phút.
 */
export function useAppUpdateCheck(): boolean {
  const [updateAvailable, setUpdateAvailable] = useState(false)

  useEffect(() => {
    if (__APP_VERSION__ === 'dev') return

    let cancelled = false
    const check = async () => {
      try {
        const res = await fetch(`${import.meta.env.BASE_URL}version.json?t=${Date.now()}`, { cache: 'no-store' })
        if (!res.ok) return
        const { version } = (await res.json()) as { version?: string }
        if (!cancelled && version && version !== __APP_VERSION__) setUpdateAvailable(true)
      } catch {
        // Offline hoặc server trả về không phải JSON: bỏ qua, lần sau kiểm tra lại
      }
    }
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') void check()
    }

    void check()
    const timer = setInterval(check, CHECK_INTERVAL_MS)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      cancelled = true
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [])

  return updateAvailable
}
