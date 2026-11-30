import { useCancelOrder } from '../hooks/useCancelOrder'
import type { OrderDetail } from '../types/order'

const CANCEL_CONFIRMATION = 'Segur que vols cancel·lar aquesta comanda? No es pot desfer.'

type CancelOrderSectionProps = {
  order: OrderDetail
  onCancel: (order: OrderDetail) => void
}

const CancelOrderSection = ({ order, onCancel }: CancelOrderSectionProps) => {
  const { isCancelling, error, notice, cancel } = useCancelOrder(order.id, onCancel)

  if (order.status !== 'pending' && !error && !notice) return null

  const handleClick = () => {
    if (window.confirm(CANCEL_CONFIRMATION)) void cancel()
  }

  return (
    <section aria-labelledby="cancel-order-title" className="card mt-6">
      <h2 id="cancel-order-title" className="text-2xl">
        Cancel·lar la comanda
      </h2>

      {order.status === 'pending' && (
        <>
          <p className="mt-2 text-mocha">
            Pots cancel·lar-la mentre estigui pendent. Quan la pastisseria la comenci a preparar, ja
            no es podrà cancel·lar.
          </p>
          <button
            type="button"
            onClick={handleClick}
            disabled={isCancelling}
            className="btn btn-danger btn-sm mt-4"
          >
            {isCancelling ? 'Cancel·lant...' : 'Cancel·la la comanda'}
          </button>
        </>
      )}

      {notice && (
        <p role="status" className="mt-3 text-sm text-green-800">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {error}
        </p>
      )}
    </section>
  )
}

export default CancelOrderSection
