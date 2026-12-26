/**
 * Chuẩn hoá chuỗi để so khớp không phân biệt hoa/thường và dấu tiếng Việt:
 * "Thuốc Ho" → "thuoc ho". `đ` không tách được bằng NFD nên phải đổi riêng.
 */
export function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
}
