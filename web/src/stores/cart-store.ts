import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface CartItem {
  productId: string
  productName: string
  unitId: string
  unitName: string
  unitPrice: number
  quantity: number
  /** Tồn kho tại thời điểm thêm vào giỏ; undefined với giỏ cũ đã lưu trong localStorage. */
  stock?: number
}

export type DiscountType = 'amount' | 'percent'

interface CartState {
  items: CartItem[]
  discountType: DiscountType
  discountValue: number
  /** Trả về false nếu thêm sẽ vượt tồn kho. */
  addItem: (item: Omit<CartItem, 'quantity'>) => boolean
  removeItem: (productId: string) => void
  updateQuantity: (productId: string, quantity: number) => void
  updatePrice: (productId: string, price: number) => void
  setDiscount: (type: DiscountType, value: number) => void
  clearCart: () => void
  getSubtotal: () => number
  getDiscountAmount: () => number
  getTotal: () => number
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      discountType: 'amount',
      discountValue: 0,

      addItem: (item) => {
        const existing = get().items.find((i) => i.productId === item.productId)
        const nextQty = (existing?.quantity ?? 0) + 1
        if (item.stock !== undefined && nextQty > item.stock) return false

        set((state) => ({
          items: existing
            ? state.items.map((i) =>
                i.productId === item.productId ? { ...i, quantity: nextQty, stock: item.stock } : i,
              )
            : [...state.items, { ...item, quantity: 1 }],
        }))
        return true
      },

      removeItem: (productId) => {
        set((state) => ({ items: state.items.filter((i) => i.productId !== productId) }))
      },

      updateQuantity: (productId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(productId)
          return
        }
        set((state) => ({
          items: state.items.map((i) =>
            i.productId === productId
              ? { ...i, quantity: i.stock !== undefined ? Math.min(quantity, i.stock) : quantity }
              : i,
          ),
        }))
      },

      updatePrice: (productId, price) => {
        if (price <= 0) return
        set((state) => ({
          items: state.items.map((i) => (i.productId === productId ? { ...i, unitPrice: price } : i)),
        }))
      },

      setDiscount: (type, value) => {
        set({ discountType: type, discountValue: value })
      },

      clearCart: () => {
        set({ items: [], discountType: 'amount', discountValue: 0 })
      },

      getSubtotal: () => {
        return get().items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0)
      },

      getDiscountAmount: () => {
        const { discountType, discountValue, getSubtotal } = get()
        if (discountType === 'percent') {
          return Math.round((getSubtotal() * discountValue) / 100)
        }
        return discountValue
      },

      getTotal: () => {
        return Math.max(0, get().getSubtotal() - get().getDiscountAmount())
      },
    }),
    { name: 'pharma-cart' },
  ),
)
