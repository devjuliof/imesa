import React, { useCallback } from 'react'
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useWaiterCall } from '../hooks/useWaiterCall'
import { useCompanyStore } from '../stores/companyStore'
import { useOrderStore } from '../stores/orderStore'
import { ConfirmedIcon } from '../components/icons'
import { colors, spacing, borderRadius } from '../theme'
import type { RootStackParamList } from '../../App'

type Props = NativeStackScreenProps<RootStackParamList, 'OrderConfirmation'>

export const OrderConfirmationScreen: React.FC<Props> = ({ navigation, route }) => {
  const canceled = useOrderStore((state) => state.sentOrders.some(
    (order) => order.id === route.params.orderId && order.status === 'canceled',
  ))
  const company = useCompanyStore((state) => state.company)
  const primaryColor = company?.baseColor || colors.primary

  const handleNewOrder = useCallback(() => {
    navigation.navigate('Menu')
  }, [navigation])

  const { callWaiter } = useWaiterCall()
  const handleCallWaiter = useCallback(() => {
    void callWaiter()
  }, [callWaiter])

  const handleCloseTab = useCallback(() => {
    navigation.navigate('Checkout')
  }, [navigation])

  return (
    <View style={[styles.container, { backgroundColor: primaryColor }]}>
      <View style={styles.content}>
        {/* Modal Card */}
        <View style={styles.card}>
          {/* Title */}
          {canceled ? (
            <Text style={styles.title}>Pedido cancelado</Text>
          ) : (
            <>
              <Text style={styles.title}>Pedido enviado para</Text>
              <Text style={styles.title}>a cozinha!</Text>
            </>
          )}

          {/* Success Icon */}
          <View style={styles.iconContainer}>
            {canceled ? (
              <Ionicons name="close-circle-outline" size={140} color={colors.error} />
            ) : (
              <ConfirmedIcon size={140} />
            )}
          </View>

          {/* Subtitle */}
          <Text style={styles.subtitle}>
            {canceled
              ? "Este pedido foi retirado do total da sua comanda."
              : "Seu pedido está sendo preparado..."}
          </Text>

          {/* Buttons */}
          <View style={styles.buttons}>
            <TouchableOpacity
              style={[styles.button, { backgroundColor: primaryColor }]}
              onPress={handleNewOrder}
            >
              <Text style={styles.buttonText}>Novo pedido</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.darkButton]}
              onPress={handleCallWaiter}
            >
              <Text style={styles.buttonText}>Chamar o garçom</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.darkButton]}
              onPress={handleCloseTab}
            >
              <Text style={styles.buttonText}>Fechar comanda</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    backgroundColor: '#F5F5F5',
    borderRadius: 32,
    paddingVertical: spacing.xl * 2,
    paddingHorizontal: spacing.xl * 3,
    alignItems: 'center',
    minWidth: 700,
    maxWidth: 800,
  },
  iconContainer: {
    marginVertical: spacing.xl,
  },
  title: {
    fontSize: 36,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
    lineHeight: 44,
  },
  subtitle: {
    fontSize: 20,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  buttons: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  button: {
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl * 1.5,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    minWidth: 180,
  },
  darkButton: {
    backgroundColor: '#333333',
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.white,
  },
})
