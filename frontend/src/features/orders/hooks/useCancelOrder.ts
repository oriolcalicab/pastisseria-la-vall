import { useState } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import { cancelOrder } from '../services/ordersApi'
import type { OrderDetail } from '../types/order'

export const useCancelOrder = (orderId: number, onCancel: (order: OrderDetail) => void) => {
  const { user } = useAuth()
  const [isCancelling, setIsCancelling] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const cancel = async () => {
    if (!user || isCancelling) return

    setIsCancelling(true)
    setError(null)
    setNotice(null)

    try {
      onCancel(await cancelOrder(await user.getIdToken(), orderId))
      setNotice("La comanda s'ha cancel·lat.")
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No s'ha pogut cancel·lar la comanda.")
    } finally {
      setIsCancelling(false)
    }
  }

  return { isCancelling, error, notice, cancel }
}
