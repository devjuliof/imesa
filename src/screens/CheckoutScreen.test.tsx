import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { CheckoutScreen } from './CheckoutScreen'
import { useSentOrderSync } from '../hooks/useSentOrderSync'
import { orderService } from '../services/orderService'
import { useOrderStore } from '../stores/orderStore'
import { formatMoney } from '../utils/money.utils'

const { act, create } = require('react-test-renderer')

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
)
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: require('react-native').View,
}))
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }))
jest.mock('../hooks/useWaiterCall', () => ({
  useWaiterCall: () => ({ callWaiter: jest.fn() }),
}))
jest.mock('../services/orderService', () => ({
  orderService: { getOrder: jest.fn(), getPaymentConfig: jest.fn() },
}))

it('updates the open checkout after the order quantity changes on the server', async () => {
  const id = 'ba6a874b-ac2f-4f18-ba69-ab7674db0e04'
  const item = {
    id: 'item-1', productName: 'Batata', quantity: 2, totalPriceCents: 2000,
    additionals: [], canceledAt: null,
  }
  const getOrder = jest.mocked(orderService.getOrder)
  getOrder.mockResolvedValue({
    id, orderNumber: 1, status: 'preparing', totalCents: 2000,
    createdAt: '', items: [item],
  })
  useOrderStore.getState().clearAllOrders()
  useOrderStore.getState().addSentOrder({
    id, totalCents: 2000, status: 'pending',
    items: [{
      productId: 'potato', productName: 'Batata', quantity: 2,
      unitPrice: 1000, imageUrl: null, observations: '', additionals: [],
    }],
  })

  const client = new QueryClient()
  const props = { navigation: { navigate: jest.fn() } } as unknown as React.ComponentProps<typeof CheckoutScreen>
  function Tablet() {
    useSentOrderSync()
    return <CheckoutScreen {...props} />
  }

  let screen: ReturnType<typeof create>
  try {
    await act(async () => {
      screen = create(<QueryClientProvider client={client}><Tablet /></QueryClientProvider>)
    })
    expect(JSON.stringify(screen!.toJSON())).toContain('["x","2"]')

    getOrder.mockResolvedValue({
      id, orderNumber: 1, status: 'preparing', totalCents: 1000,
      createdAt: '', items: [{ ...item, quantity: 1, totalPriceCents: 1000 }],
    })
    await act(async () => {
      await client.invalidateQueries({ queryKey: ['sent-order', id] })
      await new Promise((resolve) => setTimeout(resolve, 0))
    })

    const view = JSON.stringify(screen!.toJSON())
    expect(view).toContain('["x","1"]')
    expect(view).not.toContain('["x","2"]')
    expect(view).toContain(formatMoney(1000))
    expect(view).not.toContain(formatMoney(2000))

    getOrder.mockResolvedValue({
      id, orderNumber: 1, status: 'preparing', totalCents: 1500,
      createdAt: '', items: [
        { ...item, quantity: 1, totalPriceCents: 1000 },
        { ...item, id: 'item-2', productName: 'Suco', quantity: 1, totalPriceCents: 500 },
      ],
    })
    await act(async () => {
      await client.invalidateQueries({ queryKey: ['sent-order', id] })
      await new Promise((resolve) => setTimeout(resolve, 0))
    })

    const viewWithNewItem = JSON.stringify(screen!.toJSON())
    expect(viewWithNewItem).toContain('Batata')
    expect(viewWithNewItem).toContain('Suco')
    expect(viewWithNewItem).toContain(formatMoney(1500))
  } finally {
    await act(async () => { screen?.unmount() })
    client.clear()
    useOrderStore.getState().clearAllOrders()
  }
})
