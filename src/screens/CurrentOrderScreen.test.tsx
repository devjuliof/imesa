import React from 'react'
import { Modal, TextInput, TouchableOpacity } from 'react-native'
import { CurrentOrderScreen } from './CurrentOrderScreen'
import { OrderItemCard } from '../components/order'
import { orderService } from '../services/orderService'
import { useCartStore } from '../stores/cartStore'
import { useOrderStore } from '../stores/orderStore'

const { act, create } = require('react-test-renderer')

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
)
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}))
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }))
jest.mock('../hooks/useWaiterCall', () => ({
  useWaiterCall: () => ({ callWaiter: jest.fn() }),
}))
jest.mock('../services/orderService', () => ({
  orderService: { createOrder: jest.fn() },
}))

it.each(['X', 'backdrop', 'Android back'])('dismisses via %s and only sends the edited order after confirmation', async (method) => {
  const createOrder = jest.mocked(orderService.createOrder)
  createOrder.mockReset().mockResolvedValue({
    id: 'order-1', orderNumber: 1, status: 'pending', totalCents: 4000, createdAt: '', items: [],
  })
  const item = {
    productId: 'potato', productName: 'Batata', quantity: 1, unitPrice: 2000,
    imageUrl: null, observations: '', additionals: [],
  }
  useCartStore.getState().addItem(item)
  const navigation = { navigate: jest.fn(), goBack: jest.fn() }
  const props = { navigation } as unknown as React.ComponentProps<typeof CurrentOrderScreen>
  let screen: ReturnType<typeof create>
  const button = (label: string) => screen.root.findAllByType(TouchableOpacity)
    .find((node: { props: React.PropsWithChildren }) =>
      React.isValidElement<{ children: string }>(node.props.children) && node.props.children.props.children === label)
  const modal = () => screen.root.findByType(Modal)
  const inputs = () => modal().findAllByType(TextInput)

  try {
    await act(async () => { screen = create(<CurrentOrderScreen {...props} />) })
    await act(async () => { button('Enviar pedido').props.onPress() })
    expect(modal().props.visible).toBe(true)
    await act(async () => { inputs()[0].props.onChangeText('Ana') })
    expect(button('Continuar').props.disabled).toBe(true)
    await act(async () => {
      if (method === 'Android back') modal().props.onRequestClose()
      else if (method === 'X') modal().findByProps({ accessibilityLabel: 'Fechar seus dados' }).props.onPress()
      else modal().findByProps({ testID: 'customer-info-backdrop' }).props.onPress()
    })
    expect(modal().props.visible).toBe(false)
    expect(createOrder).not.toHaveBeenCalled()
    expect(navigation.goBack).not.toHaveBeenCalled()
    expect(useOrderStore.getState()).toMatchObject({ customerName: null, customerPhone: null, sentOrders: [] })
    expect(useCartStore.getState().items).toEqual([item])

    await act(async () => { screen.root.findByType(OrderItemCard).props.onIncrement() })
    await act(async () => { button('Enviar pedido').props.onPress() })
    expect(modal().props.visible).toBe(true)
    expect(inputs()[0].props.value).toBe('Ana')
    await act(async () => { inputs()[1].props.onChangeText('(11) 99999-9999') })
    expect(button('Continuar').props.disabled).toBe(false)
    await act(async () => { button('Continuar').props.onPress() })
    expect(createOrder).toHaveBeenCalledTimes(1)
    expect(createOrder).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({
      customerName: 'Ana', customerPhone: '11999999999',
      items: [expect.objectContaining({ productId: 'potato', quantity: 2 })],
    }))
    expect(useCartStore.getState().items).toEqual([])
  } finally {
    await act(async () => { screen?.unmount() })
    useCartStore.getState().clearCart()
    useOrderStore.getState().clearAllOrders()
  }
})
