import { apiUrl } from '../../../lib/api'
import type { OrderDetail, OrderSummary } from '../types/order'

const CANCEL_ERROR = "No s'ha pogut cancel·lar la comanda. Torna-ho a provar."

export class OrderNotPendingError extends Error {
  constructor() {
    super(
      "Aquesta comanda ja no es pot cancel·lar perquè la pastisseria ja l'ha començat a preparar. Recarrega la pàgina per veure l'estat actual.",
    )
    this.name = 'OrderNotPendingError'
  }
}

export const fetchOrder = async (token: string, id: string): Promise<OrderDetail | null> => {
  const response = await fetch(apiUrl(`/api/orders/${encodeURIComponent(id)}`), {
    headers: { Authorization: `Bearer ${token}` },
  }).catch(() => {
    throw new Error("No s'ha pogut carregar la comanda")
  })

  if (response.status === 400 || response.status === 404) return null

  if (!response.ok) throw new Error(`Order request failed with status ${response.status}`)

  return response.json() as Promise<OrderDetail>
}

export const fetchOrders = async (token: string): Promise<OrderSummary[]> => {
  const response = await fetch(apiUrl('/api/orders'), {
    headers: { Authorization: `Bearer ${token}` },
  }).catch(() => {
    throw new Error("No s'han pogut carregar les comandes")
  })

  if (!response.ok) throw new Error(`Orders request failed with status ${response.status}`)

  return response.json() as Promise<OrderSummary[]>
}

export const cancelOrder = async (token: string, id: number): Promise<OrderDetail> => {
  const response = await fetch(apiUrl(`/api/orders/${id}/cancel`), {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  }).catch(() => {
    throw new Error(CANCEL_ERROR)
  })

  if (response.status === 409) throw new OrderNotPendingError()

  if (!response.ok) throw new Error(CANCEL_ERROR)

  return response.json() as Promise<OrderDetail>
}
