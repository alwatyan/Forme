/**
 * Minimal Hesabe Payment API 2.0 client (hosted payment page: KNET, Visa/Mastercard, Apple Pay).
 *
 * Every request and response body is AES-256-CBC encrypted with the merchant's Secret Key (32 characters) and
 * IV Key (16 characters), padded to 32-byte blocks and hex encoded, as in Hesabe's own `hesabe-crypt` kit.
 * Because only Hesabe and this server know the keys, a callback that decrypts to valid JSON came from Hesabe.
 *
 * Base URLs: https://sandbox.hesabe.com (test) and https://api.hesabe.com (live).
 */
import 'server-only'

import crypto from 'crypto'

export class HesabeError extends Error {}

const BLOCK = 32

function config() {
  const merchantCode = process.env.HESABE_MERCHANT_CODE
  const accessCode = process.env.HESABE_ACCESS_CODE
  const secretKey = process.env.HESABE_SECRET_KEY
  const ivKey = process.env.HESABE_IV_KEY
  if (!merchantCode || !accessCode || !secretKey || !ivKey)
    throw new HesabeError(
      'Hesabe is not configured (HESABE_MERCHANT_CODE, HESABE_ACCESS_CODE, HESABE_SECRET_KEY, HESABE_IV_KEY)',
    )
  const key = Buffer.from(secretKey.trim(), 'utf8')
  const iv = Buffer.from(ivKey.trim(), 'utf8')
  if (key.length !== 32) throw new HesabeError('HESABE_SECRET_KEY must be 32 characters')
  if (iv.length !== 16) throw new HesabeError('HESABE_IV_KEY must be 16 characters')
  const baseUrl = (process.env.HESABE_BASE_URL || 'https://sandbox.hesabe.com').replace(/\/$/, '')
  return { merchantCode: merchantCode.trim(), accessCode: accessCode.trim(), key, iv, baseUrl }
}

export function encrypt(text: string, key: Buffer, iv: Buffer) {
  const plain = Buffer.from(text, 'utf8')
  const pad = BLOCK - (plain.length % BLOCK)
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv)
  cipher.setAutoPadding(false)
  return Buffer.concat([
    cipher.update(Buffer.concat([plain, Buffer.alloc(pad, pad)])),
    cipher.final(),
  ]).toString('hex')
}

export function decrypt(hex: string, key: Buffer, iv: Buffer) {
  const data = Buffer.from(hex.trim(), 'hex')
  if (!data.length || data.length % 16) throw new HesabeError('Hesabe sent data that is not encrypted')
  const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv)
  decipher.setAutoPadding(false)
  let plain = Buffer.concat([decipher.update(data), decipher.final()])
  const pad = plain[plain.length - 1]
  if (pad > 0 && pad <= BLOCK) plain = plain.subarray(0, plain.length - pad)
  return plain.toString('utf8').replace(/\0+$/, '')
}

function decryptJson<T>(hex: string, key: Buffer, iv: Buffer): T {
  try {
    return JSON.parse(decrypt(hex, key, iv)) as T
  } catch {
    throw new HesabeError('Could not decrypt the Hesabe response (check the Secret Key and IV Key)')
  }
}

export type CheckoutRequest = {
  amount: number
  orderReference: string
  responseUrl: string
  failureUrl: string
  webhookUrl?: string
  name?: string
  mobile?: string
  email?: string
}

/** Creates a payment and returns the Hesabe page the customer is sent to, plus the payment token. */
export async function createCheckout(input: CheckoutRequest) {
  const { merchantCode, accessCode, key, iv, baseUrl } = config()
  const body: Record<string, unknown> = {
    merchantCode,
    amount: input.amount.toFixed(3),
    currency: 'KWD',
    paymentType: 0, // 0 = let the customer choose (KNET, card, Apple Pay) on Hesabe's page
    version: '2.0',
    orderReferenceNumber: input.orderReference,
    variable1: input.orderReference,
    responseUrl: input.responseUrl,
    failureUrl: input.failureUrl,
  }
  if (input.webhookUrl) body.webhookUrl = input.webhookUrl
  if (input.name) body.name = input.name.slice(0, 100)
  if (input.mobile) body.mobile_number = input.mobile
  if (input.email) body.email = input.email

  const res = await fetch(`${baseUrl}/checkout`, {
    method: 'POST',
    headers: {
      accessCode,
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ data: encrypt(JSON.stringify(body), key, iv) }),
    cache: 'no-store',
  })
  const text = (await res.text()).trim()
  if (!/^[0-9a-f]+$/i.test(text))
    throw new HesabeError(`Hesabe checkout failed: ${res.status} ${text.slice(0, 300)}`)

  const json = decryptJson<{
    status?: boolean
    code?: number
    message?: string
    response?: { data?: string }
  }>(text, key, iv)
  const token = json.response?.data
  if (!res.ok || !json.status || !token)
    throw new HesabeError(`Hesabe checkout failed: ${json.code ?? ''} ${json.message ?? 'no token'}`)

  return { token, paymentUrl: `${baseUrl}/payment?data=${encodeURIComponent(token)}` }
}

export type PaymentResult = {
  paid: boolean
  resultCode: string
  amount: number
  orderReference: string
  paymentToken?: string
  paymentId?: string
  method?: string
}

const METHODS: Record<string, string> = { '1': 'KNET', '2': 'Card', '7': 'Amex', '9': 'Apple Pay' }

/** Decrypts the `data` value Hesabe sends to the response/failure URL and to the webhook. */
export function readPaymentResult(data: string): PaymentResult {
  const { key, iv } = config()
  const json = decryptJson<{
    status?: boolean
    response?: {
      resultCode?: string
      amount?: number | string
      paymentToken?: string
      paymentId?: string | number
      orderReferenceNumber?: string
      variable1?: string
      method?: string | number
    }
  }>(data, key, iv)
  const r = json.response ?? {}
  const resultCode = String(r.resultCode ?? '')
  return {
    paid: json.status === true && /^(CAPTURED|ACCEPT)$/i.test(resultCode),
    resultCode,
    amount: Number(r.amount) || 0,
    orderReference: String(r.orderReferenceNumber || r.variable1 || ''),
    paymentToken: r.paymentToken ? String(r.paymentToken) : undefined,
    paymentId: r.paymentId != null ? String(r.paymentId) : undefined,
    method: r.method != null ? (METHODS[String(r.method)] ?? `Hesabe ${r.method}`) : 'Hesabe',
  }
}
