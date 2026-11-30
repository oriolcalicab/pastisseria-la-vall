import { act, renderHook } from '@testing-library/react'
import type { User } from 'firebase/auth'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuth } from '../../auth/hooks/useAuth'
import { cancelOrder, OrderNotPendingError } from '../services/ordersApi'
import type { OrderDetail } from '../types/order'
import { useCancelOrder } from './useCancelOrder'

vi.mock('../../auth/hooks/useAuth', () => ({ useAuth: vi.fn() }))
vi.mock('../services/ordersApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../services/ordersApi')>()),
  cancelOrder: vi.fn(),
}))

const user = { getIdToken: vi.fn() } as unknown as User
const cancelledOrder = { id: 1, status: 'cancelled' } as OrderDetail

describe('useCancelOrder', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(user.getIdToken).mockResolvedValue('token-123')
    vi.mocked(useAuth).mockReturnValue({ user, isLoading: false })
  })

  it('cancels the order and sends the cancelled order to the page', async () => {
    // Given a backend that cancels the order
    vi.mocked(cancelOrder).mockResolvedValue(cancelledOrder)
    const onCancel = vi.fn()
    const { result } = renderHook(() => useCancelOrder(1, onCancel))

    // When the customer cancels it
    await act(() => result.current.cancel())

    // Then the order is cancelled with the token and the page gets the new order
    expect(cancelOrder).toHaveBeenCalledWith('token-123', 1)
    expect(onCancel).toHaveBeenCalledWith(cancelledOrder)
    expect(result.current.notice).toBe("La comanda s'ha cancel·lat.")
  })

  it('shows why the order can not be cancelled', async () => {
    // Given an order that the bakery is already preparing
    vi.mocked(cancelOrder).mockRejectedValue(new OrderNotPendingError())
    const onCancel = vi.fn()
    const { result } = renderHook(() => useCancelOrder(1, onCancel))

    // When the customer tries to cancel it
    await act(() => result.current.cancel())

    // Then the page is not changed and the error explains it
    expect(onCancel).not.toHaveBeenCalled()
    expect(result.current.error).toMatch(/ja no es pot cancel·lar/)
  })
})
