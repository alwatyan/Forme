import { NextResponse, type NextRequest } from 'next/server'

import { reconcilePayment } from '@/lib/orders'
import { getPayloadClient } from '@/lib/payload'
import { siteOrigin } from '@/lib/site'

/** Hesabe sends the customer back here (on success and on failure) with an encrypted ?data=… */
export async function GET(req: NextRequest) {
  const origin = siteOrigin(req.nextUrl.origin)
  const data = req.nextUrl.searchParams.get('data')
  const fallback = new URL('/en/checkout?error=payment', origin)
  if (!data) return NextResponse.redirect(fallback)

  const payload = await getPayloadClient()
  try {
    const order = await reconcilePayment(payload, data)
    if (!order) return NextResponse.redirect(fallback)
    const lang = order.locale === 'ar' ? 'ar' : 'en'
    if (order.status === 'pending')
      return NextResponse.redirect(new URL(`/${lang}/checkout?error=payment`, origin))
    return NextResponse.redirect(
      new URL(`/${lang}/order/${order.id}?t=${order.accessToken}`, origin),
    )
  } catch (err) {
    payload.logger.error({ err }, 'Payment callback failed')
    return NextResponse.redirect(fallback)
  }
}
