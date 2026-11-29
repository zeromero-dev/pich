import assert from 'node:assert/strict'
import { clearQueue, flushQueue, track, trackPurchase } from './pixel'

;(globalThis as { window?: unknown }).window = {}
track('ViewContent', { a: 1 })
track('AddToCart', { b: 2 })
for (let i = 0; i < 50; i++) track('AddToCart', { i })

const sent: string[] = []
flushQueue((e) => sent.push(e))
assert.equal(sent.length, 20)
assert.deepEqual(sent.slice(0, 2), ['ViewContent', 'AddToCart'])
flushQueue((e) => sent.push(e))
assert.equal(sent.length, 20)
track('ViewContent', {})
clearQueue()
flushQueue((e) => sent.push(e))
assert.equal(sent.length, 20)
console.log('pixel queue: all checks passed')

// Purchase carries eventID through the queue and to fbq (dedup with the CAPI event_id).
const calls: unknown[][] = []
trackPurchase('123456789012345', [{ productId: '7', qty: 2, unitPriceKop: 15050 }])
;(globalThis as { window: { fbq?: (...a: unknown[]) => void } }).window.fbq = (...a) => calls.push(a)
flushQueue(track)
assert.equal(calls.length, 1)
assert.deepEqual(calls[0][0], 'track')
assert.equal(calls[0][1], 'Purchase')
assert.equal((calls[0][2] as { value: number }).value, 301)
assert.deepEqual(calls[0][3], { eventID: '123456789012345' })
track('ViewContent', {})
assert.equal(calls[1].length, 3)
console.log('pixel purchase: all checks passed')
