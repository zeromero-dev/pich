import type { CartItem } from '@/components/providers'
import type { Product } from '@/lib/data'

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void
  }
}

export type PixelEvent = 'ViewContent' | 'AddToCart' | 'InitiateCheckout' | 'Purchase'
type Options = { eventID: string }

type Queued = [PixelEvent, Record<string, unknown>, Options?]
const queue: Queued[] = []
const QUEUE_CAP = 20

// Before consent (or before the pixel script runs) events wait here; denied consent never flushes them.
export function track(event: PixelEvent, params: Record<string, unknown>, options?: Options): void {
  if (typeof window === 'undefined') return
  if (window.fbq) window.fbq('track', event, params, ...(options ? [options] : []))
  else if (queue.length < QUEUE_CAP) queue.push(options ? [event, params, options] : [event, params])
}

export function clearQueue(): void {
  queue.length = 0
}

export function flushQueue(send: (event: PixelEvent, params: Record<string, unknown>, options?: Options) => void): void {
  for (const [event, params, options] of queue.splice(0)) send(event, params, options)
}

const base = { content_type: 'product', currency: 'UAH' }

export function trackViewContent(product: Product): void {
  track('ViewContent', {
    ...base,
    content_ids: [product.id],
    value: product.price,
  })
}

export function trackAddToCart(product: Product, qty: number): void {
  track('AddToCart', {
    ...base,
    content_ids: [product.id],
    contents: [{ id: product.id, quantity: qty }],
    value: product.price * qty,
  })
}

export function trackInitiateCheckout(items: CartItem[], value: number): void {
  track('InitiateCheckout', {
    ...base,
    content_ids: items.map((i) => i.product.id),
    contents: items.map((i) => ({ id: i.product.id, quantity: i.qty })),
    value,
    num_items: items.reduce((s, i) => s + i.qty, 0),
  })
}

/** Browser twin of the CAPI Purchase (lib/meta/capi.ts): same name and event_id = reference, so Meta dedups. */
export function trackPurchase(reference: string, lines: { productId: string; qty: number; unitPriceKop: number }[]): void {
  track(
    'Purchase',
    {
      ...base,
      value: lines.reduce((s, l) => s + l.unitPriceKop * l.qty, 0) / 100,
      content_ids: lines.map((l) => l.productId),
      contents: lines.map((l) => ({ id: l.productId, quantity: l.qty, item_price: l.unitPriceKop / 100 })),
      num_items: lines.reduce((s, l) => s + l.qty, 0),
    },
    { eventID: reference },
  )
}

export function readMetaCookies(): { fbp?: string; fbc?: string } {
  if (typeof document === 'undefined') return {}
  const get = (name: string) =>
    document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`))?.[1]
  return { fbp: get('_fbp'), fbc: get('_fbc') }
}
