import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useCancelOrder } from '../hooks/useCancelOrder'
import type { OrderDetail } from '../types/order'
import CancelOrderSection from './CancelOrderSection'

vi.mock('../hooks/useCancelOrder', () => ({ useCancelOrder: vi.fn() }))

const cancel = vi.fn()
const onCancel = vi.fn()
const pendingOrder = { id: 1, status: 'pending' } as OrderDetail

describe('CancelOrderSection', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(useCancelOrder).mockReturnValue({
      isCancelling: false,
      error: null,
      notice: null,
      cancel,
    })
  })

  it('cancels a pending order after the customer confirms', async () => {
    // Given a pending order and a customer that confirms
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    render(<CancelOrderSection order={pendingOrder} onCancel={onCancel} />)

    // When the customer clicks the button
    await userEvent.click(screen.getByRole('button', { name: 'Cancel·la la comanda' }))

    // Then the order is cancelled
    expect(useCancelOrder).toHaveBeenCalledWith(1, onCancel)
    expect(cancel).toHaveBeenCalled()
  })

  it('does not cancel when the customer says no', async () => {
    // Given a customer that does not confirm
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    render(<CancelOrderSection order={pendingOrder} onCancel={onCancel} />)

    // When the customer clicks the button
    await userEvent.click(screen.getByRole('button', { name: 'Cancel·la la comanda' }))

    // Then nothing is cancelled
    expect(cancel).not.toHaveBeenCalled()
  })

  it('does not show the button when the order is being prepared', () => {
    // Given an order that the bakery is preparing
    const order = { ...pendingOrder, status: 'preparing' } as OrderDetail

    // When the section is shown
    render(<CancelOrderSection order={order} onCancel={onCancel} />)

    // Then there is no button to cancel it
    expect(screen.queryByRole('button', { name: 'Cancel·la la comanda' })).not.toBeInTheDocument()
  })

  it('tells the customer that the order was cancelled', () => {
    // Given an order that was just cancelled
    vi.mocked(useCancelOrder).mockReturnValue({
      isCancelling: false,
      error: null,
      notice: "La comanda s'ha cancel·lat.",
      cancel,
    })
    const order = { ...pendingOrder, status: 'cancelled' } as OrderDetail

    // When the section is shown
    render(<CancelOrderSection order={order} onCancel={onCancel} />)

    // Then the message is shown and the button is gone
    expect(screen.getByRole('status')).toHaveTextContent("La comanda s'ha cancel·lat.")
    expect(screen.queryByRole('button', { name: 'Cancel·la la comanda' })).not.toBeInTheDocument()
  })
})
