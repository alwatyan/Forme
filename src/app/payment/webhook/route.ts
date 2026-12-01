import { NextResponse, type NextRequest } from 'next/server'

import { reconcilePayment } from '@/lib/orders'
import { getPayloadClient } from '@/lib/payload'

/**
 * Hesabe webhook. It covers customers who pay but close the browser before being sent back. The body is the
 * same encrypted `data` the return URL gets, so it can only have come from Hesabe.
 */
export async function POST(req: NextRequest) {
  const raw = (await req.text()).trim()
  let data = raw
  if (raw.startsWith('{')) {
    try {
      data = String(JSON.parse(raw)?.data ?? '')
    } catch {
      data = ''
    }
  } else if (raw.includes('=')) {
    data = new URLSearchParams(raw).get('data') ?? ''
  }
  if (!data) return NextResponse.json({ ok: false }, { status: 400 })

  const payload = await getPayloadClient()
  try {
    await reconcilePayment(payload, data)
    return NextResponse.json({ ok: true })
  } catch (err) {
    payload.logger.error({ err }, 'Payment webhook failed')
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
