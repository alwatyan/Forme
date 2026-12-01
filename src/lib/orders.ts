import 'server-only'

import crypto from 'crypto'
import type { Payload } from 'payload'

import type { Order, Product } from '@/payload-types'

import { CURRENCY, roundMoney } from './format'
import type { Locale } from './i18n'
import { createCheckout, readPaymentResult } from './hesabe'

export type CartLine = { productId: number | string; size: string; quantity: number }

export type CheckoutInput = {
  lang: Locale
  lines: CartLine[]
  customer: { name: string; phone: string; email?: string }
  shippingAddress: {
    area: string
    block: string
    street: string
    avenue?: string
    building: string
    apartment?: string
    notes?: string
  }
  baseUrl: string
}

export class CartUnavailableError extends Error {}

function orderNumber() {
  const date = new Date().toISOString().slice(2, 10).replace(/-/g, '')
  return `FS${date}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`
}

/** Kuwaiti mobile numbers without the country code, which is what Hesabe expects. */
function localMobile(phone: string) {
  return phone
    .replace(/\D/g, '')
    .replace(/^(00)?965/, '')
    .slice(-11)
}

/**
 * Prices the cart on the server from the database (never trusting the browser), creates a pending order
 * and returns the Hesabe payment page URL.
 */
export async function startCheckout(payload: Payload, input: CheckoutInput): Promise<string> {
  const lines = input.lines.filter((l) => l.quantity > 0)
  if (!lines.length) throw new CartUnavailableError('Empty cart')

  const ids = [...new Set(lines.map((l) => l.productId))]
  const { docs } = await payload.find({
    collection: 'products',
    where: { and: [{ id: { in: ids } }, { status: { equals: 'active' } }] },
    locale: input.lang,
    depth: 0,
    limit: ids.length,
    pagination: false,
  })
  const byId = new Map(docs.map((p) => [String(p.id), p]))

  const items = lines.map((line) => {
    const product = byId.get(String(line.productId))
    const size = product?.sizes?.find((s) => s.size === line.size)
    if (!product || !size || size.stock < line.quantity)
      throw new CartUnavailableError(String(line.productId))
    return {
      product: product.id,
      productName: product.name,
      size: line.size,
      quantity: Math.floor(line.quantity),
      unitPrice: product.price,
    }
  })

  const settings = await payload.findGlobal({ slug: 'settings', depth: 0 })
  const subtotal = roundMoney(items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0))
  const freeFrom = settings.freeShippingThreshold
  const shippingFee = freeFrom != null && subtotal >= freeFrom ? 0 : (settings.shippingFee ?? 0)
  const total = roundMoney(subtotal + shippingFee)

  const order = await payload.create({
    collection: 'orders',
    overrideAccess: true,
    data: {
      orderNumber: orderNumber(),
      status: 'pending',
      customer: input.customer,
      shippingAddress: input.shippingAddress,
      items,
      subtotal,
      shippingFee,
      total,
      currency: CURRENCY,
      locale: input.lang,
      accessToken: crypto.randomBytes(16).toString('hex'),
    },
  })

  let checkout
  try {
    checkout = await createCheckout({
      amount: total,
      orderReference: String(order.id),
      responseUrl: `${input.baseUrl}/payment/callback`,
      failureUrl: `${input.baseUrl}/payment/callback`,
      webhookUrl: `${input.baseUrl}/payment/webhook`,
      name: input.customer.name,
      mobile: localMobile(input.customer.phone),
      email: input.customer.email || undefined,
    })
  } catch (err) {
    // Don't leave unpayable orders behind in the admin panel.
    await payload.delete({ collection: 'orders', id: order.id, overrideAccess: true })
    throw err
  }

  await payload.update({
    collection: 'orders',
    id: order.id,
    overrideAccess: true,
    data: { payment: { invoiceId: checkout.token, invoiceURL: checkout.paymentUrl } },
  })

  return checkout.paymentUrl
}

async function deductStock(payload: Payload, order: Order) {
  for (const item of order.items) {
    const productId = typeof item.product === 'object' ? item.product?.id : item.product
    if (!productId) continue
    const product = (await payload
      .findByID({ collection: 'products', id: productId, depth: 0, overrideAccess: true })
      .catch(() => null)) as Product | null
    if (!product) continue
    const sizes = product.sizes.map((s) =>
      s.size === item.size ? { ...s, stock: Math.max(0, s.stock - item.quantity) } : s,
    )
    await payload.update({
      collection: 'products',
      id: productId,
      data: { sizes },
      overrideAccess: true,
    })
  }
}

/**
 * Reads the encrypted payment result Hesabe sends (to the return URL and to the webhook) and updates the
 * matching order. Safe to call more than once: stock is only deducted the first time an order is paid.
 */
export async function reconcilePayment(payload: Payload, data: string) {
  const result = readPaymentResult(data)
  if (!/^\d+$/.test(result.orderReference)) return null

  const order = (await payload
    .findByID({ collection: 'orders', id: result.orderReference, depth: 0, overrideAccess: true })
    .catch(() => null)) as Order | null
  if (!order) return null

  // Must be a successful payment for at least the order total.
  if (!result.paid || result.amount + 0.0005 < order.total) return order
  if (order.status !== 'pending') return order

  const paid = await payload.update({
    collection: 'orders',
    id: order.id,
    overrideAccess: true,
    data: {
      status: 'paid',
      payment: {
        ...order.payment,
        paymentId: result.paymentId,
        gateway: result.method,
        paidAt: new Date().toISOString(),
      },
    },
  })

  if (!paid.stockDeducted) {
    await deductStock(payload, paid)
    return payload.update({
      collection: 'orders',
      id: order.id,
      overrideAccess: true,
      data: { stockDeducted: true },
    })
  }
  return paid
}
