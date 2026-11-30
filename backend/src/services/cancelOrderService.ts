import { prisma } from '../lib/prisma.js'
import { getCustomerOrder } from './orderService.js'

type CustomerOrder = NonNullable<Awaited<ReturnType<typeof getCustomerOrder>>>

type CancelFailure = { ok: false; reason: 'not_found' | 'not_pending' }

export type CancelOrderResult = { ok: true; order: CustomerOrder } | CancelFailure

export const cancelCustomerOrder = async (
  userId: number,
  orderId: number,
): Promise<CancelOrderResult> => {
  const change = await prisma.$transaction(async (tx): Promise<{ ok: true } | CancelFailure> => {
    const order = await tx.order.findFirst({
      where: { id: orderId, userId },
      select: { status: true, items: { select: { variantId: true, quantity: true } } },
    })

    if (!order) return { ok: false, reason: 'not_found' }

    if (order.status !== 'pending') return { ok: false, reason: 'not_pending' }

    const { count } = await tx.order.updateMany({
      where: { id: orderId, status: 'pending' },
      data: { status: 'cancelled' },
    })

    if (count === 0) return { ok: false, reason: 'not_pending' }

    await tx.orderStatusHistory.create({
      data: { orderId, fromStatus: 'pending', toStatus: 'cancelled', changedBy: userId },
    })

    const itemsInLockOrder = [...order.items].sort((a, b) => a.variantId - b.variantId)

    for (const item of itemsInLockOrder) {
      await tx.productVariant.update({
        where: { id: item.variantId },
        data: { stock: { increment: item.quantity } },
      })
    }

    return { ok: true }
  })

  if (!change.ok) return change

  const order = await getCustomerOrder(userId, orderId)

  return order ? { ok: true, order } : { ok: false, reason: 'not_found' }
}
