import { beforeEach, describe, expect, it, vi } from 'vitest'
import { prisma } from '../lib/prisma.js'
import { cancelCustomerOrder } from './cancelOrderService.js'
import { getCustomerOrder } from './orderService.js'

const tx = vi.hoisted(() => ({
  order: { findFirst: vi.fn(), updateMany: vi.fn() },
  orderStatusHistory: { create: vi.fn() },
  productVariant: { update: vi.fn() },
}))

vi.mock('../lib/prisma.js', () => ({ prisma: { $transaction: vi.fn() } }))
vi.mock('./orderService.js', () => ({ getCustomerOrder: vi.fn() }))

const savedOrder = { id: 7, status: 'cancelled', deliveryDate: '2026-11-12' }

describe('cancelCustomerOrder', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(prisma.$transaction).mockImplementation(((callback: (client: typeof tx) => unknown) =>
      callback(tx)) as never)
    tx.order.updateMany.mockResolvedValue({ count: 1 })
    vi.mocked(getCustomerOrder).mockResolvedValue(savedOrder as never)
  })

  it('cancels a pending order of the customer and puts the stock back', async () => {
    // Given a pending order of the customer with two products
    tx.order.findFirst.mockResolvedValue({
      status: 'pending',
      items: [
        { variantId: 20, quantity: 1 },
        { variantId: 12, quantity: 2 },
      ],
    })

    // When the customer cancels it
    const result = await cancelCustomerOrder(5, 7)

    // Then only an order of this customer is searched, it is cancelled and saved in the history
    expect(tx.order.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 7, userId: 5 } }),
    )
    expect(tx.order.updateMany).toHaveBeenCalledWith({
      where: { id: 7, status: 'pending' },
      data: { status: 'cancelled' },
    })
    expect(tx.orderStatusHistory.create).toHaveBeenCalledWith({
      data: { orderId: 7, fromStatus: 'pending', toStatus: 'cancelled', changedBy: 5 },
    })
    // And the units go back to the stock, in the order of the variants
    expect(tx.productVariant.update).toHaveBeenNthCalledWith(1, {
      where: { id: 12 },
      data: { stock: { increment: 2 } },
    })
    expect(tx.productVariant.update).toHaveBeenNthCalledWith(2, {
      where: { id: 20 },
      data: { stock: { increment: 1 } },
    })
    expect(result).toEqual({ ok: true, order: savedOrder })
  })

  it('does not cancel an order that is being prepared', async () => {
    // Given an order that the bakery is preparing
    tx.order.findFirst.mockResolvedValue({ status: 'preparing', items: [] })

    // When the customer tries to cancel it
    const result = await cancelCustomerOrder(5, 7)

    // Then nothing changes
    expect(result).toEqual({ ok: false, reason: 'not_pending' })
    expect(tx.order.updateMany).not.toHaveBeenCalled()
    expect(tx.productVariant.update).not.toHaveBeenCalled()
  })

  it('returns not found for an order of another customer', async () => {
    // Given an order that is not of this customer
    tx.order.findFirst.mockResolvedValue(null)

    // When the customer tries to cancel it
    const result = await cancelCustomerOrder(5, 7)

    // Then the order is not found
    expect(result).toEqual({ ok: false, reason: 'not_found' })
    expect(tx.order.updateMany).not.toHaveBeenCalled()
  })

  it('does not put the stock back twice when the order changed at the same time', async () => {
    // Given a pending order that the admin starts preparing at the same time
    tx.order.findFirst.mockResolvedValue({
      status: 'pending',
      items: [{ variantId: 12, quantity: 2 }],
    })
    tx.order.updateMany.mockResolvedValue({ count: 0 })

    // When the customer cancels it
    const result = await cancelCustomerOrder(5, 7)

    // Then no history and no stock are saved
    expect(result).toEqual({ ok: false, reason: 'not_pending' })
    expect(tx.orderStatusHistory.create).not.toHaveBeenCalled()
    expect(tx.productVariant.update).not.toHaveBeenCalled()
  })
})
