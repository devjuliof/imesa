import { useOrderStore } from './orderStore'

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
)

const activeItem = {
  id: 'item-1',
  productName: 'Suco',
  quantity: 1,
  totalPriceCents: 1000,
  additionals: [],
  canceledAt: null,
}
const canceledItem = { ...activeItem, id: 'item-2', canceledAt: '2026-12-11T12:00:00Z' }

beforeEach(() => {
  useOrderStore.getState().clearAllOrders()
  useOrderStore.getState().addSentOrder({
    id: 'order-1',
    items: [],
    totalCents: 2000,
    status: 'pending',
  })
})

it('syncs item cancellation and the server total for an existing order', () => {
  useOrderStore.getState().syncOrder('order-1', {
    status: 'completed',
    totalCents: 1000,
    items: [activeItem, canceledItem],
  })

  const store = useOrderStore.getState()
  expect(store.getComandaTotal()).toBe(1000)
  expect(store.getOrderIds()).toEqual(['order-1'])
  expect(store.sentOrders[0].serverItems).toEqual([activeItem, canceledItem])
  expect(store.getAllItems()).toEqual([activeItem, canceledItem])
})

it('keeps the whole-order cancellation and excludes it from payment', () => {
  useOrderStore.getState().syncOrder('order-1', {
    status: 'canceled',
    totalCents: 0,
    items: [canceledItem],
  })

  const store = useOrderStore.getState()
  expect(store.sentOrders[0].status).toBe('canceled')
  expect(store.getComandaTotal()).toBe(0)
  expect(store.getOrderIds()).toEqual([])
  expect(store.getAllItems()).toEqual([])
})

it('keeps the local cart details while the API reports no item cancellations', () => {
  useOrderStore.getState().syncOrder('order-1', {
    status: 'preparing',
    totalCents: 2000,
    items: [activeItem],
  })

  const store = useOrderStore.getState()
  expect(store.sentOrders[0].serverItems).toBeUndefined()
  expect(store.getComandaTotal()).toBe(2000)
})
