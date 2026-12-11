'use server'

import { isLocale } from './i18n'
import { notifyPreOrder } from './notify'
import { getPayloadClient } from './payload'

export type PreOrderState = { status: 'idle' | 'done' | 'invalid' }

/** Saves a pre-order request for a sold-out product and size. */
export async function requestPreOrder(
  _prev: PreOrderState,
  form: FormData,
): Promise<PreOrderState> {
  // Bots fill every field; people never see this one.
  if (String(form.get('website') ?? '')) return { status: 'done' }

  const name = String(form.get('name') ?? '')
    .trim()
    .slice(0, 120)
  const phone = String(form.get('phone') ?? '')
    .trim()
    .slice(0, 30)
  const size = String(form.get('size') ?? '')
    .trim()
    .slice(0, 40)
  const lang = String(form.get('lang') ?? '')
  const productId = Number(form.get('productId'))
  const digits = phone.replace(/\D/g, '')
  if (!name || digits.length < 7 || digits.length > 15 || !/^[+\d\s()-]+$/.test(phone)) {
    return { status: 'invalid' }
  }

  const payload = await getPayloadClient()
  const settings = await payload.findGlobal({ slug: 'settings', depth: 0 })
  if (!settings.preOrders) return { status: 'invalid' }
  const product = Number.isInteger(productId)
    ? await payload
        .findByID({ collection: 'products', id: productId, depth: 0, locale: 'en' })
        .catch(() => null)
    : null
  if (!product || !product.sizes.some((s) => s.size === size)) return { status: 'invalid' }

  const saved = await payload.create({
    collection: 'pre-orders',
    overrideAccess: true,
    data: {
      name,
      phone,
      size,
      product: product.id,
      productName: product.name,
      locale: isLocale(lang) ? lang : 'en',
      status: 'new',
    },
  })
  await notifyPreOrder({ name, phone, size, productName: product.name, id: saved.id })
  return { status: 'done' }
}
