'use client'

import { useState } from 'react'

import { PreOrderForm } from './PreOrderForm'
import { useCart, useI18n } from './Providers'

type Props = {
  productId: number
  slug: string
  brand: string
  name: string
  price: number
  image: string | null
  sizes: { size: string; stock: number }[]
  /** Store settings → Pre-orders. When off, sold-out sizes cannot be chosen. */
  preOrders?: boolean
}

export function AddToBag({ sizes, preOrders = false, ...product }: Props) {
  const { t } = useI18n()
  const { add } = useCart()
  const inStock = sizes.filter((s) => s.stock > 0)
  // With pre-orders on, sold-out sizes can still be chosen, to send a request for them.
  const [selected, setSelected] = useState<string | null>(
    sizes.length === 1 && (preOrders || inStock.length === 1) ? sizes[0].size : null,
  )
  const [hint, setHint] = useState(false)

  const chosen = sizes.find((s) => s.size === selected)
  const preOrder = chosen ? chosen.stock <= 0 : inStock.length === 0

  return (
    <div className="buy">
      <div className="buy__label">
        <span className="eyebrow">{t.size}</span>
        {hint && !selected && <span className="error-text">{t.selectSize}</span>}
      </div>
      <div className="sizes" role="radiogroup" aria-label={t.size}>
        {sizes.map((s) => (
          <button
            key={s.size}
            type="button"
            role="radio"
            aria-checked={selected === s.size}
            disabled={!preOrders && s.stock <= 0}
            className={`size ${s.stock <= 0 ? 'size--out' : ''} ${selected === s.size ? 'size--active' : ''}`}
            onClick={() => setSelected(s.size)}
          >
            {s.size}
          </button>
        ))}
      </div>
      {preOrders && preOrder && chosen ? (
        <PreOrderForm key={chosen.size} productId={product.productId} size={chosen.size} />
      ) : (
        <button
          type="button"
          className="button"
          disabled={!preOrders && inStock.length === 0}
          onClick={() => {
            if (!chosen) return setHint(true)
            add({ ...product, size: chosen.size, maxStock: chosen.stock })
          }}
        >
          {preOrder ? (preOrders ? t.preOrder : t.soldOut) : t.addToBag}
        </button>
      )}
    </div>
  )
}
