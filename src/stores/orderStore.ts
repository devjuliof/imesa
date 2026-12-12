import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'
import type { CartItem, Order, PublicOrderItem } from '../types'

export interface SentOrder {
  id: string // This is the real orderId from the API
  items: CartItem[]
  totalCents: number
  sentAt: string
  status: 'pending' | 'preparing' | 'ready' | 'delivered' | 'canceled'
  serverItems?: PublicOrderItem[]
}

export interface AddSentOrderInput {
  id: string // Real orderId from API
  items: CartItem[]
  totalCents: number
  status: 'pending' | 'preparing' | 'ready' | 'delivered'
}

interface OrderState {
  sentOrders: SentOrder[]
  tableNumber: string | null
  customerName: string | null
  customerPhone: string | null
}

interface OrderActions {
  addSentOrder: (order: AddSentOrderInput) => void
  syncOrder: (orderId: string, snapshot: Pick<Order, 'status' | 'totalCents' | 'items'>) => void
  clearAllOrders: () => void
  getComandaTotal: () => number
  getAllItems: () => (CartItem | PublicOrderItem)[]
  getOrderIds: () => string[]
  setTableNumber: (tableNumber: string) => void
  setCustomerInfo: (name: string, phone: string) => void
}

type OrderStore = OrderState & OrderActions

export const useOrderStore = create<OrderStore>()(
  persist(
    (set, get) => ({
      sentOrders: [],
      tableNumber: null,
      customerName: null,
      customerPhone: null,

      addSentOrder: (order: AddSentOrderInput) => {
        const newOrder: SentOrder = {
          ...order,
          sentAt: new Date().toISOString(),
        }
        set((state) => ({
          sentOrders: [...state.sentOrders, newOrder],
        }))
      },

      syncOrder: (orderId, snapshot) => {
        const isCanceled = snapshot.status === 'canceled'
        const serverItems = snapshot.items
        const hasItemDetails = serverItems?.every(
          (item) => typeof item.id === 'string' && Array.isArray(item.additionals)
        )
        if (!isCanceled && !hasItemDetails) return

        set((state) => ({
          sentOrders: state.sentOrders.map((order) =>
            order.id === orderId
              ? {
                  ...order,
                  status: isCanceled ? 'canceled' : order.status,
                  totalCents: snapshot.totalCents,
                  serverItems: hasItemDetails ? serverItems : order.serverItems,
                }
              : order
          ),
        }))
      },

      clearAllOrders: () => {
        set({ sentOrders: [], tableNumber: null, customerName: null, customerPhone: null })
      },

      getComandaTotal: () => {
        const { sentOrders } = get()
        return sentOrders.reduce(
          (total, order) => total + (order.status === 'canceled' ? 0 : order.totalCents),
          0
        )
      },

      getAllItems: () => {
        const { sentOrders } = get()
        return sentOrders.flatMap<CartItem | PublicOrderItem>(
          (order) => order.status === 'canceled' ? [] : order.serverItems ?? order.items
        )
      },

      getOrderIds: () => {
        const { sentOrders } = get()
        return sentOrders.filter((order) => order.status !== 'canceled').map((order) => order.id)
      },

      setTableNumber: (tableNumber) => {
        set({ tableNumber })
      },

      setCustomerInfo: (name, phone) => {
        set({ customerName: name, customerPhone: phone })
      },
    }),
    {
      name: 'order-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
)
