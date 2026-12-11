'use client'

import { useActionState } from 'react'

import { requestPreOrder, type PreOrderState } from '@/lib/preorder'

import { useI18n } from './Providers'

type Props = { productId: number; size: string }

/** Full name + WhatsApp number for a sold-out size. Nothing is charged; the shop follows up. */
export function PreOrderForm({ productId, size }: Props) {
  const { lang, t } = useI18n()
  const [state, action, pending] = useActionState<PreOrderState, FormData>(requestPreOrder, {
    status: 'idle',
  })

  if (state.status === 'done') {
    return (
      <div className="preorder preorder--done" role="status">
        <p>{t.preOrderThanks}</p>
        <p>{t.preOrderReceived}</p>
        <p>{t.preOrderFollowUp}</p>
      </div>
    )
  }

  return (
    <form action={action} className="preorder">
      <span className="eyebrow">{t.soldOut}</span>
      <p className="muted">{t.preOrderText}</p>
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="size" value={size} />
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="preorder__trap"
      />
      <label className="field field--full">
        <span>{t.preOrderName}</span>
        <input name="name" required autoComplete="name" maxLength={120} />
      </label>
      <label className="field field--full">
        <span>{t.whatsappPhone}</span>
        <input
          name="phone"
          type="tel"
          required
          autoComplete="tel"
          inputMode="tel"
          dir="ltr"
          maxLength={30}
        />
      </label>
      {state.status === 'invalid' && <p className="error-text">{t.preOrderInvalid}</p>}
      <button type="submit" className="button" disabled={pending}>
        {t.submitPreOrder}
      </button>
    </form>
  )
}
