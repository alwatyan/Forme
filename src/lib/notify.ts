import 'server-only'

type PreOrderEmail = {
  name: string
  phone: string
  productName: string
  size: string
  id: number | string
}

/**
 * Emails the shop about a new pre-order request through Resend (https://resend.com).
 * Does nothing unless RESEND_API_KEY and NOTIFY_EMAIL are set, and never throws:
 * the customer's request is already saved, so a failed email must not lose it.
 */
export async function notifyPreOrder(request: PreOrderEmail): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY
  const to = (process.env.NOTIFY_EMAIL ?? '')
    .split(',')
    .map((e) => e.trim())
    .filter(Boolean)
  if (!apiKey || to.length === 0) return

  const from = process.env.NOTIFY_FROM || 'Sienna <onboarding@resend.dev>'
  const site = process.env.NEXT_PUBLIC_SERVER_URL || ''
  const whatsapp = request.phone.replace(/\D/g, '')
  const text = [
    'New pre-order request',
    '',
    `Product: ${request.productName}`,
    `Size: ${request.size}`,
    `Name: ${request.name}`,
    `Phone (WhatsApp): ${request.phone}`,
    whatsapp ? `WhatsApp: https://wa.me/${whatsapp}` : '',
    '',
    site ? `Open it in the admin: ${site}/admin/collections/pre-orders/${request.id}` : '',
  ]
    .filter((line, i, all) => line || all[i - 1])
    .join('\n')

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to,
        subject: `Pre-order: ${request.productName} (${request.size}) – ${request.name}`,
        text,
      }),
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) console.error('Pre-order email failed', res.status, await res.text())
  } catch (err) {
    console.error('Pre-order email failed', err)
  }
}
